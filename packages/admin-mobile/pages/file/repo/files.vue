<template>
  <view class="page">
    <!-- 分支切换条 -->
    <view class="branch-bar">
      <view class="branch-left">
        <u-icon name="apartment" size="16" color="#2979ff" />
        <text class="branch-label">分支</text>
        <text class="branch-name">{{ currentBranch || '加载中' }}</text>
      </view>
      <view class="branch-action" @click="openBranchPicker">
        <text>切换</text>
        <u-icon name="arrow-down" size="12" color="#2979ff" />
      </view>
    </view>

    <!-- 面包屑 -->
    <scroll-view scroll-x class="breadcrumb" :show-scrollbar="false">
      <view class="crumb" @click="goTo('')">根目录</view>
      <template v-for="(seg, idx) in pathSegments" :key="idx">
        <u-icon name="arrow-right" size="12" color="#999" />
        <view class="crumb" @click="goTo(segmentPath(idx))">{{ seg }}</view>
      </template>
    </scroll-view>

    <!-- 加载中 -->
    <view v-if="loading" class="center">
      <u-loading-icon mode="circle" />
    </view>

    <!-- 空目录 -->
    <u-empty v-else-if="!list.length" mode="list" text="空目录" margin-top="80" />

    <!-- 文件 / 文件夹列表 -->
    <view v-else class="list">
      <view v-for="item in list" :key="item.path" class="list-item" :class="{ 'is-dir': item.type === 'dir' }" @click="onItemClick(item)">
        <view class="item-left">
          <u-icon :name="item.type === 'dir' ? 'folder' : 'file-text'" :color="item.type === 'dir' ? '#ffb300' : '#909399'" size="22" />
          <text class="item-name">{{ item.name }}</text>
        </view>
        <view class="item-right">
          <u-icon v-if="item.type === 'dir'" name="arrow-right" size="14" color="#c0c4cc" />
          <u-icon name="more-dot-fill" size="22" color="#909399" @click.stop="openActions(item)" />
        </view>
      </view>
    </view>

    <!-- 底部工具栏 -->
    <view class="footer">
      <u-button text="新建" size="normal" custom-style="flex:1;margin-right:12rpx" @click="openCreate('file')" />
      <u-button text="发布" size="normal" custom-style="flex:1;margin-right:12rpx" @click="openPublish" />
      <u-button type="primary" text="打包部署" size="normal" custom-style="flex:1" @click="openBuildPanel" />
    </view>

    <!-- 分支选择弹窗 -->
    <u-popup v-model="branchVisible" mode="bottom" round="16" @close="branchVisible = false">
      <view class="branch-panel">
        <view class="branch-title">切换分支</view>
        <view v-if="currentBranch" class="branch-tip">当前：{{ currentBranch }}</view>

        <scroll-view scroll-y class="branch-scroll">
          <view v-if="branches.local.length" class="group">
            <view class="group-label">本地分支</view>
            <view v-for="b in branches.local" :key="'l-' + b" class="branch-item" :class="{ active: b === currentBranch }" @click="selectBranch(b)">
              <text class="branch-text">{{ b }}</text>
              <u-icon v-if="b === currentBranch" name="checkmark" color="#2979ff" size="18" />
            </view>
          </view>

          <view v-if="branches.remote.length" class="group">
            <view class="group-label">远程分支</view>
            <view v-for="b in branches.remote" :key="'r-' + b" class="branch-item" @click="selectBranch(b)">
              <text class="branch-text">{{ b }}</text>
            </view>
          </view>

          <view v-if="!branches.local.length && !branches.remote.length" class="branch-empty">暂无分支</view>
        </scroll-view>

        <view class="branch-actions">
          <u-button text="关闭" @click="branchVisible = false" />
        </view>
      </view>
    </u-popup>

    <!-- 新建输入弹窗 -->
    <u-popup v-model="createVisible" mode="center" round="16" @close="createVisible = false">
      <view class="create-panel">
        <view class="create-title">
          {{ createType === 'file' ? '新建文件' : '新建目录' }}
        </view>
        <view class="create-sub">位置：{{ currentPath || '根目录' }}</view>
        <u-input v-model="createName" :placeholder="createType === 'file' ? '例如：index.md' : '例如：docs'" border="surround" />
        <view class="create-actions">
          <u-button text="取消" custom-style="flex:1;margin-right:20rpx" @click="createVisible = false" />
          <u-button type="primary" text="确认" :loading="creating" custom-style="flex:1" @click="confirmCreate" />
        </view>
      </view>
    </u-popup>

    <!-- 仓库发布弹窗 -->
    <u-popup v-model="publishVisible" mode="bottom" round="16" @close="closePublish">
      <view class="publish-panel">
        <view class="publish-title">发布整个仓库</view>

        <view v-if="behindCount > 0 || aheadCount > 0" class="sync-info">
          <text v-if="behindCount > 0" class="sync-behind">落后远端 {{ behindCount }} 个提交，建议先拉取</text>
          <text v-if="aheadCount > 0" class="sync-ahead">领先远端 {{ aheadCount }} 个提交</text>
        </view>

        <view class="change-header">
          <text class="change-count">共 {{ changeFiles.length }} 个文件变更</text>
          <text v-if="changeFiles.length > 1" class="discard-all" @click="handleDiscardAll">全部还原</text>
        </view>
        <scroll-view scroll-y class="change-scroll">
          <view v-for="f in changeFiles" :key="f.path" class="change-item">
            <u-tag :text="f.label" :type="tagType(f.type)" size="mini" plain />
            <text class="change-path">{{ f.path }}</text>
            <view class="discard-btn" @click.stop="handleDiscardFile(f)">
              <text>还原</text>
            </view>
          </view>
        </scroll-view>

        <u-form :model="publishForm" label-position="top">
          <u-form-item label="提交说明" required>
            <u-input v-model="publishForm.message" placeholder="例如：feat: 更新若干文章" maxlength="200" show-word-limit border="surround" />
          </u-form-item>
          <u-form-item label="发布标签（可选）">
            <u-input v-model="publishForm.tag" placeholder="例如：bm-blog-1，留空则不打标签" border="surround" />
          </u-form-item>
        </u-form>

        <view class="publish-actions">
          <u-button text="取消" :disabled="publishing" custom-style="flex:1;margin-right:20rpx" @click="closePublish" />
          <u-button type="primary" text="确认发布" :loading="publishing" custom-style="flex:1" @click="handlePublish" />
        </view>
      </view>
    </u-popup>

    <!-- 打包选择弹窗 -->
    <u-popup v-model="buildPanelVisible" mode="bottom" round="16" @close="buildPanelVisible = false">
      <view class="build-panel">
        <view class="build-title">选择打包目标</view>
        <view class="build-sub">仅 blog-monorepo 仓库支持</view>

        <view class="build-grid">
          <view class="build-card" @click="startBuildTask('node-server')">
            <u-icon name="server-fill" size="36" color="#2979ff" />
            <text class="card-title">Node Server</text>
            <text class="card-desc">打包并部署后端</text>
          </view>
          <view class="build-card" @click="startBuildTask('admin-web')">
            <u-icon name="grid-fill" size="36" color="#19be6b" />
            <text class="card-title">Admin Web</text>
            <text class="card-desc">发布到 manage</text>
          </view>
          <view class="build-card" @click="startBuildTask('website')">
            <u-icon name="home-fill" size="36" color="#ff9900" />
            <text class="card-title">Website</text>
            <text class="card-desc">发布到 home</text>
          </view>
          <view class="build-card disabled" @click="showComingSoon">
            <u-icon name="phone-fill" size="36" color="#c0c4cc" />
            <text class="card-title">移动端</text>
            <text class="card-desc">暂未实现</text>
          </view>
        </view>

        <view class="build-actions">
          <u-button text="关闭" @click="buildPanelVisible = false" />
        </view>
      </view>
    </u-popup>

    <!-- 打包进度弹窗 -->
    <u-popup v-model="progressVisible" mode="bottom" round="16" :close-on-click-overlay="false" @close="onProgressClose">
      <view class="progress-panel">
        <view class="progress-title">{{ taskTypeLabel }}{{ buildTask.status === 'success' ? '完成' : '进度' }}</view>

        <!-- 状态条 -->
        <view class="progress-status" :class="buildTask.status">
          <u-icon :name="statusIcon(buildTask.status)" :color="statusColor(buildTask.status)" size="18" />
          <text class="status-text">
            {{ buildTask.currentStep || '准备中' }}
            <text v-if="buildTask.totalSteps > 1" class="step-counter">（{{ buildTask.currentStepIndex }}/{{ buildTask.totalSteps }}）</text>
          </text>
        </view>

        <!-- 日志 -->
        <scroll-view scroll-y class="log-scroll" :scroll-top="logScrollTop" :scroll-with-animation="true">
          <view class="log-content">
            <text v-for="(line, i) in buildTask.logs" :key="i" class="log-line">{{ line }}</text>
            <view v-if="!buildTask.logs.length" class="log-empty">等待输出...</view>
          </view>
        </scroll-view>

        <!-- 完成后 node-server 的部署按钮 -->
        <view v-if="buildTask.status === 'success' && buildTask.type === 'node-server'" class="deploy-actions">
          <u-button type="primary" text="开发环境更新" :loading="deploying" custom-style="flex:1;margin-right:20rpx" @click="handleDeploy('dev')" />
          <u-button type="warning" text="生产环境更新" :loading="deploying" custom-style="flex:1" @click="handleDeploy('prod')" />
        </view>

        <!-- 失败提示 -->
        <view v-if="buildTask.status === 'failed'" class="failed-tip">
          {{ buildTask.error || '任务失败' }}
        </view>

        <view class="progress-actions">
          <u-button text="关闭" :disabled="deploying" @click="onProgressClose" />
        </view>
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
  import { ref, reactive, computed, onUnmounted } from 'vue';
  import { onLoad, onShow, onPullDownRefresh } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  interface TreeItem {
    name: string;
    path: string;
    type: 'dir' | 'file';
  }

  interface ChangeFile {
    path: string;
    type: string;
    label: string;
    code: string;
  }

  interface BuildTaskState {
    id: string;
    type: string;
    status: 'pending' | 'running' | 'success' | 'failed';
    logs: string[];
    currentStep: string;
    currentStepIndex: number;
    totalSteps: number;
    error?: string;
  }

  const repoId = ref('');
  const repoName = ref('');
  const currentPath = ref('');
  const list = ref<TreeItem[]>([]);
  const loading = ref(false);

  // ---- 分支 ----
  const currentBranch = ref('');
  const branchVisible = ref(false);
  const branches = reactive({ local: [] as string[], remote: [] as string[] });

  const pathSegments = computed(() => (currentPath.value ? currentPath.value.split('/').filter(Boolean) : []));

  function segmentPath(idx: number) {
    return pathSegments.value.slice(0, idx + 1).join('/');
  }

  // ---- 新建 ----
  const createVisible = ref(false);
  const createType = ref<'file' | 'dir'>('file');
  const createName = ref('');
  const creating = ref(false);

  // ---- 发布 ----
  const publishVisible = ref(false);
  const publishing = ref(false);
  const publishForm = reactive({ message: '', tag: '' });

  // ---- 变更状态 ----
  const statusLoading = ref(false);
  const changeFiles = ref<ChangeFile[]>([]);
  const isClean = ref(true);
  const aheadCount = ref(0);
  const behindCount = ref(0);

  // ---- 打包 ----
  const buildPanelVisible = ref(false);
  const progressVisible = ref(false);
  const deploying = ref(false);
  const buildTask = reactive<BuildTaskState>({
    id: '',
    type: '',
    status: 'pending',
    logs: [],
    currentStep: '',
    currentStepIndex: 0,
    totalSteps: 0,
  });

  const logScrollTop = ref(0);

  const taskTypeLabel = computed(() => {
    switch (buildTask.type) {
      case 'node-server':
        return 'Node Server';
      case 'node-server-deploy-dev':
        return '开发环境部署';
      case 'node-server-deploy-prod':
        return '生产环境部署';
      case 'admin-web':
        return 'Admin Web';
      case 'website':
        return 'Website';
      default:
        return '打包';
    }
  });

  let inited = false;
  let pollTimer: any = null;

  onLoad((options) => {
    repoId.value = options?.repoId || '';
    repoName.value = decodeURIComponent(options?.repoName || '');
    if (repoName.value) {
      uni.setNavigationBarTitle({ title: repoName.value });
    }
    if (repoId.value) {
      loadBranches();
      loadDir();
      inited = true;
    } else {
      uni.showToast({ title: '缺少仓库ID', icon: 'none' });
    }
  });

  onShow(() => {
    if (inited) {
      loadBranches();
      loadDir();
    }
  });

  onPullDownRefresh(async () => {
    await Promise.all([loadBranches(), loadDir()]);
    uni.stopPullDownRefresh();
  });

  onUnmounted(() => {
    stopPolling();
  });

  // ============ 分支 ============
  async function loadBranches() {
    try {
      const res = await reposApi.getBranches(repoId.value);
      const data = res?.data ?? res ?? {};
      currentBranch.value = data.current || '';
      branches.local = Array.isArray(data.local) ? data.local : [];
      branches.remote = Array.isArray(data.remote) ? data.remote : [];
    } catch (e) {
      console.error('加载分支失败', e);
    }
  }

  function openBranchPicker() {
    branchVisible.value = true;
  }

  function selectBranch(target: string) {
    if (target === currentBranch.value) {
      branchVisible.value = false;
      return;
    }

    uni.showModal({
      title: '切换分支',
      content: `确定切换到「${target}」？当前目录层级会重置到根目录。`,
      success: async (r) => {
        if (!r.confirm) return;
        branchVisible.value = false;
        uni.showLoading({ title: '切换中...', mask: true });
        try {
          const res = await reposApi.checkout(repoId.value, { branch: target });
          const newBranch = res?.data?.branch ?? res?.branch ?? target;
          currentBranch.value = newBranch;
          currentPath.value = '';
          uni.hideLoading();
          uni.showToast({ title: `已切换到 ${newBranch}`, icon: 'success' });
          await Promise.all([loadBranches(), loadDir()]);
        } catch (e: any) {
          uni.hideLoading();
          const detail = e?.response?.data?.detail;
          const msg = e?.response?.data?.message || '切换分支失败';
          uni.showModal({
            title: '切换失败',
            content: detail || msg,
            showCancel: false,
          });
        }
      },
    });
  }

  // ============ 目录 ============
  async function loadDir() {
    loading.value = true;
    try {
      const res = await reposApi.getTree(repoId.value, {
        path: currentPath.value,
      });
      list.value = res?.data ?? res ?? [];
    } catch (e) {
      console.error('加载目录失败', e);
      list.value = [];
      uni.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      loading.value = false;
    }
  }

  function onItemClick(item: TreeItem) {
    if (item.type === 'dir') {
      goTo(item.path);
    } else {
      goEdit(item);
    }
  }

  function goTo(path: string) {
    currentPath.value = path;
    loadDir();
  }

  function goEdit(item: TreeItem) {
    uni.navigateTo({
      url: `/pages/file/repo/edit?repoId=${repoId.value}&path=${encodeURIComponent(item.path)}`,
    });
  }

  // ============ 删除 ============
  function openActions(item: TreeItem) {
    const label = item.type === 'dir' ? '删除目录' : '删除文件';
    uni.showActionSheet({
      itemList: [label],
      success: (res) => {
        if (res.tapIndex === 0) confirmDelete(item);
      },
    });
  }

  function confirmDelete(item: TreeItem) {
    const isDir = item.type === 'dir';
    const content = isDir ? `确定删除目录「${item.name}」？目录必须为空才能删除。` : `确定删除文件「${item.name}」？此操作不可恢复。`;
    uni.showModal({
      title: '确认删除',
      content,
      success: async (r) => {
        if (!r.confirm) return;
        uni.showLoading({ title: '删除中...', mask: true });
        try {
          if (isDir) {
            await reposApi.removeDir(repoId.value, { path: item.path });
          } else {
            await reposApi.removeFile(repoId.value, { path: item.path });
          }
          uni.hideLoading();
          uni.showToast({ title: '删除成功', icon: 'success' });
          loadDir();
        } catch (e: any) {
          uni.hideLoading();
          const msg = e?.response?.data?.detail || e?.response?.data?.message || '删除失败';
          const entries = e?.response?.data?.entries;
          const extra = entries?.length ? `\n包含：${entries.slice(0, 5).join('、')}${entries.length > 5 ? '...' : ''}` : '';
          uni.showModal({
            title: '删除失败',
            content: `${msg}${extra}`,
            showCancel: false,
          });
        }
      },
    });
  }

  // ============ 新建 ============
  function openCreate(type: 'file' | 'dir') {
    createType.value = type;
    createName.value = '';
    createVisible.value = true;
  }

  async function confirmCreate() {
    const name = createName.value.trim();
    if (!name) {
      uni.showToast({ title: '请输入名称', icon: 'none' });
      return;
    }
    if (name.includes('/') || name.includes('\\')) {
      uni.showToast({ title: '名称不能含斜杠', icon: 'none' });
      return;
    }
    if (list.value.some((it) => it.name === name)) {
      uni.showToast({ title: '已存在同名项', icon: 'none' });
      return;
    }

    const fullPath = currentPath.value ? `${currentPath.value}/${name}` : name;

    creating.value = true;
    try {
      if (createType.value === 'file') {
        await reposApi.writeFile(repoId.value, { path: fullPath, content: '' });
        uni.showToast({ title: '文件已创建', icon: 'success' });
      } else {
        await reposApi.mkdir(repoId.value, { path: fullPath });
        uni.showToast({ title: '目录已创建', icon: 'success' });
      }
      createVisible.value = false;
      loadDir();
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || '创建失败';
      uni.showToast({ title: msg, icon: 'none' });
    } finally {
      creating.value = false;
    }
  }

  // ============ 发布 ============
  async function refreshStatus() {
    const res = await reposApi.getStatus(repoId.value);
    const data = res?.data ?? res ?? {};
    changeFiles.value = data.files || [];
    isClean.value = data.clean ?? true;
    aheadCount.value = data.ahead || 0;
    behindCount.value = data.behind || 0;
  }

  async function openPublish() {
    statusLoading.value = true;
    uni.showLoading({ title: '检查变更...', mask: true });
    try {
      await refreshStatus();
      uni.hideLoading();
    } catch (e) {
      uni.hideLoading();
      console.error('获取状态失败', e);
      uni.showToast({ title: '获取变更失败', icon: 'none' });
      return;
    } finally {
      statusLoading.value = false;
    }

    if (isClean.value) {
      uni.showToast({ title: '没有变更需要发布', icon: 'none' });
      return;
    }

    publishForm.message = '';
    publishForm.tag = '';
    publishVisible.value = true;
  }

  function closePublish() {
    if (publishing.value) return;
    publishVisible.value = false;
  }

  async function handlePublish() {
    const message = publishForm.message.trim();
    if (!message) {
      uni.showToast({ title: '请填写提交说明', icon: 'none' });
      return;
    }
    if (publishing.value) return;
    publishing.value = true;
    uni.showLoading({ title: '发布中...', mask: true });

    try {
      await reposApi.commitPush(repoId.value, { message });

      const tag = publishForm.tag.trim();
      if (tag) {
        await reposApi.addTag(repoId.value, { tag });
        await reposApi.pushTag(repoId.value, { tag });
      }

      uni.hideLoading();
      uni.showToast({ title: '发布成功', icon: 'success' });
      publishVisible.value = false;
      changeFiles.value = [];
      aheadCount.value = 0;
      behindCount.value = 0;
    } catch (e: any) {
      uni.hideLoading();
      console.error('发布失败', e);
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || '发布失败';
      uni.showModal({
        title: '发布失败',
        content: detail || msg,
        showCancel: false,
      });
    } finally {
      publishing.value = false;
    }
  }

  // ============ 还原 ============
  function handleDiscardFile(f: ChangeFile) {
    uni.showModal({
      title: '还原文件',
      content: `确定还原「${f.path}」？该文件的所有改动将被丢弃。`,
      success: async (r) => {
        if (!r.confirm) return;
        uni.showLoading({ title: '还原中...', mask: true });
        try {
          await reposApi.discardFile(repoId.value, { path: f.path });
          uni.hideLoading();
          uni.showToast({ title: '已还原', icon: 'success' });
          await refreshStatus();
          if (isClean.value) {
            publishVisible.value = false;
            loadDir();
          }
        } catch (e: any) {
          uni.hideLoading();
          const msg = e?.response?.data?.detail || e?.response?.data?.message || '还原失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      },
    });
  }

  function handleDiscardAll() {
    uni.showModal({
      title: '全部还原',
      content: `确定还原全部 ${changeFiles.value.length} 个文件的改动？此操作不可恢复。`,
      confirmText: '全部还原',
      confirmColor: '#e54d42',
      success: async (r) => {
        if (!r.confirm) return;
        uni.showLoading({ title: '还原中...', mask: true });
        try {
          await reposApi.discardAll(repoId.value);
          uni.hideLoading();
          uni.showToast({ title: '已全部还原', icon: 'success' });
          changeFiles.value = [];
          isClean.value = true;
          aheadCount.value = 0;
          behindCount.value = 0;
          publishVisible.value = false;
          loadDir();
        } catch (e: any) {
          uni.hideLoading();
          const msg = e?.response?.data?.detail || e?.response?.data?.message || '还原失败';
          uni.showToast({ title: msg, icon: 'none' });
        }
      },
    });
  }

  // ============ 打包部署 ============
  function openBuildPanel() {
    buildPanelVisible.value = true;
  }

  function showComingSoon() {
    uni.showToast({ title: '移动端打包暂未实现', icon: 'none' });
  }

  async function startBuildTask(type: 'node-server' | 'admin-web' | 'website') {
    const label = type === 'node-server' ? 'Node Server' : type === 'admin-web' ? 'Admin Web' : 'Website';

    uni.showModal({
      title: `打包 ${label}`,
      content: '将执行打包并覆盖服务器目标目录，确定继续？',
      success: async (r) => {
        if (!r.confirm) return;
        buildPanelVisible.value = false;
        uni.showLoading({ title: '启动中...', mask: true });
        try {
          const res = await reposApi.startBuild(repoId.value, type);
          const task = res?.data ?? res;
          if (!task?.id) {
            throw new Error('任务创建失败');
          }
          // 重置任务状态
          Object.assign(buildTask, {
            id: task.id,
            type: task.type,
            status: task.status,
            logs: task.logs || [],
            currentStep: task.currentStep,
            currentStepIndex: task.currentStepIndex,
            totalSteps: task.totalSteps,
            error: task.error,
          });
          uni.hideLoading();
          progressVisible.value = true;
          startPolling();
        } catch (e: any) {
          uni.hideLoading();
          const detail = e?.response?.data?.detail;
          const msg = e?.response?.data?.message || '启动失败';
          uni.showModal({
            title: '启动失败',
            content: detail || msg,
            showCancel: false,
          });
        }
      },
    });
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      try {
        const res = await reposApi.getBuildTask(repoId.value, buildTask.id);
        const task = res?.data ?? res;
        if (!task) return;

        Object.assign(buildTask, {
          status: task.status,
          logs: task.logs || [],
          currentStep: task.currentStep,
          currentStepIndex: task.currentStepIndex,
          totalSteps: task.totalSteps,
          error: task.error,
        });

        // 自动滚动到底部
        setTimeout(() => {
          logScrollTop.value = logScrollTop.value === 999999 ? 999998 : 999999;
        }, 100);

        if (task.status === 'success' || task.status === 'failed') {
          stopPolling();
        }
      } catch (e) {
        console.error('轮询失败', e);
      }
    }, 1000);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function handleDeploy(env: 'dev' | 'prod') {
    if (deploying.value) return;
    const envLabel = env === 'dev' ? '开发环境' : '生产环境';

    uni.showModal({
      title: `${envLabel}更新`,
      content: `确定执行 ${env === 'dev' ? 'update_pm2:nest_dev' : 'update_pm2:nest'}？`,
      success: async (r) => {
        if (!r.confirm) return;
        deploying.value = true;
        try {
          const res = await reposApi.deployBuild(repoId.value, 'node-server', { env });
          const task = res?.data ?? res;
          if (!task?.id) {
            throw new Error('部署任务创建失败');
          }
          // 切换到部署任务视图
          Object.assign(buildTask, {
            id: task.id,
            type: task.type,
            status: task.status,
            logs: task.logs || [],
            currentStep: task.currentStep,
            currentStepIndex: task.currentStepIndex,
            totalSteps: task.totalSteps,
            error: task.error,
          });
          startPolling();
        } catch (e: any) {
          const detail = e?.response?.data?.detail;
          const msg = e?.response?.data?.message || '部署失败';
          uni.showModal({
            title: '部署失败',
            content: detail || msg,
            showCancel: false,
          });
        } finally {
          deploying.value = false;
        }
      },
    });
  }

  function onProgressClose() {
    if (buildTask.status === 'running' || buildTask.status === 'pending') {
      uni.showToast({ title: '任务进行中，请稍候', icon: 'none' });
      return;
    }
    progressVisible.value = false;
    stopPolling();
  }

  // ============ 辅助 ============
  function tagType(type: string) {
    switch (type) {
      case 'untracked':
      case 'added':
        return 'success';
      case 'modified':
        return 'warning';
      case 'deleted':
        return 'error';
      case 'renamed':
        return 'info';
      default:
        return 'primary';
    }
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
</script>

<style lang="scss" scoped>
  .page {
    min-height: 100vh;
    background: #f5f6f8;
    padding-bottom: 160rpx;
    box-sizing: border-box;
  }

  /* ====== 分支切换条 ====== */
  .branch-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx 30rpx;
    background: #fff;
    border-bottom: 1rpx solid #f2f2f2;

    .branch-left {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
    }
    .branch-label {
      margin-left: 12rpx;
      font-size: 24rpx;
      color: #909399;
    }
    .branch-name {
      margin-left: 12rpx;
      font-size: 28rpx;
      color: #2979ff;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .branch-action {
      display: flex;
      align-items: center;
      flex-shrink: 0;
      padding: 8rpx 16rpx;
      background: #f0f7ff;
      border-radius: 8rpx;
      font-size: 24rpx;
      color: #2979ff;

      text {
        margin-right: 6rpx;
      }
    }
  }

  /* ====== 面包屑 ====== */
  .breadcrumb {
    display: flex;
    align-items: center;
    white-space: nowrap;
    padding: 20rpx 30rpx;
    background: #fff;
    border-bottom: 1rpx solid #eee;

    .crumb {
      font-size: 26rpx;
      color: #2979ff;
      padding: 0 8rpx;
      flex-shrink: 0;
    }
  }

  .center {
    display: flex;
    justify-content: center;
    padding-top: 120rpx;
  }

  .list {
    background: #fff;
    margin-top: 16rpx;
  }

  .list-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 30rpx;
    border-bottom: 1rpx solid #f2f2f2;

    &:active {
      background: #fafafa;
    }

    .item-left {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
    }

    .item-name {
      margin-left: 20rpx;
      font-size: 30rpx;
      color: #303133;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .item-right {
      display: flex;
      align-items: center;
      flex-shrink: 0;
      margin-left: 20rpx;

      .u-icon + .u-icon {
        margin-left: 24rpx;
      }
    }
  }

  /* ====== 底部工具栏 ====== */
  .footer {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
    z-index: 10;
  }

  /* ====== 分支弹窗 ====== */
  .branch-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

    .branch-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }
    .branch-tip {
      margin-top: 8rpx;
      margin-bottom: 20rpx;
      font-size: 24rpx;
      color: #909399;
      text-align: center;
    }

    .branch-scroll {
      height: 50vh;
      background: #fafbfc;
      border-radius: 12rpx;
    }

    .group {
      padding: 10rpx 0;
    }
    .group-label {
      padding: 16rpx 24rpx 8rpx;
      font-size: 24rpx;
      color: #909399;
    }

    .branch-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 24rpx;
      background: #fff;
      border-bottom: 1rpx solid #f2f2f2;

      &:active {
        background: #f5f6f8;
      }
      &.active {
        background: #f0f7ff;
      }

      .branch-text {
        flex: 1;
        font-size: 28rpx;
        color: #303133;
        word-break: break-all;
      }
    }

    .branch-empty {
      padding: 60rpx 0;
      text-align: center;
      font-size: 26rpx;
      color: #c0c4cc;
    }

    .branch-actions {
      padding: 20rpx 0;
    }
  }

  /* ====== 新建弹窗 ====== */
  .create-panel {
    width: 560rpx;
    padding: 40rpx 30rpx;

    .create-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }
    .create-sub {
      margin-top: 12rpx;
      margin-bottom: 30rpx;
      font-size: 24rpx;
      color: #909399;
      text-align: center;
    }
    .create-actions {
      display: flex;
      margin-top: 40rpx;
    }
  }

  /* ====== 发布弹窗 ====== */
  .publish-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));

    .publish-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }

    .sync-info {
      margin-top: 12rpx;
      text-align: center;
      font-size: 24rpx;

      .sync-behind {
        color: #e6a23c;
        display: block;
      }
      .sync-ahead {
        color: #2979ff;
        display: block;
      }
    }

    .change-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx 0 10rpx;

      .change-count {
        font-size: 24rpx;
        color: #909399;
      }
      .discard-all {
        font-size: 24rpx;
        color: #e54d42;
        padding: 6rpx 16rpx;
        border: 1rpx solid #e54d42;
        border-radius: 8rpx;
      }
    }

    .change-scroll {
      max-height: 40vh;
      background: #f7f8fa;
      border-radius: 12rpx;
      padding: 12rpx 20rpx;
      margin-bottom: 30rpx;
    }

    .change-item {
      display: flex;
      align-items: center;
      padding: 12rpx 0;
      border-bottom: 1rpx solid #eef0f3;

      &:last-child {
        border-bottom: none;
      }

      .change-path {
        margin-left: 16rpx;
        flex: 1;
        min-width: 0;
        font-size: 24rpx;
        color: #303133;
        word-break: break-all;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .discard-btn {
        flex-shrink: 0;
        margin-left: 16rpx;
        padding: 6rpx 16rpx;
        font-size: 22rpx;
        color: #e54d42;
        border: 1rpx solid #e54d42;
        border-radius: 6rpx;

        &:active {
          background: #fef0f0;
        }
      }
    }

    .publish-actions {
      display: flex;
      margin-top: 40rpx;
    }
  }

  /* ====== 打包选择弹窗 ====== */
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

  /* ====== 打包进度弹窗 ====== */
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
      margin-bottom: 20rpx;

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

        .step-counter {
          margin-left: 6rpx;
          color: #909399;
          font-size: 22rpx;
        }
      }
    }

    .log-scroll {
      height: 45vh;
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
