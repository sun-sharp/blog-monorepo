<template>
  <scroll-view scroll-y class="mine-page" :class="{ dark: isDark }">
    <view class="mine-head">
      <view class="mine-head-tools">
        <!-- 设置 -->
        <view class="mine-tool-btn" @click="goToSetting">
          <u-icon name="setting" size="40" :color="isDark ? '#fff' : '#333'" />
        </view>

        <!-- 主题色切换 -->
        <view class="mine-tool-btn" @click="openThemePanel">
          <view class="theme-dot" :style="{ background: currentThemePreview }" />
        </view>

        <!-- 暗色切换 -->
        <view class="mine-tool-btn" @click="toggleTheme">
          <u-icon
            :name="!isDark ? 'yueliang' : 'taiyang'"
            custom-prefix="sharp-icon"
            size="40"
            :color="!isDark ? '#333' : '#F9C626'"
          />
        </view>
      </view>
    </view>

    <!-- 顶部用户卡片 -->
    <view class="mine-card" :class="{ dark: isDark }">
      <u-avatar
        :src="getImgUrl(userInfo.avatar) || '/static/logo.png'"
        size="128"
        @click="navigateTo('/pages/setting/account/account')"
      />
      <text class="mine-card-name" :class="{ dark: isDark }">{{ userInfo.nickname || '未登录' }}</text>
      <text class="mine-card-role" :class="{ dark: isDark }">{{ userInfo.roleName || '普通用户' }}</text>
    </view>

    <!-- 一级入口 -->
    <view class="mine-section card" :class="{ dark: isDark }">
      <u-cell-group :border="false">
        <u-cell-item title="尿酸血糖测量" icon="file-text" @click="navigateTo('/pages/system/uric/uric')" />
      </u-cell-group>
    </view>

    <!-- 分组入口 -->
    <view class="mine-section card" :class="{ dark: isDark }">
      <u-cell-group :border="false">
        <u-cell-item title="博客管理" icon="calendar" @click="navigateTo('/pages/setting/group-blog/group-blog')" />
        <u-cell-item title="财务管理" icon="red-packet" @click="navigateTo('/pages/setting/group-finance/group-finance')" />
        <u-cell-item title="文件管理" icon="photo" @click="navigateTo('/pages/setting/group-file/group-file')" />
        <u-cell-item title="系统管理" icon="setting" @click="navigateTo('/pages/setting/group-system/group-system')" />
      </u-cell-group>
    </view>
  </scroll-view>

  <!-- 主题色选择面板 -->
  <u-popup v-model="themePanelVisible" mode="bottom" :round="24" safe-area-inset-bottom>
    <view class="theme-panel" :class="{ dark: isDark }">
      <view class="theme-panel-title">选择主题色</view>
      <view class="theme-panel-list">
        <view
          v-for="t in themeList"
          :key="t.name"
          class="theme-item"
          :class="{ active: t.name === currentThemeName }"
          @click="selectTheme(t.name)"
        >
          <view class="theme-item-color" :style="{ background: THEME_PREVIEW_COLORS[t.name] }" />
          <text class="theme-item-label">{{ t.label }}</text>
          <u-icon
            v-if="t.name === currentThemeName"
            name="checkmark"
            size="28"
            :color="THEME_PREVIEW_COLORS[t.name]"
            class="theme-item-check"
          />
        </view>
      </view>
    </view>
  </u-popup>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useUserStore } from '../../store';
import { getImgUrl } from '../../../shared/src/utils/files';
import { useTheme } from '../../uni_modules/uview-pro/libs/hooks/useTheme';
import {
  isDark,
  toggleAppDarkMode,
  refreshSystemDark,
} from '../../composables/theme-control';
import {
  THEME_LIST,
  THEME_PREVIEW_COLORS,
  THEME_LABEL_MAP,
  DEFAULT_THEME_NAME,
} from '../../../shared/src/constants/theme-const';

