import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';
import { Mutex } from 'async-mutex';
import { Repository } from 'src/schemas/capital/repository.schema';
import { RepositoryService } from './repository.service';
import * as path from 'path';
import * as fs from 'fs/promises';

@Injectable()
export class GitService {
  private readonly logger = new Logger(GitService.name);
  private readonly mutexes = new Map<string, Mutex>();

  constructor(private readonly repoService: RepositoryService) {}

  private git(repo: Repository): SimpleGit {
    return simpleGit(repo.localPath);
  }

  private getMutex(id: string): Mutex {
    if (!this.mutexes.has(id)) this.mutexes.set(id, new Mutex());
    return this.mutexes.get(id)!;
  }

  private async run<T>(repo: Repository, fn: (git: SimpleGit) => Promise<T>): Promise<T> {
    const key = repo._id.toString();
    return this.getMutex(key).runExclusive(async () => {
      try {
        return await fn(this.git(repo));
      } catch (e: any) {
        this.logger.error(`[repo:${key}] ${e?.message ?? e}`);
        throw new HttpException(
          {
            message: 'Git 操作失败',
            detail: String(e?.message ?? e).slice(0, 2000),
          },
          HttpStatus.BAD_REQUEST,
        );
      }
    });
  }

  async pull(repo: Repository) {
    const result = await this.run(repo, async (git) => {
      const status = await git.status();
      if (!status.isClean()) {
        throw new HttpException(
          {
            message: '工作区有未提交的改动，请先提交或还原再拉取',
            changed: status.files,
          },
          HttpStatus.CONFLICT,
        );
      }
      return git.pull('origin', repo.branch, ['--rebase']);
    });

    await this.repoService.touch(repo._id.toString());

    const changes = result.summary?.changes ?? 0;
    return {
      branch: repo.branch,
      changes,
      insertions: result.summary?.insertions ?? 0,
      deletions: result.summary?.deletions ?? 0,
      latest: changes === 0 ? '已是最新' : '拉取完成',
    };
  }

  async commitAndPush(repo: Repository, message: string, files: string[] = ['.']) {
    const result = await this.run(repo, async (git) => {
      await git.add(files);

      const status = await git.status();
      if (status.staged.length === 0) {
        return {
          committed: false as const,
          message: '没有变更需要提交',
          files: [] as string[],
        };
      }

      const commit = await git.commit(message);
      const push = await git.push('origin', repo.branch);

      return {
        committed: true as const,
        hash: commit.commit,
        branch: commit.branch,
        changedFiles: status.staged,
        pushed: push.pushed.length > 0, // 只用 pushed，不用 rejected
      };
    });

    if (result.committed) {
      await this.repoService.touch(repo._id.toString());
    }
    return result;
  }

  async addTag(repo: Repository, tag: string, message?: string) {
    return this.run(repo, async (git) => {
      if (message) {
        await git.addAnnotatedTag(tag, message);
      } else {
        await git.addTag(tag);
      }
      return { tag, annotated: !!message };
    });
  }

  async pushTag(repo: Repository, tag: string) {
    return this.run(repo, async (git) => {
      await git.push('origin', tag);
      return { tag, pushed: true };
    });
  }

  async pushAllTags(repo: Repository) {
    return this.run(repo, async (git) => {
      await git.pushTags('origin');
      return { pushed: true };
    });
  }

  async listTags(repo: Repository) {
    return this.run(repo, async (git) => {
      const result = await git.tags();
      return result.all;
    });
  }

  async status(repo: Repository) {
    return this.run(repo, async (git) => {
      const [status, log, branches] = await Promise.all([git.status(), git.log({ maxCount: 10 }), git.branch(['-a'])]);

      // 整理变更文件，带类型和中文标签
      const files = status.files.map((f) => {
        const wd = f.working_dir;
        const idx = f.index;
        const code = wd !== ' ' ? wd : idx;

        let type: 'added' | 'modified' | 'deleted' | 'renamed' | 'untracked' = 'modified';
        let label = '修改';

        if (wd === '?' && idx === '?') {
          type = 'untracked';
          label = '新增(未追踪)';
        } else if (wd === 'D' || idx === 'D') {
          type = 'deleted';
          label = '删除';
        } else if (wd === 'A' || idx === 'A') {
          type = 'added';
          label = '新增';
        } else if (wd === 'R' || idx === 'R') {
          type = 'renamed';
          label = '重命名';
        } else if (wd === 'M' || idx === 'M') {
          type = 'modified';
          label = '修改';
        }

        return { path: f.path, type, label, code };
      });

      return {
        branch: status.current,
        clean: status.isClean(),
        ahead: status.ahead,
        behind: status.behind,
        changeCount: files.length,
        files,
        recentCommits: log.all.map((c) => ({
          hash: c.hash,
          message: c.message,
          author: c.author_name,
          date: c.date,
        })),
        branches: branches.all,
      };
    });
  }

