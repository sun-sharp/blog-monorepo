<template>
  <view class="page">
    <!-- 文件路径 -->
    <view class="file-path">{{ filePath }}</view>

    <!-- 加载中 -->
    <view v-if="loading" class="center">
      <u-loading-icon mode="circle" />
    </view>

    <!-- 加载失败 -->
    <view v-else-if="loadError" class="center">
      <u-empty mode="data" :text="loadError" margin-top="80" />
    </view>

    <!-- 编辑区 -->
    <view v-else class="editor">
      <u-textarea v-model="content" placeholder="请输入文件内容" :maxlength="-1" count auto-height :height="editorHeight" border="none" />
    </view>

    <!-- 底部操作栏 -->
    <view class="footer">
      <u-button text="保存" :loading="saving" :disabled="publishing || loading" custom-style="flex:1;margin-right:20rpx" @click="handleSave" />
      <u-button type="primary" text="Git 发布" :loading="publishing" :disabled="saving || loading" custom-style="flex:1" @click="openPublish" />
    </view>

    <!-- 发布弹窗 -->
    <u-popup :show="publishVisible" mode="bottom" round="16" @close="closePublish">
      <view class="publish-panel">
        <view class="publish-title">发布到 Git</view>

        <u-form :model="publishForm" label-position="top">
          <u-form-item label="提交说明" required>
            <u-input v-model="publishForm.message" placeholder="例如：feat: 更新文章内容" maxlength="200" show-word-limit border="surround" />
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
  import { onLoad } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  const repoId = ref('');
  const filePath = ref(''); // 原始相对路径
  const content = ref('');
  const originalContent = ref(''); // 用于判断是否有改动
  const loading = ref(false);
  const loadError = ref('');
  const saving = ref(false);
  const publishing = ref(false);
  const publishVisible = ref(false);

  const publishForm = reactive({
    message: '',
    tag: '',
  });

  // 编辑区高度：屏幕高度减去路径栏、底部栏
  const editorHeight = computed(() => {
    const sys = uni.getSystemInfoSync();
    return sys.windowHeight - 140;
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

  // 读取文件
  async function loadFile() {
    loading.value = true;
    loadError.value = '';
    try {
      const res = await reposApi.getFile(repoId.value, { path: filePath.value });
      const data = res?.data ?? res;
      content.value = data?.content ?? '';
      originalContent.value = content.value;
    } catch (e: any) {
      console.error('读取文件失败', e);
      const detail = e?.response?.data?.detail || e?.response?.data?.message || e?.message || '读取文件失败';
      loadError.value = detail;
    } finally {
      loading.value = false;
    }
  }

  // 保存到工作区
  async function saveFile() {
    await reposApi.writeFile(repoId.value, {
      path: filePath.value,
      content: content.value,
    });
    originalContent.value = content.value;
  }

  // 保存按钮
  async function handleSave() {
    if (saving.value || publishing.value) return;
    saving.value = true;
    try {
      await saveFile();
      uni.showToast({ title: '已保存到工作区', icon: 'success' });
    } catch (e: any) {
      console.error('保存失败', e);
      const msg = e?.response?.data?.detail || e?.response?.data?.message || '保存失败';
      uni.showToast({ title: msg, icon: 'none' });
    } finally {
      saving.value = false;
    }
  }

  // 打开发布弹窗
  function openPublish() {
    if (loading.value) return;
    // 如果当前内容有改动，提示会一起提交
    publishForm.message = '';
    publishForm.tag = '';
    publishVisible.value = true;
  }

  function closePublish() {
    if (publishing.value) return;
    publishVisible.value = false;
  }

  // 确认发布：保存 → 提交推送 → 可选打标签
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
      // 1. 先保存，确保提交的是屏幕上看到的内容
      await saveFile();

      // 2. 提交并推送，只提交当前文件
      await reposApi.commitPush(repoId.value, {
        message,
        files: [filePath.value],
      });

      // 3. 可选：打标签并推送
      const tag = publishForm.tag.trim();
      if (tag) {
        await reposApi.addTag(repoId.value, { tag });
        await reposApi.pushTag(repoId.value, { tag });
      }

      uni.hideLoading();
      uni.showToast({ title: '发布成功', icon: 'success' });
      publishVisible.value = false;
      // 延迟返回列表页，让 toast 显示完
      setTimeout(() => {
        uni.navigateBack();
      }, 800);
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

  .publish-panel {
    padding: 40rpx 30rpx;
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));

    .publish-title {
      font-size: 32rpx;
      font-weight: 600;
      text-align: center;
      margin-bottom: 40rpx;
      color: #303133;
    }

    .publish-actions {
      display: flex;
      margin-top: 40rpx;
    }
  }
</style>
