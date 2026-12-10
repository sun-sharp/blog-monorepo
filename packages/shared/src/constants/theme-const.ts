// packages/shared/src/constants/theme-const.ts

// ─────────────────────────────────────────────
// 导航栏颜色
// ─────────────────────────────────────────────
// dark
export const DARK_NAV_BAR_FRONT_COLOR = "#ffffff";
export const DARK_NAV_BAR_BG_COLOR = "#1b1b1f";
// light
export const LIGHT_NAV_BAR_FRONT_COLOR = "#000000";
export const LIGHT_NAV_BAR_BG_COLOR = "#ffffff";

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

/**
 * --u-background: #ffffff;
    --u-surface: #f7f8fa;
    --u-text: #303133;
    --u-theme-mode: light;
    --u-type-primary: #007aff;
    --u-type-primary-rgb: 0, 122, 255;
    --u-type-primary-dark: #2b85e4;
    --u-type-primary-dark-rgb: 43, 133, 228;
    --u-type-primary-disabled: #a0cfff;
    --u-type-primary-disabled-rgb: 160, 207, 255;
    --u-type-primary-light: #ecf5ff;
    --u-type-primary-light-rgb: 236, 245, 255;
    --u-type-success: #4cd964;
    --u-type-success-rgb: 76, 217, 100;
    --u-type-success-dark: #18b566;
    --u-type-success-dark-rgb: 24, 181, 102;
    --u-type-success-disabled: #71d5a1;
    --u-type-success-disabled-rgb: 113, 213, 161;
    --u-type-success-light: #dbf1e1;
    --u-type-success-light-rgb: 219, 241, 225;
    --u-type-warning: #f0ad4e;
    --u-type-warning-rgb: 240, 173, 78;
    --u-type-warning-dark: #f29100;
    --u-type-warning-dark-rgb: 242, 145, 0;
    --u-type-warning-disabled: #fcbd71;
    --u-type-warning-disabled-rgb: 252, 189, 113;
    --u-type-warning-light: #fdf6ec;
    --u-type-warning-light-rgb: 253, 246, 236;
    --u-type-error: #dd524d;
    --u-type-error-rgb: 221, 82, 77;
    --u-type-error-dark: #dd6161;
    --u-type-error-dark-rgb: 221, 97, 97;
    --u-type-error-disabled: #fab6b6;
    --u-type-error-disabled-rgb: 250, 182, 182;
    --u-type-error-light: #fef0f0;
    --u-type-error-light-rgb: 254, 240, 240;
    --u-type-info: #909399;
    --u-type-info-rgb: 144, 147, 153;
    --u-type-info-dark: #82848a;
    --u-type-info-dark-rgb: 130, 132, 138;
    --u-type-info-disabled: #c8c9cc;
    --u-type-info-disabled-rgb: 200, 201, 204;
    --u-type-info-light: #f4f4f5;
    --u-type-info-light-rgb: 244, 244, 245;
    --u-white-color: #ffffff;
    --u-white-color-rgb: 255, 255, 255;
    --u-black-color: #000000;
    --u-black-color-rgb: 0, 0, 0;
    --u-main-color: #000000;
    --u-main-color-rgb: 0, 0, 0;
    --u-content-color: #333333;
    --u-content-color-rgb: 51, 51, 51;
    --u-tips-color: #808080;
    --u-tips-color-rgb: 128, 128, 128;
    --u-light-color: #c0c0c0;
    --u-light-color-rgb: 192, 192, 192;
    --u-border-color: #c8c7cc;
    --u-border-color-rgb: 200, 199, 204;
    --u-divider-color: #e4e7ed;
    --u-divider-color-rgb: 228, 231, 237;
    --u-mask-color: rgba(0, 0, 0, 0.4);
    --u-shadow-color: rgba(0, 0, 0, 0.1);
    --u-bg-color: #f8f8f8;
    --u-bg-color-rgb: 248, 248, 248;
    --u-bg-white: #ffffff;
    --u-bg-white-rgb: 255, 255, 255;
    --u-bg-gray-light: #f1f1f1;
    --u-bg-gray-light-rgb: 241, 241, 241;
    --u-bg-gray-dark: #2f343c;
    --u-bg-gray-dark-rgb: 47, 52, 60;
    --u-bg-black: #000000;
    --u-bg-black-rgb: 0, 0, 0;
    --y-card-bg: #ffffff;
    --y-card-bg-rgb: 255, 255, 255;
    --y-bg-hover: #f1f1f1;
    --y-bg-hover-rgb: 241, 241, 241;
    --y-border-color: #c8c7cc;
    --y-border-color-rgb: 200, 199, 204;
    --y-input-bg: #ffffff;
    --y-input-bg-rgb: 255, 255, 255;
 */

