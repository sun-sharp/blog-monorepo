// packages/admin-mobile/composables/theme-control.ts
import { ref, computed } from 'vue';

export type AppDarkMode = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'app-dark-mode';

function readMode(): AppDarkMode {
  try {
    const v = uni.getStorageSync(STORAGE_KEY);
    if (v === 'dark' || v === 'light' || v === 'auto') return v;
  } catch {}
  return 'auto';
}

/** 读取 plus 原生 UI 风格，供弹窗调试 */
export function detectPlusStyle(): string {
  try {
    const p = (globalThis as any).plus || (window as any)?.plus;
    if (p?.navigator?.getUIStyle) {
      return p.navigator.getUIStyle() || 'unknown';
    }
  } catch {}
  return 'no-plus';
}

/** 收集系统信息，供弹窗调试 */
export function readSystemRaw(): Record<string, any> {
  const raw: Record<string, any> = {};
  try {
    const s = uni.getSystemInfoSync() as any;
    raw.theme = s?.theme;
    raw.osTheme = s?.osTheme;
  } catch {}
  raw.plusStyle = detectPlusStyle();
  // #ifdef H5
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      raw.h5 = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {}
  // #endif
  return raw;
}

function readSystemDark(): boolean {
  // #ifdef H5
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {}
  // #endif

  // #ifdef APP-PLUS
  try {
    const p = (globalThis as any).plus || (window as any)?.plus;
    if (p?.navigator?.getUIStyle) {
      const style = p.navigator.getUIStyle();
      if (style === 'dark') return true;
      if (style === 'light') return false;
    }
  } catch {}
  // #endif

  try {
    const s = uni.getSystemInfoSync() as any;
    if (s?.theme === 'dark' || s?.osTheme === 'dark') return true;
  } catch {}

  return false;
}

export const appDarkMode = ref<AppDarkMode>(readMode());
export const systemDark = ref<boolean>(readSystemDark());

export function refreshSystemDark() {
  const v = readSystemDark();
  if (v !== systemDark.value) {
    systemDark.value = v;
  }
}

try {
  (uni as any).onThemeChange?.((res: { theme?: string }) => {
    if (res?.theme === 'dark') systemDark.value = true;
    else if (res?.theme === 'light') systemDark.value = false;
  });
} catch {}

// H5 matchMedia
// #ifdef H5
try {
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => (systemDark.value = e.matches);
    if (media.addEventListener) media.addEventListener('change', listener);
    
    // 页面回到前台刷新
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshSystemDark();
    });
  }
} catch {}
// #endif

// 500ms 轮询兜底：解决手机 H5 切系统主题监听不触发的问题
setInterval(() => {
  refreshSystemDark();
}, 500);

export const isDark = computed<boolean>(() => {
  if (appDarkMode.value === 'dark') return true;
  if (appDarkMode.value === 'light') return false;
  return systemDark.value;
});

export const resolvedDarkMode = computed<'light' | 'dark'>(() =>
  isDark.value ? 'dark' : 'light',
);

export function setAppDarkMode(v: AppDarkMode) {
  appDarkMode.value = v;
  try {
    uni.setStorageSync(STORAGE_KEY, v);
  } catch {}
  if (v === 'auto') refreshSystemDark();
}

export function toggleAppDarkMode() {
  // 直接取反，因为 isDark 是由系统+用户意图计算出来的真实视觉状态
  setAppDarkMode(isDark.value ? 'light' : 'dark');
}