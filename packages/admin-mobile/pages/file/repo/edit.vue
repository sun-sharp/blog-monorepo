<template>
  <view class="page">
    <!-- 头部固定 -->
    <view class="file-path">{{ filePath }}</view>

    <!-- 工具栏：撤回 / 清空 / 保存，跟随路径一起固定 -->
    <view class="toolbar">
      <view class="toolbar-btn" @click="handleUndo">
        <u-icon name="reload" size="25" color="#606266"></u-icon>
        <text class="toolbar-label">撤回</text>
      </view>
      <view class="toolbar-btn" @click="handleClear">
        <u-icon name="trash" size="25" color="#f56c6c"></u-icon>
        <text class="toolbar-label">清空</text>
      </view>
      <view class="toolbar-btn" @click="handleSave">
        <u-loading v-if="saving" mode="circle" size="18"></u-loading>
        <u-icon v-else name="checkmark" size="25" color="#2979ff"></u-icon>
        <text class="toolbar-label">保存</text>
      </view>
    </view>

    <view v-if="loading" class="center">
      <u-loading mode="circle"></u-loading>
    </view>

    <view v-else-if="loadError" class="center">
      <u-empty mode="data" :text="loadError" margin-top="80" />
    </view>

    <!-- 编辑区 -->
    <view v-else class="editor">
      <u-textarea v-model="content" placeholder="请输入文件内容" :maxlength="-1" count :height="inputHeight" confirm-type="return" :clearable="false" />
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed, watch, nextTick } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { reposApi } from '../../../api';

  const repoId = ref('');
  const filePath = ref('');
  const content = ref('');
  const originalContent = ref('');
  const loading = ref(false);
  const loadError = ref('');
  const saving = ref(false);

  // ---- 撤回历史 ----
  const MAX_HISTORY = 15;
  const history = ref<string[]>([]); // 历史快照栈（存"修改前"的值）
  let lastRecorded = ''; // 上次已记录到历史里的内容
  let recordTimer: ReturnType<typeof setTimeout> | null = null;
  const isUndoing = ref(false); // 撤回中，避免把撤回动作再记入历史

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
    return `${Math.max(h - 220, 200)}px`;
    // #endif
    // #ifndef H5
    // eslint-disable-next-line no-unreachable
    return `${Math.max(h - 150, 200)}px`;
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
      // 初始化历史
      history.value = [];
      lastRecorded = content.value;
    } catch (e: any) {
      console.error('[edit] 读取失败', e);
      loadError.value = e?.response?.data?.detail || e?.response?.data?.message || e?.message || '读取文件失败';
    } finally {
      loading.value = false;
    }
  }

  // ---- 历史记录 ----
  function pushHistory(val: string) {
    if (history.value[history.value.length - 1] === val) return;
    history.value.push(val);
    if (history.value.length > MAX_HISTORY) {
      history.value.shift();
    }
  }

  // 把尚未落库的编辑块立即记录
  function flushRecord() {
    if (recordTimer) {
      clearTimeout(recordTimer);
      recordTimer = null;
    }
    if (content.value !== lastRecorded) {
      pushHistory(lastRecorded);
      lastRecorded = content.value;
    }
  }

  // 内容变化后 800ms 视为一个编辑块结束，记录修改前的值
  watch(content, (val) => {
    if (isUndoing.value) return;
    if (recordTimer) clearTimeout(recordTimer);
    recordTimer = setTimeout(() => {
      recordTimer = null;
      if (val !== lastRecorded) {
        pushHistory(lastRecorded);
        lastRecorded = val;
      }
    }, 800);
  });

  function handleUndo() {
    if (saving.value) return;
    flushRecord();
    if (!history.value.length) {
      uni.showToast({ title: '没有可撤回的操作', icon: 'none' });
      return;
    }
    const prev = history.value.pop()!;
    isUndoing.value = true;
    content.value = prev;
    lastRecorded = prev;
    nextTick(() => {
      isUndoing.value = false;
    });
  }

  function handleClear() {
    if (saving.value) return;
    if (!content.value) {
      uni.showToast({ title: '内容已为空', icon: 'none' });
      return;
    }
    uni.showModal({
      title: '提示',
      content: '确定要清空当前内容吗？（可通过撤回恢复）',
      confirmColor: '#f56c6c',
      success: (res) => {
        if (res.confirm) {
          content.value = '';
        }
      },
    });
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
    background: $u-bg-color;
    box-sizing: border-box;
    overscroll-behavior-y: contain;
  }

  .file-path {
    flex-shrink: 0;
    padding: 20rpx 30rpx;
    font-size: 24rpx;
    color: $u-content-color;
    background: $u-bg-gray-light;
    word-break: break-all;
  }

  /* 新增：工具栏固定在路径下面 */
  .toolbar {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 48rpx;
    padding: 16rpx 30rpx;
    background: $u-bg-color;
    border-bottom: 1rpx solid #ebeef5;
  }

  .toolbar-btn {
    display: flex;
    align-items: center;
    gap: 6rpx;
    padding: 6rpx 8rpx;
  }

  .toolbar-label {
    font-size: 30rpx;
    color: $u-content-color;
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
</style>
