import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import * as fs from 'fs/promises';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { Repository } from 'src/schemas/capital/repository.schema';

// 路径常量（按你服务器实际路径配置，建议后续挪到环境变量）
const BLOG_MONOREPO_PATH = '/www/wwwroot/project/blog-monorepo';
const NEST_API_PATH = '/www/wwwroot/nestApi';
const ADMIN_WEB_TARGET = '/www/wwwroot/yangruirui/manage';
const WEBSITE_TARGET = '/www/wwwroot/yangruirui/home';

// 各类型命令超时（毫秒）
const CLEAN_TIMEOUT = 2 * 60 * 1000; // 清空目录 2 分钟
const BUILD_TIMEOUT = 20 * 60 * 1000; // npm run build 20 分钟
const COPY_TIMEOUT = 5 * 60 * 1000; // 复制目录 5 分钟
const DEPLOY_TIMEOUT = 3 * 60 * 1000; // pm2 部署 3 分钟

type TaskStatus = 'pending' | 'running' | 'success' | 'failed';

export interface BuildTask {
  id: string;
  type: string;
  repoId: string;
  status: TaskStatus;
  logs: string[];
  currentStep: string;
  currentStepIndex: number;
  totalSteps: number;
  startedAt: number;
  finishedAt?: number;
  error?: string;
}

@Injectable()
export class BuildService {
  private readonly logger = new Logger(BuildService.name);
  private readonly tasks = new Map<string, BuildTask>();

  /** 只允许操作 blog-monorepo 这一个仓库 */
  private ensureBlogRepo(repo: Repository) {
    if (repo.localPath !== BLOG_MONOREPO_PATH) {
      throw new HttpException(`当前仅支持打包 ${BLOG_MONOREPO_PATH}，仓库路径为 ${repo.localPath}`, HttpStatus.FORBIDDEN);
    }
  }

  private createTask(repo: Repository, type: string, totalSteps: number): BuildTask {
    const task: BuildTask = {
      id: randomUUID(),
      type,
      repoId: repo._id.toString(),
      status: 'pending',
      logs: [],
      currentStep: '准备中',
      currentStepIndex: 0,
      totalSteps,
      startedAt: Date.now(),
    };
    this.tasks.set(task.id, task);
    this.cleanupOldTasks();
    return task;
  }

  private cleanupOldTasks() {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    for (const [id, t] of this.tasks) {
      if (t.startedAt < oneHourAgo && t.status !== 'running') {
        this.tasks.delete(id);
      }
    }
  }

  private appendLog(task: BuildTask, text: string) {
    task.logs.push(text);
    // 限制日志上限，避免内存爆掉
    if (task.logs.length > 500) {
      task.logs.splice(0, task.logs.length - 500);
    }
  }

