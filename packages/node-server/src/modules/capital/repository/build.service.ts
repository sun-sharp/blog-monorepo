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

  /** 执行命令，stdout/stderr 流式写入日志 */
  private execCommand(task: BuildTask, command: string, args: string[], cwd: string, stepLabel: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.appendLog(task, `$ ${command} ${args.join(' ')}   (cwd: ${cwd})`);

      const child = spawn(command, args, {
        cwd,
        shell: process.platform === 'win32',
        env: { ...process.env },
      });

      child.stdout.on('data', (d) => this.appendLog(task, d.toString()));
      child.stderr.on('data', (d) => this.appendLog(task, d.toString()));

      child.on('error', (err) => {
        reject(new Error(`启动命令失败: ${err.message}`));
      });

      child.on('close', (code) => {
        if (code === 0) {
          this.appendLog(task, `✓ ${stepLabel} 完成`);
          resolve();
        } else {
          reject(new Error(`${stepLabel} 失败，退出码 ${code}`));
        }
      });
    });
  }

  /** 清空目录并重建 */
  private async cleanDir(target: string, task: BuildTask) {
    this.appendLog(task, `清理目录: ${target}`);
    await fs.rm(target, { recursive: true, force: true });
    await fs.mkdir(target, { recursive: true });
    this.appendLog(task, `✓ 已清空 ${target}`);
  }

  /** 复制文件/目录 */
  private async copyItem(src: string, dest: string, task: BuildTask) {
    const stat = await fs.stat(src).catch(() => null);
    if (!stat) {
      throw new Error(`源不存在: ${src}`);
    }
    this.appendLog(task, `复制 ${src} -> ${dest}`);
    if (stat.isDirectory()) {
      await fs.cp(src, dest, { recursive: true });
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
      await fs.rm(path.join(NEST_API_PATH, 'src'), { recursive: true, force: true });
      await fs.rm(path.join(NEST_API_PATH, 'package.json'), { force: true });
      await fs.rm(path.join(NEST_API_PATH, 'tsconfig.build.tsbuildinfo'), { force: true });
      this.appendLog(task, '✓ nestApi 清理完成');

      // 步骤2：npm run build
      task.currentStep = '打包 node-server';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: npm run build ===');
      const nodeServerDir = path.join(repo.localPath, 'packages/node-server');
      await this.execCommand(task, 'npm', ['run', 'build'], nodeServerDir, 'npm build');

      // 步骤3：复制 dist 产物到 nestApi
      task.currentStep = '复制 dist 到 nestApi';
      task.currentStepIndex = 3;
      this.appendLog(task, '=== 步骤3: 复制产物 ===');
      const distDir = path.join(nodeServerDir, 'dist');
      await fs.cp(path.join(distDir, 'src'), path.join(NEST_API_PATH, 'src'), {
        recursive: true,
      });
      this.appendLog(task, '✓ src');
      await fs.copyFile(path.join(distDir, 'package.json'), path.join(NEST_API_PATH, 'package.json'));
      this.appendLog(task, '✓ package.json');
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
      await this.execCommand(task, 'npm', ['run', script], NEST_API_PATH, `npm ${script}`);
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
      await this.cleanDir(ADMIN_WEB_TARGET, task);

      task.currentStep = '复制 manage 产物';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: 复制 manage ===');
      const src = path.join(repo.localPath, 'packages/admin-web/manage');
      await this.copyItem(src, ADMIN_WEB_TARGET, task);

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
      await this.cleanDir(WEBSITE_TARGET, task);

      task.currentStep = '复制 home 产物';
      task.currentStepIndex = 2;
      this.appendLog(task, '=== 步骤2: 复制 home ===');
      const src = path.join(repo.localPath, 'packages/website/home');
      await this.copyItem(src, WEBSITE_TARGET, task);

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
