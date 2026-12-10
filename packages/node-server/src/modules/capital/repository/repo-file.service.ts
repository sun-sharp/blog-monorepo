import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs/promises';
import { Repository } from 'src/schemas/capital/repository.schema';

const IGNORED = new Set(['.git', 'node_modules', 'dist', '.next']);
const MAX_EDIT_BYTES = 1024 * 1024; // 1MB，超过不给手机端编辑
const EOL_PROBE_BYTES = 8192;       // 探测行尾/BOM 只读头部

export type Eol = 'crlf' | 'lf';

export interface WriteFileOptions {
  /** 目标行尾风格。不传则：已有文件按原文件探测，新文件用 defaultEol */
  eol?: Eol;
  /** 新文件（无原文件可探测）时的默认行尾，默认 crlf */
  defaultEol?: Eol;
  /** 是否保证文件末尾恰好一个换行（默认 false） */
  ensureFinalNewline?: boolean;
}

interface FileProbe {
  exists: boolean;
  eol: Eol;
  hasBom: boolean;
}

@Injectable()
export class RepoFileService {
  /** 拼接并校验路径，防止 ../ 越权 */
  private resolve(repo: Repository, relPath: string): string {
    const root = path.resolve(repo.localPath);
    const full = path.resolve(root, relPath ?? '');
    if (full !== root && !full.startsWith(root + path.sep)) {
      throw new HttpException('非法路径', HttpStatus.BAD_REQUEST);
    }
    return full;
  }

  /* ------------------------------------------------------------------ */
  /* EOL / BOM 工具                                                      */
  /* ------------------------------------------------------------------ */

  /** 把任意换行（\r\n | \r | \n）统一成目标风格 */
  private normalizeEol(text: string, eol: Eol): string {
    const lf = text.replace(/\r\n?/g, '\n'); // 先压成 LF
    return eol === 'crlf' ? lf.replace(/\n/g, '\r\n') : lf;
  }

  /** 探测文本的主流行尾（CRLF 与 LF 数量比较） */
  private detectEol(text: string): Eol {
    const crlf = (text.match(/\r\n/g) || []).length;
    // 去掉 CRLF 后剩下的 \n 才是纯 LF
    const lfOnly = text.split('\r\n').join('').split('\n').length - 1;
    return crlf > lfOnly ? 'crlf' : 'lf';
  }

  private hasBom(buf: Buffer): boolean {
    return buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  }

  /** 读文件头部，探测是否存在、行尾风格、是否带 BOM */
  private async probe(full: string): Promise<FileProbe> {
    try {
      const fh = await fs.open(full, 'r');
      try {
        const buf = Buffer.alloc(EOL_PROBE_BYTES);
        const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
        const head = buf.subarray(0, bytesRead);
        return {
          exists: true,
          eol: this.detectEol(head.toString('utf8')),
          hasBom: this.hasBom(head),
        };
      } finally {
        await fh.close();
      }
    } catch {
      return { exists: false, eol: 'crlf', hasBom: false };
    }
  }

  /** 原子写：先写临时文件再 rename，避免写一半崩溃留下半截文件 */
  private async atomicWrite(full: string, text: string): Promise<void> {
    const dir = path.dirname(full);
    const tmp = path.join(
      dir,
      `.${path.basename(full)}.${process.pid}.${Date.now()}.tmp`,
    );
    try {
      await fs.writeFile(tmp, text, 'utf8');
      await fs.rename(tmp, full);
    } catch (err) {
      await fs.unlink(tmp).catch(() => undefined);
      throw err;
    }
  }

  private assertSize(size: number, message = '文件过大，请在电脑端编辑') {
    if (size > MAX_EDIT_BYTES) {
      throw new HttpException(
        { message, size },
        HttpStatus.PAYLOAD_TOO_LARGE,
      );
    }
  }

  /* ------------------------------------------------------------------ */
  /* 文件读写                                                            */
  /* ------------------------------------------------------------------ */

  async readFile(repo: Repository, relPath: string) {
    const full = this.resolve(repo, relPath);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new HttpException('文件不存在', HttpStatus.NOT_FOUND);
    }
    this.assertSize(stat.size);

    const buf = await fs.readFile(full);
    if (buf.includes(0)) {
      // 含 NUL 字节，基本可判定为二进制，禁止当文本编辑
      throw new HttpException(
        '二进制文件不支持在线编辑',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }

    const content = buf.toString('utf8');
    return {
      path: relPath,
      content,
      size: stat.size,
      eol: this.detectEol(content), // 'crlf' | 'lf'
      hasBom: this.hasBom(buf),
    };
  }

