/**
 * Standalone Ptilo Settings Page (`PtiloSettingsPage`) — migrated to `nsh-m3@0.3.3`
 * Material 3 Expressive primitives while preserving the 20 Dart settings sections,
 * Expressive Bento live-stage layouts, and `FreyaSharedStore` (`~/.freya/`) single source of truth.
 */
import { accentColor, Canvas, Scroll, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card as M3Card, Chip as M3Chip, Divider, IconButton, List, ListItem, NavigationRail, NavigationRailItem, SearchBar, Slider, Switch, TextField, type SliderValue } from "nsh-m3";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme, type VenirePalettePreset } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { getSettingsScheme, ptiloSettingsCardBackground, ptiloSettingsPaneBackground, withAlpha, type SettingsScheme } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import {
  SETTINGS_STAGE_SHELL_STORE_KEYS,
  SETTINGS_STAGE_VIEW_MODE_ORDER,
  SETTINGS_STAGE_VIEW_MODES,
  parseSettingsStageViewMode,
  type SettingsStageViewMode,
} from "../../packages/venire-ui/src/components/settings/settings_dynamic_stage_contract";
import {
  PtiloSettingsAiTranslateLiveStage,
  PtiloSettingsDiagnosticsLiveStage,
  PtiloSettingsThemeLiveStage,
  SettingsDynamicStageFrame,
  type SettingsDynamicStageStoreBridge,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages";
import {
  PtiloSettingsGestureCommandsLiveStage,
  PtiloSettingsPulseHubLiveStage,
  PtiloSettingsQuickReviewLiveStage,
  PtiloSettingsReaderLiveStage,
  PtiloSettingsStackReviewLiveStage,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2";
import {
  PtiloSettingsAboutLiveStage,
  PtiloSettingsBackupLiveStage,
  PtiloSettingsBooruSourcesLiveStage,
  PtiloSettingsBrowseLiveStage,
  PtiloSettingsMuteLiveStage,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3";
import {
  normalizeLocaleTag,
  tr,
} from "../../packages/venire-ui/src/i18n/nsh_i18n";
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
  { id: "theme", title: "主题配色", subtitle: "Follow system · 色板预设", badge: "深色", glyph: "palette", accent: "tertiary", cardBg: "tertiaryContainer", keywords: ["theme", "color", "dark", "light", "amoled", "主题", "配色", "纯黑", "对比度"] },
  { id: "reader", title: "阅读器与操作", subtitle: "17sp · 九宫格与轮盘", badge: "分页 · LTR", glyph: "openBook", accent: "primary", cardBg: "surfaceContainer", keywords: ["reader", "manga", "novel", "阅读", "漫画", "小说"] },
  { id: "navigation", title: "导航与气泡", subtitle: "工作区侧栏、Dock 与顶栏定制", badge: "顶栏定制", glyph: "compass", accent: "primary", cardBg: "surfaceContainerHigh", keywords: ["nav", "topbar", "sidebar", "dock", "bubble", "导航", "顶栏", "侧栏", "气泡"] },
  { id: "appearance", title: "外观与详情", subtitle: "界面语言、作品详情打开方式与动效", badge: "简体中文", glyph: "devices", accent: "primary", cardBg: "surfaceContainer", keywords: ["appearance", "language", "motion", "performance", "外观", "语言", "动效", "性能", "标题栏"] },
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
  { id: "permissions", title: "权限中心", subtitle: "存储、通知与系统权限状态", badge: "已授权", glyph: "shield", accent: "primary", cardBg: "primaryContainer", keywords: ["permission", "storage", "权限", "文件", "通知"] },
  { id: "diagnostics", title: "调试与性能中心", subtitle: "统一日志与实时帧率监控", badge: "60/120 Hz", glyph: "bug", accent: "secondary", cardBg: "secondaryContainer", keywords: ["debug", "diagnostics", "log", "fps", "诊断", "调试", "日志", "性能"] },
  { id: "fushiMedia", title: "媒体与播放", headerTitle: "Fushi 播放器", subtitle: "媒体与播放 · 流媒体调试、解码与续播", badge: "Fushi", glyph: "play", accent: "tertiary", cardBg: "secondaryContainer", keywords: ["media", "fushi", "video", "player", "decode", "媒体", "播放", "视频", "解码"] },
  { id: "backup", title: "同步与备份", subtitle: "WebDAV / GitHub 同步", badge: "WebDAV", glyph: "cloudSync", accent: "primary", cardBg: "surfaceContainerLow", keywords: ["sync", "backup", "webdav", "同步", "备份"] },
  { id: "about", title: "关于 Ptilo", subtitle: "版本号与 GPL-3.0 协议", badge: "v0.11", glyph: "info", accent: "onSurfaceVariant", cardBg: "surfaceContainerLow", keywords: ["about", "license", "关于", "协议", "版本"] },
];

export interface PtiloSettingsPageProps {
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
  readonly testID?: string;
}

const SECTION_BY_ID: Readonly<Record<PtiloSettingSectionId, PtiloSettingSectionSpec>> =
  Object.fromEntries(PTILO_SETTINGS_SECTIONS.map((s) => [s.id, s])) as Record<PtiloSettingSectionId, PtiloSettingSectionSpec>;

const clampInt = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;
const sliderNumber = (v: SliderValue): number => (Array.isArray(v) ? v[0] : v);

const resolveAccent = (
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
const resolveSectionBg = (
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
const paneBg = (sc: SettingsScheme) => ptiloSettingsPaneBackground(sc);
const railBg = (sc: SettingsScheme) => sc.surfaceContainerLow;
const cardBg = (sc: SettingsScheme) => ptiloSettingsCardBackground(sc);

/** Mini visual artwork preview inside Bento Home cards (domain-specific, matching `settings-index.png`). */
function BentoCardVisual(props: { section: PtiloSettingSectionSpec; isDark: boolean; colors: { primary: string; secondary: string; tertiary: string; error: string; onSurface: string; onSurfaceVariant: string; onPrimary: string; onPrimaryContainer: string }; heroTall?: boolean }) {
  const s = props.section;
  const c = props.colors;
  const pri = c.primary;
  const secAccent = resolveAccent(s.accent, c);
  switch (s.id) {
    case "cards":
      return (
        <View style={{ flexDirection: "row", columnGap: 5, height: props.heroTall ? 116 : 64 }}>
          <View style={{ flex: 1, borderRadius: 10, backgroundColor: withAlpha(pri, 0.72), padding: 6, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
              <Text style={{ fontSize: 8, fontWeight: "800", color: c.onPrimary, backgroundColor: withAlpha(c.onSurface, 0.55), paddingHorizontal: 4, borderRadius: 999 }}>3P</Text>
            </View>
            <View style={{ rowGap: 3 }}>
              <View style={{ height: 4, width: "70%", borderRadius: 99, backgroundColor: "rgba(255,255,255,0.82)" }} />
              {props.heroTall ? <View style={{ height: 3, width: "48%", borderRadius: 99, backgroundColor: "rgba(255,255,255,0.48)" }} /> : null}
            </View>
          </View>
          <View style={{ flex: 1, rowGap: 4 }}>
            <View style={{ flex: 1, borderRadius: 8, backgroundColor: withAlpha(pri, 0.44) }} />
            <View style={{ flex: 1.35, borderRadius: 8, backgroundColor: withAlpha(pri, 0.62), padding: 4, alignItems: "flex-end", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 7.5, fontWeight: "800", color: c.onPrimary, backgroundColor: withAlpha(c.onSurface, 0.5), paddingHorizontal: 3, borderRadius: 999 }}>AI</Text>
              {props.heroTall ? <View style={{ height: 3, width: "60%", borderRadius: 99, backgroundColor: "rgba(255,255,255,0.55)", alignSelf: "flex-start" }} /> : null}
            </View>
          </View>
        </View>
      );
    case "theme":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 40 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {[pri, c.secondary, c.tertiary].map((hex, i) => (
              <View style={{ width: 26, height: 26, borderRadius: 999, backgroundColor: hex, marginLeft: i === 0 ? 0 : -9 }} />
            ))}
          </View>
          <Badge inline label={props.isDark ? "深色" : "浅色"} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
        </View>
      );
    case "reader":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 40 }}>
          <View style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: pri }}>Aa</Text>
            <Badge inline label="分页 · LTR" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
          <View style={{ width: 32, height: 32, flexDirection: "row", flexWrap: "wrap", gap: 3 }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <View style={{ width: 8, height: 8, borderRadius: 2.5, backgroundColor: i === 4 ? c.tertiary : withAlpha(pri, 0.45) }} />
            ))}
          </View>
        </View>
      );
    case "navigation":
      return (
        <View style={{ height: 36, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.32)", paddingHorizontal: 10, justifyContent: "flex-end", paddingBottom: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 5, backgroundColor: withAlpha(pri, 0.22), paddingHorizontal: 10, paddingVertical: 3.5, borderRadius: 999, alignSelf: "center" }}>
            <View style={{ width: 13, height: 4, borderRadius: 999, backgroundColor: pri }} />
            <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: withAlpha(pri, 0.6) }} />
            <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: withAlpha(pri, 0.6) }} />
          </View>
        </View>
      );
    case "appearance":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, height: 36 }}>
          <View style={{ flex: 1, height: 30, borderRadius: 9, backgroundColor: pri }} />
          <View style={{ alignItems: "center", rowGap: 2 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: withAlpha(pri, 0.55) }} />
            <Text style={{ fontSize: 8.5, color: pri, fontWeight: "700" }}>中文</Text>
          </View>
        </View>
      );
    case "gestureCommands":
      return (
        <View style={{ height: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Canvas
            class="w-[74px] h-[30px]"
            draw={(cx, sz) => {
              cx.strokeStyle = pri;
              cx.lineWidth = 2.8;
              cx.lineCap = "round";
              cx.beginPath();
              cx.moveTo(6, sz.height * 0.72);
              cx.bezierCurveTo(24, 4, 48, sz.height - 4, sz.width - 8, sz.height * 0.32);
              cx.stroke();
              cx.fillStyle = c.tertiary;
              cx.beginPath(); cx.arc(6, sz.height * 0.72, 3, 0, Math.PI * 2); cx.fill();
              cx.fillStyle = c.onPrimaryContainer;
              cx.beginPath(); cx.arc(sz.width - 8, sz.height * 0.32, 3, 0, Math.PI * 2); cx.fill();
            }}
          />
          <Badge inline label="已绑 8 项" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
        </View>
      );
    default:
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 30 }}>
          <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: withAlpha(secAccent, props.isDark ? 0.22 : 0.14), alignItems: "center", justifyContent: "center" }}>
            <VenireGlyph name={s.glyph} size={15} color={() => secAccent} />
          </View>
          <Badge inline label={s.badge} containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
        </View>
      );
  }
}

