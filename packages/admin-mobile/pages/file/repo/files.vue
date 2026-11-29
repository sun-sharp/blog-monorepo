<template>
  <view class="page">
    <!-- 分支切换条 -->
    <view class="branch-bar">
      <view class="branch-left">
        <u-icon name="apartment" size="16" color="#2979ff" />
        <text class="branch-label">分支</text>
        <text class="branch-name">{{ currentBranch || '加载中' }}</text>

        <view v-if="currentTag" class="tag-badge">
          <u-icon name="bookmark" size="10" color="#fff" />
          <text class="tag-text">{{ currentTag }}</text>
        </view>
      </view>
      <view class="branch-actions">
        <view class="branch-action pull" @click="handlePull">
          <u-icon name="reload" size="12" color="#19be6b" />
          <text>拉取</text>
        </view>
        <view class="branch-action" @click="openBranchPicker">
          <text>切换</text>
          <u-icon name="arrow-down" size="12" color="#2979ff" />
        </view>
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

    <!-- 内容区（独立滚动） -->
    <view class="content">
      <view v-if="loading" class="center">
        <u-loading-icon mode="circle" />
      </view>

      <u-empty v-else-if="!list.length" mode="list" text="空目录" margin-top="80" />

      <scroll-view
        v-else
        scroll-y
        class="list-scroll"
        :refresher-enabled="true"
        :refresher-triggered="refreshing"
        refresher-background="#f5f6f8"
        @refresherrefresh="onRefresh">
        <view class="list">
          <view v-for="item in list" :key="item.path" class="list-item" :class="{ 'is-dir': item.type === 'dir' }" @click="onItemClick(item)">
            <view class="item-left">
              <u-icon :name="item.type === 'dir' ? 'folder' : 'file-text'" :color="item.type === 'dir' ? '#ffb300' : '#909399'" size="22" />
              <text class="item-name">{{ item.name }}</text>
            </view>
            <view class="item-right">
              <u-icon v-if="item.type === 'dir'" name="arrow-right" size="14" color="#c0c4cc" />
              <view class="more-btn" @click.stop="openActions(item)">
                <u-icon name="more-dot-fill" size="22" color="#909399" />
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 底部工具栏 -->
    <view class="footer">
      <u-button text="新建" size="normal" custom-style="flex:1;margin-right:12rpx" @click="openCreate('file')" />
      <u-button text="发布" size="normal" custom-style="flex:1;margin-right:12rpx" @click="openPublish" />
      <u-button type="primary" text="打包部署" size="normal" custom-style="flex:1" :disabled="buildRunning" @click="openBuildPanel" />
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

          <view v-if="branches.tags.length" class="group">
            <view class="group-label">标签 ({{ branches.tags.length }})</view>
            <view v-for="t in branches.tags" :key="'t-' + t" class="tag-item">
              <u-icon name="bookmark" size="14" color="#ff9800" />
              <text class="tag-text">{{ t }}</text>
              <text v-if="t === currentTag" class="tag-current">当前</text>
            </view>
          </view>

          <view v-if="!branches.local.length && !branches.remote.length && !branches.tags.length" class="branch-empty">暂无分支或标签</view>
        </scroll-view>

        <view class="branch-actions-close">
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
        <u-input v-model="createName" :placeholder="createType === 'file' ? '例如：index.md' : '例如：docs'" />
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
            <u-input v-model="publishForm.message" placeholder="例如：feat: 更新若干文章" maxlength="200" show-word-limit />
          </u-form-item>
          <u-form-item label="发布标签（可选）">
            <u-input v-model="publishForm.tag" placeholder="例如：bm-blog-1，留空则不打标签" />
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
  import { onLoad, onShow } from '@dcloudio/uni-app';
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
    deployEnv?: 'dev' | 'prod' | null;
  }

  const repoId = ref('');
  const repoName = ref('');
  const currentPath = ref('');
  const list = ref<TreeItem[]>([]);
  const loading = ref(false);
  const refreshing = ref(false);

  // ---- 拉取 ----
  const pulling = ref(false);

  // ---- 分支 ----
  const currentBranch = ref('');
  const currentTag = ref('');
  const branchVisible = ref(false);
  const branches = reactive({
    local: [] as string[],
    remote: [] as string[],
    tags: [] as string[],
  });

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
        return '移动端 H5'; // ← 新增
      default:
        return '打包';
    }
  });

  let inited = false;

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

  /** scroll-view 内部下拉刷新 */
  async function onRefresh() {
    refreshing.value = true;
    try {
      await Promise.all([loadBranches(), loadDir()]);
    } finally {
      refreshing.value = false;
    }
  }

  // ============ 分支 ============
  async function loadBranches() {
    try {
      const res = await reposApi.getBranches(repoId.value);
      const data = res?.data ?? res ?? {};
      currentBranch.value = data.current || '';
      currentTag.value = data.currentTag || '';
      branches.local = Array.isArray(data.local) ? data.local : [];
      branches.remote = Array.isArray(data.remote) ? data.remote : [];
      branches.tags = Array.isArray(data.tags) ? data.tags : [];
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
          uni.showModal({ title: '切换失败', content: detail || msg, showCancel: false });
        }
      },
    });
  }

  // ============ 拉取 ============
  function handlePull() {
    if (pulling.value) return;
    uni.showModal({
      title: '拉取远端',
      content: '将从远端拉取最新代码。若本地存在未提交改动，拉取可能失败，是否继续？',
      success: async (r) => {
        if (!r.confirm) return;
        pulling.value = true;
        uni.showLoading({ title: '拉取中...', mask: true });
        try {
          const res = await reposApi.pull(repoId.value);
          const data = res?.data ?? res ?? {};
          uni.hideLoading();
          const msg = data?.message || '拉取完成';
          uni.showToast({ title: msg, icon: 'success' });
          await Promise.all([loadBranches(), loadDir()]);
        } catch (e: any) {
          uni.hideLoading();
          const detail = e?.response?.data?.detail;
          const msg = e?.response?.data?.message || '拉取失败';
          uni.showModal({ title: '拉取失败', content: detail || msg, showCancel: false });
        } finally {
          pulling.value = false;
        }
      },
    });
  }

  // ============ 目录 ============
  async function loadDir() {
    loading.value = true;
    try {
      const res = await reposApi.getTree(repoId.value, { path: currentPath.value });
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
      uni.showModal({ title: '发布失败', content: detail || msg, showCancel: false });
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

  // ============ 打包 / 部署 ============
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

  /** 移动端 H5 打包 */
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
    buildRunning.value = true;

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
      const res = await reposApi.startAdminMobileBuild(repoId.value);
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
      buildRunning.value = false;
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
    buildRunning.value = true;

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
      const buildRes = await reposApi.startBuild(repoId.value, type);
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

        const deployRes = await reposApi.deployBuild(repoId.value, 'node-server', { env });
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
      buildRunning.value = false;
    }
  }

  async function executeDeployOnly(env: 'dev' | 'prod') {
    buildRunning.value = true;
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
      const res = await reposApi.deployBuild(repoId.value, 'node-server', { env });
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
      buildRunning.value = false;
    }
  }

  function onProgressClose() {
    if (buildTask.status === 'running') {
      uni.showToast({ title: '任务进行中，请稍候', icon: 'none' });
      return;
    }
    progressVisible.value = false;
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
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #f5f6f8;
    box-sizing: border-box;
  }

  .branch-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx 30rpx;
    background: #fff;
    border-bottom: 1rpx solid #f2f2f2;
    flex-shrink: 0;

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

    .branch-actions {
      display: flex;
      align-items: center;
      flex-shrink: 0;
      margin-left: 16rpx;
      gap: 12rpx;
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
      gap: 6rpx;

      &.pull {
        background: #f0fdf4;
        color: #19be6b;
      }
    }

    .tag-badge {
      display: flex;
      align-items: center;
      margin-left: 12rpx;
      padding: 2rpx 12rpx;
      background: #ff9800;
      border-radius: 20rpx;
      flex-shrink: 0;

      .tag-text {
        margin-left: 4rpx;
        font-size: 20rpx;
        color: #fff;
        line-height: 1.4;
        max-width: 200rpx;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }

  .breadcrumb {
    display: flex;
    align-items: center;
    white-space: nowrap;
    padding: 20rpx 30rpx;
    background: #fff;
    border-bottom: 1rpx solid #eee;
    flex-shrink: 0;

    .crumb {
      font-size: 26rpx;
      color: #2979ff;
      padding: 0 8rpx;
      flex-shrink: 0;
    }
  }

  .content {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .center {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .list-scroll {
    flex: 1;
    min-height: 0;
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

      .u-icon + .more-btn {
        margin-left: 24rpx;
      }
    }

    .more-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 8rpx;
      margin-left: 16rpx;
      border-radius: 8rpx;

      &:active {
        background: #f0f2f5;
      }
    }
  }

  .footer {
    flex-shrink: 0;
    display: flex;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
    z-index: 10;
  }

  /* ---------- 分支弹窗 ---------- */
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

    .branch-actions-close {
      padding: 20rpx 0;
    }

    .tag-item {
      display: flex;
      align-items: center;
      padding: 22rpx 24rpx;
      background: #fff;
      border-bottom: 1rpx solid #f2f2f2;

      .tag-text {
        margin-left: 12rpx;
        flex: 1;
        min-width: 0;
        font-size: 26rpx;
        color: #303133;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .tag-current {
        flex-shrink: 0;
        padding: 2rpx 10rpx;
        font-size: 20rpx;
        color: #ff9800;
        border: 1rpx solid #ff9800;
        border-radius: 4rpx;
      }
    }
  }

  /* ---------- 新建弹窗 ---------- */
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

  /* ---------- 发布弹窗 ---------- */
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
