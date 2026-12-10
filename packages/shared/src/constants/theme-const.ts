// packages/shared/src/constants/theme-const.ts

// ─────────────────────────────────────────────
// 导航栏颜色
// ─────────────────────────────────────────────
// dark
export const DARK_NAV_BAR_FRONT_COLOR = '#ffffff';
export const DARK_NAV_BAR_BG_COLOR = '#1b1b1f';
// light
export const LIGHT_NAV_BAR_FRONT_COLOR = '#000000';
export const LIGHT_NAV_BAR_BG_COLOR = '#ffffff';

// ─────────────────────────────────────────────
// 主题类型
// ─────────────────────────────────────────────
export interface AppTheme {
  name: string;
  label: string;
  color: Record<string, string>;
  css: Record<string, string>;
  darkColor: Record<string, string>;
  darkCss: Record<string, string>;
}

// ─────────────────────────────────────────────
// 共享 CSS 变量（y- 前缀，所有主题通用）
// --y-page-bg / --y-card-bg 仅作兜底，各主题按 bgColor 覆盖
// ─────────────────────────────────────────────
const SHARED_CSS: Record<string, string> = {
  '--y-page-bg': '#f8f8f8',
  '--y-card-bg': '#ffffff',
  '--y-bg-hover': '#f1f1f1',
  '--y-border-color': '#c8c7cc',
  '--y-input-bg': '#ffffff',
  '--y-bg-mask': 'rgba(0, 0, 0, 0.4)',
};

const SHARED_DARK_CSS: Record<string, string> = {
  '--y-page-bg': '#1b1b1f',
  '--y-card-bg': '#2c2c30',
  '--y-bg-hover': '#414141',
  '--y-border-color': '#2c2c30',
  '--y-input-bg': '#232327',
  '--y-bg-mask': 'rgba(0, 0, 0, 0.4)',
  '--u-background': '#1b1b1f',
  '--u-surface': '#2c2c30',
  '--u-text': '#e8e8ea',
};

// ─────────────────────────────────────────────
// 主题定义
// ─────────────────────────────────────────────

/** 默认蓝 */
export const THEME_DEFAULT: AppTheme = {
  name: 'default',
  label: '默认蓝',
  color: {
    primary: '#007aff',
    success: '#4cd964',
    warning: '#f0ad4e',
    error: '#dd524d',
    mainColor: '#000000',
    contentColor: '#333333',
    tipsColor: '#808080',
    lightColor: '#c0c0c0',
    bgColor: '#f8f8f8',
    borderColor: '#c8c7cc',
  },
  css: {
    ...SHARED_CSS,
    '--y-page-bg': '#f8f8f8',
    '--y-card-bg': '#ffffff',
  },
  darkColor: {
    mainColor: '#e8e8ea',
    contentColor: '#b0b3b8',
    tipsColor: '#7d8085',
    lightColor: '#7d8085',
    bgColor: '#1b1b1f',
    borderColor: '#2c2c30',
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    '--y-page-bg': '#1b1b1f',
    '--y-card-bg': '#2c2c30',
  },
};

/** 薄荷绿 */
export const THEME_MINT: AppTheme = {
  name: 'mint',
  label: '薄荷绿',
  color: {
    primary: '#10b981',
    success: '#34d399',
    warning: '#f59e0b',
    error: '#ef4444',
    mainColor: '#1f2937',
    contentColor: '#6b7280',
    tipsColor: '#9ca3af',
    lightColor: '#d1d5db',
    bgColor: '#ffffff',
    borderColor: '#e5e7eb',
  },
  css: {
    ...SHARED_CSS,
    '--y-page-bg': '#ffffff',
    '--y-card-bg': '#ffffff',
    '--y-border-color': '#e5e7eb',
  },
  darkColor: {
    primaryLight: '#34d399',
    mainColor: '#f3f4f6',
    contentColor: '#9ca3af',
    tipsColor: '#6b7280',
    bgColor: '#111827',
    borderColor: '#374151',
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    '--y-page-bg': '#111827',
    '--y-card-bg': '#1f2937',
    '--y-border-color': '#374151',
    '--u-background': '#111827',
    '--u-surface': '#1f2937',
    '--u-text': '#f3f4f6',
  },
};

