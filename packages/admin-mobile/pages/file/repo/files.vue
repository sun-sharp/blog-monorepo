<template>
  <view class="page">
    <BranchBar ref="branchRef" :repo-id="repoId" @branch-changed="onBranchChanged" @pulled="onPulled" />

    <FileExplorer ref="fileRef" :repo-id="repoId" @refresh="onPulled" />

    <!-- 底部工具栏 -->
    <view class="footer" :class="{ dark: isDark }">
      <view class="action-btn" @click="fileRef?.openCreate('dir')">
        <u-icon name="wenjianjia" size="30" :color="primaryColor" custom-prefix="sharp-icon" />
        <text class="action-text">新建目录</text>
      </view>
      <view class="action-btn" @click="fileRef?.openCreate('file')">
        <u-icon name="file-text" size="30" :color="primaryColor" />
        <text class="action-text">新建文件</text>
      </view>
      <view class="action-btn" @click="publishRef?.openPublish()">
        <u-icon name="fabu1" size="40" :color="primaryColor" custom-prefix="sharp-icon" />
        <text class="action-text">发布</text>
      </view>
      <view class="action-btn" @click="buildRef?.openBuildPanel()">
        <u-icon name="bushu" size="30" :color="buildRunning ? '#4ad96280' : '#4cd964'" custom-prefix="sharp-icon" />
        <text :class="['action-text', 'action-text-success', buildRunning ? 'action-text-disabled' : '']" class="">打包部署</text>
      </view>
    </view>

    <!-- 发布弹窗 -->
    <PublishPanel ref="publishRef" :repo-id="repoId" @published="onPublished" />

    <!-- 打包部署相关弹窗 -->
    <BuildDeploy ref="buildRef" :repo-id="repoId" @update:running="buildRunning = $event" />
  </view>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { onLoad, onShow, onBackPress } from '@dcloudio/uni-app';
  import BranchBar from './components/BranchBar.vue';
  import FileExplorer from './components/FileExplorer.vue';
  import PublishPanel from './components/PublishPanel.vue';
  import BuildDeploy from './components/BuildDeploy.vue';
  import { useAppTheme } from '../../../composables/useAppTheme.ts';

  const { isDark, primaryColor } = useAppTheme();

  const repoId = ref('');
  const repoName = ref('');
  const buildRunning = ref(false);

  const branchRef = ref<InstanceType<typeof BranchBar>>();
  const fileRef = ref<InstanceType<typeof FileExplorer>>();
  const publishRef = ref<InstanceType<typeof PublishPanel>>();
  const buildRef = ref<InstanceType<typeof BuildDeploy>>();

  let inited = false;

  onLoad((options) => {
    repoId.value = options?.repoId || '';
    repoName.value = decodeURIComponent(options?.repoName || '');
    if (repoName.value) {
      uni.setNavigationBarTitle({ title: repoName.value });
    }
    if (repoId.value) {
      inited = true;
    } else {
      uni.showToast({ title: '缺少仓库ID', icon: 'none' });
    }
  });

  onShow(() => {
    if (inited && repoId.value) {
      branchRef.value?.loadBranches();
      fileRef.value?.reload();
    }
  });

  /** 分支切换：重置目录到根 */
  function onBranchChanged() {
    fileRef.value?.reset();
  }

  /** 拉取成功：刷新当前目录 */
  function onPulled() {
    fileRef.value?.reload();
    branchRef.value?.loadBranches();
  }

  /** 发布成功：刷新目录，清空可能残留的状态 */
  function onPublished() {
    fileRef.value?.reload();
    branchRef.value?.loadBranches();
  }

  onBackPress(() => {
    // 交给文件浏览器处理：子目录时返回上一级
    if (fileRef.value?.handleBack()) {
      return true; // 已消费，阻止页面返回
    }
    // 根目录：放行，正常返回上一页
    return false;
  });
</script>

<style lang="scss" scoped>
  .page {
    height: 100vh;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: $u-bg-color;
    box-sizing: border-box;
  }

  .footer {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20rpx 24rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background-color: $u-bg-color;
    border-top: 1rpx solid #e5e5e5;
    transition: background-color 0.2s;
  }

  .action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4rpx;
    padding: 16rpx 8rpx;
    border-radius: 44rpx;
    min-width: 120rpx;

    &-disabled {
      opacity: 0.5;
      pointer-events: none;
    }
  }

  .action-text {
    font-size: $uni-font-size-base;
    color: $u-type-primary;
  }

  .action-text-success {
    color: $u-type-success;
  }

  .action-text-danger {
    color: $u-type-error;
  }

  .action-text-disabled {
    opacity: 0.5;
  }
</style>
