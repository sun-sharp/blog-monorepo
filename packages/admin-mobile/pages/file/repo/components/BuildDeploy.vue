<template>
  <view class="build-deploy-wrapper">
    <!-- 打包选择弹窗 -->
    <u-popup v-model="buildPanelVisible" mode="bottom" round="16" @close="buildPanelVisible = false">
      <view class="build-panel">
        <view class="build-title">选择打包目标</view>
        <view class="build-sub">仅 blog-monorepo 仓库支持</view>

        <view class="build-grid">
          <view class="build-card" :class="{ disabled: buildRunning }" @click="onSelectNodeServer">
            <u-icon name="server-fill" size="36" color="#2979ff" />
            <text class="card-title">Node Server</text>
            <text class="card-desc">打包 + 可选部署</text>
          </view>
          <view class="build-card" :class="{ disabled: buildRunning }" @click="onSelectSimpleBuild('admin-web')">
            <u-icon name="grid-fill" size="36" color="#19be6b" />
            <text class="card-title">Admin Web</text>
            <text class="card-desc">发布到 manage</text>
          </view>
          <view class="build-card" :class="{ disabled: buildRunning }" @click="onSelectSimpleBuild('website')">
            <u-icon name="home-fill" size="36" color="#ff9900" />
            <text class="card-title">Website</text>
            <text class="card-desc">发布到 home</text>
          </view>
          <view class="build-card" :class="{ disabled: buildRunning }" @click="onSelectDeployOnly">
            <u-icon name="rocket" size="36" color="#e54d42" />
            <text class="card-title">仅部署</text>
            <text class="card-desc">用已打包产物重启</text>
          </view>
          <view class="build-card" :class="{ disabled: buildRunning }" @click="onSelectAdminMobile">
            <u-icon name="phone-fill" size="36" color="#2979ff" />
            <text class="card-title">移动端 H5</text>
            <text class="card-desc">发布到 /h5</text>
          </view>
        </view>

        <view class="build-actions">
          <u-button text="关闭" @click="buildPanelVisible = false" />
        </view>
      </view>
    </u-popup>

    <!-- 环境选择弹窗 -->
    <u-popup v-model="envPickerVisible" mode="bottom" round="16" @close="envPickerVisible = false">
      <view class="env-panel">
        <view class="env-title">
          {{ envPickerMode === 'deploy-only' ? '选择部署环境' : '选择打包方式' }}
        </view>
        <view class="env-sub">
          {{ envPickerMode === 'deploy-only' ? '使用已打包产物直接重启对应环境' : 'Node Server 打包完成后将自动部署到所选环境' }}
        </view>

        <view class="env-options">
          <view class="env-option" @click="confirmEnv('dev')">
            <view class="env-icon dev">
              <u-icon name="code" size="28" color="#19be6b" />
            </view>
            <view class="env-info">
              <text class="env-name">开发环境</text>
              <text class="env-desc">npm run update_pm2:nest_dev</text>
            </view>
            <u-icon name="arrow-right" size="14" color="#c0c4cc" />
          </view>

          <view class="env-option" @click="confirmEnv('prod')">
            <view class="env-icon prod">
              <u-icon name="rocket" size="28" color="#e54d42" />
            </view>
            <view class="env-info">
              <text class="env-name">生产环境</text>
              <text class="env-desc">npm run update_pm2:nest</text>
            </view>
            <u-icon name="arrow-right" size="14" color="#c0c4cc" />
          </view>

          <view v-if="envPickerMode === 'build+deploy'" class="env-option" @click="confirmEnv(null)">
            <view class="env-icon build">
              <u-icon name="file-text" size="28" color="#2979ff" />
            </view>
            <view class="env-info">
              <text class="env-name">仅打包（不部署）</text>
              <text class="env-desc">之后可单独点部署</text>
            </view>
            <u-icon name="arrow-right" size="14" color="#c0c4cc" />
          </view>
        </view>

        <view class="env-actions">
          <u-button text="取消" @click="envPickerVisible = false" />
        </view>
      </view>
    </u-popup>

    <!-- 打包进度弹窗 -->
    <u-popup v-model="progressVisible" mode="bottom" round="16" @close="onProgressClose">
      <view class="progress-panel">
        <view class="progress-title">
          {{ taskTypeLabel }}{{ buildTask.status === 'success' ? ' · 完成' : buildTask.status === 'failed' ? ' · 失败' : ' · 进行中' }}
        </view>

        <view class="progress-status" :class="buildTask.status">
          <u-icon :name="statusIcon(buildTask.status)" :color="statusColor(buildTask.status)" size="18" />
          <text class="status-text">{{ buildTask.currentStep || '准备中' }}</text>
        </view>

        <view class="progress-tip">
          <text v-if="buildTask.status === 'running'">任务执行中，请勿关闭页面，完成后会自动返回结果</text>
          <text v-else-if="buildTask.status === 'success'">全部完成</text>
          <text v-else>任务失败，详见下方错误信息</text>
        </view>

        <scroll-view scroll-y class="log-scroll">
          <view class="log-content">
            <text v-for="(line, i) in buildTask.logs" :key="i" class="log-line">{{ line }}</text>
            <view v-if="!buildTask.logs.length" class="log-empty">等待输出...</view>
          </view>
        </scroll-view>

        <view v-if="buildTask.status === 'success' && buildTask.type === 'node-server' && !buildTask.deployEnv" class="deploy-actions">
          <u-button type="primary" text="开发环境更新" custom-style="flex:1;margin-right:20rpx" @click="quickDeploy('dev')" />
          <u-button type="warning" text="生产环境更新" custom-style="flex:1" @click="quickDeploy('prod')" />
        </view>

        <view v-if="buildTask.status === 'failed'" class="failed-tip">
          {{ buildTask.error || '任务失败' }}
        </view>

        <view class="progress-actions">
          <u-button text="关闭" :disabled="buildTask.status === 'running'" @click="onProgressClose" />
        </view>
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
  import { ref, reactive, computed } from 'vue';
  import { reposApi } from '../../../../api';

  interface BuildTaskState {
    id: string;
    type: string;
    status: 'pending' | 'running' | 'success' | 'failed';
    logs: string[];
    currentStep: string;
    currentStepIndex: number;
    totalSteps: number;
    error?: string;
    deployEnv?: 'dev' | 'prod' | null;
  }

  const props = defineProps<{ repoId: string }>();
  const emit = defineEmits<{ (e: 'update:running', v: boolean): void }>();

  const buildPanelVisible = ref(false);
  const envPickerVisible = ref(false);
  const envPickerMode = ref<'build+deploy' | 'deploy-only'>('build+deploy');
  const progressVisible = ref(false);
  const buildRunning = ref(false);

  const buildTask = reactive<BuildTaskState>({
    id: '',
    type: '',
    status: 'pending',
    logs: [],
    currentStep: '',
    currentStepIndex: 0,
    totalSteps: 0,
    deployEnv: null,
  });

  const taskTypeLabel = computed(() => {
    if (buildTask.type === 'node-server' && buildTask.deployEnv) {
      return `Node Server → ${buildTask.deployEnv === 'dev' ? '开发环境' : '生产环境'}`;
    }
    switch (buildTask.type) {
      case 'node-server':
        return 'Node Server';
      case 'admin-web':
        return 'Admin Web';
      case 'website':
        return 'Website';
      case 'admin-mobile':
        return '移动端 H5';
      default:
        return '打包';
    }
  });

  function setRunning(v: boolean) {
    buildRunning.value = v;
    emit('update:running', v);
  }

  // ============ 面板入口 ============
  function openBuildPanel() {
    if (buildRunning.value) {
      uni.showToast({ title: '已有任务执行中', icon: 'none' });
      return;
    }
    buildPanelVisible.value = true;
  }

  function onSelectNodeServer() {
    if (buildRunning.value) return;
    buildPanelVisible.value = false;
    envPickerMode.value = 'build+deploy';
    envPickerVisible.value = true;
  }

  function onSelectDeployOnly() {
    if (buildRunning.value) return;
    buildPanelVisible.value = false;
    envPickerMode.value = 'deploy-only';
    envPickerVisible.value = true;
  }

  function confirmEnv(env: 'dev' | 'prod' | null) {
    envPickerVisible.value = false;

    if (envPickerMode.value === 'deploy-only') {
      if (!env) return;
      const envLabel = env === 'dev' ? '开发环境' : '生产环境';
      uni.showModal({
        title: `部署到${envLabel}`,
        content: '使用已打包产物直接重启服务，通常 5~30 秒完成，确定继续？',
        success: (r) => {
          if (!r.confirm) return;
          executeDeployOnly(env);
        },
      });
      return;
    }

    const envLabel = env === 'dev' ? '开发环境' : env === 'prod' ? '生产环境' : '仅打包';
    const extra = env ? `，并自动更新${envLabel}` : '';
    uni.showModal({
      title: '打包 Node Server',
      content: `将执行打包${extra}，预计 5~15 分钟，期间请勿关闭页面。确定继续？`,
      success: (r) => {
        if (!r.confirm) return;
        executeBuild('node-server', env);
      },
    });
  }

  function onSelectSimpleBuild(type: 'admin-web' | 'website') {
    if (buildRunning.value) return;
    const label = type === 'admin-web' ? 'Admin Web' : 'Website';
    uni.showModal({
      title: `打包 ${label}`,
      content: `将执行打包并覆盖服务器目标目录，预计 2~10 分钟，期间请勿关闭页面。确定继续？`,
      success: (r) => {
        if (!r.confirm) return;
        executeBuild(type, null);
      },
    });
  }

  function onSelectAdminMobile() {
    if (buildRunning.value) return;
    buildPanelVisible.value = false;
    uni.showModal({
      title: '打包移动端 H5',
      content: '将调用 HBuilderX CLI 编译 admin-mobile，并将产物复制到 /www/wwwroot/yangruirui/h5，预计 5~15 分钟，期间请勿关闭页面。确定继续？',
      success: (r) => {
        if (!r.confirm) return;
        executeAdminMobileBuild();
      },
    });
  }

  async function executeAdminMobileBuild() {
    setRunning(true);

    Object.assign(buildTask, {
      id: '',
      type: 'admin-mobile',
      status: 'running',
      logs: ['正在打包 admin-mobile H5...', '期间请勿关闭页面'],
      currentStep: '执行中',
      currentStepIndex: 0,
      totalSteps: 4,
      error: undefined,
      deployEnv: null,
    });
    progressVisible.value = true;

    try {
      const res = await reposApi.startAdminMobileBuild(props.repoId);
      const raw = res?.data ?? res;
      const task = raw?.result ?? raw;

      Object.assign(buildTask, {
        id: task?.id || '',
        status: task?.status || 'failed',
        logs: task?.logs || [],
        currentStep: task?.currentStep || '完成',
        currentStepIndex: task?.currentStepIndex || 4,
        totalSteps: task?.totalSteps || 4,
        error: task?.error,
      });

      if (buildTask.status === 'success') {
        uni.showToast({ title: 'admin-mobile H5 打包部署成功', icon: 'success' });
      } else {
        uni.showModal({
          title: '打包失败',
          content: buildTask.error || '任务失败',
          showCancel: false,
        });
      }
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || e?.message || '任务失败';
      Object.assign(buildTask, {
        status: 'failed',
        error: detail || msg,
        logs: [...buildTask.logs, `✗ ${detail || msg}`],
      });
      uni.showModal({ title: '任务失败', content: detail || msg, showCancel: false });
    } finally {
      setRunning(false);
    }
  }

  function quickDeploy(env: 'dev' | 'prod') {
    const envLabel = env === 'dev' ? '开发环境' : '生产环境';
    uni.showModal({
      title: `部署到${envLabel}`,
      content: `使用当前已打包产物重启${envLabel}，通常 5~30 秒完成，确定继续？`,
      success: (r) => {
        if (!r.confirm) return;
        executeDeployOnly(env);
      },
    });
  }

  async function executeBuild(type: 'node-server' | 'admin-web' | 'website', env: 'dev' | 'prod' | null) {
    buildPanelVisible.value = false;
    setRunning(true);

    const label =
      type === 'node-server'
        ? env
          ? `Node Server → ${env === 'dev' ? '开发环境' : '生产环境'}`
          : 'Node Server'
        : type === 'admin-web'
          ? 'Admin Web'
          : 'Website';

    const totalSteps = type === 'node-server' && env ? 5 : 4;

    Object.assign(buildTask, {
      id: '',
      type,
      status: 'running',
      logs: [`正在执行 ${label}...`, '期间请勿关闭页面'],
      currentStep: '执行中',
      currentStepIndex: 0,
      totalSteps,
      error: undefined,
      deployEnv: env,
    });
    progressVisible.value = true;

    try {
      const buildRes = await reposApi.startBuild(props.repoId, type);
      const buildRaw = buildRes?.data ?? buildRes;
      const buildData = buildRaw?.result ?? buildRaw;

      Object.assign(buildTask, {
        id: buildData?.id || '',
        status: buildData?.status || 'failed',
        logs: buildData?.logs || [],
        currentStep: buildData?.currentStep || '完成',
        currentStepIndex: buildData?.currentStepIndex || 4,
        totalSteps: buildData?.totalSteps || 4,
        error: buildData?.error,
      });

      if (buildTask.status === 'failed') {
        uni.showModal({
          title: '打包失败',
          content: buildTask.error || '任务失败',
          showCancel: false,
        });
        return;
      }

      if (type === 'node-server' && env) {
        buildTask.currentStep = '正在部署...';
        buildTask.currentStepIndex = 5;
        buildTask.totalSteps = 5;
        buildTask.logs = [...buildTask.logs, '=== 开始部署 ==='];

        const deployRes = await reposApi.deployBuild(props.repoId, 'node-server', { env });
        const deployRaw = deployRes?.data ?? deployRes;
        const deployData = deployRaw?.result ?? deployRaw;

        buildTask.status = deployData?.status || 'failed';
        buildTask.logs = [...buildTask.logs, ...(deployData?.logs || [])];
        buildTask.currentStep = deployData?.currentStep || '完成';
        buildTask.error = deployData?.error;

        if (buildTask.status === 'success') {
          uni.showToast({ title: `${env === 'dev' ? '开发' : '生产'}环境部署成功`, icon: 'success' });
        } else {
          uni.showModal({
            title: '部署失败',
            content: buildTask.error || '部署失败',
            showCancel: false,
          });
        }
        return;
      }

      if (buildTask.status === 'success') {
        uni.showToast({ title: `${label} 打包成功`, icon: 'success' });
      }
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || e?.message || '任务失败';
      Object.assign(buildTask, {
        status: 'failed',
        error: detail || msg,
        logs: [...buildTask.logs, `✗ ${detail || msg}`],
      });
      uni.showModal({
        title: '任务失败',
        content: detail || msg,
        showCancel: false,
      });
    } finally {
      setRunning(false);
    }
  }

  async function executeDeployOnly(env: 'dev' | 'prod') {
    setRunning(true);
    const envLabel = env === 'dev' ? '开发环境' : '生产环境';

    Object.assign(buildTask, {
      id: '',
      type: 'node-server',
      status: 'running',
      logs: [`正在部署到${envLabel}...`, '使用已打包产物，通常 5~30 秒完成'],
      currentStep: '部署中',
      currentStepIndex: 1,
      totalSteps: 1,
      error: undefined,
      deployEnv: env,
    });
    progressVisible.value = true;

    try {
      const res = await reposApi.deployBuild(props.repoId, 'node-server', { env });
      const raw = res?.data ?? res;
      const task = raw?.result ?? raw;

      Object.assign(buildTask, {
        id: task?.id || '',
        status: task?.status || 'failed',
        logs: task?.logs || [],
        currentStep: task?.currentStep || '完成',
        currentStepIndex: task?.currentStepIndex || 1,
        totalSteps: task?.totalSteps || 1,
        error: task?.error,
      });

      if (buildTask.status === 'success') {
        uni.showToast({ title: `${envLabel}部署成功`, icon: 'success' });
      } else {
        uni.showModal({
          title: '部署失败',
          content: buildTask.error || '部署失败',
          showCancel: false,
        });
      }
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || e?.message || '部署失败';
      Object.assign(buildTask, {
        status: 'failed',
        error: detail || msg,
        logs: [...buildTask.logs, `✗ ${detail || msg}`],
      });
      uni.showModal({
        title: '部署失败',
        content: detail || msg,
        showCancel: false,
      });
    } finally {
      setRunning(false);
    }
  }

  function onProgressClose() {
    if (buildTask.status === 'running') {
      uni.showToast({ title: '任务进行中，请稍候', icon: 'none' });
      return;
    }
    progressVisible.value = false;
  }

  function statusIcon(status: string) {
    if (status === 'success') return 'checkmark-circle';
    if (status === 'failed') return 'close-circle';
    return 'clock';
  }

  function statusColor(status: string) {
    if (status === 'success') return '#19be6b';
    if (status === 'failed') return '#e54d42';
    return '#2979ff';
  }

  defineExpose({ openBuildPanel });