  /**
   * 执行命令，流式写入日志 + 超时保护
   * 统一使用 shell: true，兼容 rm / cp / npm 等命令在 PM2 环境下的查找
   */
  private execCommand(task: BuildTask, command: string, args: string[], cwd: string, stepLabel: string, timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.appendLog(task, `$ ${command} ${args.join(' ')}   (cwd: ${cwd})`);

      // PM2 环境下 PATH 可能不完整，显式补上常见目录
      const basePath = process.env.PATH || '';
      const fullPath = `${basePath}:/usr/local/bin:/usr/bin:/bin`.replace(/^:/, '').replace(/::+/g, ':');

      const child = spawn(command, args, {
        cwd,
        shell: true,
        env: {
          ...process.env,
          PATH: fullPath,
        },
      });

      let finished = false;
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        try {
          child.kill('SIGKILL');
        } catch {}
        reject(new Error(`${stepLabel} 超时（${Math.round(timeoutMs / 1000)}s），已强制终止`));
      }, timeoutMs);

      child.stdout?.on('data', (d) => this.appendLog(task, d.toString()));
      child.stderr?.on('data', (d) => this.appendLog(task, d.toString()));

      child.on('error', (err) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        reject(new Error(`启动命令失败: ${err.message}`));
      });

      child.on('close', (code) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        if (code === 0) {
          this.appendLog(task, `✓ ${stepLabel} 完成`);
          resolve();
        } else if (code === 127) {
          reject(new Error(`${stepLabel}: 命令未找到 (${command})`));
        } else if (code === null) {
          reject(new Error(`${stepLabel} 被强制终止（可能超时或进程被杀）`));
        } else {
          reject(new Error(`${stepLabel} 失败，退出码 ${code}`));
        }
      });
    });
  }

  /** 用 rm -rf 清空目录并重建 */
  private async cleanDir(task: BuildTask, target: string) {
    this.appendLog(task, `清理目录: ${target}`);
    await this.execCommand(task, 'rm', ['-rf', target], path.dirname(target), `清理 ${target}`, CLEAN_TIMEOUT);
    await fs.mkdir(target, { recursive: true });
    this.appendLog(task, `✓ 已清空 ${target}`);
  }

  /** 用 cp -r 复制目录/文件到目标 */
  private async copyItem(task: BuildTask, src: string, dest: string) {
    const stat = await fs.stat(src).catch(() => null);
    if (!stat) {
      throw new Error(`源不存在: ${src}`);
    }
    this.appendLog(task, `复制 ${src} -> ${dest}`);
    if (stat.isDirectory()) {
      await fs.mkdir(dest, { recursive: true });
      // cp -r src/. dest 表示复制 src 下的所有内容到 dest
      await this.execCommand(task, 'cp', ['-r', `${src}/.`, dest], path.dirname(src), `复制 ${path.basename(src)}`, COPY_TIMEOUT);
    } else {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.copyFile(src, dest);
    }
    this.appendLog(task, `✓ 已复制 ${path.basename(src)}`);
  }

  // ============ node-server 构建 ============
  startNodeServerBuild(repo: Repository): BuildTask {
    this.ensureBlogRepo(repo);
    const task = this.createTask(repo, 'node-server', 3);
    this.runNodeServerBuild(repo, task).catch((e) => {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      this.appendLog(task, `✗ 失败: ${e.message}`);
    });
    return task;
  }

  private async runNodeServerBuild(repo: Repository, task: BuildTask) {
    task.status = 'running';
    try {
      // 步骤1：清空 nestApi 的 src / package.json / tsconfig.build.tsbuildinfo
      task.currentStep = '清空 nestApi 旧产物';
      task.currentStepIndex = 1;
      this.appendLog(task, '=== 步骤1: 清空 nestApi ===');

      await this.execCommand(
        task,
        'rm',
        ['-rf', path.join(NEST_API_PATH, 'src'), path.join(NEST_API_PATH, 'package.json'), path.join(NEST_API_PATH, 'tsconfig.build.tsbuildinfo')],
        NEST_API_PATH,
        '清理 nestApi',
        CLEAN_TIMEOUT,
      );
      this.appendLog(task, '✓ nestApi 清理完成');

      // 步骤2：npm run build
      task.currentStep = '打包 node-server';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: npm run build ===');
      const nodeServerDir = path.join(repo.localPath, 'packages/node-server');
      await this.execCommand(task, 'npm', ['run', 'build'], nodeServerDir, 'npm build', BUILD_TIMEOUT);

      // 步骤3：复制 dist 产物到 nestApi
      task.currentStep = '复制 dist 到 nestApi';
      task.currentStepIndex = 3;
      this.appendLog(task, '=== 步骤3: 复制产物 ===');
      const distDir = path.join(nodeServerDir, 'dist');

      // dist/src -> nestApi/src
      await this.execCommand(
        task,
        'cp',
        ['-r', `${path.join(distDir, 'src')}/.`, path.join(NEST_API_PATH, 'src')],
        NEST_API_PATH,
        '复制 dist/src',
        COPY_TIMEOUT,
      );
      this.appendLog(task, '✓ src');

      // dist/package.json -> nestApi/package.json
      await fs.copyFile(path.join(distDir, 'package.json'), path.join(NEST_API_PATH, 'package.json'));
      this.appendLog(task, '✓ package.json');

      // dist/tsconfig.build.tsbuildinfo -> nestApi/tsconfig.build.tsbuildinfo（可选）
      try {
        await fs.copyFile(path.join(distDir, 'tsconfig.build.tsbuildinfo'), path.join(NEST_API_PATH, 'tsconfig.build.tsbuildinfo'));
        this.appendLog(task, '✓ tsconfig.build.tsbuildinfo');
      } catch {
        this.appendLog(task, '⚠ tsconfig.build.tsbuildinfo 不存在，跳过');
      }

      task.currentStep = '构建完成，等待部署';
      task.status = 'success';
      task.finishedAt = Date.now();
      this.appendLog(task, '🎉 Node Server 构建完成，请选择开发/生产环境进行更新');
    } catch (e: any) {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      throw e;
    }
  }

  // ============ node-server 部署 ============
  startNodeServerDeploy(repo: Repository, env: 'dev' | 'prod'): BuildTask {
    this.ensureBlogRepo(repo);
    const task = this.createTask(repo, `node-server-deploy-${env}`, 1);
    this.runNodeServerDeploy(task, env).catch((e) => {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      this.appendLog(task, `✗ 失败: ${e.message}`);
    });
    return task;
  }

  private async runNodeServerDeploy(task: BuildTask, env: 'dev' | 'prod') {
    task.status = 'running';
    try {
      const script = env === 'dev' ? 'update_pm2:nest_dev' : 'update_pm2:nest';
      task.currentStep = `执行 ${script}`;
      task.currentStepIndex = 1;
      this.appendLog(task, `=== 执行 npm run ${script} ===`);
      await this.execCommand(task, 'npm', ['run', script], NEST_API_PATH, `npm ${script}`, DEPLOY_TIMEOUT);
      task.status = 'success';
      task.finishedAt = Date.now();
      this.appendLog(task, `🎉 ${env === 'dev' ? '开发' : '生产'}环境更新完成`);
    } catch (e: any) {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      throw e;
    }
  }

  // ============ admin-web ============
  startAdminWebBuild(repo: Repository): BuildTask {
    this.ensureBlogRepo(repo);
    const task = this.createTask(repo, 'admin-web', 2);
    this.runAdminWebBuild(repo, task).catch((e) => {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      this.appendLog(task, `✗ 失败: ${e.message}`);
    });
    return task;
  }

  private async runAdminWebBuild(repo: Repository, task: BuildTask) {
    task.status = 'running';
    try {
      task.currentStep = '清空目标目录';
      task.currentStepIndex = 1;
      this.appendLog(task, '=== 步骤1: 清空 manage ===');
      await this.cleanDir(task, ADMIN_WEB_TARGET);

      task.currentStep = '复制 manage 产物';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: 复制 manage ===');
      const src = path.join(repo.localPath, 'packages/admin-web/manage');
      await this.copyItem(task, src, ADMIN_WEB_TARGET);

      task.status = 'success';
      task.finishedAt = Date.now();
      task.currentStep = '完成';
      this.appendLog(task, '🎉 Admin Web 部署完成');
    } catch (e: any) {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      throw e;
    }
  }

  // ============ website ============
  startWebsiteBuild(repo: Repository): BuildTask {
    this.ensureBlogRepo(repo);
    const task = this.createTask(repo, 'website', 2);
    this.runWebsiteBuild(repo, task).catch((e) => {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      this.appendLog(task, `✗ 失败: ${e.message}`);
    });
    return task;
  }

  private async runWebsiteBuild(repo: Repository, task: BuildTask) {
    task.status = 'running';
    try {
      task.currentStep = '清空目标目录';
      task.currentStepIndex = 1;
      this.appendLog(task, '=== 步骤1: 清空 home ===');
      await this.cleanDir(task, WEBSITE_TARGET);

      task.currentStep = '复制 home 产物';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: 复制 home ===');
      const src = path.join(repo.localPath, 'packages/website/home');
      await this.copyItem(task, src, WEBSITE_TARGET);

      task.status = 'success';
      task.finishedAt = Date.now();
      task.currentStep = '完成';
      this.appendLog(task, '🎉 Website 部署完成');
    } catch (e: any) {
      task.status = 'failed';
      task.error = e.message;
      task.finishedAt = Date.now();
      throw e;
    }
  }

  getTask(taskId: string): BuildTask | null {
    return this.tasks.get(taskId) || null;
  }
}
