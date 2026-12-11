// packages/admin-mobile/composables/useAppTheme.ts
import { computed } from 'vue';
import { useTheme } from '../uni_modules/uview-pro/libs/hooks/useTheme';

// 系统是否暗色（仅用于初始化判断）
let systemDark = false;
try {
  const sys = uni.getSystemInfoSync() as any;
  systemDark = sys?.theme === 'dark' || sys?.osTheme === 'dark';
} catch {
  /* empty */
}

// 监听系统主题变化（部分端有效）
try {
  uni.onThemeChange?.((res: { theme?: string }) => {
    systemDark = res?.theme === 'dark';
  });
} catch {
  /* empty */
}

export function useAppTheme() {
  // 使用官方单例 API
  const { darkMode, setDarkMode, currentTheme, setTheme } = useTheme();

  // 计算当前实际是否为暗色（当 darkMode 为 'auto' 时跟随系统）
  const isDark = computed(() => {
    if (darkMode.value === 'dark') return true;
    if (darkMode.value === 'light') return false;
    return systemDark;
  });

  const primaryColor = computed(() => currentTheme.value?.color?.primary || '#007aff');

  // 切换暗色模式（强制写入 light 或 dark，脱离 auto 状态）
  function toggleTheme() {
    const next = isDark.value ? 'light' : 'dark';
    setDarkMode(next);
    uni.setAppTheme({ theme: next });
    uni.showToast({
      title: next === 'dark' ? '已开启深色模式' : '已开启浅色模式',
      icon: 'none',
    });
  }

  return {
    darkMode,
    primaryColor,
    isDark,
    toggleTheme,
    currentTheme,
    setTheme,
  };
}
