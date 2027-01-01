import type { PtiloOverlayArtworkData } from "../../packages/venire-ui/src/components/cards";
/**
 * Shared section specs, props, and pure style helpers for `PtiloSettingsPage`.
 * Mechanically extracted from `PtiloSettingsPage.tsx` (r71).
 */
import type { SliderValue } from "nsh-m3";
import type { VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  ptiloSettingsCardBackground,
  ptiloSettingsPaneBackground,
  type SettingsScheme,
} from "../../packages/venire-ui/src/components/settings/settings_tokens";
import type { SettingsStageViewMode } from "../../packages/venire-ui/src/components/settings/settings_dynamic_stage_contract";
import type { FreyaSharedStore } from "../src/freyaSharedStore";

export type PtiloSettingSectionId =
  | "cards" | "theme" | "reader" | "navigation" | "appearance"
  | "quickReview" | "stackReview" | "pulseHub" | "gestureCommands" | "browse"
  | "aiTranslate" | "mute" | "network" | "download" | "booruSources"
  | "permissions" | "diagnostics" | "fushiMedia" | "backup" | "about";

export type SettingsLayoutViewMode = SettingsStageViewMode;

export interface PtiloSettingSectionSpec {
  readonly id: PtiloSettingSectionId;
  readonly title: string;
  readonly headerTitle?: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly glyph: VenireGlyphName;
  readonly accent: string;
  readonly cardBg: string;
  readonly keywords: readonly string[];
}

