<template>
  <view class="page">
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
      <u-button text="新建文件" size="normal" custom-style="flex:1;margin-right:16rpx" @click="openCreate('file')" />
      <u-button text="新建目录" size="normal" custom-style="flex:1;margin-right:16rpx" @click="openCreate('dir')" />
      <u-button type="primary" text="仓库发布" size="normal" custom-style="flex:1" @click="openPublish" />
    </view>

    <!-- 新建输入弹窗 -->
    <u-popup v-model="createVisible" mode="center" round="16">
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
        <view class="publish-tip">将提交当前工作区所有改动</view>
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
  </view>
</template>

<script setup lang="ts">
  import { ref, reactive, computed } from 'vue';
  import { onLoad, onShow, onPullDownRefresh } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  interface TreeItem {
    name: string;
    path: string;
    type: 'dir' | 'file';
  }

  const repoId = ref('');
  const repoName = ref('');
  const currentPath = ref('');
  const list = ref<TreeItem[]>([]);
  const loading = ref(false);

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

  let inited = false;

  onLoad((options) => {
    repoId.value = options?.repoId || '';
    repoName.value = decodeURIComponent(options?.repoName || '');
    if (repoName.value) {
      uni.setNavigationBarTitle({ title: repoName.value });
    }
    if (repoId.value) {
      loadDir();
      inited = true;
    } else {
      uni.showToast({ title: '缺少仓库ID', icon: 'none' });
    }
  });

  // 返回本页时刷新（编辑页可能保存了内容）
  onShow(() => {
    if (inited) loadDir();
  });

  onPullDownRefresh(async () => {
    await loadDir();
    uni.stopPullDownRefresh();
  });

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

  // ---------- 更多操作：删除 ----------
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
          // 目录非空时后端会返回 entries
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

  // ---------- 新建 ----------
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
    // 当前目录同名检查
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

  // ---------- 仓库发布 ----------
  function openPublish() {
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
      // 整个仓库提交并推送
      await reposApi.commitPush(repoId.value, { message });

      const tag = publishForm.tag.trim();
      if (tag) {
        await reposApi.addTag(repoId.value, { tag });
        await reposApi.pushTag(repoId.value, { tag });
      }

      uni.hideLoading();
      uni.showToast({ title: '发布成功', icon: 'success' });
      publishVisible.value = false;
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
</script>

<style lang="scss" scoped>
  .page {
    min-height: 100vh;
    background: #f5f6f8;
    padding-bottom: 160rpx;
    box-sizing: border-box;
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
      display: flex;
      align-items: center;
      flex-shrink: 0;
      margin-left: 20rpx;

      .u-icon + .u-icon {
        margin-left: 24rpx;
      }
    }
  }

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

  .publish-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));

    .publish-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      color: #303133;
    }
    .publish-tip {
      margin-top: 8rpx;
      margin-bottom: 30rpx;
      font-size: 24rpx;
      color: #e6a23c;
      text-align: center;
    }
    .publish-actions {
      display: flex;
      margin-top: 40rpx;
    }
  }
</style>