defineProps<{ active: boolean }>();

const userStore = useUserStore();

// useTheme 只负责主题色
const { currentTheme, setTheme } = useTheme();

const userInfo = computed(() => userStore.getUserInfo);

// 页面展示时主动刷新系统主题（App 端 onThemeChange 不一定可靠）
onShow(() => {
  refreshSystemDark();
});

// ── 主题色切换 ──
const themeList = THEME_LIST;
const themePanelVisible = ref(false);
const currentThemeName = computed(() => currentTheme.value?.name ?? DEFAULT_THEME_NAME);
const currentThemePreview = computed(
  () => THEME_PREVIEW_COLORS[currentThemeName.value] ?? THEME_PREVIEW_COLORS.default,
);

function openThemePanel() {
  themePanelVisible.value = true;
}

function selectTheme(name: string) {
  setTheme(name);
  themePanelVisible.value = false;
  uni.showToast({ title: `已切换为${THEME_LABEL_MAP[name] ?? name}主题`, icon: 'none' });
}

// ── 暗色切换 ──
function toggleTheme() {
  toggleAppDarkMode();
  uni.showToast({
    title: isDark.value ? '已开启深色模式' : '已开启浅色模式',
    icon: 'none',
  });
}

// ── 导航 ──
function goToSetting() {
  uni.navigateTo({ url: '/pages/setting/setting/setting' });
}

function navigateTo(url: string) {
  uni.navigateTo({ url });
}
</script>

<style lang="scss" scoped>
.mine-page {
  height: 100%;
  padding: 20rpx;
  box-sizing: border-box;
  background-color: var(--y-page-bg, #f8f8f8);
  transition: background-color 0.2s;
}

.mine-head {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  padding: 10rpx 10rpx;
}

.mine-head-tools {
  display: flex;
  align-items: center;
  gap: 28rpx;
}

.mine-tool-btn {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 主题色取色圆点 */
.theme-dot {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  border: 2rpx solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 0 0 2rpx rgba(0, 0, 0, 0.08);
}

.mine-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx 24rpx 40rpx;
  margin-bottom: 20rpx;
  border-radius: 24rpx;
}

.mine-card-name {
  margin-top: 20rpx;
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  transition: color 0.2s;

  &.dark {
    color: #e8e8ea;
  }
}

.mine-card-role {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #666;
  transition: color 0.2s;

  &.dark {
    color: #b0b3b8;
  }
}

.mine-section {
  margin-bottom: 20rpx;
  padding: 0 !important;
  background-color: var(--y-card-bg, #ffffff);
  border-radius: 16rpx;
  overflow: hidden;
  transition: background-color 0.2s;
}

/* ─────────── 主题色选择面板 ─────────── */
.theme-panel {
  padding: 32rpx 32rpx 48rpx;
  background-color: var(--y-card-bg, #ffffff);
  transition: background-color 0.2s;
}

.theme-panel-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  text-align: center;
  margin-bottom: 28rpx;
  transition: color 0.2s;
}

.theme-panel-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.theme-item {
  position: relative;
  width: calc(33.333% - 14rpx);
  padding: 22rpx 12rpx;
  border-radius: 16rpx;
  background: #f7f7f8;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  box-sizing: border-box;
  transition: background-color 0.2s;

  &.active {
    background: rgba(0, 122, 255, 0.1);
    border: 2rpx solid #007aff;
  }
}

.theme-item-color {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.12);
}

.theme-item-label {
  font-size: 24rpx;
  color: #333;
  transition: color 0.2s;
}

.theme-item-check {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
}

/* ─────────── 暗色覆盖 ─────────── */
.dark {
  &.theme-panel {
    background-color: var(--y-card-bg, #2c2c30);
  }

  .theme-panel-title {
    color: #e8e8ea;
  }

  .theme-item {
    background: var(--y-bg-hover, #414141);
  }

  .theme-item-label {
    color: #e8e8ea;
  }
}
</style>