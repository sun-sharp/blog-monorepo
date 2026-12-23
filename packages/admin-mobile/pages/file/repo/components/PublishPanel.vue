<template>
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
</template>

<script setup lang="ts">
  import { ref, reactive } from 'vue';
  import { reposApi } from '../../../../api';
  import { useToast } from '../../../../uni_modules/uview-pro';
  import { useLoadingStore } from '../../../../store/modules/loading';
  import { useModal } from '../../../../uni_modules/uview-pro';

  const toast = useToast();
  const loading = useLoadingStore();
  const modal = useModal();

  interface ChangeFile {
    path: string;
    type: string;
    label: string;
    code: string;
  }

  const props = defineProps<{ repoId: string }>();
  const emit = defineEmits<{ (e: 'published'): void }>();

  const publishVisible = ref(false);
  const publishing = ref(false);
  const statusLoading = ref(false);
  const publishForm = reactive({ message: '', tag: '' });

  const changeFiles = ref<ChangeFile[]>([]);
  const isClean = ref(true);
  const aheadCount = ref(0);
  const behindCount = ref(0);

  async function refreshStatus() {
    const res = await reposApi.getStatus(props.repoId);
    const data = res?.data ?? res ?? {};
    changeFiles.value = data.files || [];
    isClean.value = data.clean ?? true;
    aheadCount.value = data.ahead || 0;
    behindCount.value = data.behind || 0;
  }

  async function openPublish() {
    statusLoading.value = true;
    loading.show('检查变更...');
    try {
      await refreshStatus();
      loading.hide();
    } catch (e) {
      loading.hide();
      console.error('获取状态失败', e);
      toast.error('获取变更失败');
      return;
    } finally {
      statusLoading.value = false;
    }

    if (isClean.value) {
      toast.show('没有变更需要发布');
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
      await reposApi.commitPush(props.repoId, { message });

      const tag = publishForm.tag.trim();
      if (tag) {
        await reposApi.addTag(props.repoId, { tag });
        await reposApi.pushTag(props.repoId, { tag });
      }

      uni.hideLoading();
      uni.showToast({ title: '发布成功', icon: 'success' });
      publishVisible.value = false;
      changeFiles.value = [];
      aheadCount.value = 0;
      behindCount.value = 0;
      emit('published');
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
  const doDiscardFile = async (f: ChangeFile) => {
    loading.show('还原中...'); // 替代 uni.showLoading

    try {
      await reposApi.discardFile(props.repoId, { path: f.path });
      loading.hide(); // 先隐藏 loading 再提示，避免被遮罩挡住
      toast.success('已还原'); // 替代 uni.showToast({ icon: 'success' })

      await refreshStatus();
      if (isClean.value) {
        publishVisible.value = false;
        emit('published');
      }
    } catch (e: any) {
      loading.hide();
      const msg = e?.response?.data?.detail || e?.response?.data?.message || '还原失败';
      toast.error(msg); // 替代 uni.showToast({ icon: 'none' })
    }
  };

  function handleDiscardFile(ft: ChangeFile) {
    modal.confirm({
      title: '还原文件',
      content: `确定还原「${ft.path}」？该文件的所有改动将被丢弃。`,
      confirmText: '还原',
      cancelText: '取消',
      confirmColor: '#e54d42', // 危险操作，保留红色确认按钮
      onConfirm: () => doDiscardFile(ft),
    });
  }

  const doDiscardAll = async () => {
    loading.show('还原中...'); // 替代 uni.showLoading

    try {
      await reposApi.discardAll(props.repoId);
      loading.hide(); // 先隐藏 loading，再弹 toast，避免被遮罩挡住
      toast.success('已全部还原'); // 替代 uni.showToast({ icon: 'success' })

      changeFiles.value = [];
      isClean.value = true;
      aheadCount.value = 0;
      behindCount.value = 0;
      publishVisible.value = false;
      emit('published');
    } catch (e: any) {
      loading.hide();
      const msg = e?.response?.data?.detail || e?.response?.data?.message || '还原失败';
      toast.error(msg); // 替代 uni.showToast({ icon: 'none' })
    }
  };

  function handleDiscardAll() {
    modal.confirm({
      title: '全部还原',
      content: `确定还原全部 ${changeFiles.value.length} 个文件的改动？此操作不可恢复。`,
      confirmText: '全部还原',
      cancelText: '取消',
      confirmColor: '#e54d42', // 保留红色危险按钮配色
      onConfirm: () => doDiscardAll(),
    });
  }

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

  defineExpose({ openPublish });
</script>

<style lang="scss" scoped>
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
</style>
