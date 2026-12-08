<template>
  <view class="page">
    <view v-if="loading" class="center">
      <u-loading mode="circle"></u-loading>
    </view>

    <u-empty v-else-if="!list.length" mode="list" text="还没有登记仓库" margin-top="80" />

    <view v-else class="list">
      <view v-for="repo in list" :key="repo._id" class="repo-item" @click="goFiles(repo)">
        <view class="repo-left">
          <u-icon name="server-fill" size="24" color="#2979ff" />
          <view class="repo-info">
            <view class="repo-name">{{ repo.name }}</view>
            <view class="repo-path">{{ repo.localPath }}</view>
            <view class="repo-meta">
              <text>{{ repo.branch }}</text>
              <text v-if="repo.lastSyncAt">· {{ formatTime(repo.lastSyncAt) }}</text>
            </view>
          </view>
        </view>
        <u-icon name="arrow-right" size="14" color="#c0c4cc" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { onShow, onPullDownRefresh } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  const list = ref<any[]>([]);
  const loading = ref(false);

  onShow(() => {
    loadList();
  });

  onPullDownRefresh(async () => {
    await loadList();
    uni.stopPullDownRefresh();
  });

  async function loadList() {
    loading.value = true;
    try {
      const res = await reposApi.getRepos();
      list.value = res?.data ?? res ?? [];
    } catch (e) {
      console.error('加载仓库失败', e);
      list.value = [];
      uni.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      loading.value = false;
    }
  }

  function goFiles(repo: any) {
    uni.navigateTo({
      url: `/pages/file/repo/files?repoId=${repo._id}&repoName=${encodeURIComponent(repo.name)}`,
    });
  }

  function formatTime(t: string | Date) {
    if (!t) return '';
    const d = new Date(t);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
</script>

<style lang="scss" scoped>
  .page {
    min-height: 100vh;
    background: #f5f6f8;
  }
  .center {
    display: flex;
    justify-content: center;
    padding-top: 120rpx;
  }
  .list {
    padding: 20rpx 0;
  }
  .repo-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 20rpx 30rpx;
    padding: 30rpx;
    background: #fff;
    border-radius: 16rpx;
    box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);

    &:active {
      background: #fafafa;
    }

    .repo-left {
      display: flex;
      align-items: flex-start;
      flex: 1;
      min-width: 0;
    }
    .repo-info {
      margin-left: 20rpx;
      flex: 1;
      min-width: 0;
    }
    .repo-name {
      font-size: 30rpx;
      font-weight: 600;
      color: #303133;
    }
    .repo-path {
      margin-top: 6rpx;
      font-size: 22rpx;
      color: #909399;
      word-break: break-all;
    }
    .repo-meta {
      margin-top: 8rpx;
      font-size: 22rpx;
      color: #c0c4cc;
    }
  }
</style>
