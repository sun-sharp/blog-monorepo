// packages/shared/src/constants/theme-const.ts

// ─────────────────────────────────────────────
// 导航栏颜色
// ─────────────────────────────────────────────
export const DARK_NAV_BAR_FRONT_COLOR = "#ffffff";
export const DARK_NAV_BAR_BG_COLOR = "#1b1b1f";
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
// 主题定义（color / darkColor 已补全全部 uview 键）
// ─────────────────────────────────────────────

/** 默认蓝 */
export const THEME_DEFAULT: AppTheme = {
  name: "default",
  label: "默认蓝",
  color: {
    primary: "#007aff",
    primaryDark: "#2b85e4",
    primaryDisabled: "#a0cfff",
    primaryLight: "#ecf5ff",

    success: "#4cd964",
    successDark: "#18b566",
    successDisabled: "#71d5a1",
    successLight: "#dbf1e1",

    warning: "#f0ad4e",
    warningDark: "#f29100",
    warningDisabled: "#fcbd71",
    warningLight: "#fdf6ec",

    error: "#dd524d",
    errorDark: "#dd6161",
    errorDisabled: "#fab6b6",
    errorLight: "#fef0f0",

    info: "#909399",
    infoDark: "#82848a",
    infoDisabled: "#c8c9cc",
    infoLight: "#f4f4f5",

    mainColor: "#000000",
    contentColor: "#333333",
    tipsColor: "#808080",
    lightColor: "#c0c0c0",
    borderColor: "#c8c7cc",
    dividerColor: "#e4e7ed",

    bgColor: "#f8f8f8",
    bgWhite: "#ffffff",
    bgGrayLight: "#f1f1f1",
    bgGrayDark: "#2f343c",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.4)",
    shadowColor: "rgba(0, 0, 0, 0.1)",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
  },
  darkColor: {
    primary: "#007aff",
    primaryDark: "#2b85e4",
    primaryDisabled: "#a0cfff",
    primaryLight: "#ecf5ff",

    success: "#4cd964",
    successDark: "#18b566",
    successDisabled: "#71d5a1",
    successLight: "#dbf1e1",

    warning: "#f0ad4e",
    warningDark: "#f29100",
    warningDisabled: "#fcbd71",
    warningLight: "#fdf6ec",

    error: "#dd524d",
    errorDark: "#dd6161",
    errorDisabled: "#fab6b6",
    errorLight: "#fef0f0",

    info: "#909399",
    infoDark: "#82848a",
    infoDisabled: "#c8c9cc",
    infoLight: "#f4f4f5",

    mainColor: "#e8e8ea",
    contentColor: "#b0b3b8",
    tipsColor: "#7d8085",
    lightColor: "#7d8085",
    borderColor: "#2c2c30",
    dividerColor: "#2c2c30",

    bgColor: "#1b1b1f",
    bgWhite: "#2c2c30",
    bgGrayLight: "#2c2c30",
    bgGrayDark: "#2f343c",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.6)",
    shadowColor: "rgba(0, 0, 0, 0.3)",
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
    primaryDark: "#059669",
    primaryDisabled: "#6ee7b7",
    primaryLight: "#d1fae5",

    success: "#34d399",
    successDark: "#10b981",
    successDisabled: "#6ee7b7",
    successLight: "#ecfdf5",

    warning: "#f59e0b",
    warningDark: "#d97706",
    warningDisabled: "#fcd34d",
    warningLight: "#fffbeb",

    error: "#ef4444",
    errorDark: "#dc2626",
    errorDisabled: "#fca5a5",
    errorLight: "#fef2f2",

    info: "#9ca3af",
    infoDark: "#6b7280",
    infoDisabled: "#d1d5db",
    infoLight: "#f9fafb",

    mainColor: "#1f2937",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    borderColor: "#e5e7eb",
    dividerColor: "#f3f4f6",

    bgColor: "#ffffff",
    bgWhite: "#ffffff",
    bgGrayLight: "#f3f4f6",
    bgGrayDark: "#374151",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.4)",
    shadowColor: "rgba(16, 185, 129, 0.1)",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#e5e7eb",
  },
  darkColor: {
    primary: "#10b981",
    primaryDark: "#059669",
    primaryDisabled: "#065f46",
    primaryLight: "#34d399",

    success: "#34d399",
    successDark: "#10b981",
    successDisabled: "#065f46",
    successLight: "#064e3b",

    warning: "#f59e0b",
    warningDark: "#d97706",
    warningDisabled: "#78350f",
    warningLight: "#451a03",

    error: "#ef4444",
    errorDark: "#dc2626",
    errorDisabled: "#7f1d1d",
    errorLight: "#450a0a",

    info: "#6b7280",
    infoDark: "#4b5563",
    infoDisabled: "#374151",
    infoLight: "#1f2937",

    mainColor: "#f3f4f6",
    contentColor: "#9ca3af",
    tipsColor: "#6b7280",
    lightColor: "#4b5563",
    borderColor: "#374151",
    dividerColor: "#1f2937",

    bgColor: "#111827",
    bgWhite: "#1f2937",
    bgGrayLight: "#1f2937",
    bgGrayDark: "#374151",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.6)",
    shadowColor: "rgba(0, 0, 0, 0.3)",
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
    primaryDark: "#6d28d9",
    primaryDisabled: "#c4b5fd",
    primaryLight: "#ede9fe",

    success: "#10b981",
    successDark: "#059669",
    successDisabled: "#6ee7b7",
    successLight: "#d1fae5",

    warning: "#f59e0b",
    warningDark: "#d97706",
    warningDisabled: "#fcd34d",
    warningLight: "#fef3c7",

    error: "#ef4444",
    errorDark: "#dc2626",
    errorDisabled: "#fca5a5",
    errorLight: "#fee2e2",

    info: "#a78bfa",
    infoDark: "#8b5cf6",
    infoDisabled: "#ddd6fe",
    infoLight: "#f5f3ff",

    mainColor: "#1e1b4b",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    borderColor: "#e9d5ff",
    dividerColor: "#f3e8ff",

    bgColor: "#faf5ff",
    bgWhite: "#ffffff",
    bgGrayLight: "#f3e8ff",
    bgGrayDark: "#4c1d95",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(30, 27, 75, 0.4)",
    shadowColor: "rgba(124, 58, 237, 0.12)",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#e9d5ff",
  },
  darkColor: {
    primary: "#a78bfa",
    primaryDark: "#8b5cf6",
    primaryDisabled: "#4c1d95",
    primaryLight: "#ede9fe",

    success: "#34d399",
    successDark: "#10b981",
    successDisabled: "#064e3b",
    successLight: "#022c22",

    warning: "#fbbf24",
    warningDark: "#f59e0b",
    warningDisabled: "#78350f",
    warningLight: "#451a03",

    error: "#f87171",
    errorDark: "#ef4444",
    errorDisabled: "#7f1d1d",
    errorLight: "#450a0a",

    info: "#8b5cf6",
    infoDark: "#7c3aed",
    infoDisabled: "#4c1d95",
    infoLight: "#2e1065",

    mainColor: "#ede9fe",
    contentColor: "#a78bfa",
    tipsColor: "#7c3aed",
    lightColor: "#6d28d9",
    borderColor: "#3b2a5a",
    dividerColor: "#2d1b4e",

    bgColor: "#1a1025",
    bgWhite: "#2d1b4e",
    bgGrayLight: "#2d1b4e",
    bgGrayDark: "#3b2a5a",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.6)",
    shadowColor: "rgba(0, 0, 0, 0.35)",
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
    primaryDark: "#ea580c",
    primaryDisabled: "#fdba74",
    primaryLight: "#ffedd5",

    success: "#22c55e",
    successDark: "#16a34a",
    successDisabled: "#86efac",
    successLight: "#f0fdf4",

    warning: "#eab308",
    warningDark: "#ca8a04",
    warningDisabled: "#fde047",
    warningLight: "#fefce8",

    error: "#dc2626",
    errorDark: "#b91c1c",
    errorDisabled: "#fca5a5",
    errorLight: "#fef2f2",

    info: "#a8a29e",
    infoDark: "#78716c",
    infoDisabled: "#d6d3d1",
    infoLight: "#fafaf9",

    mainColor: "#292524",
    contentColor: "#78716c",
    tipsColor: "#a8a29e",
    lightColor: "#d6d3d1",
    borderColor: "#fed7aa",
    dividerColor: "#ffedd5",

    bgColor: "#fff7ed",
    bgWhite: "#ffffff",
    bgGrayLight: "#ffedd5",
    bgGrayDark: "#7c2d12",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(41, 37, 36, 0.4)",
    shadowColor: "rgba(249, 115, 22, 0.12)",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-border-color": "#fed7aa",
  },
  darkColor: {
    primary: "#fb923c",
    primaryDark: "#f97316",
    primaryDisabled: "#7c2d12",
    primaryLight: "#ffedd5",

    success: "#4ade80",
    successDark: "#22c55e",
    successDisabled: "#14532d",
    successLight: "#052e16",

    warning: "#facc15",
    warningDark: "#eab308",
    warningDisabled: "#713f12",
    warningLight: "#422006",

    error: "#f87171",
    errorDark: "#ef4444",
    errorDisabled: "#7f1d1d",
    errorLight: "#450a0a",

    info: "#78716c",
    infoDark: "#57534e",
    infoDisabled: "#44403c",
    infoLight: "#292524",

    mainColor: "#fef3c7",
    contentColor: "#d6d3d1",
    tipsColor: "#a8a29e",
    lightColor: "#78716c",
    borderColor: "#3f2d1f",
    dividerColor: "#2a1f17",

    bgColor: "#1c1410",
    bgWhite: "#2a1f17",
    bgGrayLight: "#2a1f17",
    bgGrayDark: "#3f2d1f",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.6)",
    shadowColor: "rgba(0, 0, 0, 0.35)",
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
    primaryDark: "#374151",
    primaryDisabled: "#9ca3af",
    primaryLight: "#e5e7eb",

    success: "#6b7280",
    successDark: "#4b5563",
    successDisabled: "#9ca3af",
    successLight: "#f3f4f6",

    warning: "#9ca3af",
    warningDark: "#6b7280",
    warningDisabled: "#d1d5db",
    warningLight: "#f9fafb",

    error: "#9f1239",
    errorDark: "#881337",
    errorDisabled: "#fda4af",
    errorLight: "#fff1f2",

    info: "#9ca3af",
    infoDark: "#6b7280",
    infoDisabled: "#d1d5db",
    infoLight: "#f3f4f6",

    mainColor: "#1f2937",
    contentColor: "#6b7280",
    tipsColor: "#9ca3af",
    lightColor: "#d1d5db",
    borderColor: "#e5e7eb",
    dividerColor: "#f3f4f6",

    bgColor: "#f3f4f6",
    bgWhite: "#ffffff",
    bgGrayLight: "#e5e7eb",
    bgGrayDark: "#374151",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.4)",
    shadowColor: "rgba(0, 0, 0, 0.1)",
  },
  css: {
    ...SHARED_CSS,
    "--y-card-bg": "#ffffff",
    "--y-bg-hover": "#d1d5db",
    "--y-border-color": "#c8c7cc",
    "--y-input-bg": "#ffffff",
  },
  darkColor: {
    primary: "#6b7280",
    primaryDark: "#4b5563",
    primaryDisabled: "#374151",
    primaryLight: "#1f2937",

    success: "#6b7280",
    successDark: "#4b5563",
    successDisabled: "#374151",
    successLight: "#1f2937",

    warning: "#9ca3af",
    warningDark: "#6b7280",
    warningDisabled: "#4b5563",
    warningLight: "#1f2937",

    error: "#be123c",
    errorDark: "#9f1239",
    errorDisabled: "#4c0519",
    errorLight: "#1c0510",

    info: "#6b7280",
    infoDark: "#4b5563",
    infoDisabled: "#374151",
    infoLight: "#1f2937",

    mainColor: "#e5e7eb",
    contentColor: "#9ca3af",
    tipsColor: "#6b7280",
    lightColor: "#4b5563",
    borderColor: "#262b33",
    dividerColor: "#1a1e24",

    bgColor: "#0f1115",
    bgWhite: "#1a1e24",
    bgGrayLight: "#1a1e24",
    bgGrayDark: "#262b33",
    bgBlack: "#000000",

    whiteColor: "#ffffff",
    blackColor: "#000000",

    maskColor: "rgba(0, 0, 0, 0.65)",
    shadowColor: "rgba(0, 0, 0, 0.4)",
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

export const THEME_PREVIEW_COLORS: Record<string, string> = {
  default: "#007aff",
  mint: "#10b981",
  violet: "#7c3aed",
  ember: "#f97316",
  mourning: "#4b5563",
};

export const THEME_LABEL_MAP: Record<string, string> = THEME_LIST.reduce(
  (acc, t) => {
    acc[t.name] = t.label;
    return acc;
  },
  {} as Record<string, string>,
);
