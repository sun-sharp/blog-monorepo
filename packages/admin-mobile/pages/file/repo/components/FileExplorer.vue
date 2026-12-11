<template>
  <view class="file-explorer">
    <!-- 面包屑 -->
    <scroll-view scroll-x class="breadcrumb" :show-scrollbar="false">
      <view class="breadcrumb-cont">
        <view class="crumb" @click="goTo('')">根目录</view>
        <template v-for="(seg, idx) in pathSegments" :key="idx">
          <u-icon name="arrow-right" size="14" color="#999" />
          <view class="crumb" @click="goTo(segmentPath(idx))">{{ seg }}</view>
        </template>
      </view>
    </scroll-view>

    <!-- 内容区（独立滚动） -->
    <view class="content">
      <view v-if="loading" class="center">
        <u-loading mode="circle"></u-loading>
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

    <!-- 新建输入弹窗 -->
    <u-popup v-model="createVisible" mode="center" round="16" @close="createVisible = false">
      <view class="create-panel">
        <view class="create-title">
          {{ createType === 'file' ? '新建文件' : '新建目录' }}
        </view>
        <view class="create-sub">位置：{{ currentPath || '根目录' }}</view>
        <u-input v-model="createName" :placeholder="createType === 'file' ? '例如：index.md' : '例如：docs'" />
        <view class="create-actions">
          <u-button plain size="medium" text="取消" @click="createVisible = false" />
          <u-button size="medium" type="primary" text="确认" :loading="creating" @click="confirmCreate" />
        </view>
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed, onMounted } from 'vue';
  import { reposApi } from '../../../../api';

  interface TreeItem {
    name: string;
    path: string;
    type: 'dir' | 'file';
  }

  const props = defineProps<{ repoId: string }>();
  const emit = defineEmits<{ (e: 'refresh'): void }>();

  const currentPath = ref('');
  const list = ref<TreeItem[]>([]);
  const loading = ref(false);
  const refreshing = ref(false);

  const createVisible = ref(false);
  const createType = ref<'file' | 'dir'>('file');
  const createName = ref('');
  const creating = ref(false);

  const pathSegments = computed(() => (currentPath.value ? currentPath.value.split('/').filter(Boolean) : []));

  function segmentPath(idx: number) {
    return pathSegments.value.slice(0, idx + 1).join('/');
  }

  onMounted(() => {
    if (props.repoId) loadDir();
  });

  async function onRefresh() {
    refreshing.value = true;
    try {
      await loadDir();
      emit('refresh');
    } finally {
      refreshing.value = false;
    }
  }

  async function loadDir() {
    if (!props.repoId) return;
    loading.value = true;
    try {
      const res = await reposApi.getTree(props.repoId, { path: currentPath.value });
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
      url: `/pages/file/repo/edit?repoId=${props.repoId}&path=${encodeURIComponent(item.path)}`,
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
            await reposApi.removeDir(props.repoId, { path: item.path });
          } else {
            await reposApi.removeFile(props.repoId, { path: item.path });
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
        await reposApi.writeFile(props.repoId, { path: fullPath, content: '' });
        uni.showToast({ title: '文件已创建', icon: 'success' });
      } else {
        await reposApi.mkdir(props.repoId, { path: fullPath });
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

  // ============ 对外暴露 ============
  /** 刷新当前目录 */
  function reload() {
    loadDir();
  }

  /** 重置到根目录 */
  function reset() {
    currentPath.value = '';
    loadDir();
  }

  /**
   * 处理物理返回键 / 浏览器返回
   * @returns true  表示已消费（阻止页面返回）
   *          false 表示当前在根目录，交由页面继续返回上一页
   */
  function handleBack(): boolean {
    // 1) 优先关闭新建弹窗
    if (createVisible.value) {
      createVisible.value = false;
      return true;
    }
    // 2) 子目录 -> 返回上一级
    if (currentPath.value) {
      const segs = currentPath.value.split('/').filter(Boolean);
      segs.pop();
      currentPath.value = segs.join('/');
      loadDir();
      return true;
    }
    // 3) 已在根目录，允许页面返回
    return false;
  }

  defineExpose({ openCreate, reload, reset, handleBack });
</script>

<style lang="scss" scoped>
  .file-explorer {
    flex: 1;
    height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .breadcrumb {
    background: #fff;
    border-bottom: 1rpx solid #eee;
    padding: 20rpx 30rpx;
    box-sizing: border-box;

    &-cont {
      display: flex;
      align-items: center;
    }

    .crumb {
      font-size: 26rpx;
      color: $u-type-primary;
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
    background: var(--y-card-bg);
    padding: 16rpx 0;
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
      color: $u-main-color;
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
</style>
