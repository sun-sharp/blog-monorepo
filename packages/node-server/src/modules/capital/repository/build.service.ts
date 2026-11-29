import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { Repository } from 'src/schemas/capital/repository.schema';

const BLOG_MONOREPO_PATH = '/www/wwwroot/project/blog-monorepo';
const NEST_API_PATH = '/www/wwwroot/nestApi';
const ADMIN_WEB_TARGET = '/www/wwwroot/yangruirui/manage';
const WEBSITE_TARGET = '/www/wwwroot/yangruirui/home';

// ---- 新增：admin-mobile ----
const ADMIN_MOBILE_DIR = '/www/wwwroot/project/blog-monorepo/packages/admin-mobile';
const ADMIN_MOBILE_H5_SRC = '/www/wwwroot/project/blog-monorepo/packages/admin-mobile/unpackage/dist/build/web';
const ADMIN_MOBILE_H5_TARGET = '/www/wwwroot/yangruirui/h5';
const HBUILDERX_CLI = '/www/wwwroot/hx-cli/HBuilderX/cli';

const BUILD_TMP = '/www/wwwroot/project/blog-monorepo/.build_tmp';
const QUEUE_DIR = `${BUILD_TMP}/queue`;
const TRASH_DIR = `${BUILD_TMP}/trash`;

const QUICK_TIMEOUT = 10 * 1000;
const CLEAN_TIMEOUT = 60 * 1000;
const INSTALL_TIMEOUT = 25 * 60 * 1000;
const BUILD_TIMEOUT = 20 * 60 * 1000;
const COPY_TIMEOUT = 10 * 60 * 1000;
const DEPLOY_TIMEOUT = 5 * 60 * 1000;
const MOBILE_BUILD_TIMEOUT = 15 * 60 * 1000; // admin-mobile 预留 15 分钟

