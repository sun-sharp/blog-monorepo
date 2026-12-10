<template>
  <view class="mobile-page">
    <list-page
      ref="listPageRef"
      :api-fn="fetchRepos"
      search-placeholder="搜索仓库名称/路径"
      :search-key="searchKey"
    >
      <template #default="{ list }">
        <view
          v-for="repo in list"
          :key="repo._id"
          class="repo-item card"
          @click="goFiles(repo)"
        >
          <view class="repo-left">
            <u-icon name="server-fill" size="24" color="var(--y-primary-color, #2979ff)" />
            <view class="repo-info">
              <view class="repo-name">{{ repo.name }}</view>
              <view class="repo-path">{{ repo.localPath }}</view>
              <view class="repo-meta">
                <text>{{ repo.branch }}</text>
                <text v-if="repo.lastSyncAt">· {{ formatTime(repo.lastSyncAt) }}</text>
              </view>
            </view>
          </view>
          <u-icon name="arrow-right" size="14" color="var(--y-text-color-secondary, #c0c4cc)" />
        </view>
      </template>
    </list-page>
  </view>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';
  import ListPage from '../../../components/list-page/list-page.vue';

  const listPageRef = ref();
  const searchKey = 'name';

  // 适配 ListPage 的分页入参：仓库接口本身返回全量数组，这里做前端过滤 + 伪分页
  async function fetchRepos(params: any = {}) {
    const res = await reposApi.getRepos();
    const arr: any[] = res?.data ?? res ?? [];

    const keyword = (params?.[searchKey] ?? params?.keyword ?? '').toString().trim().toLowerCase();
    const list = keyword
      ? arr.filter(
          (r) =>
            (r.name || '').toLowerCase().includes(keyword) ||
            (r.localPath || '').toLowerCase().includes(keyword),
        )
      : arr;

    return { list, total: list.length };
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

  // 从详情页返回时刷新（与 user.vue 行为一致）
  onShow(() => {
    listPageRef.value?.refresh();
  });
</script>

<style lang="scss" scoped>
  .repo-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 20rpx 16rpx;
    padding: 30rpx;

    &:first-child {
      margin-top: 12rpx;
    }

    &:active {
      opacity: 0.85;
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
      color: $u-main-color;
    }

    .repo-path {
      margin-top: 6rpx;
      font-size: 22rpx;
      color: $u-tips-color;
      word-break: break-all;
    }

    .repo-meta {
      margin-top: 8rpx;
      font-size: 22rpx;
      color: $u-light-color;
    }
  }
</style>
