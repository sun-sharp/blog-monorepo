<template>
  <!-- 外层从 scroll-view 改为 view，设为 flex 布局以限制高度 -->
  <view class="home-page" :class="{ dark: isDark }">
    
    <!-- 顶部固定区：快捷功能区 -->
    <view class="home-top-fixed">
      <view class="home-quick-nav card" :class="{ dark: isDark }">
        <text class="home-section-title" :class="{ dark: isDark }">快捷功能</text>
        <u-grid :col="4" :border="false">
          <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/blog/schedule/schedule')">
            <view class="nav-icon-wrap nav-icon-green">
              <u-icon name="calendar" size="40" color="#fff" />
            </view>
            <text class="nav-label" :class="{ dark: isDark }">日程</text>
          </u-grid-item>
          <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/finance/upload/upload')">
            <view class="nav-icon-wrap nav-icon-orange">
              <u-icon name="download" size="40" color="#fff" />
            </view>
            <text class="nav-label" :class="{ dark: isDark }">导入</text>
          </u-grid-item>
          <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/finance/summary/summary')">
            <view class="nav-icon-wrap nav-icon-blue">
              <u-icon name="grid" size="40" color="#fff" />
            </view>
            <text class="nav-label" :class="{ dark: isDark }">汇总</text>
          </u-grid-item>
          <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/system/statistics/statistics')">
            <view class="nav-icon-wrap nav-icon-purple">
              <u-icon name="trending-up" size="40" color="#fff" />
            </view>
            <text class="nav-label" :class="{ dark: isDark }">统计</text>
          </u-grid-item>
        </u-grid>
      </view>
    </view>

    <!-- 下方滚动区：仅用药组件，组件内部处理独立滚动 -->
    <view class="home-scroll-area">
      <MedicationRecord />
    </view>

  </view>
</template>

<script lang="ts" setup>
import { ref, watch, onMounted } from 'vue';
import { useUserStore } from '../../store';
import { useAppTheme } from '../../composables/useAppTheme';
import { consumeRefreshFlag } from '../../composables/useRefreshFlag';
// 引入新组件，路径按实际情况调整
import MedicationRecord from '../medication-record/medication-record.vue';

const props = defineProps<{ active: boolean }>();
const userStore = useUserStore();
const { isDark } = useAppTheme();
const inited = ref(false);

function navigateTo(url: string) {
  uni.navigateTo({ url });
}

function checkRefresh() {
  if (inited.value && consumeRefreshFlag('bill')) {
    // 刷新逻辑
  }
}

onMounted(() => {
  inited.value = true;
});

watch(
  () => props.active,
  (val) => {
    if (val && inited.value && userStore.getUserInfo.userId) {
      // 刷新逻辑
    }
  }
);

defineExpose({
  checkRefresh,
});
</script>

<style lang="scss" scoped>
/* 核心布局：使用 Flex 撑满全屏，防止外层滚动 */
.home-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  /* #ifdef H5 */
  height: 100%;
  /* #endif */
  overflow: hidden; 
  background-color: #f4f8fb; 
  
  &.dark {
    background-color: #121212;
  }
}

/* 顶部固定区 */
.home-top-fixed {
  flex-shrink: 0;
  padding: 0 20rpx;
  padding-top: 20rpx;
}

.home-quick-nav {
  /* 如果原本有背景色等样式保留即可 */
}

/* 底部剩余空间（交由子组件处理内部滚动） */
.home-scroll-area {
  flex: 1;
  height: 0;
  padding: 0 20rpx;
  overflow: hidden;
}

/* 原有导航图标样式 */
.home-section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1f2937;
  &.dark { color: $dark-text-color; }
}
.nav-icon-wrap {
  width: 88rpx;
  height: 88rpx;
  border-radius: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-icon-blue { background: linear-gradient(135deg, #4facfe, #007aff); }
.nav-icon-green { background: linear-gradient(135deg, #43e97b, #38f9d7); }
.nav-icon-orange { background: linear-gradient(135deg, #fa709a, #fee140); }
.nav-icon-purple { background: linear-gradient(135deg, #a18cd1, #fbc2eb); }
.nav-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-top: 14rpx;
  &.dark { color: $dark-text-color-2; }
}
</style>