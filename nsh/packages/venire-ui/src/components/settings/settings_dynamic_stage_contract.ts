/**
 * Pure TypeScript contract for Ptilo Settings Dynamic Stage (zero side effects, zero UI imports).
 *
 * Prepared for Neon's dynamic-stage refactor:
 * - Unified 3-state view model (`callout` / `canvas` / `list`: 引线 / 画布 / 列表)
 * - Registry of all 20 settings sections with live-stage status & reference `.gen.tsx` stages
 * - Canonical `freyaSharedStore` (`~/.freya/`) read/write key mapping and safe defaults
 *
 * Grounded in `nsh/workbench/pages/PtiloSettingsPage.tsx` and
 * `nsh/packages/venire-ui/src/components/settings/ptilo_settings_*_live_stage.gen.tsx`.
 */

/** Three-state dynamic stage presentation mode matching Flutter's `VenireSettingsLivePreview`. */
export type SettingsStageViewMode = "callout" | "canvas" | "list";

export const SETTINGS_STAGE_VIEW_MODE_ORDER: readonly SettingsStageViewMode[] = [
  "callout",
  "canvas",
  "list",
];

export interface SettingsStageViewModeMeta {
  readonly id: SettingsStageViewMode;
  readonly label: string;
  readonly description: string;
  readonly twoColumn: boolean;
  readonly showsLeaderLines: boolean;
}

export const SETTINGS_STAGE_VIEW_MODES: Readonly<
  Record<SettingsStageViewMode, SettingsStageViewModeMeta>
> = {
  callout: {
    id: "callout",
    label: "引线",
    description: "双列动态舞台，带贝塞尔引线标注左侧实时预览与右侧控制项。",
    twoColumn: true,
    showsLeaderLines: true,
  },
  canvas: {
    id: "canvas",
    label: "画布",
    description: "双列空间画布，隐藏引线，保持 Bento 预览与控制卡片间距。",
    twoColumn: true,
    showsLeaderLines: false,
  },
  list: {
    id: "list",
    label: "列表",
    description: "单列垂直流式布局，适合窄屏或紧凑桌面快速浏览。",
    twoColumn: false,
    showsLeaderLines: false,
  },
};

export function isSettingsStageViewMode(raw: unknown): raw is SettingsStageViewMode {
  return raw === "callout" || raw === "canvas" || raw === "list";
}

export function parseSettingsStageViewMode(
  raw: unknown,
  fallback: SettingsStageViewMode = "callout",
): SettingsStageViewMode {
  return isSettingsStageViewMode(raw) ? raw : fallback;
}

/** All 20 canonical Ptilo settings section identifiers. */
export type PtiloDynamicStageSectionId =
  | "cards"
  | "theme"
  | "reader"
  | "navigation"
  | "appearance"
  | "quickReview"
  | "stackReview"
  | "pulseHub"
  | "gestureCommands"
  | "browse"
  | "aiTranslate"
  | "mute"
  | "network"
  | "download"
  | "booruSources"
  | "permissions"
  | "diagnostics"
  | "fushiMedia"
  | "backup"
  | "about";

export const PTILO_DYNAMIC_STAGE_SECTION_IDS: readonly PtiloDynamicStageSectionId[] = [
  "cards",
  "theme",
  "reader",
  "navigation",
  "appearance",
  "quickReview",
  "stackReview",
  "pulseHub",
  "gestureCommands",
  "browse",
  "aiTranslate",
  "mute",
  "network",
  "download",
  "booruSources",
  "permissions",
  "diagnostics",
  "fushiMedia",
  "backup",
  "about",
];

/** Migration maturity of each section's live preview stage in `PtiloSettingsPage.tsx`. */
export type SettingsStageImplementationState =
  | "dualColumnStage"
  | "basicCard"
  | "singleSwitchFallback";

export type SettingsStageValueKind = "boolean" | "number" | "string";

export interface SettingsStageStoreBinding {
  readonly key: string;
  readonly kind: SettingsStageValueKind;
  readonly defaultValue: boolean | number | string;
  readonly description: string;
}

export interface SettingsDynamicStageSectionSpec {
  readonly id: PtiloDynamicStageSectionId;
  readonly title: string;
  readonly subtitle: string;
  readonly state: SettingsStageImplementationState;
  readonly supportsCalloutLines: boolean;
  /** Corresponding generated live-stage reference file under `components/settings/`, if any. */
  readonly referenceStageFile: string | null;
  /** Primary `freyaSharedStore` keys read/written by this section's stage. */
  readonly storeBindings: readonly SettingsStageStoreBinding[];
}

