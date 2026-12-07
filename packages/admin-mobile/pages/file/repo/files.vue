<template>
  <view class="page">
    <BranchBar
      ref="branchRef"
      :repo-id="repoId"
      @branch-changed="onBranchChanged"
      @pulled="onPulled" />

    <FileExplorer
      ref="fileRef"
      :repo-id="repoId"
      @refresh="onPulled" />

    <!-- 底部工具栏 -->
    <view class="footer">
      <u-button text="新建" size="normal" custom-style="flex:1;margin-right:12rpx" @click="fileRef?.openCreate('file')" />
      <u-button text="发布" size="normal" custom-style="flex:1;margin-right:12rpx" @click="publishRef?.openPublish()" />
      <u-button type="primary" text="打包部署" size="normal" custom-style="flex:1" :disabled="buildRunning" @click="buildRef?.openBuildPanel()" />
    </view>

    <!-- 发布弹窗 -->
    <PublishPanel ref="publishRef" :repo-id="repoId" @published="onPublished" />

    <!-- 打包部署相关弹窗 -->
    <BuildDeploy
      ref="buildRef"
      :repo-id="repoId"
      @update:running="buildRunning = $event" />
  </view>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import BranchBar from './components/BranchBar.vue';
  import FileExplorer from './components/FileExplorer.vue';
  import PublishPanel from './components/PublishPanel.vue';
  import BuildDeploy from './components/BuildDeploy.vue';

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

  .footer {
    flex-shrink: 0;
    display: flex;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
    z-index: 10;
  }
</style>