export const PTILO_SETTINGS_SECTIONS: readonly PtiloSettingSectionSpec[] = [
  { id: "cards", title: "画框与卡片", subtitle: "圆角 8dp · 智能瀑布流", badge: "8dp · 叠层", glyph: "dashboard", accent: "primary", cardBg: "primaryContainer", keywords: ["card", "grid", "density", "masonry", "radius", "卡片", "网格", "密度", "瀑布流", "圆角"] },
  { id: "theme", title: "主题配色", subtitle: "跟随系统 · 色板预设", badge: "深色", glyph: "palette", accent: "tertiary", cardBg: "tertiaryContainer", keywords: ["theme", "color", "dark", "light", "amoled", "主题", "配色", "纯黑", "对比度"] },
  { id: "reader", title: "阅读器与操作", subtitle: "17sp · 九宫格与轮盘", badge: "分页 · 左至右", glyph: "openBook", accent: "primary", cardBg: "surfaceContainer", keywords: ["reader", "manga", "novel", "wheel", "trackpad", "阅读", "漫画", "小说", "滚轮翻页", "触控板", "操作绑定", "翻页间隔"] },
  { id: "navigation", title: "导航与气泡", subtitle: "工作区侧栏、Dock 与顶栏定制", badge: "顶栏定制", glyph: "compass", accent: "primary", cardBg: "surfaceContainerHigh", keywords: ["nav", "topbar", "sidebar", "dock", "bubble", "导航", "顶栏", "侧栏", "气泡"] },
  { id: "appearance", title: "外观与详情", subtitle: "界面语言、作品详情打开方式与动效", badge: "简体中文", glyph: "devices", accent: "primary", cardBg: "surfaceContainer", keywords: ["appearance", "language", "motion", "performance", "外观", "语言", "动效", "性能", "标题栏", "材质", "透明度", "背景", "毛玻璃", "material", "transparency", "opacity"] },
  { id: "quickReview", title: "快速回顾", subtitle: "完成后自动下一批", badge: "自动下一批", glyph: "refresh", accent: "primary", cardBg: "surfaceContainer", keywords: ["review", "快速回顾", "批次"] },
  { id: "stackReview", title: "卡片栈回顾", subtitle: "空间堆叠与弹簧阻尼", badge: "未启用", glyph: "layers", accent: "tertiary", cardBg: "tertiaryContainer", keywords: ["stack", "卡片栈", "阻尼"] },
  { id: "pulseHub", title: "通知与脉搏中枢", subtitle: "微胶囊与轮播间隔", badge: "已关闭", glyph: "bell", accent: "onSurfaceVariant", cardBg: "surfaceContainerLow", keywords: ["pulse", "notification", "通知", "脉搏"] },
  { id: "gestureCommands", title: "手势命令", subtitle: "单笔轨迹、右键触发", badge: "已绑 8 项", glyph: "gesture", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["gesture", "手势", "轨迹"] },
  { id: "browse", title: "浏览与过滤", subtitle: "足迹历史与瀑布流记忆", badge: "过滤", glyph: "bookmark", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["browse", "history", "filter", "浏览", "过滤", "历史"] },
  { id: "aiTranslate", title: "翻译与 AI", subtitle: "端侧/云端翻译引擎", badge: "AI", glyph: "translate", accent: "tertiary", cardBg: "secondaryContainer", keywords: ["ai", "translate", "翻译"] },
  { id: "mute", title: "收藏与屏蔽", subtitle: "屏蔽标签/画师/作品规则", badge: "规则", glyph: "gavel", accent: "onSurfaceVariant", cardBg: "surfaceContainerLow", keywords: ["mute", "block", "屏蔽", "规则"] },
  { id: "network", title: "网络与代理", headerTitle: "网络与直连", subtitle: "网络与代理 · 传输策略、代理与诊断", badge: "直连", glyph: "networkCheck", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["network", "proxy", "doh", "socks", "http", "网络", "代理", "直连", "镜像"] },
  { id: "download", title: "下载与存储", headerTitle: "下载配置", subtitle: "下载与存储 · 目录、命名模板与并发", badge: "×3 · GIF", glyph: "download", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["download", "storage", "exif", "gif", "下载", "存储", "并发", "目录"] },
  { id: "booruSources", title: "多图源与 Booru", subtitle: "Danbooru / Gelbooru 等", badge: "多图源", glyph: "apps", accent: "tertiary", cardBg: "secondaryContainer", keywords: ["booru", "danbooru", "gelbooru", "图源"] },
  { id: "permissions", title: "权限中心", subtitle: "存储、通知与系统权限状态", badge: "OS", glyph: "shield", accent: "primary", cardBg: "primaryContainer", keywords: ["permission", "storage", "权限", "文件", "通知"] },
  { id: "diagnostics", title: "调试与性能中心", subtitle: "统一日志与实时帧率监控", badge: "60/120 Hz", glyph: "bug", accent: "secondary", cardBg: "secondaryContainer", keywords: ["debug", "diagnostics", "log", "fps", "cache", "rpc", "诊断", "调试", "日志", "性能", "缓存", "清理"] },
  { id: "fushiMedia", title: "媒体与播放", headerTitle: "Fushi 播放器", subtitle: "媒体与播放 · 流媒体调试、解码与续播", badge: "Fushi", glyph: "play", accent: "tertiary", cardBg: "secondaryContainer", keywords: ["media", "fushi", "video", "player", "decode", "媒体", "播放", "视频", "解码"] },
  { id: "backup", title: "同步与备份", subtitle: "WebDAV / GitHub 同步", badge: "WebDAV", glyph: "cloudSync", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["sync", "backup", "webdav", "同步", "备份"] },
  { id: "about", title: "关于 Ptilo", subtitle: "版本号与 GPL-3.0 协议", badge: "v0.11", glyph: "info", accent: "onSurfaceVariant", cardBg: "surfaceContainerLow", keywords: ["about", "license", "关于", "协议", "版本"] },
];

export interface PtiloSettingsPageProps {
  readonly account?: { userName: string; avatarUrl?: string } | null;
  readonly onOpenProfile?: () => void;
  readonly onOpenWorkspaces?: () => void;
  readonly diagnosticsRpc?: import("../src/ptiloBackend").RpcDispatcher;
  readonly previewArtwork?: PtiloOverlayArtworkData;
  readonly store: FreyaSharedStore;
  readonly initialSection?: PtiloSettingSectionId;
  readonly compact?: boolean;
  readonly onBack?: () => void;
  /** Optional Predictive Back / native navigation stack sync callback. */
  readonly onDismiss?: () => void;
  /** Optional dialog/overlay cancel callback (Escape / Android back). */
  readonly onCancel?: () => void;
  /** Optional back-press interceptor; return `true` when consumed internally. */
  readonly onBackPress?: () => boolean;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onOpenNavCustomizer?: () => void;
  readonly testID?: string;
}

