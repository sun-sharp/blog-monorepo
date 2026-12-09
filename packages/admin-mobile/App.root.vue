<script setup lang="ts">
import { useTheme } from './uni_modules/uview-pro/libs/hooks/useTheme';
import { computed, onMounted } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { THEME_LIST, DEFAULT_THEME_NAME } from '../shared/src/constants/theme-const';

onLoad(() => {
  console.log('App.root onLoad');
});

onMounted(() => {
  console.log('App.root mounted');
});

const { darkMode, themes, currentTheme, initTheme } = useTheme();

// 统一从 shared 常量初始化全部主题（force 覆盖 main.ts 中可能已有的注册）
initTheme(THEME_LIST, DEFAULT_THEME_NAME, true);

const themeName = computed(() => currentTheme.value?.name);
</script>

<template>
  <u-config-provider :dark-mode="darkMode" :current-theme="themeName" :themes="themes">
    <slot />
  </u-config-provider>
</template>