  async writeFile(
    repo: Repository,
    relPath: string,
    content: string,
    opts: WriteFileOptions = {},
  ) {
    if (typeof content !== 'string') {
      throw new HttpException('content 必须是字符串', HttpStatus.BAD_REQUEST);
    }
    // 原始内容大小先挡一刀，避免超长处理
    this.assertSize(Buffer.byteLength(content, 'utf8'), '内容过大，请在电脑端编辑');

    const full = this.resolve(repo, relPath);

    const dir = path.dirname(full);
    const dirStat = await fs.stat(dir).catch(() => null);
    if (!dirStat || !dirStat.isDirectory()) {
      throw new HttpException('目标目录不存在', HttpStatus.BAD_REQUEST);
    }

    // 1) 决定目标 EOL：显式传 > 探测原文件 > 新文件默认
    const probe = await this.probe(full);
    const eol: Eol =
      opts.eol ?? (probe.exists ? probe.eol : (opts.defaultEol ?? 'crlf'));

    // 2) 归一化行尾
    let text = this.normalizeEol(content, eol);

    // 3) 可选：保证文件末尾恰好一个换行
    if (opts.ensureFinalNewline && text.length > 0) {
      const nl = eol === 'crlf' ? '\r\n' : '\n';
      text = text.replace(/(\r\n|\n)+$/, '') + nl;
    }

    // 4) BOM 保持：原文件有 BOM 就写回 BOM，新文件默认不带
    const contentHasBom = text.charCodeAt(0) === 0xfeff;
    if (probe.hasBom && !contentHasBom) {
      text = '\uFEFF' + text;
    } else if (!probe.hasBom && contentHasBom) {
      text = text.slice(1);
    }

    // 5) 归一化后大小再校验一次（CRLF 会比 LF 略大）
    const size = Buffer.byteLength(text, 'utf8');
    this.assertSize(size, '内容过大，请在电脑端编辑');

    // 6) 原子写入
    await this.atomicWrite(full, text);

    return {
      path: relPath,
      written: true,
      eol,
      size,
      hasBom: probe.hasBom,
    };
  }

  /* ------------------------------------------------------------------ */
  /* 目录与删除                                                          */
  /* ------------------------------------------------------------------ */

  /** 文件树，手机端展示用 */
  async tree(repo: Repository, relPath = '') {
    const root = path.resolve(repo.localPath);
    const dir = this.resolve(repo, relPath);
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => !IGNORED.has(e.name))
      .map((e) => {
        const full = path.join(dir, e.name);
        return {
          name: e.name,
          path: path.relative(root, full).split(path.sep).join('/'),
          type: e.isDirectory() ? 'dir' : 'file',
        };
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }

  async remove(repo: Repository, relPath: string) {
    if (!relPath) {
      throw new HttpException('不能删除根目录', HttpStatus.BAD_REQUEST);
    }
    const full = this.resolve(repo, relPath);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat) {
      throw new HttpException('文件不存在', HttpStatus.NOT_FOUND);
    }
    if (stat.isDirectory()) {
      throw new HttpException('请使用删除目录接口', HttpStatus.BAD_REQUEST);
    }
    await fs.unlink(full);
    return { path: relPath, removed: true };
  }

  async removeDir(repo: Repository, relPath: string) {
    if (!relPath) {
      throw new HttpException('不能删除根目录', HttpStatus.BAD_REQUEST);
    }
    const full = this.resolve(repo, relPath);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat) {
      throw new HttpException('目录不存在', HttpStatus.NOT_FOUND);
    }
    if (!stat.isDirectory()) {
      throw new HttpException('不是目录', HttpStatus.BAD_REQUEST);
    }
    // 目录非空拒绝删除
    const entries = await fs.readdir(full);
    if (entries.length > 0) {
      throw new HttpException(
        {
          message: '目录不为空，无法删除',
          count: entries.length,
          entries: entries.slice(0, 20),
        },
        HttpStatus.CONFLICT,
      );
    }
    await fs.rmdir(full);
    return { path: relPath, removed: true };
  }

  async mkdir(repo: Repository, relPath: string) {
    if (!relPath) {
      throw new HttpException('目录名不能为空', HttpStatus.BAD_REQUEST);
    }
    const full = this.resolve(repo, relPath);
    const exists = await fs.stat(full).catch(() => null);
    if (exists) {
      throw new HttpException('路径已存在', HttpStatus.CONFLICT);
    }
    // 父目录必须存在，不递归创建
    await fs.mkdir(full);
    return { path: relPath, created: true };
  }
}