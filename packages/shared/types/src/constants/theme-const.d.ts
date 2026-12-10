export declare const DARK_NAV_BAR_FRONT_COLOR = "#ffffff";
export declare const DARK_NAV_BAR_BG_COLOR = "#1b1b1f";
export declare const LIGHT_NAV_BAR_FRONT_COLOR = "#000000";
export declare const LIGHT_NAV_BAR_BG_COLOR = "#ffffff";
export interface AppTheme {
    name: string;
    label: string;
    color: Record<string, string>;
    css: Record<string, string>;
    darkColor: Record<string, string>;
    darkCss: Record<string, string>;
}
/** 默认蓝 */
export declare const THEME_DEFAULT: AppTheme;
/** 薄荷绿 */
export declare const THEME_MINT: AppTheme;
/** 紫罗兰 */
export declare const THEME_VIOLET: AppTheme;
/** 琥珀橙 */
export declare const THEME_EMBER: AppTheme;
/** 哀悼 */
export declare const THEME_MOURNING: AppTheme;
export declare const THEME_LIST: AppTheme[];
export declare const DEFAULT_THEME_NAME = "default";
/** 主题切换 UI 预览色（用于取色圆点/色块） */
export declare const THEME_PREVIEW_COLORS: Record<string, string>;
/** 主题名称 -> label 快速查询 */
export declare const THEME_LABEL_MAP: Record<string, string>;
//# sourceMappingURL=theme-const.d.ts.map