// ─────────────────────────────────────────────
// 共享 CSS 变量（y- 前缀，所有主题通用）
// --y-card-bg 仅作兜底，各主题按 bgColor 覆盖
// ─────────────────────────────────────────────
const SHARED_CSS: Record<string, string> = {
  "--y-card-bg": "#ffffff",
  "--y-bg-hover": "#f1f1f1",
  "--y-border-color": "#c8c7cc",
  "--y-input-bg": "#ffffff",
};

const SHARED_DARK_CSS: Record<string, string> = {
  "--y-card-bg": "#2c2c30",
  "--y-bg-hover": "#414141",
  "--y-border-color": "#2c2c30",
  "--y-input-bg": "#232327",
  "--u-background": "#1b1b1f",
  "--u-surface": "#2c2c30",
  "--u-text": "#e8e8ea",
};

// ─────────────────────────────────────────────
// 主题定义
// ─────────────────────────────────────────────

/** 默认蓝 */
export const THEME_DEFAULT: AppTheme = {
  name: "default",
  label: "默认蓝",
  color: {
    primary: "#007aff",
    success: "#4cd964",
    warning: "#f0ad4e",
    error: "#dd524d",
    mainColor: "#000000",
    contentColor: "#333333",
    tipsColor: "#808080",
    lightColor: "#c0c0c0",
    bgColor: "#f8f8f8",
    borderColor: "#c8c7cc",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
  },
  darkColor: {
    mainColor: "#e8e8ea",
    contentColor: "#b0b3b8",
    tipsColor: "#7d8085",
    lightColor: "#7d8085",
    bgColor: "#1b1b1f",
    borderColor: "#2c2c30",
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    "--y-card-bg": "#2c2c30",
  },
};

/** 薄荷绿 */
export const THEME_MINT: AppTheme = {
  name: "mint",
  label: "薄荷绿",
  color: {
    primary: "#10b981",
    primaryDisabled: "#a0cfff",
    primaryLight: "#ecf5ff",
    success: "#34d399",
    warning: "#f59e0b",
    error: "#ef4444",
    mainColor: "#1f2937",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    bgColor: "#ffffff",
    borderColor: "#e5e7eb",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#e5e7eb",
  },
  darkColor: {
    primaryLight: "#34d399",
    mainColor: "#f3f4f6",
    contentColor: "#9ca3af",
    tipsColor: "#6b7280",
    bgColor: "#111827",
    borderColor: "#374151",
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    "--y-card-bg": "#1f2937",
    "--y-border-color": "#374151",
    "--u-background": "#111827",
    "--u-surface": "#1f2937",
    "--u-text": "#f3f4f6",
  },
};