function PtiloSettingsPageInner(props: PtiloSettingsPageProps) {
  const store = props.store;
  const themeState = useVenireExpressiveTheme();
  const tc = () => themeState().colors;
  const viewportWidth = signal(props.compact ? 390 : 1280);
  const isCompact = () => props.compact ?? viewportWidth() < 640;
  const isTablet = () => !isCompact() && viewportWidth() < 1080;
  const selectedSection = signal<PtiloSettingSectionId>(props.initialSection ?? "appearance");
  const showDetailOnCompact = signal(Boolean(props.initialSection));
  const searchQuery = signal("");
  const mediaUrlInput = signal("");
  const lastWriteError = signal<string | null>(null);
  const scheme = (): SettingsScheme => {
    const base = getSettingsScheme(store.isDark(), store.uiThemeStyle());
    const c = tc();
    return { ...base, primary: c.primary, primaryContainer: c.primaryContainer, onPrimaryContainer: c.onPrimaryContainer, surface: c.surface, surfaceContainerLow: c.surfaceContainerLow, surfaceContainer: c.surfaceContainer, surfaceContainerHigh: c.surfaceContainerHigh, onSurface: c.onSurface, onSurfaceVariant: c.onSurfaceVariant, outlineVariant: c.outlineVariant };
  };
  const collapsed = () => store.boolValue(SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.key, SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.defaultValue);
  const viewMode = (): SettingsLayoutViewMode =>
    parseSettingsStageViewMode(
      store.stringValue(
        SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key,
        SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.defaultValue,
      ),
    );
  const writeSetting = (key: string, value: unknown) => {
    lastWriteError.set(null);
    void store.setSettingValue(key, value).catch((err) => {
      lastWriteError.set(err instanceof Error ? err.message : String(err));
    });
  };
  const toggleBool = (key: string, fallback = false) => writeSetting(key, !store.boolValue(key, fallback));
  const stageBridge: SettingsDynamicStageStoreBridge = {
    stringValue: (key, fallback) => store.stringValue(key, fallback),
    boolValue: (key, fallback) => store.boolValue(key, fallback),
    numberValue: (key, fallback) => store.numberValue(key, fallback),
    writeSetting,
    toggleBool,
  };
  const stepNumber = (key: string, fallback: number, delta: number, min: number, max: number) =>
    writeSetting(key, clampInt(store.numberValue(key, fallback) + delta, min, max));
  const selectSection = (id: PtiloSettingSectionId) => {
    selectedSection.set(id);
    if (isCompact()) showDetailOnCompact.set(true);
  };
  const filteredSections = () => {
    const q = searchQuery().trim().toLowerCase();
    if (!q) return PTILO_SETTINGS_SECTIONS;
    return PTILO_SETTINGS_SECTIONS.filter(
      (s) => s.title.toLowerCase().includes(q) || s.subtitle.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.keywords.some((kw) => kw.toLowerCase().includes(q)),
    );
  };

  // --- nsh-m3 control wrappers (preserving Venire testIDs & store semantics) ---
  const Pill = (opt: { label: string; active: boolean; onPress: () => void; testID?: string }) => (
    <Button testID={opt.testID} label={opt.label} variant={opt.active ? "tonal" : "outlined"} size="extraSmall" shape="round" leadingIcon={opt.active ? <VenireGlyph name="check" size={12} color={() => scheme().primary} /> : undefined} onPress={opt.onPress} />
  );

  const Chip = (opt: { label: string; active: boolean; onPress: () => void; testID?: string; glyph?: VenireGlyphName }) => (
    <M3Chip testID={opt.testID} variant="filter" label={opt.label} selected={opt.active} leadingIcon={opt.glyph ? <VenireGlyph name={opt.glyph} size={12} color={() => (opt.active ? scheme().primary : scheme().onSurfaceVariant)} /> : undefined} onPress={opt.onPress} />
  );

  const Stepper = (opt: { label: string; valueText: string; value: number; min: number; max: number; step: number; onValue: (n: number) => void; onDec: () => void; onInc: () => void; testID?: string }) => {
    const sc = scheme();
    return (
      <View style={{ rowGap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <IconButton testID={opt.testID ? `${opt.testID}-dec` : undefined} accessibilityLabel={`减少${opt.label}，当前 ${opt.valueText}`} variant="tonal" size="extraSmall" shape="round" onPress={opt.onDec}><Text style={{ fontSize: 13, fontWeight: "700", color: sc.onSurface }}>−</Text></IconButton>
          <View style={{ flex: 1, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: sc.onSurfaceVariant }}>{opt.label}</Text>
            <Text testID={opt.testID ? `${opt.testID}-val` : undefined} style={{ fontSize: 11.5, fontWeight: "800", color: sc.onSurface }}>{opt.valueText}</Text>
          </View>
          <IconButton testID={opt.testID ? `${opt.testID}-inc` : undefined} accessibilityLabel={`增加${opt.label}，当前 ${opt.valueText}`} variant="tonal" size="extraSmall" shape="round" onPress={opt.onInc}><Text style={{ fontSize: 13, fontWeight: "700", color: sc.onSurface }}>+</Text></IconButton>
        </View>
        <Slider value={clampInt(opt.value, opt.min, opt.max)} min={opt.min} max={opt.max} step={opt.step} size="extraSmall" valueIndicator accessibilityLabel={`${opt.label}，当前 ${opt.valueText}`} onChange={(e) => opt.onValue(clampInt(sliderNumber(e.value), opt.min, opt.max))} />
      </View>
    );
  };

  const Card = (opt: { glyph: VenireGlyphName; title: string; subtitle?: string; accent?: string; badge?: string; raised?: boolean; children: any }) => {
    const sc = scheme();
    const tint = opt.accent ?? sc.primary;
    return (
      <M3Card variant="filled" radius={18} containerColor={opt.raised ? "surfaceContainerHigh" : "surfaceContainer"}>
        <View style={{ padding: 12, rowGap: 7, borderWidth: 1, borderRadius: 18, borderColor: withAlpha(tint, sc.isDark ? 0.24 : 0.2) }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View style={{ width: 24, height: 24, borderRadius: 8, backgroundColor: withAlpha(tint, sc.isDark ? 0.2 : 0.14), alignItems: "center", justifyContent: "center" }}>
              <VenireGlyph name={opt.glyph} size={13.5} color={() => tint} />
            </View>
            <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "800", color: sc.onSurface }}>{opt.title}</Text>
            {opt.badge ? <Badge inline label={opt.badge} containerColor="primaryContainer" contentColor="onPrimaryContainer" /> : null}
          </View>
          {opt.children}
          {opt.subtitle ? <Text style={{ fontSize: 10.5, lineHeight: 14, color: sc.onSurfaceVariant }}>{opt.subtitle}</Text> : null}
        </View>
      </M3Card>
    );
  };

  const TwoColStage = (variant: "appearance" | "cards" | "network" | "download" | "navigation" | "permissions", left: any, right: any) => (
    <SettingsDynamicStageFrame mode={viewMode} compact={isCompact()} variant={variant} left={left} right={right} />
  );

  // --- Detail Section Renderers (all 20 sections backed by freyaSharedStore) ---
  const renderAppearance = () => {
    const sc = scheme();
    const rawLanguage = store.languagePreference();
    const activeLocale = normalizeLocaleTag(rawLanguage);
    const isSystemLang = activeLocale === null && rawLanguage.trim().toLowerCase() === "system";
    const effectiveLocale = activeLocale ?? (isSystemLang ? null : "zh-CN");
    const applyLanguage = (next: string) => {
      lastWriteError.set(null);
      void store.setLanguagePreference(next).catch((err) => {
        lastWriteError.set(err instanceof Error ? err.message : String(err));
      });
    };
    const motionTier = store.stringValue("appearance.motionTier", "rich");
    const targetHz = store.numberValue("performance.targetHz", 60);
    const titleBarMode = store.stringValue("appearance.desktopTitleBarMode", "fused");
    const langDisplay =
      effectiveLocale === "en"
        ? "English"
        : effectiveLocale === "ja-JP"
          ? "日本語"
          : effectiveLocale === null
            ? tr("ptilo.follow_system")
            : tr("ptilo.simplified_chinese");
    return TwoColStage(
      "appearance",
      <>
        <M3Card variant="filled" radius={18} containerColor="surfaceContainer">
          <View style={{ padding: 12, rowGap: 8, borderRadius: 18, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.3) }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 5 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: sc.error }} />
                  <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().tertiary, 0.9) }} />
                  <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().primary, 0.9) }} />
                </View>
                <Text testID="appearance-lang-preview" style={{ fontSize: 11, fontWeight: "700", color: sc.primary }}>{`${langDisplay} · ${motionTier}`}</Text>
              </View>
              <Badge inline label={`${targetHz} Hz`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
            </View>
            <View style={{ height: 126, borderRadius: 14, backgroundColor: tc().surfaceContainerHigh, padding: 12, justifyContent: "space-between", borderWidth: 1, borderColor: withAlpha(tc().primary, 0.36) }}>
              <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.28)", alignSelf: "flex-start" }}>
                <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>{`弹幕流 · 全部评论 · ${titleBarMode === "fused" ? "内嵌" : titleBarMode === "transparent" ? "透明" : "原生"}`}</Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: "800", color: sc.onSurface }}>夏夜星轨与海风</Text>
                  <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>纸风车工作室 · ♥ 4.8k</Text>
                </View>
                <Badge inline label="悬浮居中" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
              </View>
            </View>
          </View>
        </M3Card>
        <Card glyph="sparkle" title="动效等级（性能与质感）" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="关闭" active={motionTier === "off"} onPress={() => writeSetting("appearance.motionTier", "off")} />
            <Pill label="精简" active={motionTier === "reduced"} onPress={() => writeSetting("appearance.motionTier", "reduced")} />
            <Pill label="标准" active={motionTier === "standard"} onPress={() => writeSetting("appearance.motionTier", "standard")} />
            <Pill label="丰富" active={motionTier === "rich"} onPress={() => writeSetting("appearance.motionTier", "rich")} />
            <Chip testID="toggle-shape-morph" label="MD3E 形状形变动效" glyph="sparkle" active={store.boolValue("appearance.shapeMorphEnabled", true)} onPress={() => toggleBool("appearance.shapeMorphEnabled", true)} />
          </View>
        </Card>
        <Card glyph="windowMaximize" title="桌面窗口标题栏" subtitle="内容顶到窗口最上方，红绿灯浮在内容之上" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="原生" active={titleBarMode === "native"} onPress={() => writeSetting("appearance.desktopTitleBarMode", "native")} />
            <Pill label="透明" active={titleBarMode === "transparent"} onPress={() => writeSetting("appearance.desktopTitleBarMode", "transparent")} />
            <Pill label="内嵌" active={titleBarMode === "fused"} onPress={() => writeSetting("appearance.desktopTitleBarMode", "fused")} />
          </View>
        </Card>
      </>,
      <>
        <Card glyph="translate" title={tr("ptilo.interface_language")} accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill testID="lang-system" label={tr("ptilo.follow_system")} active={isSystemLang} onPress={() => applyLanguage("system")} />
            <Pill testID="lang-zh" label="简体中文" active={effectiveLocale === "zh-CN"} onPress={() => applyLanguage("zh-CN")} />
            <Pill testID="lang-en" label="English" active={effectiveLocale === "en"} onPress={() => applyLanguage("en-US")} />
            <Pill testID="lang-ja" label="日本語" active={effectiveLocale === "ja-JP"} onPress={() => applyLanguage("ja-JP")} />
          </View>
        </Card>
        <Card glyph="openInFull" title="详情布局与工具区" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip testID="toggle-hide-single-tab" label="单作品隐藏标签栏" active={store.boolValue("appearance.hideSingleArtworkTab", true)} onPress={() => toggleBool("appearance.hideSingleArtworkTab", true)} />
            <Chip testID="toggle-detail-placeholder" label="空态占位面板" active={store.boolValue("appearance.showDetailPlaceholder", true)} onPress={() => toggleBool("appearance.showDetailPlaceholder", true)} />
            <Chip testID="toggle-thumb-bar" label="缩略图底栏" active={store.boolValue("appearance.showDetailThumbBar", true)} onPress={() => toggleBool("appearance.showDetailThumbBar", true)} />
            <Pill testID="open-detail-components" label="详情组件设置" active={false} onPress={() => selectSection("navigation")} />
          </View>
        </Card>
        <Card glyph="comment" title="启用垃圾评论与非文字评论过滤" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Switch testID="toggle-danmaku-filter" label="过滤水军弹幕" icons checked={store.boolValue("appearance.danmakuSpamFilter", true)} onChange={(e) => writeSetting("appearance.danmakuSpamFilter", e.checked)} />
            <Pill testID="toggle-danmaku-drawer" label="弹幕控制抽屉" active={store.boolValue("appearance.danmakuDrawerOpen", false)} onPress={() => toggleBool("appearance.danmakuDrawerOpen", false)} />
          </View>
        </Card>
        <Card glyph="speed" title="性能模式" subtitle="屏幕为 60 Hz 或更低，或开启系统省电时，将自动启用省电档。" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill testID="perf-120" label="120 Hz 流畅" active={targetHz >= 100} onPress={() => writeSetting("performance.targetHz", 120)} />
            <Pill testID="perf-60" label="60 Hz 省电" active={targetHz < 100} onPress={() => writeSetting("performance.targetHz", 60)} />
          </View>
        </Card>
      </>,
    );
  };

  const renderCards = () => {
    const sc = scheme();
    const infoStyle = store.stringValue("cards.cardInfoStyle", "overlay");
    const layoutMode = store.stringValue("cards.feedLayoutMode", "masonry");
    const aspect = store.stringValue("cards.cardAspectMode", "MASONRY").toUpperCase();
    const radius = store.numberValue("cards.cardCornerRadiusDp", 8);
    const borderW = store.numberValue("cards.cardBorderWidthDp", 0);
    const elevation = store.numberValue("cards.cardElevationDp", 1);
    const minWidth = store.numberValue("cards.cardMinWidthDp", 210);
    const spacing = store.numberValue("cards.cardGridSpacingDp", 12);
    return TwoColStage(
      "cards",
      <>
        <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.25), alignItems: "center", rowGap: 7 }}>
          <View style={{ width: 158, height: 146, borderRadius: clampInt(radius, 0, 28), borderWidth: borderW, borderColor: withAlpha(sc.primary, 0.6), backgroundColor: tc().surfaceContainerHigh, padding: 9, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {store.boolValue("cards.cardShowPageBadge", true) ? <Text style={{ fontSize: 9.5, fontWeight: "700", color: sc.onPrimary, backgroundColor: withAlpha(sc.onSurface, 0.55), paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 }}>3P</Text> : <View />}
              {store.boolValue("cards.cardShowAiBadge", true) ? <Badge inline label="AI" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" /> : null}
            </View>
            {infoStyle !== "pure" && infoStyle !== "minimal" ? (
              <View style={{ rowGap: 2 }}>
                {store.boolValue("cards.cardShowTitle", true) ? <Text style={{ fontSize: 11.5, fontWeight: "700", color: tc().onSurface }}>夏夜星轨…</Text> : null}
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 9.5, color: tc().onSurfaceVariant }}>纸风车</Text>
                  <Text style={{ fontSize: 9.5, fontWeight: "700", color: tc().primary }}>♥ 4.8k</Text>
                </View>
              </View>
            ) : null}
          </View>
          <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>{`${infoStyle === "overlay" ? "叠层" : infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"} · 圆角 ${radius}dp · 间距 ${spacing}dp · 列宽 ${minWidth}dp`}</Text>
        </View>
        <Card glyph="sparkle" title="角标显示" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="3P" active={store.boolValue("cards.cardShowPageBadge", true)} onPress={() => toggleBool("cards.cardShowPageBadge", true)} />
            <Chip label="AI" active={store.boolValue("cards.cardShowAiBadge", true)} onPress={() => toggleBool("cards.cardShowAiBadge", true)} />
            <Chip label="多图预览" active={store.boolValue("cards.masonryMultiImageCarousel", true)} onPress={() => toggleBool("cards.masonryMultiImageCarousel", true)} />
            <Chip label="#1" active={store.boolValue("cards.cardShowRankBadge", true)} onPress={() => toggleBool("cards.cardShowRankBadge", true)} />
            <Chip label="R-18" active={store.boolValue("cards.cardShowR18Badge", true)} onPress={() => toggleBool("cards.cardShowR18Badge", true)} />
          </View>
        </Card>
        <Card glyph="gridView" title="流式布局与交互 · 组件设置" subtitle="卡片密度、快捷操作与长按菜单" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="双列自动切换" active={store.boolValue("cards.autoTwoColumn", true)} onPress={() => toggleBool("cards.autoTwoColumn", true)} />
            <Chip label="长按快速预览" active={store.boolValue("cards.longPressPreview", true)} onPress={() => toggleBool("cards.longPressPreview", true)} />
          </View>
        </Card>
        <Card glyph="sparkle" title="默认媒体聚光灯" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {(["bottom", "left", "right", "overflow"] as const).map((pos) => (
              <Pill label={pos === "bottom" ? "底部" : pos === "left" ? "左侧" : pos === "right" ? "右侧" : "越栏铺满"} active={store.stringValue("cards.detailMediaSpotlightDefault", "bottom") === pos} onPress={() => writeSetting("cards.detailMediaSpotlightDefault", pos)} />
            ))}
          </View>
        </Card>
      </>,
      <>
        <Card glyph="dashboard" title="画框信息栏与质感" accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="经典" active={infoStyle === "classic" || infoStyle === "below"} onPress={() => writeSetting("cards.cardInfoStyle", "classic")} />
            <Pill label="叠层" active={infoStyle === "overlay"} onPress={() => writeSetting("cards.cardInfoStyle", "overlay")} />
            <Pill label="纯图" active={infoStyle === "pure" || infoStyle === "minimal"} onPress={() => writeSetting("cards.cardInfoStyle", "pure")} />
          </View>
          <Stepper testID="card-radius" label="圆角半径" valueText={`${radius}dp`} value={radius} min={0} max={28} step={2} onValue={(n) => writeSetting("cards.cardCornerRadiusDp", n)} onDec={() => stepNumber("cards.cardCornerRadiusDp", 8, -2, 0, 28)} onInc={() => stepNumber("cards.cardCornerRadiusDp", 8, 2, 0, 28)} />
          <View style={{ flexDirection: "row", columnGap: 10 }}>
            <View style={{ flex: 1 }}><Stepper label="边框" valueText={`${borderW}dp`} value={borderW} min={0} max={4} step={1} onValue={(n) => writeSetting("cards.cardBorderWidthDp", n)} onDec={() => stepNumber("cards.cardBorderWidthDp", 0, -1, 0, 4)} onInc={() => stepNumber("cards.cardBorderWidthDp", 0, 1, 0, 4)} /></View>
            <View style={{ flex: 1 }}><Stepper label="阴影" valueText={`${elevation}dp`} value={elevation} min={0} max={8} step={1} onValue={(n) => writeSetting("cards.cardElevationDp", n)} onDec={() => stepNumber("cards.cardElevationDp", 1, -1, 0, 8)} onInc={() => stepNumber("cards.cardElevationDp", 1, 1, 0, 8)} /></View>
          </View>
        </Card>
        <Card glyph="gridView" title="网格密度与画幅比例" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="瀑布流" active={layoutMode === "masonry"} onPress={() => writeSetting("cards.feedLayoutMode", "masonry")} />
            <Pill label="信息流" active={layoutMode === "stream"} onPress={() => writeSetting("cards.feedLayoutMode", "stream")} />
            <Pill label="原比例" active={aspect === "MASONRY"} onPress={() => writeSetting("cards.cardAspectMode", "MASONRY")} />
            <Pill label="1:1" active={aspect === "SQUARE"} onPress={() => writeSetting("cards.cardAspectMode", "SQUARE")} />
          </View>
          <View style={{ flexDirection: "row", columnGap: 10 }}>
            <View style={{ flex: 1 }}><Stepper testID="card-min-width" label="列宽" valueText={`${minWidth}dp`} value={minWidth} min={140} max={320} step={10} onValue={(n) => writeSetting("cards.cardMinWidthDp", n)} onDec={() => stepNumber("cards.cardMinWidthDp", 210, -10, 140, 320)} onInc={() => stepNumber("cards.cardMinWidthDp", 210, 10, 140, 320)} /></View>
            <View style={{ flex: 1 }}><Stepper testID="card-spacing" label="间距" valueText={`${spacing}dp`} value={spacing} min={4} max={24} step={2} onValue={(n) => writeSetting("cards.cardGridSpacingDp", n)} onDec={() => stepNumber("cards.cardGridSpacingDp", 12, -2, 4, 24)} onInc={() => stepNumber("cards.cardGridSpacingDp", 12, 2, 4, 24)} /></View>
          </View>
        </Card>
        <Card glyph="edit" title="显示作品标题与作者" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="作品标题" active={store.boolValue("cards.cardShowTitle", true)} onPress={() => toggleBool("cards.cardShowTitle", true)} />
            <Chip label="收藏数" active={store.boolValue("cards.cardShowBookmarks", true)} onPress={() => toggleBool("cards.cardShowBookmarks", true)} />
            <Chip label="画师名" active={store.boolValue("cards.cardShowAuthor", true)} onPress={() => toggleBool("cards.cardShowAuthor", true)} />
            <Chip label="头像" active={store.boolValue("cards.cardShowAuthorAvatar", true)} onPress={() => toggleBool("cards.cardShowAuthorAvatar", true)} />
            <Chip label="标签" active={store.boolValue("cards.cardShowTags", true)} onPress={() => toggleBool("cards.cardShowTags", true)} />
            <Chip label="仅收藏标签" active={store.stringValue("cards.cardTagDisplayMode", "FAVORITES_ONLY") === "FAVORITES_ONLY"} onPress={() => writeSetting("cards.cardTagDisplayMode", store.stringValue("cards.cardTagDisplayMode", "FAVORITES_ONLY") === "FAVORITES_ONLY" ? "ALL" : "FAVORITES_ONLY")} />
          </View>
        </Card>
      </>,
    );
  };

  const renderNetwork = () => {
    const sc = scheme();
    const proxyType = store.stringValue("network.desktopProxyType", "DIRECT").toUpperCase();
    const direct = store.boolValue("network.directConnect", true);
    const doh = store.boolValue("network.useSecureDns", true);
    const timeout = store.numberValue("network.imageReadTimeoutSeconds", 20);
    const hostMode = store.stringValue("network.imageHostMode", "auto");
    return (
      <View style={{ rowGap: 12 }}>
        {TwoColStage(
          "network",
          <>
            <View style={{ flexDirection: "row", columnGap: 8 }}>
              {([["直连", direct, "wifi", tc().primary], ["DoH", doh, "lock", tc().tertiary], [hostMode.toUpperCase(), true, "globe", tc().secondary]] as const).map(([label, on, glyph, col]) => (
                <View style={{ flex: 1 }}>
                  <M3Card variant="filled" radius={18} containerColor="surfaceContainer">
                    <View style={{ paddingVertical: 14, alignItems: "center", rowGap: 6, borderRadius: 18, borderWidth: 1, borderColor: withAlpha(col, on ? 0.55 : 0.25) }}>
                      <View style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: withAlpha(col, 0.2), alignItems: "center", justifyContent: "center" }}>
                        <VenireGlyph name={glyph} size={15} color={() => col} />
                      </View>
                      <Text style={{ fontSize: 11.5, fontWeight: "700", color: sc.onSurface }}>{label}</Text>
                    </View>
                  </M3Card>
                </View>
              ))}
            </View>
            <Card glyph="globe" title="图床镜像" subtitle="自动择优（Parfait 竞速）" badge="自动择优" accent={tc().secondary}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Pill label="自动择优" active={hostMode === "auto"} onPress={() => writeSetting("network.imageHostMode", "auto")} />
                <Pill label="官方源" active={hostMode === "official"} onPress={() => writeSetting("network.imageHostMode", "official")} />
                <Pill label="镜像加速" active={hostMode === "mirror"} onPress={() => writeSetting("network.imageHostMode", "mirror")} />
              </View>
            </Card>
          </>,
          <>
            <Card glyph="bolt" title="连接方式与直连" badge={direct ? "直连" : "代理"} accent={tc().primary}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Chip testID="net-direct" label="免代理直连" active={direct} onPress={() => toggleBool("network.directConnect", true)} />
                <Chip label="弱网停滞重试" active={store.boolValue("network.imageLoadRetryOnStall", true)} onPress={() => toggleBool("network.imageLoadRetryOnStall", true)} />
              </View>
            </Card>
            <Card glyph="lock" title="直连、DoH 与超时" badge={`${doh ? "已开启" : "关闭"} · ${timeout}s`} accent={tc().tertiary}>
              <Switch testID="net-doh" label="安全 DNS (DoH)" icons checked={doh} onChange={(e) => writeSetting("network.useSecureDns", e.checked)} />
              <Stepper testID="net-timeout" label="读取超时" valueText={`${timeout} 秒`} value={timeout} min={5} max={120} step={5} onValue={(n) => writeSetting("network.imageReadTimeoutSeconds", n)} onDec={() => stepNumber("network.imageReadTimeoutSeconds", 20, -5, 5, 120)} onInc={() => stepNumber("network.imageReadTimeoutSeconds", 20, 5, 5, 120)} />
            </Card>
            <Card glyph="networkCheck" title="代理与网络诊断" badge={proxyType} accent={tc().secondary}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {(["DIRECT", "SYSTEM", "HTTP", "SOCKS5"] as const).map((m) => (
                  <Pill testID={`proxy-${m.toLowerCase()}`} label={m} active={proxyType === m} onPress={() => writeSetting("network.desktopProxyType", m)} />
                ))}
              </View>
            </Card>
          </>,
        )}
        <View style={{ padding: 14, borderRadius: 16, backgroundColor: tc().primaryContainer, flexDirection: "row", alignItems: "center", columnGap: 12 }}>
          <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: withAlpha(tc().primary, 0.25), alignItems: "center", justifyContent: "center" }}>
            <VenireGlyph name="networkCheck" size={16} color={() => tc().onPrimaryContainer} />
          </View>
          <View style={{ flex: 1, rowGap: 1 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "800", color: tc().onPrimaryContainer }}>连接方式</Text>
            <Text style={{ fontSize: 11, color: tc().onPrimaryContainer }}>点击切换类型，调整 Pixiv 的 ECH 与 Shaft 的 QUIC / 直连策略。</Text>
          </View>
        </View>
        <List variant="segmented">
          {(["App API", "OAuth"] as const).map((ep) => <ListItem headline={ep} supportingText="自动直连与回退策略" trailing={<VenireGlyph name="chevronRight" size={14} color={() => sc.onSurfaceVariant} />} />)}
        </List>
      </View>
    );
  };

  const renderDownload = () => {
    const sc = scheme();
    const concurrent = store.numberValue("download.concurrent", 3);
    const conflict = store.stringValue("download.conflictStrategy", "overwrite");
    const ugoira = store.stringValue("download.ugoiraFormat", "GIF").toUpperCase();
    const classifyMode = store.stringValue("download.classifyMode", "artist");
    const pathPreview = classifyMode === "none" ? "123456_夏夜星轨/123456_p1.png" : classifyMode === "tag" ? "123456_夏夜星轨/pixiv/星空/123456_p1.png" : "123456_夏夜星轨/pixiv/白面鸮画师/123456_p1.png";
    return TwoColStage(
      "download",
      <>
        <Card glyph="folder" title="路径模板与目录预览" badge="可见目录" accent={tc().tertiary}>
          <Text style={{ fontSize: 11, color: sc.primary, backgroundColor: paneBg(sc), padding: 10, borderRadius: 12 }}>
            {pathPreview}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip testID="dl-classify-none" label="不分类" active={classifyMode === "none"} onPress={() => writeSetting("download.classifyMode", "none")} />
            <Chip testID="dl-classify-artist" label="按画师" active={classifyMode === "artist"} onPress={() => writeSetting("download.classifyMode", "artist")} />
            <Chip testID="dl-classify-tag" label="按标签" active={classifyMode === "tag"} onPress={() => writeSetting("download.classifyMode", "tag")} />
          </View>
        </Card>
        <Card glyph="play" title="动图格式与分类分流" badge={ugoira} accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="GIF" active={ugoira === "GIF"} onPress={() => writeSetting("download.ugoiraFormat", "GIF")} />
            <Pill label="WebP" active={ugoira === "WEBP"} onPress={() => writeSetting("download.ugoiraFormat", "WEBP")} />
            <Pill label="ZIP" active={ugoira === "ZIP"} onPress={() => writeSetting("download.ugoiraFormat", "ZIP")} />
            <Chip label="R-18 独立目录" active={store.boolValue("download.r18DivideSave", false)} onPress={() => toggleBool("download.r18DivideSave", false)} />
            <Chip label="AI 作品独立目录" active={store.boolValue("download.aiDivideSave", false)} onPress={() => toggleBool("download.aiDivideSave", false)} />
          </View>
        </Card>
        <Card glyph="bolt" title="后台调度与自动联动" subtitle="开启后在下载完成时自动更新索引、快照与点赞状态。" accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="收藏时自动快照" active={store.boolValue("download.autoSnapshotOnBookmark", false)} onPress={() => toggleBool("download.autoSnapshotOnBookmark", false)} />
            <Chip label="下载时自动点赞" active={store.boolValue("download.autoPostLikeWhenDownload", false)} onPress={() => toggleBool("download.autoPostLikeWhenDownload", false)} />
          </View>
        </Card>
      </>,
      <>
        <Card glyph="download" title="并发与下载行为" badge={`×${concurrent}`} accent={tc().primary}>
          <Stepper testID="dl-concurrent" label="并发线程" valueText={`×${concurrent}`} value={concurrent} min={1} max={8} step={1} onValue={(n) => writeSetting("download.concurrent", n)} onDec={() => stepNumber("download.concurrent", 3, -1, 1, 8)} onInc={() => stepNumber("download.concurrent", 3, 1, 1, 8)} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="多图建子目录" active={store.boolValue("download.createIllustSubfolder", true)} onPress={() => toggleBool("download.createIllustSubfolder", true)} />
            <Chip label="直下全部多图" active={store.boolValue("download.directDownloadAllImage", true)} onPress={() => toggleBool("download.directDownloadAllImage", true)} />
            <Chip label="导出简介" active={store.boolValue("download.autoExportIllustCaption", false)} onPress={() => toggleBool("download.autoExportIllustCaption", false)} />
            <Chip label="静默直下" active={store.boolValue("download.silentDownload", false)} onPress={() => toggleBool("download.silentDownload", false)} />
          </View>
        </Card>
        <Card glyph="folder" title="同名策略与页码" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill label="跳过" active={conflict === "skip"} onPress={() => writeSetting("download.conflictStrategy", "skip")} />
            <Pill label="覆盖" active={conflict === "overwrite"} onPress={() => writeSetting("download.conflictStrategy", "overwrite")} />
            <Pill label="另存" active={conflict === "rename"} onPress={() => writeSetting("download.conflictStrategy", "rename")} />
            <Chip label="页码从 1 开始 (p1)" active={store.boolValue("download.pageIndexFrom1", true)} onPress={() => toggleBool("download.pageIndexFrom1", true)} />
            <Chip label="页码补零" active={store.boolValue("download.padPageNumber", false)} onPress={() => toggleBool("download.padPageNumber", false)} />
          </View>
        </Card>
        <Card glyph="globe" title="边看边存（按站点）" subtitle="浏览作品时后台自动缓存原图至本地归档目录。" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip testID="dl-save-pixiv" label="Pixiv" active={store.boolValue("download.saveOnBrowse.pixiv", true)} onPress={() => toggleBool("download.saveOnBrowse.pixiv", true)} />
            <Chip testID="dl-save-danbooru" label="Danbooru" active={store.boolValue("download.saveOnBrowse.danbooru", false)} onPress={() => toggleBool("download.saveOnBrowse.danbooru", false)} />
            <Chip testID="dl-save-gelbooru" label="Gelbooru" active={store.boolValue("download.saveOnBrowse.gelbooru", false)} onPress={() => toggleBool("download.saveOnBrowse.gelbooru", false)} />
            <Chip testID="dl-save-yandere" label="Yande.re" active={store.boolValue("download.saveOnBrowse.yandere", false)} onPress={() => toggleBool("download.saveOnBrowse.yandere", false)} />
          </View>
        </Card>
      </>,
    );
  };

  const renderFushiMedia = () => {
    const sc = scheme();
    const backend = store.stringValue("media.playerBackend", "rossi");
    const fit = store.stringValue("media.videoFit", "contain");
    return (
      <View style={{ rowGap: 12 }}>
        <Card glyph="play" title="播放器与流媒体调试台" subtitle="支持 HLS (.m3u8)、DASH (.mpd)、MP4、RTSP/RTMP 网络流与本地视频文件" badge={backend === "fushi" ? "Fushi" : "Rossi"} accent={tc().primary} raised>
          <TextField variant="outlined" size="compact" value={mediaUrlInput()} placeholder="输入流媒体 URL（如 .m3u8 / .mp4 / rtsp://）或本地视频路径…" onChange={(e) => mediaUrlInput.set(e.value)} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <Button label="加载并播放" variant="filled" size="small" shape="round" leadingIcon={<VenireGlyph name="play" size={12} color={() => tc().onPrimary} />} onPress={() => writeSetting("media.playerBackend", "fushi")} />
            <Pill label="Rossi 内核" active={backend === "rossi"} onPress={() => writeSetting("media.playerBackend", "rossi")} />
            <Pill label="Fushi (mpv)" active={backend === "fushi"} onPress={() => writeSetting("media.playerBackend", "fushi")} />
            <Pill label="等比包含" active={fit === "contain"} onPress={() => writeSetting("media.videoFit", "contain")} />
            <Pill label="裁切填满" active={fit === "cover"} onPress={() => writeSetting("media.videoFit", "cover")} />
          </View>
          <Divider orientation="horizontal" inset="fullWidth" />
          <View style={{ rowGap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 11.5, color: sc.onSurfaceVariant }}>硬件解码 · 音频音高修正 · 自动播放</Text>
              <Text style={{ fontSize: 10.5, color: sc.primary }}>最近来源</Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Chip label="硬件解码" active={store.boolValue("media.hardwareDecode", true)} onPress={() => toggleBool("media.hardwareDecode", true)} />
              <Chip label="反交错" active={store.boolValue("media.deinterlace", false)} onPress={() => toggleBool("media.deinterlace", false)} />
              <Chip label="自动播放" active={store.boolValue("media.autoplay", true)} onPress={() => toggleBool("media.autoplay", true)} />
              <Chip label="音频音高修正" active={store.boolValue("media.fushiAudioPitchCorrection", true)} onPress={() => toggleBool("media.fushiAudioPitchCorrection", true)} />
              <Chip label="去色带 (Deband)" active={store.boolValue("media.fushiDeband", false)} onPress={() => toggleBool("media.fushiDeband", false)} />
            </View>
          </View>
        </Card>
        <View style={{ height: 320, borderRadius: 20, backgroundColor: tc().surfaceContainerHigh, borderWidth: 1, borderColor: withAlpha(sc.outlineVariant, 0.35), padding: 14, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: tc().onSurface }}>Fushi 实时画面视口</Text>
            <Badge inline label="Fushi 原生内核" containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
          </View>
          <View style={{ alignItems: "center", justifyContent: "center", rowGap: 8 }}>
            <View style={{ width: 52, height: 52, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" }}>
              <VenireGlyph name="play" size={24} color={() => tc().onSurface} />
            </View>
            <Text style={{ fontSize: 11.5, color: tc().onSurfaceVariant }}>输入或选择视频来源后在此预览</Text>
          </View>
          <View style={{ height: 4 }} />
        </View>
      </View>
    );
  };

  const renderNavigation = () => {
    const sc = scheme();
    const activeWorkspace = store.stringValue("navigation.activeWorkspace", "ptilo");
    const dockStyle = store.stringValue("navigation.dockStyle", "pill");
    return TwoColStage(
      "navigation",
      <>
        <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.28), rowGap: 10 }}>
          <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
            <Badge inline label="Rossi" containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
            <Badge inline label="Ptilo" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
          <View style={{ flexDirection: "row", columnGap: 8, height: 118 }}>
            <View style={{ flex: 1, borderRadius: 14, backgroundColor: tc().primaryContainer, padding: 8, justifyContent: "space-between" }}>
              <Text style={{ fontSize: 9, fontWeight: "800", color: tc().onPrimaryContainer }}>3P</Text>
              <View style={{ height: 6, width: "60%", borderRadius: 99, backgroundColor: "rgba(255,255,255,0.6)" }} />
            </View>
            <View style={{ flex: 1, borderRadius: 14, backgroundColor: tc().secondaryContainer, padding: 8, justifyContent: "space-between" }}>
              <Text style={{ fontSize: 9, fontWeight: "800", color: tc().onSecondaryContainer }}>2P</Text>
              <View style={{ height: 6, width: "50%", borderRadius: 99, backgroundColor: "rgba(255,255,255,0.5)" }} />
            </View>
          </View>
        </View>
        <Card glyph="compass" title="顶部自定义入口与布局" accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="侧栏默认展开" active={store.boolValue("navigation.sidebarExpanded", false)} onPress={() => toggleBool("navigation.sidebarExpanded", false)} />
            <Chip label="分层图标" active={store.boolValue("navigation.layeredIcons", false)} onPress={() => toggleBool("navigation.layeredIcons", false)} />
            <Chip label="合并顶栏行" active={store.boolValue("navigation.mergeHeaderRows", true)} onPress={() => toggleBool("navigation.mergeHeaderRows", true)} />
            <Chip label="顶栏显示搜索框" active={store.boolValue("navigation.showTopBarSearchBox", true)} onPress={() => toggleBool("navigation.showTopBarSearchBox", true)} />
          </View>
          {props.onOpenTopBarCustomizer ? (
            <View style={{ alignSelf: "flex-start" }}>
              <Button
                testID="open-topbar-customizer"
                label="打开顶栏定制面板"
                variant="tonal"
                size="small"
                shape="round"
                leadingIcon={<VenireGlyph name="tune" size={13} color={() => sc.onPrimaryContainer} />}
                onPress={props.onOpenTopBarCustomizer}
              />
            </View>
          ) : null}
        </Card>
        <Card glyph="devices" title="桌面端与移动端工作空间入口" accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip label="显示工作区气泡" active={store.boolValue("navigation.showWorkspaceBubble", true)} onPress={() => toggleBool("navigation.showWorkspaceBubble", true)} />
            <Chip label="底栏自适应隐藏" active={store.boolValue("navigation.autoHideBottomBar", true)} onPress={() => toggleBool("navigation.autoHideBottomBar", true)} />
          </View>
        </Card>
      </>,
      <>
        <Card glyph="layers" title="切换工作空间" accent={tc().primary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill testID="nav-ws-ptilo" label="Ptilo" active={activeWorkspace === "ptilo"} onPress={() => writeSetting("navigation.activeWorkspace", "ptilo")} />
            <Pill testID="nav-ws-rossi" label="Rossi" active={activeWorkspace === "rossi"} onPress={() => writeSetting("navigation.activeWorkspace", "rossi")} />
          </View>
        </Card>
        <Card glyph="compass" title="Dock 与导航形态" accent={tc().tertiary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Pill testID="nav-dock-pill" label="悬浮胶囊" active={dockStyle === "pill"} onPress={() => writeSetting("navigation.dockStyle", "pill")} />
            <Pill testID="nav-dock-rail" label="侧边导轨" active={dockStyle === "rail"} onPress={() => writeSetting("navigation.dockStyle", "rail")} />
            <Pill testID="nav-dock-minimal" label="极简底栏" active={dockStyle === "minimal"} onPress={() => writeSetting("navigation.dockStyle", "minimal")} />
          </View>
        </Card>
        <Card glyph="sparkle" title="统一单色 Glyph 图标" subtitle="跨 Expressive 与 EnergyUI 保持一致的图标笔触。" accent={tc().secondary}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip testID="nav-mono-glyph" label="单色 Glyph" active={store.boolValue("navigation.monochromeGlyph", true)} onPress={() => toggleBool("navigation.monochromeGlyph", true)} />
            <Chip testID="nav-bubble-badge" label="气泡显示角标" active={store.boolValue("navigation.showBubbleBadge", true)} onPress={() => toggleBool("navigation.showBubbleBadge", true)} />
          </View>
        </Card>
      </>,
    );
  };

  const renderPermissions = () => {
    const sc = scheme();
    const rows: readonly [string, string, string][] = [
      ["所有文件访问权限 (All Files Access)", "读写 ~/.freya/ 共享配置与下载归档目录，支持跨 Rossi / Venire 互通。", "无需申请"],
      ["媒体与存储权限", "保存插画、动图与本地缓存视频文件。", "无需申请"],
      ["通知权限", "用于下载队列完成与同步状态提醒。", "无需申请"],
      ["忽略电池优化", "减少后台下载与同步任务被系统挂起概率。", "无需申请"],
      ["安装未知应用", "允许应用内更新后直接唤起系统安装器。", "无需申请"],
    ];
    return (
      <View style={{ rowGap: 10 }}>
        {TwoColStage(
          "permissions",
          <Card glyph="shield" title="当前平台无需额外申请 Android 运行时权限" subtitle="桌面端直接通过 macOS 文件系统权限访问 ~/.freya/ 与下载目录。" accent={tc().primary} raised>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Badge inline label="本地配置 ~/.freya/" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
              <Badge inline label="下载目录可读写" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
            </View>
          </Card>,
          <View style={{ rowGap: 10 }}>
            <Card glyph="folder" title="存储与文件访问" badge="已就绪" accent={tc().primary}>
              <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>所有文件与共享配置目录均可正常读写。</Text>
            </Card>
            <Card glyph="bell" title="系统与后台运行" badge="按需申请" accent={tc().tertiary}>
              <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>通知与后台任务提醒均按需弹窗请求。</Text>
            </Card>
          </View>,
        )}
        <List variant="segmented">
          {rows.map(([title, desc, badge]) => <ListItem headline={title} supportingText={desc} interactive={false} trailing={<Badge inline label={badge} containerColor="primaryContainer" contentColor="onPrimaryContainer" />} />)}
        </List>
      </View>
    );
  };

  const renderDetailBody = () => {
    const id = selectedSection();
    switch (id) {
      case "appearance": return renderAppearance();
      case "cards": return renderCards();
      case "network": return renderNetwork();
      case "download": return renderDownload();
      case "fushiMedia": return renderFushiMedia();
      case "navigation": return renderNavigation();
      case "permissions": return renderPermissions();
      case "theme": return <PtiloSettingsThemeLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "aiTranslate": return <PtiloSettingsAiTranslateLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "diagnostics": return <PtiloSettingsDiagnosticsLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "reader": return <PtiloSettingsReaderLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "quickReview": return <PtiloSettingsQuickReviewLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "stackReview": return <PtiloSettingsStackReviewLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "pulseHub": return <PtiloSettingsPulseHubLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "gestureCommands": return <PtiloSettingsGestureCommandsLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "browse": return <PtiloSettingsBrowseLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "mute": return <PtiloSettingsMuteLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "booruSources": return <PtiloSettingsBooruSourcesLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "backup": return <PtiloSettingsBackupLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "about": return <PtiloSettingsAboutLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
    }
  };

  // --- Navigation chrome ---
  const renderBentoHome = (mobile: boolean) => {
    const sc = scheme();
    const list = filteredSections();
    return (
      <View style={{ flex: 1, backgroundColor: railBg(sc) }}>
        <View style={{ paddingHorizontal: 12, paddingTop: mobile ? 10 : 14, paddingBottom: 8, rowGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              {mobile && (props.onBack || props.onDismiss || props.onCancel || props.onBackPress) ? (
                <IconButton
                  testID="settings-home-back"
                  accessibilityLabel="返回"
                  variant="tonal"
                  size="extraSmall"
                  shape="round"
                  onPress={() => {
                    if (props.onBackPress?.()) return;
                    props.onBack?.();
                    props.onDismiss?.();
                    props.onCancel?.();
                  }}
                >
                  <VenireGlyph name="arrowBack" size={15} color={() => sc.onSurface} />
                </IconButton>
              ) : null}
              <View style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: withAlpha(sc.primary, 0.22), alignItems: "center", justifyContent: "center" }}>
                <VenireGlyph name="settings" size={15} color={() => sc.primary} />
              </View>
              <Text testID="settings-home-title" style={{ fontSize: 20, fontWeight: "800", color: sc.onSurface }}>{tr("common.settings")}</Text>
            </View>
            {!mobile ? (
              <IconButton testID="settings-bento-collapse" accessibilityLabel="收起侧栏" variant="tonal" size="extraSmall" shape="square" onPress={() => writeSetting("settings.bentoCollapsed", true)}>
                <VenireGlyph name="sidebar" size={14} color={() => sc.onSurfaceVariant} />
              </IconButton>
            ) : null}
          </View>
          <SearchBar testID="settings-search-input" size="compact" value={searchQuery()} placeholder="搜索设置：主题、画框、WebDAV、手势" clearable onChange={(e) => searchQuery.set(e.value)} onClear={() => searchQuery.set("")} />
        </View>
        <Scroll class="flex-1">
          {(() => {
            const tile = (sec: PtiloSettingSectionSpec, w: "100%" | "48%" | "47%", hero = false) => {
              const active = !mobile && selectedSection() === sec.id;
              return (
                <View role="button" testID={`settings-nav-${sec.id}`} onPress={() => selectSection(sec.id)} style={{ width: w, padding: 10, borderRadius: 20, backgroundColor: sc.isDark ? resolveSectionBg(sec.cardBg, tc()) : cardBg(sc), borderWidth: active ? 1.5 : 1, borderColor: active ? withAlpha(resolveAccent(sec.accent, tc()), 0.72) : withAlpha(sc.outlineVariant, 0.35), rowGap: hero ? 8 : 6, justifyContent: "space-between" }}>
                  <BentoCardVisual section={sec} isDark={sc.isDark} colors={tc()} heroTall={hero} />
                  <View style={{ rowGap: 1 }}>
                    <Text style={{ fontSize: hero ? 14.5 : 13.5, fontWeight: "800", color: sc.onSurface }}>{sec.title}</Text>
                    <Text style={{ fontSize: 10, color: sc.onSurfaceVariant }}>{sec.subtitle}</Text>
                  </View>
                </View>
              );
            };
            return !searchQuery().trim() ? (
              <View style={{ paddingHorizontal: 10, paddingBottom: 20, flexDirection: "row", alignItems: "flex-start", columnGap: 8 }}>
                {[list.filter((_, i) => i === 0 || (i >= 3 && i % 2 === 1)), list.filter((_, i) => i === 1 || i === 2 || (i >= 4 && i % 2 === 0))].map((col) => (
                  <View style={{ flex: 1, rowGap: 8 }}>{col.map((sec) => tile(sec, "100%", sec.id === "cards"))}</View>
                ))}
              </View>
            ) : (
              <View style={{ paddingHorizontal: 10, paddingBottom: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {list.map((sec) => tile(sec, mobile ? "48%" : "47%"))}
              </View>
            );
          })()}
        </Scroll>
      </View>
    );
  };

  const renderCollapsedRail = () => {
    const sc = scheme();
    return (
      <NavigationRail expanded={false} arrangement="top" containerColor="surfaceContainerLow" accessibilityLabel="设置分类导航" header={<IconButton testID="settings-bento-expand" accessibilityLabel="展开设置首页" variant="tonal" size="small" shape="square" onPress={() => writeSetting("settings.bentoCollapsed", false)}><VenireGlyph name="sidebar" size={16} color={() => sc.onSurface} /></IconButton>}>
        <Scroll class="flex-1">
          {PTILO_SETTINGS_SECTIONS.map((sec) => {
            const active = selectedSection() === sec.id;
            return (
              <NavigationRailItem testID={`settings-rail-${sec.id}`} label={sec.title} selected={active} icon={<VenireGlyph name={sec.glyph} size={17} color={() => (active ? sc.onSurface : sc.onSurfaceVariant)} />} onPress={() => selectSection(sec.id)} />
            );
          })}
        </Scroll>
      </NavigationRail>
    );
  };

  const renderDetailPane = (showBack: boolean) => {
    const sc = scheme();
    const spec = SECTION_BY_ID[selectedSection()];
    const vm = viewMode();
    return (
      <View style={{ flex: 1, backgroundColor: paneBg(sc) }}>
        <View style={{ paddingHorizontal: showBack ? 14 : 22, paddingTop: showBack ? 12 : 16, paddingBottom: 8, rowGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              {showBack ? (
                <IconButton testID="settings-detail-back" accessibilityLabel="返回设置列表" variant="tonal" size="extraSmall" shape="round" onPress={() => showDetailOnCompact.set(false)}>
                  <VenireGlyph name="arrowBack" size={16} color={() => sc.onSurface} />
                </IconButton>
              ) : null}
              <View style={{ flex: 1, rowGap: 1 }}>
                <Text style={{ fontSize: showBack ? 19 : 23, fontWeight: "800", color: sc.onSurface }}>{spec.headerTitle ?? spec.title}</Text>
                <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>{spec.subtitle}</Text>
              </View>
            </View>
            {!showBack ? (
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                {props.onOpenTopBarCustomizer ? (
                  <Pill testID="settings-header-customize-layout" label="定制布局" active={false} onPress={props.onOpenTopBarCustomizer} />
                ) : null}
                <Pill testID="settings-header-shape-morph" label="换形" active={store.boolValue("appearance.shapeMorphEnabled", true)} onPress={() => toggleBool("appearance.shapeMorphEnabled", true)} />
                <ButtonGroup variant="connected" size="extraSmall">
                  {SETTINGS_STAGE_VIEW_MODE_ORDER.map((m) => (
                    <ButtonGroupItem
                      testID={`settings-view-mode-${m}`}
                      label={SETTINGS_STAGE_VIEW_MODES[m].label}
                      selected={vm === m}
                      onPress={() => writeSetting(SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key, m)}
                    />
                  ))}
                </ButtonGroup>
              </View>
            ) : null}
          </View>
          {lastWriteError() ? (
            <Text style={{ fontSize: 11, color: sc.onErrorContainer, backgroundColor: sc.errorContainer, padding: 8, borderRadius: 10 }}>{`写入失败: ${lastWriteError()}`}</Text>
          ) : null}
        </View>
        <Scroll class="flex-1">
          <View style={{ paddingHorizontal: showBack ? 14 : 22, paddingBottom: 24, rowGap: 10 }}>
            {renderDetailBody()}
          </View>
        </Scroll>
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "ptilo-settings-page"}
      style={{ flex: 1, flexDirection: isCompact() ? "column" : "row", backgroundColor: tc().surface }}
      onLayout={(e) => {
        if (props.compact === undefined && e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
          viewportWidth.set(e.bounds.size.width);
        }
      }}
    >
      {isCompact()
        ? (showDetailOnCompact() ? renderDetailPane(true) : renderBentoHome(true))
        : (
          <View style={{ flex: 1, flexDirection: "row" }}>
            {collapsed() ? renderCollapsedRail() : <View style={{ width: isTablet() ? 316 : 372, height: "100%" }}>{renderBentoHome(false)}</View>}
            {renderDetailPane(false)}
          </View>
        )}
    </View>
  );
}

export function PtiloSettingsPage(props: PtiloSettingsPageProps) {
  const cfg = () => props.store.resolveThemeSeedConfig(accentColor());
  return (
    <VenireExpressiveThemeProvider
      preset={cfg().preset as VenirePalettePreset}
      customSeedColor={cfg().customSeedColor}
      amoledBlack={cfg().amoledBlack}
      appearanceOverride={cfg().isDark ? "dark" : "light"}
      containerColor="surface"
    >
      <PtiloSettingsPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
