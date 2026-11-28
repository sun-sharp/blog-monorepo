<template>
  <view class="page">
    <!-- 面包屑：根目录 > docs > blog -->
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

        <!-- 文件夹：右箭头；文件：编辑按钮 -->
        <view class="item-right">
          <u-icon v-if="item.type === 'dir'" name="arrow-right" size="14" color="#c0c4cc" />
          <u-button v-else type="primary" size="small" text="编辑" :plain="true" @click.stop="goEdit(item)" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue';
  import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  interface TreeItem {
    name: string;
    path: string;
    type: 'dir' | 'file';
  }

  const repoId = ref('');
  const currentPath = ref(''); // 当前目录相对路径，'' 表示根
  const list = ref<TreeItem[]>([]);
  const loading = ref(false);

  // 面包屑分段
  const pathSegments = computed(() => (currentPath.value ? currentPath.value.split('/').filter(Boolean) : []));

  // 第 idx 段对应的完整路径
  function segmentPath(idx: number) {
    return pathSegments.value.slice(0, idx + 1).join('/');
  }

  onLoad((options) => {
    repoId.value = options?.repoId || '';
    if (repoId.value) {
      loadDir();
    } else {
      uni.showToast({ title: '缺少仓库ID', icon: 'none' });
    }
  });

  onPullDownRefresh(async () => {
    await loadDir();
    uni.stopPullDownRefresh();
  });

  // 加载当前目录
  async function loadDir() {
    loading.value = true;
    try {
      const res = await reposApi.getTree(repoId.value, {
        path: currentPath.value,
      });
      // 根据 capitalRequest 返回结构决定：
      // 若 request 封装返回的是完整响应，用 res.data
      // 若封装已剥离到业务数据，用 res
      list.value = res?.data ?? res ?? [];
    } catch (e) {
      console.error('加载目录失败', e);
      list.value = [];
      uni.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      loading.value = false;
    }
  }

  // 点击列表项：目录进入下级，文件进编辑页
  function onItemClick(item: TreeItem) {
    if (item.type === 'dir') {
      goTo(item.path);
    } else {
      goEdit(item);
    }
  }

  // 跳转到指定目录
  function goTo(path: string) {
    currentPath.value = path;
    loadDir();
  }

  // 进编辑页
  function goEdit(item: TreeItem) {
    uni.navigateTo({
      url: `/pages/file/repo/edit?repoId=${repoId.value}&path=${encodeURIComponent(item.path)}`,
    });
  }
</script>

<style lang="scss" scoped>
  .page {
    min-height: 100vh;
    background: #f5f6f8;
  }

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
      flex-shrink: 0;
      margin-left: 20rpx;
    }
  }
</style>