/** 紫罗兰 */
export const THEME_VIOLET: AppTheme = {
  name: 'violet',
  label: '紫罗兰',
  color: {
    primary: '#7c3aed',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    mainColor: '#1e1b4b',
    contentColor: '#6b7280',
    tipsColor: '#9ca3af',
    lightColor: '#d1d5db',
    bgColor: '#faf5ff',
    borderColor: '#e9d5ff',
  },
  css: {
    ...SHARED_CSS,
    '--y-page-bg': '#faf5ff',
    '--y-card-bg': '#ffffff',
    '--y-border-color': '#e9d5ff',
  },
  darkColor: {
    primaryLight: '#a78bfa',
    mainColor: '#ede9fe',
    contentColor: '#a78bfa',
    tipsColor: '#7c3aed',
    bgColor: '#1a1025',
    borderColor: '#3b2a5a',
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    '--y-page-bg': '#1a1025',
    '--y-card-bg': '#2d1b4e',
    '--y-border-color': '#3b2a5a',
    '--u-background': '#1a1025',
    '--u-surface': '#2d1b4e',
    '--u-text': '#ede9fe',
  },
};

/** 琥珀橙 */
export const THEME_EMBER: AppTheme = {
  name: 'ember',
  label: '琥珀橙',
  color: {
    primary: '#f97316',
    success: '#22c55e',
    warning: '#eab308',
    error: '#dc2626',
    mainColor: '#292524',
    contentColor: '#78716c',
    tipsColor: '#a8a29e',
    lightColor: '#d6d3d1',
    bgColor: '#fff7ed',
    borderColor: '#fed7aa',
  },
  css: {
    ...SHARED_CSS,
    '--y-page-bg': '#fff7ed',
    '--y-card-bg': '#ffffff',
    '--y-border-color': '#fed7aa',
  },
  darkColor: {
    primaryLight: '#fb923c',
    mainColor: '#fef3c7',
    contentColor: '#d6d3d1',
    tipsColor: '#a8a29e',
    bgColor: '#1c1410',
    borderColor: '#3f2d1f',
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    '--y-page-bg': '#1c1410',
    '--y-card-bg': '#2a1f17',
    '--y-border-color': '#3f2d1f',
    '--u-background': '#1c1410',
    '--u-surface': '#2a1f17',
    '--u-text': '#fef3c7',
  },
};

/** 哀悼 */
export const THEME_MOURNING: AppTheme = {
  name: 'mourning',
  label: '哀悼',
  color: {
    primary: '#4b5563',
    success: '#6b7280',
    warning: '#9ca3af',
    error: '#9f1239',
    mainColor: '#1f2937',
    contentColor: '#6b7280',
    tipsColor: '#9ca3af',
    lightColor: '#d1d5db',
    bgColor: '#f3f4f6',
    borderColor: '#e5e7eb',
  },
  css: {
    ...SHARED_CSS,
    '--y-page-bg': '#e5e7eb',
    '--y-card-bg': '#ffffff',
    '--y-bg-hover': '#d1d5db',
    '--y-border-color': '#c8c7cc',
    '--y-input-bg': '#ffffff',
  },
  darkColor: {
    mainColor: '#e5e7eb',
    contentColor: '#9ca3af',
    tipsColor: '#6b7280',
    lightColor: '#4b5563',
    bgColor: '#0f1115',
    borderColor: '#262b33',
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    '--y-page-bg': '#0f1115',
    '--y-card-bg': '#1a1e24',
    '--y-bg-hover': '#2c333d',
    '--y-border-color': '#262b33',
    '--y-input-bg': '#181c22',
    '--u-background': '#0f1115',
    '--u-surface': '#1a1e24',
    '--u-text': '#e5e7eb',
  },
};

// ─────────────────────────────────────────────
// 主题列表 & 默认主题名 & 预览色
// ─────────────────────────────────────────────
export const THEME_LIST: AppTheme[] = [
  THEME_DEFAULT,
  THEME_MINT,
  THEME_VIOLET,
  THEME_EMBER,
  THEME_MOURNING,
];

export const DEFAULT_THEME_NAME = 'default';

/** 主题切换 UI 预览色（用于取色圆点/色块） */
export const THEME_PREVIEW_COLORS: Record<string, string> = {
  default: '#007aff',
  mint: '#10b981',
  violet: '#7c3aed',
  ember: '#f97316',
  mourning: '#4b5563',
};

/** 主题名称 -> label 快速查询 */
export const THEME_LABEL_MAP: Record<string, string> = THEME_LIST.reduce(
  (acc, t) => {
    acc[t.name] = t.label;
    return acc;
  },
  {} as Record<string, string>,
);