const TRASH_KEEP_COUNT = 2;
const SAFE_PATH = '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';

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

  private runningTask: BuildTask | null = null;
  private runningType: string | null = null;
  private runningPromise: Promise<BuildTask> | null = null;

  constructor() {
    try {
      fsSync.mkdirSync(QUEUE_DIR, { recursive: true });
    } catch {}
    try {
      fsSync.mkdirSync(TRASH_DIR, { recursive: true });
    } catch {}
  }

  // ============ 公共工具 ============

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
      if (t.startedAt < oneHourAgo && t.status !== 'running') this.tasks.delete(id);
    }
  }

  private appendLog(task: BuildTask, text: string) {
    if (!text) return;
    task.logs.push(text);
    if (task.logs.length > 500) task.logs.splice(0, task.logs.length - 500);
  }

  private escapeSh(s: string): string {
    return `'${String(s).replace(/'/g, "'\\''")}'`;
  }

  // ============ 执行队列协调 ============

  private getSharedPromise(type: string): Promise<BuildTask> | null {
    if (this.runningPromise && this.runningType === type) {
      return this.runningPromise;
    }
    return null;
  }

  private async acquireLock(type: string): Promise<void> {
    while (this.runningPromise) {
      if (this.runningType === type) return;
      await this.runningPromise; // 不再 reject
    }
  }

  private runAsShared(type: string, task: BuildTask, runner: () => Promise<void>): Promise<BuildTask> {
    this.runningTask = task;
    this.runningType = type;

    this.runningPromise = (async () => {
      task.status = 'running';
      try {
        await runner();
        task.status = 'success';
        task.finishedAt = Date.now();
        this.appendLog(task, '🎉 全部完成');
      } catch (e: any) {
        task.status = 'failed';
        task.error = e?.message || String(e);
        task.finishedAt = Date.now();
        this.appendLog(task, `✗ 失败: ${task.error}`);
        // 不 throw，正常返回 task
      } finally {
        this.runningTask = null;
        this.runningType = null;
        this.runningPromise = null;
      }
      return task;
    })();

    return this.runningPromise;
  }

  // ============ 短命令同步执行 ============

  private execCommandSync(
    task: BuildTask,
    command: string,
    args: string[],
    cwd: string,
    stepLabel: string,
    timeoutMs: number,
    allowFail = false,
  ): { code: number; stdout: string; stderr: string } {
    const displayCmd = `${command} ${args.join(' ')}`;
    this.appendLog(task, `$ ${displayCmd}   (cwd: ${cwd})`);

    const result = spawnSync(command, args, {
      cwd,
      timeout: timeoutMs,
      killSignal: 'SIGKILL',
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
      env: {
        ...process.env,
        PATH: SAFE_PATH,
        HOME: process.env.HOME || '/root',
        LANG: 'en_US.UTF-8',
      },
    });

    if (result.stdout) this.appendLog(task, result.stdout.trimEnd());
    if (result.stderr) this.appendLog(task, result.stderr.trimEnd());
    this.appendLog(task, `[sync] status=${result.status} signal=${result.signal}`);

    if (result.error) {
      if (allowFail) {
        return { code: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
      }
      throw new Error(`${stepLabel} 失败: ${result.error.message}`);
    }

    if (result.status !== 0) {
      if (allowFail) {
        return { code: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
      }
      throw new Error(`${stepLabel} 失败 (code=${result.status}): ${(result.stderr || '').slice(-500)}`);
    }

    this.appendLog(task, `✓ ${stepLabel} 完成`);
    return { code: 0, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
  }

  // ============ 长命令：写队列 + 轮询 ============

  private execCommandBg(task: BuildTask, command: string, args: string[], cwd: string, stepLabel: string, timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const id = `${task.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const scriptFile = path.join(QUEUE_DIR, `${id}.sh`);
      const logFile = path.join(BUILD_TMP, `${id}.log`);
      const exitFile = path.join(BUILD_TMP, `${id}.exit`);

      this.appendLog(task, `$ ${command} ${args.join(' ')}   (cwd: ${cwd}, queue)`);

      const escapedArgs = args.map((a) => this.escapeSh(a)).join(' ');
      const scriptContent = `#!/bin/bash
export PATH=${SAFE_PATH}
export HOME=/root
export LANG=en_US.UTF-8
echo "[inner] start $(date)" > ${this.escapeSh(logFile)}
cd ${this.escapeSh(cwd)} || { echo "[inner] cd failed" >> ${this.escapeSh(logFile)}; echo 1 > ${this.escapeSh(exitFile)}; exit 1; }
echo "[inner] cwd: $(pwd)" >> ${this.escapeSh(logFile)}
${command} ${escapedArgs} >> ${this.escapeSh(logFile)} 2>&1
R=$?
echo "[inner] done, code=$R" >> ${this.escapeSh(logFile)}
echo $R > ${this.escapeSh(exitFile)}
`;

      try {
        fsSync.mkdirSync(QUEUE_DIR, { recursive: true });
        fsSync.writeFileSync(scriptFile, scriptContent, { mode: 0o755 });
      } catch (e: any) {
        reject(new Error(`写队列脚本失败: ${e.message}`));
        return;
      }

      this.appendLog(task, `[queue] 已入队 ${path.basename(scriptFile)}，worker 5 秒内执行`);

      let lastSize = 0;
      let settled = false;
      const startTime = Date.now();

      const readNewLog = () => {
        try {
          const stat = fsSync.statSync(logFile);
          if (stat.size > lastSize) {
            const fd = fsSync.openSync(logFile, 'r');
            const buf = Buffer.alloc(stat.size - lastSize);
            fsSync.readSync(fd, buf, 0, buf.length, lastSize);
            fsSync.closeSync(fd);
            lastSize = stat.size;
            const text = buf.toString('utf8').trimEnd();
            if (text) this.appendLog(task, text);
          }
        } catch {}
      };

      const tick = () => {
        if (settled) return;
        readNewLog();

        try {
          const exitContent = fsSync.readFileSync(exitFile, 'utf8').trim();
          if (exitContent) {
            settled = true;
            readNewLog();
            const code = parseInt(exitContent, 10);
            this.appendLog(task, `[exit] code=${code}`);

            try {
              fsSync.unlinkSync(logFile);
            } catch {}
            try {
              fsSync.unlinkSync(exitFile);
            } catch {}

            if (code === 0) {
              this.appendLog(task, `✓ ${stepLabel} 完成`);
              resolve();
            } else {
              reject(new Error(`${stepLabel} 失败 (code=${code})`));
            }
            return;
          }
        } catch {}

        if (Date.now() - startTime > timeoutMs) {
          settled = true;
          reject(new Error(`${stepLabel} 超时（${Math.round(timeoutMs / 1000)}s）`));
          return;
        }

        setTimeout(tick, 2000);
      };

      setTimeout(tick, 2000);
    });
  }

  // ============ 文件操作 ============

  private pathExists(task: BuildTask, p: string): boolean {
    const r = this.execCommandSync(task, 'test', ['-e', p], '/', `检查 ${p}`, QUICK_TIMEOUT, true);
    return r.code === 0;
  }

  private isDirectory(task: BuildTask, p: string): boolean {
    const r = this.execCommandSync(task, 'test', ['-d', p], '/', `检查 ${p} 是否目录`, QUICK_TIMEOUT, true);
    return r.code === 0;
  }

  private ensureDir(task: BuildTask, p: string) {
    this.execCommandSync(task, 'mkdir', ['-p', p], '/', `创建 ${p}`, QUICK_TIMEOUT);
  }

  private removeDirSafely(task: BuildTask, target: string) {
    this.appendLog(task, `[removeDirSafely] 进入，target=${target}`);
    this.ensureDir(task, TRASH_DIR);

    if (!this.pathExists(task, target)) {
      this.appendLog(task, `- ${target} 不存在，跳过`);
      return;
    }

    const ts = Date.now();
    const rand = Math.random().toString(36).slice(2, 6);
    const trashPath = path.join(TRASH_DIR, `${path.basename(target)}_${ts}_${rand}`);

    this.appendLog(task, `移走 ${target} -> ${trashPath}`);
    this.execCommandSync(task, 'mv', [target, trashPath], path.dirname(target), `移走 ${path.basename(target)}`, CLEAN_TIMEOUT);
    this.appendLog(task, `✓ 已移走 ${path.basename(target)}`);

    this.backgroundCleanup(trashPath);
    this.cleanOldTrash();
  }

  private backgroundCleanup(p: string) {
    try {
      const child = spawn('rm', ['-rf', p], { detached: true, stdio: 'ignore', env: { ...process.env, PATH: SAFE_PATH } });
      child.unref();
    } catch (e: any) {
      this.logger.warn(`后台清理启动失败: ${p} - ${e.message}`);
    }
  }

  private cleanOldTrash() {
    fs.readdir(TRASH_DIR)
      .then((entries) => {
        const withTs = entries
          .map((name) => {
            const tsPart = name.split('_').find((p) => /^\d{13}$/.test(p));
            const ts = tsPart ? parseInt(tsPart, 10) : 0;
            return { name, ts };
          })
          .filter((x) => x.ts > 0)
          .sort((a, b) => b.ts - a.ts);

        for (const item of withTs.slice(TRASH_KEEP_COUNT)) {
          this.backgroundCleanup(path.join(TRASH_DIR, item.name));
        }
      })
      .catch(() => {});
  }

  private cleanDir(task: BuildTask, target: string) {
    this.appendLog(task, `清理目录: ${target}`);
    this.removeDirSafely(task, target);
    this.ensureDir(task, target);
    this.appendLog(task, `✓ 已清空 ${target}`);
  }

  private async copyItem(task: BuildTask, src: string, dest: string) {
    if (!this.pathExists(task, src)) {
      throw new Error(`源不存在: ${src}`);
    }
    const isDir = this.isDirectory(task, src);

    this.appendLog(task, `复制 ${src} -> ${dest}`);
    if (isDir) {
      this.ensureDir(task, dest);
      await this.execCommandBg(task, 'cp', ['-r', `${src}/.`, dest], path.dirname(src), `复制 ${path.basename(src)}`, COPY_TIMEOUT);
    } else {
      this.ensureDir(task, path.dirname(dest));
      this.execCommandSync(task, 'cp', [src, dest], '/', `复制 ${path.basename(src)}`, QUICK_TIMEOUT);
    }
    this.appendLog(task, `✓ 已复制 ${path.basename(src)}`);
  }

  private copyFileCmd(task: BuildTask, src: string, dest: string, label: string, optional = false) {
    if (!this.pathExists(task, src)) {
      if (optional) {
        this.appendLog(task, `⚠ ${label} 不存在，跳过`);
        return;
      }
      throw new Error(`${label} 不存在: ${src}`);
    }
    this.execCommandSync(task, 'cp', [src, dest], '/', label, QUICK_TIMEOUT);
    this.appendLog(task, `✓ ${label}`);
  }

  // ============ install + build 辅助 ============

  private async npmInstall(task: BuildTask, pkgDir: string, label: string) {
    if (!this.pathExists(task, path.join(pkgDir, 'package.json'))) {
      throw new Error(`${label} 缺少 package.json: ${pkgDir}`);
    }
    await this.execCommandBg(
      task,
      'npm',
      ['install', '--prefer-offline', '--no-audit', '--no-fund', '--no-progress', '--no-color', '--loglevel=error'],
      pkgDir,
      `${label} npm install`,
      INSTALL_TIMEOUT,
    );
  }

  private async npmRunBuild(task: BuildTask, pkgDir: string, label: string) {
    await this.execCommandBg(task, 'npm', ['run', 'build'], pkgDir, `${label} npm run build`, BUILD_TIMEOUT);
  }

  // ============ 对外入口 ============

  async startNodeServerBuild(repo: Repository): Promise<BuildTask> {
    this.ensureBlogRepo(repo);

    const shared = this.getSharedPromise('node-server');
    if (shared) return shared;

    await this.acquireLock('node-server');

    const task = this.createTask(repo, 'node-server', 4);
    return this.runAsShared('node-server', task, () => this.runNodeServerBuild(repo, task));
  }

  async startAdminWebBuild(repo: Repository): Promise<BuildTask> {
    this.ensureBlogRepo(repo);

    const shared = this.getSharedPromise('admin-web');
    if (shared) return shared;

    await this.acquireLock('admin-web');

    const task = this.createTask(repo, 'admin-web', 4);
    return this.runAsShared('admin-web', task, () => this.runAdminWebBuild(repo, task));
  }

  async startWebsiteBuild(repo: Repository): Promise<BuildTask> {
    this.ensureBlogRepo(repo);

    const shared = this.getSharedPromise('website');
    if (shared) return shared;

    await this.acquireLock('website');

    const task = this.createTask(repo, 'website', 4);
    return this.runAsShared('website', task, () => this.runWebsiteBuild(repo, task));
  }

  async startNodeServerDeploy(repo: Repository, env: 'dev' | 'prod'): Promise<BuildTask> {
    this.ensureBlogRepo(repo);
    const type = `node-server-deploy-${env}`;

    const shared = this.getSharedPromise(type);
    if (shared) return shared;

    await this.acquireLock(type);

    const task = this.createTask(repo, type, 1);
    return this.runAsShared(type, task, () => this.runNodeServerDeploy(task, env));
  }

  /** 新增：admin-mobile H5 打包 */
  async startAdminMobileBuild(repo: Repository): Promise<BuildTask> {
    this.ensureBlogRepo(repo);

    const type = 'admin-mobile';
    const shared = this.getSharedPromise(type);
    if (shared) return shared;

    await this.acquireLock(type);

    const task = this.createTask(repo, type, 4);
    return this.runAsShared(type, task, () => this.runAdminMobileBuild(repo, task));
  }

  // ============ 任务实现 ============

  /**
   * admin-mobile H5 打包：
   *   1. 调用 HBuilderX CLI 编译 H5
   *   2. 清理目标目录
   *   3. 复制产物到 /www/wwwroot/yangruirui/h5
   *   4. 完成
   */
  private async runAdminMobileBuild(repo: Repository, task: BuildTask) {
    // 步骤1: HBuilderX CLI 编译 H5
    task.currentStep = 'HBuilderX 编译 H5';
    task.currentStepIndex = 1;
    this.appendLog(task, '=== 步骤1: HBuilderX CLI 编译 H5 ===');

    if (!this.pathExists(task, HBUILDERX_CLI)) {
      throw new Error(`HBuilderX CLI 不存在: ${HBUILDERX_CLI}`);
    }
    if (!this.pathExists(task, ADMIN_MOBILE_DIR)) {
      throw new Error(`admin-mobile 项目目录不存在: ${ADMIN_MOBILE_DIR}`);
    }

    await this.execCommandBg(
      task,
      HBUILDERX_CLI,
      ['publish', '--platform', 'h5', '--project', ADMIN_MOBILE_DIR],
      '/',
      'HBuilderX publish h5',
      MOBILE_BUILD_TIMEOUT,
    );
    this.appendLog(task, '✓ HBuilderX 编译完成');

    // 步骤2: 校验产物目录
    task.currentStep = '校验 H5 产物';
    task.currentStepIndex = 2;
    this.appendLog(task, '=== 步骤2: 校验产物 ===');
    if (!this.pathExists(task, ADMIN_MOBILE_H5_SRC)) {
      throw new Error(`H5 产物目录不存在: ${ADMIN_MOBILE_H5_SRC}`);
    }
    this.appendLog(task, `✓ 产物目录: ${ADMIN_MOBILE_H5_SRC}`);

    // 步骤3: 清空目标目录
    task.currentStep = '清空 /www/wwwroot/yangruirui/h5';
    task.currentStepIndex = 3;
    this.appendLog(task, '=== 步骤3: 清空目标目录 ===');
    this.cleanDir(task, ADMIN_MOBILE_H5_TARGET);

    // 步骤4: 复制产物
    task.currentStep = '复制 H5 产物';
    task.currentStepIndex = 4;
    this.appendLog(task, '=== 步骤4: 复制产物 ===');
    await this.copyItem(task, ADMIN_MOBILE_H5_SRC, ADMIN_MOBILE_H5_TARGET);

    task.currentStep = 'admin-mobile H5 打包部署完成';
  }

  private async runNodeServerBuild(repo: Repository, task: BuildTask) {
    task.currentStep = '清空 nestApi 旧产物';
    task.currentStepIndex = 1;
    this.appendLog(task, '=== 步骤1: 清空 nestApi ===');
    this.removeDirSafely(task, path.join(NEST_API_PATH, 'src'));
    this.removeDirSafely(task, path.join(NEST_API_PATH, 'package.json'));
    this.removeDirSafely(task, path.join(NEST_API_PATH, 'tsconfig.build.tsbuildinfo'));
    this.appendLog(task, '✓ nestApi 清理完成');

    task.currentStep = 'npm install（node-server）';
    task.currentStepIndex = 2;
    this.appendLog(task, '=== 步骤2: npm install ===');
    const nodeServerDir = path.join(repo.localPath, 'packages/node-server');
    await this.npmInstall(task, nodeServerDir, 'node-server');

    task.currentStep = '打包 node-server';
    task.currentStepIndex = 3;
    this.appendLog(task, '=== 步骤3: npm run build ===');
    await this.npmRunBuild(task, nodeServerDir, 'node-server');

    task.currentStep = '复制 dist 到 nestApi';
    task.currentStepIndex = 4;
    this.appendLog(task, '=== 步骤4: 复制产物 ===');
    const distDir = path.join(nodeServerDir, 'dist');

    this.ensureDir(task, path.join(NEST_API_PATH, 'src'));
    await this.execCommandBg(
      task,
      'cp',
      ['-r', `${path.join(distDir, 'src')}/.`, path.join(NEST_API_PATH, 'src')],
      NEST_API_PATH,
      '复制 dist/src',
      COPY_TIMEOUT,
    );
    this.appendLog(task, '✓ src');

    this.copyFileCmd(task, path.join(distDir, 'package.json'), path.join(NEST_API_PATH, 'package.json'), 'package.json');
    this.copyFileCmd(
      task,
      path.join(distDir, 'tsconfig.build.tsbuildinfo'),
      path.join(NEST_API_PATH, 'tsconfig.build.tsbuildinfo'),
      'tsconfig.build.tsbuildinfo',
      true,
    );

    task.currentStep = '构建完成';
  }

  private async runNodeServerDeploy(task: BuildTask, env: 'dev' | 'prod') {
    const script = env === 'dev' ? 'update_pm2:nest_dev' : 'update_pm2:nest';
    task.currentStep = `执行 ${script}`;
    task.currentStepIndex = 1;
    this.appendLog(task, `=== 执行 npm run ${script} ===`);
    await this.execCommandBg(task, 'npm', ['run', script], NEST_API_PATH, `npm ${script}`, DEPLOY_TIMEOUT);
  }

  private async runAdminWebBuild(repo: Repository, task: BuildTask) {
    const adminWebDir = path.join(repo.localPath, 'packages/admin-web');

    task.currentStep = 'npm install（admin-web）';
    task.currentStepIndex = 1;
    this.appendLog(task, '=== 步骤1: npm install ===');
    await this.npmInstall(task, adminWebDir, 'admin-web');

    task.currentStep = '打包 admin-web';
    task.currentStepIndex = 2;
    this.appendLog(task, '=== 步骤2: npm run build ===');
    await this.npmRunBuild(task, adminWebDir, 'admin-web');

    task.currentStep = '清空目标目录';
    task.currentStepIndex = 3;
    this.appendLog(task, '=== 步骤3: 清空 manage ===');
    this.cleanDir(task, ADMIN_WEB_TARGET);

    task.currentStep = '复制 manage 产物';
    task.currentStepIndex = 4;
    this.appendLog(task, '=== 步骤4: 复制 manage ===');
    const src = path.join(adminWebDir, 'manage');
    await this.copyItem(task, src, ADMIN_WEB_TARGET);
  }

  private async runWebsiteBuild(repo: Repository, task: BuildTask) {
    const websiteDir = path.join(repo.localPath, 'packages/website');

    task.currentStep = 'npm install（website）';
    task.currentStepIndex = 1;
    this.appendLog(task, '=== 步骤1: npm install ===');
    await this.npmInstall(task, websiteDir, 'website');

    task.currentStep = '打包 website';
    task.currentStepIndex = 2;
    this.appendLog(task, '=== 步骤2: npm run build ===');
    await this.npmRunBuild(task, websiteDir, 'website');

    task.currentStep = '清空目标目录';
    task.currentStepIndex = 3;
    this.appendLog(task, '=== 步骤3: 清空 home ===');
    this.cleanDir(task, WEBSITE_TARGET);

    task.currentStep = '复制 home 产物';
    task.currentStepIndex = 4;
    this.appendLog(task, '=== 步骤4: 复制 home ===');
    const src = path.join(websiteDir, 'home');
    await this.copyItem(task, src, WEBSITE_TARGET);
  }

  // getTask
  getTask(taskId: string): BuildTask | null {
    return this.tasks.get(taskId) || null;
  }
}
