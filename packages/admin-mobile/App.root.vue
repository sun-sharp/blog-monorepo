<script setup lang="ts">
  import { useTheme } from './uni_modules/uview-pro/libs/hooks/useTheme';
  // import { useAppTheme } from './composables/useAppTheme';
  import { computed } from 'vue';

  import { onLoad } from '@dcloudio/uni-app';
  import { onMounted } from 'vue';

  onLoad(() => {
    console.log('App.root onLoad');
  });

  onMounted(() => {
    console.log('App.root mounted');
  });

  const { darkMode, themes, getDarkMode, currentTheme } = useTheme();
  // const { isDark, mode } = useAppTheme();

  const mode = getDarkMode();
  console.log(mode);

  const themeName = computed(() => {
    const mode = getDarkMode();
    console.log(mode, currentTheme.value);
    return currentTheme.value?.name;
  });
</script>

<template>
  <u-config-provider :dark-mode="darkMode" :current-theme="themeName" :themes="themes">
    <slot />
  </u-config-provider>
</template>