  async abortRebase(repo: Repository) {
    return this.run(repo, async (git) => {
      await git.rebase(['--abort']);
      return { aborted: true };
    });
  }

  /** 分支列表：当前分支 + 本地分支 + 远程分支 + 标签 */
  async listBranches(repo: Repository) {
    return this.run(repo, async (git) => {
      const [local, remote, allTags] = await Promise.all([git.branchLocal(), git.branch(['-r']), git.tags()]);

      // 当前 HEAD 指向的 tag（可能为空/多个）
      let tagsAtHead: string[] = [];
      try {
        const out = await git.tag(['--points-at', 'HEAD']);
        tagsAtHead = String(out || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      } catch {
        tagsAtHead = [];
      }

      return {
        current: local.current,
        currentTag: tagsAtHead[0] || '',
        tagsAtHead,
        tags: allTags.all,
        local: local.all,
        remote: remote.all.filter((b) => !b.includes('->')),
      };
    });
  }

  /** 切换分支，工作区必须干净 */
  async checkout(repo: Repository, target: string) {
    const result = await this.run(repo, async (git) => {
      const status = await git.status();
      if (!status.isClean()) {
        throw new HttpException(
          {
            message: '工作区有未提交的改动，请先发布或还原再切换分支',
            changed: status.files,
          },
          HttpStatus.CONFLICT,
        );
      }

      const local = await git.branchLocal();
      let branchName = target;

      if (local.all.includes(target)) {
        // 本地分支直接切
        await git.checkout(target);
      } else {
        // 远程分支：origin/xxx → 本地 xxx
        const localName = target.replace(/^origin\//, '');
        if (local.all.includes(localName)) {
          // 本地已有同名分支，直接切
          await git.checkout(localName);
          branchName = localName;
        } else {
          // 新建本地追踪分支
          await git.checkoutBranch(localName, target);
          branchName = localName;
        }
      }

      return { branch: branchName };
    });

    return result;
  }

  /** 安全解析路径，防止 ../ 越权 */
  private safeResolve(repo: Repository, relPath: string): string {
    const root = path.resolve(repo.localPath);
    const full = path.resolve(root, relPath);
    if (full !== root && !full.startsWith(root + path.sep)) {
      throw new HttpException('非法路径', HttpStatus.BAD_REQUEST);
    }
    return full;
  }

  /** 还原单个文件：已追踪的用 checkout，未追踪的直接删除 */
  async discardFile(repo: Repository, filePath: string) {
    return this.run(repo, async (git) => {
      const status = await git.status();
      const file = status.files.find((f) => f.path === filePath);
      if (!file) {
        throw new HttpException('文件不在变更列表中', HttpStatus.NOT_FOUND);
      }

      const isUntracked = file.working_dir === '?' && file.index === '?';
      if (isUntracked) {
        // 未追踪的新文件：直接删除
        await fs.rm(this.safeResolve(repo, filePath), {
          force: true,
          recursive: true,
        });
      } else {
        // 已追踪：修改/删除都还原到 HEAD 状态
        await git.checkout(['--', filePath]);
      }

      return { path: filePath, discarded: true };
    });
  }

  /** 全部还原：清空工作区所有改动 */
  async discardAll(repo: Repository) {
    return this.run(repo, async (git) => {
      const status = await git.status();
      const total = status.files.length;
      if (total === 0) {
        return { count: 0, discarded: false };
      }

      // 1. 删除未追踪文件/目录
      for (const f of status.files) {
        if (f.working_dir === '?' && f.index === '?') {
          await fs.rm(this.safeResolve(repo, f.path), { force: true, recursive: true }).catch(() => {
            /* 忽略单文件删除失败，不阻塞其他还原 */
          });
        }
      }

      // 2. 已追踪的修改/删除还原到 HEAD
      await git.checkout(['--', '.']);

      return { count: total, discarded: true };
    });
  }
}