export const SECTION_BY_ID: Readonly<Record<PtiloSettingSectionId, PtiloSettingSectionSpec>> =
  Object.fromEntries(PTILO_SETTINGS_SECTIONS.map((s) => [s.id, s])) as Record<PtiloSettingSectionId, PtiloSettingSectionSpec>;

export const clampInt = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;

export const sliderNumber = (v: SliderValue): number => (Array.isArray(v) ? v[0] : v);

export const resolveAccent = (
  token: string,
  c: {
    primary: string;
    secondary: string;
    tertiary: string;
    error: string;
    onSurfaceVariant: string;
  },
) =>
  token === "primary"
    ? c.primary
    : token === "secondary"
      ? c.secondary
      : token === "tertiary"
        ? c.tertiary
        : token === "error"
          ? c.error
          : token === "onSurfaceVariant"
            ? c.onSurfaceVariant
            : token;

export const resolveSectionBg = (
  token: string,
  c: {
    primaryContainer: string;
    secondaryContainer: string;
    tertiaryContainer: string;
    surfaceContainerLow: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
  },
) =>
  token === "primaryContainer"
    ? c.primaryContainer
    : token === "secondaryContainer"
      ? c.secondaryContainer
      : token === "tertiaryContainer"
        ? c.tertiaryContainer
        : token === "surfaceContainerHigh"
          ? c.surfaceContainerHigh
          : token === "surfaceContainer"
            ? c.surfaceContainer
            : token === "surfaceContainerLow"
              ? c.surfaceContainerLow
              : token;

export const paneBg = (sc: SettingsScheme) => ptiloSettingsPaneBackground(sc);
export const railBg = (sc: SettingsScheme) => sc.surfaceContainerLow;
export const cardBg = (sc: SettingsScheme) => ptiloSettingsCardBackground(sc);

export interface SettingsThemeColorsSlice {
  readonly primary: string;
  readonly secondary: string;
  readonly tertiary: string;
  readonly error: string;
  readonly onPrimary: string;
  readonly onPrimaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly primaryContainer: string;
  readonly secondaryContainer: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainerHigh: string;
}

export interface SettingsSectionRenderCtx {
  readonly previewArtwork?: () => PtiloOverlayArtworkData | undefined;
  readonly store: FreyaSharedStore;
  readonly scheme: () => SettingsScheme;
  readonly tc: () => SettingsThemeColorsSlice;
  readonly writeSetting: (key: string, value: unknown) => void;
  readonly toggleBool: (key: string, fallback?: boolean) => void;
  readonly stepNumber: (key: string, fallback: number, delta: number, min: number, max: number) => void;
  readonly selectSection: (id: PtiloSettingSectionId) => void;
  readonly setLastWriteError: (err: string | null) => void;
  readonly mediaUrlInput: () => string;
  readonly playingSource: () => string;
  readonly setPlayingSource: (v: string) => void;
  readonly setMediaUrlInput: (v: string) => void;
  readonly onOpenTopBarCustomizer?: () => void;
  readonly onOpenNavCustomizer?: () => void;
  readonly Pill: (opt: { label: string; active: boolean; onPress: () => void; testID?: string }) => any;
  readonly Chip: (opt: { label: string; active: boolean; onPress: () => void; testID?: string; glyph?: VenireGlyphName }) => any;
  readonly Stepper: (opt: { label: string; valueText: string; value: number; min: number; max: number; step: number; onValue: (n: number) => void; onDec: () => void; onInc: () => void; testID?: string }) => any;
  readonly Card: (opt: { pin?: string; glyph: VenireGlyphName; title: string; subtitle?: string; accent?: string; badge?: string; raised?: boolean; children: any }) => any;
  readonly TwoColStage: (variant: "appearance" | "cards" | "network" | "download" | "navigation" | "permissions" | "fushiMedia", left: any, right: any) => any;
}
