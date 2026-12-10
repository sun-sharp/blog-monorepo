<script setup lang="ts">
  import { computed } from 'vue';
  import { useTheme } from './uni_modules/uview-pro/libs/hooks/useTheme';
  import { THEME_LIST, DEFAULT_THEME_NAME } from '../shared/src/constants/theme-const';
  import { useLoadingStore } from './store';
  const loadingState = useLoadingStore();

  // 直接使用官方的 useTheme
  const { darkMode, themes, currentTheme, initTheme } = useTheme();

  // 初始化主题（不强制重置，保留持久化）
  initTheme(THEME_LIST, DEFAULT_THEME_NAME, false);

  const themeName = computed(() => currentTheme.value?.name);

  const primaryColor = computed(() => currentTheme.value?.color?.primary || '#007aff');
</script>

<template>
  <u-config-provider :dark-mode="darkMode" :current-theme="themeName" :themes="themes">
    <slot />
    <u-modal global />
    <u-toast global />
    <u-loading-popup v-model="loadingState.visible" :text="loadingState.text" :color="primaryColor" />
  </u-config-provider>
</template>
