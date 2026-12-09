// packages/admin-mobile/composables/theme-control.ts
import { ref, computed } from 'vue';

export type AppDarkMode = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'app-dark-mode';

function readMode(): AppDarkMode {
  try {
    const v = uni.getStorageSync(STORAGE_KEY);
    if (v === 'dark' || v === 'light' || v === 'auto') return v;
  } catch {
    // ignore
  }
  return 'auto';
}

function readSystemDark(): boolean {
  try {
    // #ifdef H5
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    // #endif
    const s = uni.getSystemInfoSync() as any;
    return s?.theme === 'dark' || s?.osTheme === 'dark';
  } catch {
    return false;
  }
}

export const appDarkMode = ref<AppDarkMode>(readMode());
export const systemDark = ref<boolean>(readSystemDark());

/** 主动刷新系统主题：App 启动晚、onThemeChange 不触发时兜底 */
export function refreshSystemDark() {
  const v = readSystemDark();
  if (v !== systemDark.value) {
    systemDark.value = v;
  }
}

// 注册系统主题变化监听
try {
  uni.onThemeChange?.((res: { theme?: string }) => {
    systemDark.value = res?.theme === 'dark';
  });
} catch {
  // ignore
}

// #ifdef H5
try {
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    systemDark.value = media.matches;
    const listener = (e: MediaQueryListEvent) => {
      systemDark.value = e.matches;
    };
    if (media.addEventListener) media.addEventListener('change', listener);
    else if ((media as any).addListener) (media as any).addListener(listener);
  }
} catch {
  // ignore
}
// #endif

/** 最终是否暗色：appDarkMode 明确值优先，auto 时跟随系统 */
export const isDark = computed<boolean>(() => {
  if (appDarkMode.value === 'dark') return true;
  if (appDarkMode.value === 'light') return false;
  return systemDark.value;
});

/** 给 u-config-provider 用，永不传 'auto' */
export const resolvedDarkMode = computed<'light' | 'dark'>(() =>
  isDark.value ? 'dark' : 'light',
);

export function setAppDarkMode(v: AppDarkMode) {
  appDarkMode.value = v;
  try {
    uni.setStorageSync(STORAGE_KEY, v);
  } catch {
    // ignore
  }
}

/** 从"当前实际显示"取反，保证方向正确 */
export function toggleAppDarkMode() {
  const next: 'light' | 'dark' = isDark.value ? 'light' : 'dark';
  setAppDarkMode(next);
}