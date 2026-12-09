<script setup lang="ts">
import { computed, watch, nextTick } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { useTheme } from './uni_modules/uview-pro/libs/hooks/useTheme';
import { THEME_LIST, DEFAULT_THEME_NAME } from '../shared/src/constants/theme-const';
import {
  resolvedDarkMode,
  isDark,
  refreshSystemDark,
} from './composables/theme-control';

onLoad(() => {
  console.log('App.root onLoad');
  // App 启动时系统信息可能未就绪，这里补刷一次
  refreshSystemDark();
});

onShow(() => {
  // 应用回前台时再刷一次，避免系统主题在后台被切换后未同步
  refreshSystemDark();
});

// 主题色只由 useTheme 管理
const { initTheme, currentTheme, themes } = useTheme();
initTheme(THEME_LIST, DEFAULT_THEME_NAME, false);

const themeName = computed(() => currentTheme.value?.name);

/**
 * 强制覆盖系统媒体查询：
 * - colorScheme='light' 会让 @media (prefers-color-scheme: dark) 不再匹配
 * - dark class 同步给依赖 class 的样式
 */
function applyColorScheme(dark: boolean) {
  try {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const root = document.documentElement;
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    ['u-dark', 'uview-dark', 'u-theme-dark'].forEach((c) =>
      dark ? root.classList.add(c) : root.classList.remove(c),
    );
    if (document.body) {
      document.body.style.colorScheme = dark ? 'dark' : 'light';
    }
  } catch {
    // nvue 或 document 未就绪时静默跳过
  }
}

watch(
  isDark,
  (dark) => {
    applyColorScheme(dark);
    // uview-pro 内部可能在 nextTick / 延迟里重算样式，这里多次兜底覆盖
    nextTick(() => applyColorScheme(dark));
    setTimeout(() => applyColorScheme(dark), 50);
    setTimeout(() => applyColorScheme(dark), 300);
  },
  { immediate: true },
);
</script>

<template>
  <u-config-provider
    :dark-mode="resolvedDarkMode"
    :current-theme="themeName"
    :themes="themes"
  >
    <slot />
  </u-config-provider>
</template>