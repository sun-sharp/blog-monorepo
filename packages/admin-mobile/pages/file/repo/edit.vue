<template>
  <view class="page">
    <!-- 头部固定 -->
    <view class="file-path">{{ filePath }}</view>

    <view v-if="loading" class="center">
      <u-loading mode="circle"></u-loading>
    </view>

    <view v-else-if="loadError" class="center">
      <u-empty mode="data" :text="loadError" margin-top="80" />
    </view>

    <!-- 编辑区：flex:1，作为 textarea 的容器撑满 -->
    <view v-else class="editor">
      <u-textarea v-model="content" placeholder="请输入文件内容" :maxlength="-1" count :height="inputHeight" confirm-type="return" />
    </view>

    <!-- 底部按钮：不再 fixed，作为 flex 子项自然落底 -->
    <view class="footer">
      <u-button type="primary" text="保存" :loading="saving" :disabled="loading" custom-style="flex:1" @click="handleSave" />
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  const repoId = ref('');
  const filePath = ref('');
  const content = ref('');
  const originalContent = ref('');
  const loading = ref(false);
  const loadError = ref('');
  const saving = ref(false);

  // 简单粗暴：视口高度 - 头尾大约占位
  // H5 端 .page 是 height:100%（比视口矮），算出来偏大就把减数调大，比如 280 / 300
  const inputHeight = computed(() => {
    let h = 600;
    try {
      if (typeof window !== 'undefined' && window.innerHeight) {
        h = window.innerHeight;
      } else {
        h = uni.getSystemInfoSync().windowHeight || 600;
      }
    } catch {
      h = 600;
    }
    // #ifdef H5
    return `${Math.max(h - 280, 200)}px`;
    // #endif
    // #ifndef H5
    return `${Math.max(h - 200, 200)}px`;
    // #endif
  });

  onLoad(async (options) => {
    repoId.value = options?.repoId || '';
    filePath.value = decodeURIComponent(options?.path || '');
    if (!repoId.value || !filePath.value) {
      loadError.value = '参数错误';
      return;
    }
    await loadFile();
  });

  async function loadFile() {
    loading.value = true;
    loadError.value = '';
    try {
      const res = await reposApi.getFile(repoId.value, { path: filePath.value });
      const data = (res as any)?.data ?? res;
      content.value = (data as any)?.content ?? '';
      originalContent.value = content.value;
    } catch (e: any) {
      console.error('[edit] 读取失败', e);
      loadError.value = e?.response?.data?.detail || e?.response?.data?.message || e?.message || '读取文件失败';
    } finally {
      loading.value = false;
    }
  }

  async function handleSave() {
    if (saving.value) return;
    saving.value = true;
    try {
      await reposApi.writeFile(repoId.value, {
        path: filePath.value,
        content: content.value,
      });
      originalContent.value = content.value;
      uni.showToast({ title: '已保存', icon: 'success' });
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || '保存失败';
      uni.showToast({ title: msg, icon: 'none' });
    } finally {
      saving.value = false;
    }
  }
</script>

<style lang="scss" scoped>
  .page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    overflow: hidden;
    background: #fff;
    box-sizing: border-box;
    overscroll-behavior-y: contain;
  }

  .file-path {
    flex-shrink: 0;
    padding: 20rpx 30rpx;
    font-size: 24rpx;
    color: #909399;
    background: #f5f6f8;
    word-break: break-all;
  }

  .center {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding-top: 120rpx;
  }

  .editor {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    padding: 20rpx 30rpx;
    box-sizing: border-box;
    overscroll-behavior: contain;
  }

  .footer {
    flex-shrink: 0;
    display: flex;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background: #fff;
    box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
  }
</style>
