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
    return simpleGit(repo.localPath, {
      config: ['core.editor=true'],
    });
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
      return {
        branch: status.current,
        tracking: status.tracking,
        clean: status.isClean(),
        ahead: status.ahead,
        behind: status.behind,
        files: status.files,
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
}