</script>

<style lang="scss" scoped>
  .build-deploy-wrapper {
    display: contents;
  }

  /* ---------- 打包面板 ---------- */
  .build-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

    .build-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }
    .build-sub {
      margin-top: 8rpx;
      margin-bottom: 30rpx;
      font-size: 24rpx;
      color: #909399;
      text-align: center;
    }

    .build-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
    }

    .build-card {
      width: calc(50% - 10rpx);
      box-sizing: border-box;
      margin-bottom: 20rpx;
      padding: 30rpx 20rpx;
      background: #fff;
      border: 1rpx solid #f0f0f0;
      border-radius: 12rpx;
      display: flex;
      flex-direction: column;
      align-items: center;

      &:active {
        background: #f5f6f8;
      }

      &.disabled {
        opacity: 0.6;
      }

      .card-title {
        margin-top: 14rpx;
        font-size: 28rpx;
        color: #303133;
        font-weight: 500;
      }
      .card-desc {
        margin-top: 6rpx;
        font-size: 22rpx;
        color: #909399;
      }
    }

    .build-actions {
      padding: 20rpx 0;
    }
  }

  /* ---------- 环境面板 ---------- */
  .env-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

    .env-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }
    .env-sub {
      margin-top: 8rpx;
      margin-bottom: 30rpx;
      font-size: 24rpx;
      color: #909399;
      text-align: center;
    }

    .env-options {
      .env-option {
        display: flex;
        align-items: center;
        padding: 24rpx;
        background: #fff;
        border: 1rpx solid #f0f0f0;
        border-radius: 12rpx;
        margin-bottom: 16rpx;

        &:active {
          background: #f5f6f8;
        }

        .env-icon {
          width: 72rpx;
          height: 72rpx;
          border-radius: 36rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;

          &.dev {
            background: #e8f8ee;
          }
          &.prod {
            background: #fef0f0;
          }
          &.build {
            background: #e8f0fe;
          }
        }

        .env-info {
          flex: 1;
          margin-left: 24rpx;
          display: flex;
          flex-direction: column;

          .env-name {
            font-size: 28rpx;
            font-weight: 500;
            color: #303133;
          }
          .env-desc {
            margin-top: 4rpx;
            font-size: 22rpx;
            color: #909399;
          }
        }
      }
    }

    .env-actions {
      padding: 20rpx 0 0;
    }
  }

  /* ---------- 进度面板 ---------- */
  .progress-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

    .progress-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
      margin-bottom: 20rpx;
    }

    .progress-status {
      display: flex;
      align-items: center;
      padding: 20rpx 24rpx;
      background: #f7f8fa;
      border-radius: 12rpx;
      margin-bottom: 16rpx;

      &.running {
        background: #f0f7ff;
      }
      &.success {
        background: #f0f9f4;
      }
      &.failed {
        background: #fef0f0;
      }

      .status-text {
        margin-left: 12rpx;
        font-size: 26rpx;
        color: #303133;
        flex: 1;
      }
    }

    .progress-tip {
      padding: 0 24rpx 16rpx;
      font-size: 24rpx;
      color: #909399;
    }

    .log-scroll {
      height: 40vh;
      background: #1e1e1e;
      border-radius: 12rpx;
      padding: 20rpx;
      box-sizing: border-box;
      margin-bottom: 20rpx;
    }

    .log-content {
      display: flex;
      flex-direction: column;

      .log-line {
        font-family: 'Menlo', 'Consolas', monospace;
        font-size: 22rpx;
        color: #d4d4d4;
        line-height: 1.5;
        white-space: pre-wrap;
        word-break: break-all;
      }

      .log-empty {
        font-family: 'Menlo', 'Consolas', monospace;
        font-size: 22rpx;
        color: #666;
      }
    }

    .deploy-actions {
      display: flex;
      margin-top: 20rpx;
    }

    .failed-tip {
      margin-top: 20rpx;
      padding: 20rpx 24rpx;
      background: #fef0f0;
      color: #e54d42;
      font-size: 24rpx;
      border-radius: 12rpx;
      word-break: break-all;
    }

    .progress-actions {
      padding: 20rpx 0;
    }
  }
</style>
