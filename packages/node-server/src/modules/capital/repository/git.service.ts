import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { simpleGit, SimpleGit } from 'simple-git';
import { Mutex } from 'async-mutex';
import { Repository } from 'src/schemas/capital/repository.schema';
import { RepositoryService } from './repository.service';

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

  /** 分支列表：当前分支 + 本地分支 + 远程分支 */
  async listBranches(repo: Repository) {
    return this.run(repo, async (git) => {
      const [local, remote] = await Promise.all([git.branchLocal(), git.branch(['-r'])]);
      return {
        current: local.current,
        local: local.all,
        // 过滤掉 origin/HEAD -> origin/main 这类符号引用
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
}
