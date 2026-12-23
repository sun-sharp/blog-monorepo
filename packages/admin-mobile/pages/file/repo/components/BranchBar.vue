<template>
  <view class="branch-bar-wrapper">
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
  </view>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue';
  import { reposApi } from '../../../../api';
  import { useToast } from '../../../../uni_modules/uview-pro';
  import { useLoadingStore } from '../../../../store/modules/loading';
  import { useModal } from '../../../../uni_modules/uview-pro';

  const toast = useToast();
  const loading = useLoadingStore();
  const modal = useModal();

  const props = defineProps<{ repoId: string }>();
  const emit = defineEmits<{
    (e: 'branch-changed'): void;
    (e: 'pulled'): void;
  }>();

  const pulling = ref(false);
  const currentBranch = ref('');
  const currentTag = ref('');
  const branchVisible = ref(false);
  const branches = reactive({
    local: [] as string[],
    remote: [] as string[],
    tags: [] as string[],
  });

  onMounted(() => {
    if (props.repoId) loadBranches();
  });

  async function loadBranches() {
    if (!props.repoId) return;
    try {
      const res = await reposApi.getBranches(props.repoId);
      const data = res?.data ?? res ?? {};
      currentBranch.value = data.current || '';
      currentTag.value = data.currentTag || '';
      branches.local = Array.isArray(data.local) ? data.local : [];
      branches.remote = Array.isArray(data.remote) ? data.remote : [];
      branches.tags = Array.isArray(data.tags) ? data.tags.reverse() : [];
    } catch (e) {
      console.error('加载分支失败', e);
    }
  }

  function openBranchPicker() {
    branchVisible.value = true;
  }

  const doCheckout = async (target: string) => {
    branchVisible.value = false;
    loading.show('切换中...'); // 替代 uni.showLoading

    try {
      const res = await reposApi.checkout(props.repoId, { branch: target });
      const newBranch = res?.data?.branch ?? res?.branch ?? target;
      currentBranch.value = newBranch;

      loading.hide(); // 替代 uni.hideLoading
      toast.success(`已切换到 ${newBranch}`); // 替代 uni.showToast({ icon: 'success' })

      await loadBranches();
      emit('branch-changed');
    } catch (e: any) {
      loading.hide(); // 替代 uni.hideLoading
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || '切换分支失败';

      // 错误提示使用 modal.show（单按钮模式）
      modal.show({
        title: '切换失败',
        content: detail || msg,
        confirmText: '知道了',
      });
    }
  };

  function selectBranch(target: string) {
    if (target === currentBranch.value) {
      branchVisible.value = false;
      return;
    }
    modal.confirm({
      title: '切换分支',
      content: `确定切换到「${target}」？当前目录层级会重置到根目录。`,
      confirmText: '切换',
      cancelText: '再想想',
      onConfirm: () => doCheckout(target),
    });
  }

  const doPull = async () => {
    pulling.value = true;
    loading.show('拉取中...'); // 替代 uni.showLoading

    try {
      const res = await reposApi.pull(props.repoId);
      const data = res?.data ?? res ?? {};
      const msg = data?.message || '拉取完成';
      toast.success(msg); // 替代 uni.showToast({ icon: 'success' })
      await loadBranches();
      emit('pulled');
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      const msg = e?.response?.data?.message || '拉取失败';
      modal.show({
        // 单按钮模式，替代 showCancel: false
        title: '拉取失败',
        content: detail || msg,
        confirmText: '知道了',
      });
    } finally {
      loading.hide(); // 统一在 finally 隐藏，避免 try/catch 各写一次
      pulling.value = false;
    }
  };

  function handlePull() {
    if (pulling.value) return;
    modal.confirm({
      title: '拉取远端',
      content: '将从远端拉取最新代码。若本地存在未提交改动，拉取可能失败，是否继续？',
      confirmText: '继续拉取',
      cancelText: '取消',
      onConfirm: () => doPull(),
    });
  }

  defineExpose({ loadBranches });
</script>

<style lang="scss" scoped>
  .branch-bar-wrapper {
    flex-shrink: 0;
  }

  .branch-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx 30rpx;
    background: var(--y-card-bg, #ffffff);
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
      color: #999;
    }
    .branch-name {
      margin-left: 12rpx;
      font-size: 28rpx;
      color: $u-type-primary;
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
      color: $u-type-primary;
      gap: 6rpx;

      &.pull {
        background: #f0fdf4;
        color: $u-type-success;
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
</style>