/** Global layout & chrome store keys shared by the settings dynamic stage shell. */
export const SETTINGS_STAGE_SHELL_STORE_KEYS = {
  layoutViewMode: {
    key: "settings.layoutViewMode",
    kind: "string",
    defaultValue: "callout",
    description: "设置详情区三态动态舞台模式：callout / canvas / list。",
  },
  bentoCollapsed: {
    key: "settings.bentoCollapsed",
    kind: "boolean",
    defaultValue: true,
    description: "桌面端左侧设置导航是否折叠为 NavigationRail。",
  },
} as const satisfies Record<string, SettingsStageStoreBinding>;

/** Complete 20-section dynamic stage registry aligned with `freyaSharedStore`. */
export const SETTINGS_DYNAMIC_STAGE_REGISTRY: Readonly<
  Record<PtiloDynamicStageSectionId, SettingsDynamicStageSectionSpec>
> = {
  cards: {
    id: "cards",
    title: "画框与卡片",
    subtitle: "圆角 8dp · 智能瀑布流",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_cards_live_stage.gen.tsx",
    storeBindings: [
      { key: "cards.cardInfoStyle", kind: "string", defaultValue: "overlay", description: "信息栏风格：below / overlay / pure。" },
      { key: "cards.feedLayoutMode", kind: "string", defaultValue: "masonry", description: "瀑布流或信息流布局。" },
      { key: "cards.cardAspectMode", kind: "string", defaultValue: "MASONRY", description: "原比例或 1:1 画幅。" },
      { key: "cards.cardCornerRadiusDp", kind: "number", defaultValue: 8, description: "卡片圆角半径（0–28dp）。" },
      { key: "cards.cardBorderWidthDp", kind: "number", defaultValue: 0, description: "卡片边框宽度（0–4dp）。" },
      { key: "cards.cardElevationDp", kind: "number", defaultValue: 1, description: "卡片阴影高度（0–8dp）。" },
      { key: "cards.cardMinWidthDp", kind: "number", defaultValue: 210, description: "瀑布流最小列宽（140–320dp）。" },
      { key: "cards.cardGridSpacingDp", kind: "number", defaultValue: 12, description: "卡片网格间距（4–24dp）。" },
    ],
  },
  theme: {
    id: "theme",
    title: "主题配色",
    subtitle: "Follow system · 色板预设",
    state: "basicCard",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_theme_live_stage.tsx",
    storeBindings: [
      { key: "appearance.themeMode", kind: "string", defaultValue: "dark", description: "明暗模式：dark / light / system。" },
      { key: "appearance.themePackId", kind: "string", defaultValue: "material_3_expressive", description: "主题包：material_3_expressive / venire_energy。" },
      { key: "appearance.activeThemePresetId", kind: "string", defaultValue: "system", description: "动态色板预设 ID。" },
      { key: "appearance.customSeedColor", kind: "string", defaultValue: "", description: "手动覆盖种子色（#RRGGBB）。" },
      { key: "appearance.useDynamicColor", kind: "boolean", defaultValue: false, description: "是否启用系统动态强调色。" },
      { key: "appearance.blackTheme", kind: "boolean", defaultValue: false, description: "是否启用 AMOLED 纯黑深色表面。" },
    ],
  },
  reader: {
    id: "reader",
    title: "阅读器与操作",
    subtitle: "17sp · 九宫格与轮盘",
    state: "singleSwitchFallback",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_reader_live_stage.tsx",
    storeBindings: [
      { key: "sections.reader.enabled", kind: "boolean", defaultValue: true, description: "启用阅读器与操作设置分区。" },
    ],
  },
  navigation: {
    id: "navigation",
    title: "导航与气泡",
    subtitle: "工作区侧栏、Dock 与顶栏定制",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_navigation_live_stage.gen.tsx",
    storeBindings: [
      { key: "navigation.activeWorkspace", kind: "string", defaultValue: "ptilo", description: "当前激活工作区：ptilo / rossi。" },
      { key: "navigation.dockStyle", kind: "string", defaultValue: "pill", description: "Dock 形态：pill / rail / minimal。" },
      { key: "navigation.sidebarExpanded", kind: "boolean", defaultValue: false, description: "侧栏默认展开。" },
      { key: "navigation.mergeHeaderRows", kind: "boolean", defaultValue: true, description: "合并顶栏行。" },
      { key: "navigation.showTopBarSearchBox", kind: "boolean", defaultValue: true, description: "顶栏显示搜索框。" },
      { key: "navigation.monochromeGlyph", kind: "boolean", defaultValue: true, description: "统一单色 Glyph 图标。" },
    ],
  },
  appearance: {
    id: "appearance",
    title: "外观与详情",
    subtitle: "界面语言、作品详情打开方式与动效",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_appearance_live_stage.gen.tsx",
    storeBindings: [
      { key: "appearance.language", kind: "string", defaultValue: "zh-CN", description: "界面语言：zh-CN / en-US / ja-JP。" },
      { key: "appearance.motionTier", kind: "string", defaultValue: "rich", description: "动效等级：off / reduced / standard / rich。" },
      { key: "appearance.desktopTitleBarMode", kind: "string", defaultValue: "fused", description: "桌面标题栏模式：native / transparent / fused。" },
      { key: "appearance.shapeMorphEnabled", kind: "boolean", defaultValue: true, description: "MD3E 形状形变动效开关。" },
      { key: "appearance.danmakuSpamFilter", kind: "boolean", defaultValue: true, description: "过滤垃圾评论与非文字弹幕。" },
      { key: "performance.targetHz", kind: "number", defaultValue: 60, description: "目标刷新率（60 / 120 Hz）。" },
    ],
  },
  quickReview: {
    id: "quickReview",
    title: "快速回顾",
    subtitle: "完成后自动下一批",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_quick_review_live_stage.tsx",
    storeBindings: [
      { key: "sections.quickReview.enabled", kind: "boolean", defaultValue: true, description: "启用快速回顾。" },
    ],
  },
  stackReview: {
    id: "stackReview",
    title: "卡片栈回顾",
    subtitle: "空间堆叠与弹簧阻尼",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_stack_review_live_stage.tsx",
    storeBindings: [
      { key: "sections.stackReview.enabled", kind: "boolean", defaultValue: true, description: "启用卡片栈回顾。" },
    ],
  },
  pulseHub: {
    id: "pulseHub",
    title: "通知与脉搏中枢",
    subtitle: "微胶囊与轮播间隔",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_pulse_hub_live_stage.tsx",
    storeBindings: [
      { key: "sections.pulseHub.enabled", kind: "boolean", defaultValue: true, description: "启用通知与脉搏中枢。" },
    ],
  },
  gestureCommands: {
    id: "gestureCommands",
    title: "手势命令",
    subtitle: "单笔轨迹、右键触发",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: null,
    storeBindings: [
      { key: "sections.gestureCommands.enabled", kind: "boolean", defaultValue: true, description: "启用手势命令。" },
    ],
  },
  browse: {
    id: "browse",
    title: "浏览与过滤",
    subtitle: "足迹历史与瀑布流记忆",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_browse_stage.gen.tsx",
    storeBindings: [
      { key: "sections.browse.enabled", kind: "boolean", defaultValue: true, description: "启用浏览与过滤。" },
    ],
  },
  aiTranslate: {
    id: "aiTranslate",
    title: "翻译与 AI",
    subtitle: "端侧/云端翻译引擎",
    state: "singleSwitchFallback",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_ai_translate_live_stage.gen.tsx",
    storeBindings: [
      { key: "sections.aiTranslate.enabled", kind: "boolean", defaultValue: true, description: "启用翻译与 AI。" },
    ],
  },
  mute: {
    id: "mute",
    title: "收藏与屏蔽",
    subtitle: "屏蔽标签/画师/作品规则",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_mute_live_stage.gen.tsx",
    storeBindings: [
      { key: "sections.mute.enabled", kind: "boolean", defaultValue: true, description: "启用收藏与屏蔽。" },
    ],
  },
  network: {
    id: "network",
    title: "网络与代理",
    subtitle: "网络与代理 · 传输策略、代理与诊断",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_network_settings_pane.tsx",
    storeBindings: [
      { key: "network.directConnect", kind: "boolean", defaultValue: true, description: "免代理直连。" },
      { key: "network.useSecureDns", kind: "boolean", defaultValue: true, description: "安全 DNS (DoH)。" },
      { key: "network.imageReadTimeoutSeconds", kind: "number", defaultValue: 20, description: "图片读取超时（5–120 秒）。" },
      { key: "network.desktopProxyType", kind: "string", defaultValue: "DIRECT", description: "代理类型：DIRECT / SYSTEM / HTTP / SOCKS5。" },
      { key: "network.imageHostMode", kind: "string", defaultValue: "auto", description: "图床镜像模式：auto / official / mirror。" },
    ],
  },
  download: {
    id: "download",
    title: "下载与存储",
    subtitle: "下载与存储 · 目录、命名模板与并发",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_settings_download_live_stage.gen.tsx",
    storeBindings: [
      { key: "download.concurrent", kind: "number", defaultValue: 3, description: "并发下载线程数（1–8）。" },
      { key: "download.conflictStrategy", kind: "string", defaultValue: "overwrite", description: "同名文件策略：skip / overwrite / rename。" },
      { key: "download.ugoiraFormat", kind: "string", defaultValue: "GIF", description: "动图导出格式：GIF / WEBP / ZIP。" },
      { key: "download.classifyMode", kind: "string", defaultValue: "artist", description: "目录分类：none / artist / tag。" },
    ],
  },
  booruSources: {
    id: "booruSources",
    title: "多图源与 Booru",
    subtitle: "Danbooru / Gelbooru 等",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: null,
    storeBindings: [
      { key: "sections.booruSources.enabled", kind: "boolean", defaultValue: true, description: "启用多图源与 Booru。" },
    ],
  },
  permissions: {
    id: "permissions",
    title: "权限中心",
    subtitle: "存储、通知与系统权限状态",
    state: "dualColumnStage",
    supportsCalloutLines: true,
    referenceStageFile: "ptilo_permission_center_pane.tsx",
    storeBindings: [],
  },
  diagnostics: {
    id: "diagnostics",
    title: "调试与性能中心",
    subtitle: "统一日志与实时帧率监控",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_diagnostics_center_pane.tsx",
    storeBindings: [
      { key: "sections.diagnostics.enabled", kind: "boolean", defaultValue: true, description: "启用调试与性能中心。" },
    ],
  },
  fushiMedia: {
    id: "fushiMedia",
    title: "媒体与播放",
    subtitle: "媒体与播放 · 流媒体调试、解码与续播",
    state: "dualColumnStage",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_fushi_media_player_pane.tsx",
    storeBindings: [
      { key: "media.playerBackend", kind: "string", defaultValue: "rossi", description: "播放器内核：rossi / fushi。" },
      { key: "media.videoFit", kind: "string", defaultValue: "contain", description: "视频填充模式：contain / cover。" },
      { key: "media.hardwareDecode", kind: "boolean", defaultValue: true, description: "硬件解码。" },
      { key: "media.autoplay", kind: "boolean", defaultValue: true, description: "自动播放。" },
    ],
  },
  backup: {
    id: "backup",
    title: "同步与备份",
    subtitle: "WebDAV / GitHub 同步",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_sync_settings_pane.tsx",
    storeBindings: [
      { key: "sections.backup.enabled", kind: "boolean", defaultValue: true, description: "启用同步与备份。" },
    ],
  },
  about: {
    id: "about",
    title: "关于 Ptilo",
    subtitle: "版本号与 GPL-3.0 协议",
    state: "singleSwitchFallback",
    supportsCalloutLines: false,
    referenceStageFile: "ptilo_settings_panes_system_about.tsx",
    storeBindings: [
      { key: "sections.about.enabled", kind: "boolean", defaultValue: true, description: "启用关于 Ptilo。" },
    ],
  },
};

/** Safe lookup returning the dynamic stage spec for any section id. */
export function getSettingsStageSectionSpec(
  id: PtiloDynamicStageSectionId,
): SettingsDynamicStageSectionSpec {
  return SETTINGS_DYNAMIC_STAGE_REGISTRY[id];
}

/** Flat lookup map of all canonical stage store keys to their safe defaults. */
export function buildSettingsStageStoreDefaults(): Record<string, boolean | number | string> {
  const defaults: Record<string, boolean | number | string> = {
    [SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key]:
      SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.defaultValue,
    [SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.key]:
      SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.defaultValue,
  };
  for (const id of PTILO_DYNAMIC_STAGE_SECTION_IDS) {
    for (const binding of SETTINGS_DYNAMIC_STAGE_REGISTRY[id].storeBindings) {
      defaults[binding.key] = binding.defaultValue;
    }
  }
  return defaults;
}