/** 紫罗兰 */
export const THEME_VIOLET: AppTheme = {
  name: "violet",
  label: "紫罗兰",
  color: {
    primary: "#7c3aed",
    primaryDisabled: "#6d5c8a",
    primaryLight: "#d2bcf8",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    mainColor: "#1e1b4b",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    bgColor: "#faf5ff",
    borderColor: "#e9d5ff",
    // 'primary'
    // | 'primaryDark'
    // | 'primaryDisabled'
    // | 'primaryLight'
    // | 'bgColor'
    // | 'bgWhite'
    // | 'bgGrayLight'
    // | 'bgGrayDark'
    // | 'bgBlack'
    // | 'info'
    // | 'infoDark'
    // | 'infoDisabled'
    // | 'infoLight'
    // | 'warning'
    // | 'warningDark'
    // | 'warningDisabled'
    // | 'warningLight'
    // | 'error'
    // | 'errorDark'
    // | 'errorDisabled'
    // | 'errorLight'
    // | 'success'
    // | 'successDark'
    // | 'successDisabled'
    // | 'successLight'
    // | 'mainColor'
    // | 'contentColor'
    // | 'tipsColor'
    // | 'lightColor'
    // | 'borderColor'
    // | 'whiteColor'
    // | 'blackColor'
    // | 'dividerColor'
    // | 'maskColor'
    // | 'shadowColor'
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#e9d5ff",
  },
  darkColor: {
    primaryLight: "#a78bfa",
    mainColor: "#ede9fe",
    contentColor: "#a78bfa",
    tipsColor: "#7c3aed",
    bgColor: "#1a1025",
    borderColor: "#3b2a5a",
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    "--y-card-bg": "#2d1b4e",
    "--y-border-color": "#3b2a5a",
    "--u-background": "#1a1025",
    "--u-surface": "#2d1b4e",
    "--u-text": "#ede9fe",
  },
};

/** 琥珀橙 */
export const THEME_EMBER: AppTheme = {
  name: "ember",
  label: "琥珀橙",
  color: {
    primary: "#f97316",
    success: "#22c55e",
    warning: "#eab308",
    error: "#dc2626",
    mainColor: "#292524",
    contentColor: "#78716c",
    tipsColor: "#a8a29e",
    lightColor: "#d6d3d1",
    bgColor: "#fff7ed",
    borderColor: "#fed7aa",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#fed7aa",
  },
  darkColor: {
    primaryLight: "#fb923c",
    mainColor: "#fef3c7",
    contentColor: "#d6d3d1",
    tipsColor: "#a8a29e",
    bgColor: "#1c1410",
    borderColor: "#3f2d1f",
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    "--y-card-bg": "#2a1f17",
    "--y-border-color": "#3f2d1f",
    "--u-background": "#1c1410",
    "--u-surface": "#2a1f17",
    "--u-text": "#fef3c7",
  },
};

/** 哀悼 */
export const THEME_MOURNING: AppTheme = {
  name: "mourning",
  label: "哀悼",
  color: {
    primary: "#4b5563",
    success: "#6b7280",
    warning: "#9ca3af",
    error: "#9f1239",
    mainColor: "#1f2937",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    bgColor: "#f3f4f6",
    borderColor: "#e5e7eb",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-bg-hover": "#d1d5db",
    "--y-border-color": "#c8c7cc",
    "--y-input-bg": "#ffffff",
  },
  darkColor: {
    mainColor: "#e5e7eb",
    contentColor: "#9ca3af",
    tipsColor: "#6b7280",
    lightColor: "#4b5563",
    bgColor: "#0f1115",
    borderColor: "#262b33",
  },
  darkCss: {
    ...SHARED_DARK_CSS,
    "--y-card-bg": "#1a1e24",
    "--y-bg-hover": "#2c333d",
    "--y-border-color": "#262b33",
    "--y-input-bg": "#181c22",
    "--u-background": "#0f1115",
    "--u-surface": "#1a1e24",
    "--u-text": "#e5e7eb",
  },
};

// ─────────────────────────────────────────────
// 主题列表 & 默认主题名 & 预览色
// ─────────────────────────────────────────────
export const THEME_LIST: AppTheme[] = [THEME_DEFAULT, THEME_MINT, THEME_VIOLET, THEME_EMBER, THEME_MOURNING];

export const DEFAULT_THEME_NAME = "default";

/** 主题切换 UI 预览色（用于取色圆点/色块） */
export const THEME_PREVIEW_COLORS: Record<string, string> = {
  default: "#007aff",
  mint: "#10b981",
  violet: "#7c3aed",
  ember: "#f97316",
  mourning: "#4b5563",
};

/** 主题名称 -> label 快速查询 */
export const THEME_LABEL_MAP: Record<string, string> = THEME_LIST.reduce(
  (acc, t) => {
    acc[t.name] = t.label;
    return acc;
  },
  {} as Record<string, string>,
);
