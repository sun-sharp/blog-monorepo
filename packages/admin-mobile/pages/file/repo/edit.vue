<template>
  <view class="page">
    <view class="file-path">{{ filePath }}</view>

    <view v-if="loading" class="center">
      <u-loading mode="circle"></u-loading>
    </view>

    <view v-else-if="loadError" class="center">
      <u-empty mode="data" :text="loadError" margin-top="80" />
    </view>

    <view v-else class="editor">
      <u-textarea v-model="content" placeholder="请输入文件内容" :maxlength="-1" count height="1200rpx" confirm-type="return" />
    </view>

    <view class="footer">
      <u-button type="primary" text="保存" :loading="saving" :disabled="loading" custom-style="flex:1" @click="handleSave" />
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  const repoId = ref('');
  const filePath = ref('');
  const content = ref('');
  const originalContent = ref('');
  const loading = ref(false);
  const loadError = ref('');
  const saving = ref(false);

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
      const data = res?.data ?? res;
      content.value = data?.content ?? '';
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
    min-height: 100vh;
    background: #fff;
    padding-bottom: 160rpx;
    box-sizing: border-box;
  }

  .file-path {
    padding: 20rpx 30rpx;
    font-size: 24rpx;
    color: #909399;
    background: #f5f6f8;
    word-break: break-all;
  }

  .center {
    display: flex;
    justify-content: center;
    padding-top: 120rpx;
  }

  .editor {
    padding: 20rpx 30rpx;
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
</style>
