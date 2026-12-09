// packages/admin-mobile/composables/useAppTheme.ts
import { ref, computed, watch } from 'vue';
import { useTheme } from '../uni_modules/uview-pro/libs/hooks/useTheme';

export type AppDarkMode = 'auto' | 'light' | 'dark';

// 自己的 key，不跟 uview-pro 的 storage 混
const MODE_STORAGE_KEY = 'app-theme-mode';

function readMode(): AppDarkMode {
  try {
    const v = uni.getStorageSync(MODE_STORAGE_KEY);
    if (v === 'dark' || v === 'light' || v === 'auto') return v;
  } catch {}
  return 'auto';
}

function readSystemDark(): boolean {
  try {
    const sys = uni.getSystemInfoSync() as any;
    return sys?.theme === 'dark' || sys?.osTheme === 'dark';
  } catch {
    return false;
  }
}

// 模块级单例
let cachedTheme: ReturnType<typeof useTheme> | null = null;
function getTheme() {
  if (!cachedTheme) cachedTheme = useTheme();
  return cachedTheme;
}

const userMode = ref<AppDarkMode>(readMode()); // ← 用户意图（auto/light/dark），带持久化
const systemDark = ref<boolean>(readSystemDark());

// 系统主题变化 → 只更新 systemDark，绝不改 userMode
try {
  uni.onThemeChange?.((res: { theme?: string }) => {
    systemDark.value = res?.theme === 'dark';
  });
} catch {}

// #ifdef H5
try {
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => (systemDark.value = media.matches);
    if (media.addEventListener) media.addEventListener('change', listener);
    else if (media.addListener) media.addListener(listener);
    systemDark.value = media.matches;
  }
} catch {}
// #endif

export function useAppTheme() {
  const { setDarkMode } = getTheme();

  // 是否暗色：userMode 为 auto 时才跟随系统
  const isDark = computed<boolean>(() => {
    if (userMode.value === 'dark') return true;
    if (userMode.value === 'light') return false;
    return systemDark.value;
  });

  // ✅ 给 provider 的"明确值"，永不返回 auto
  const resolvedDarkMode = computed<'light' | 'dark'>(() =>
    isDark.value ? 'dark' : 'light',
  );

  // 同步到 uview-pro 的 ref（写明确值，写一次就不再被 auto 逻辑接管）
  watch(
    resolvedDarkMode,
    (v) => {
      try {
        setDarkMode(v);
      } catch {}
    },
    { immediate: true },
  );

  function setMode(val: AppDarkMode) {
    userMode.value = val;
    try {
      uni.setStorageSync(MODE_STORAGE_KEY, val);
    } catch {}
  }
  function setDark(val: boolean) {
    setMode(val ? 'dark' : 'light');
  }
  function toggle() {
    setDark(!isDark.value);
  }

  return {
    // 给 UI 用的"用户意图"（auto/light/dark），tab-mine 里展示/判断用
    mode: userMode,
    // ✅ 给 <u-config-provider> 用的明确值
    resolvedDarkMode,
    isDark,
    systemDark,
    toggle,
    setDark,
    setMode,
  };
}

export function getAppTheme() {
  return getTheme();
}