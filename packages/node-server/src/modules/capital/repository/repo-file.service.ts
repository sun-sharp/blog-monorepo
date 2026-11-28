import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs/promises';
import { Repository } from 'src/schemas/capital/repository.schema';

const IGNORED = new Set(['.git', 'node_modules', 'dist', '.next']);
const MAX_EDIT_BYTES = 1024 * 1024; // 1MB，超过不给手机端编辑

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

  async readFile(repo: Repository, relPath: string) {
    const full = this.resolve(repo, relPath);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new HttpException('文件不存在', HttpStatus.NOT_FOUND);
    }
    if (stat.size > MAX_EDIT_BYTES) {
      throw new HttpException({ message: '文件过大，请在电脑端编辑', size: stat.size }, HttpStatus.PAYLOAD_TOO_LARGE);
    }
    const content = await fs.readFile(full, 'utf8');
    return { path: relPath, content, size: stat.size };
  }

  async writeFile(repo: Repository, relPath: string, content: string) {
    const full = this.resolve(repo, relPath);
    const dir = path.dirname(full);
    const exists = await fs.stat(dir).catch(() => null);
    if (!exists || !exists.isDirectory()) {
      throw new HttpException('目标目录不存在', HttpStatus.BAD_REQUEST);
    }
    await fs.writeFile(full, content, 'utf8');
    return { path: relPath, written: true };
  }

  /** 文件树，手机端展示用 */
  async tree(repo: Repository, relPath = '') {
    const dir = this.resolve(repo, relPath);
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => !IGNORED.has(e.name))
      .map((e) => {
        const full = path.join(dir, e.name);
        return {
          name: e.name,
          path: path.relative(repo.localPath, full).split(path.sep).join('/'),
          type: e.isDirectory() ? 'dir' : 'file',
        };
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }
}
