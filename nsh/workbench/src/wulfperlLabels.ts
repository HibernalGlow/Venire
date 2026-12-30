/**
 * Wulfperl / Skwir 工作台统一 UI 文案字典与格式化函数。
 *
 * 与 `nsh/migration/handoffs/20261230-r144_hel-wulf-i18n-map.md` 中的
 * `nsh-i18n` key 映射一一对应，零外部依赖，默认提供简体中文文案。
 * 后续接入 `nsh-i18n` 时可按注释中的 key 直接替换或作为 fallback。
 */

export type WulfperlEntryBadgeKind =
  | "folder"
  | "archive"
  | "image"
  | "video"
  | "audio";

export type WulfperlTagSourceKind = "tsi" | "scan";

export const WULFPERL_LABELS = {
  /** 标签增删提示 */
  tag: {
    /** nsh-i18n key: `wulfperl.tag.added` ({ tag }) */
    addedTemplate: "已添加标签 #{tag}",
    /** nsh-i18n key: `wulfperl.tag.removed` ({ tag }) */
    removedTemplate: "已移除标签 #{tag}",
  },

  /** 文件条目类型徽标 */
  badge: {
    /** nsh-i18n key: `wulfperl.badge.folder` */
    folder: "目录",
    /** nsh-i18n key: `wulfperl.badge.archive` */
    archive: "归档",
    /** nsh-i18n key: `wulfperl.badge.image` */
    image: "图像",
    /** nsh-i18n key: `wulfperl.badge.video` */
    video: "视频",
    /** nsh-i18n key: `wulfperl.badge.audio` */
    audio: "音频",
  },

  /** 视图模式切换 */
  mode: {
    /** nsh-i18n key: `wulfperl.mode.nativeSkwir` */
    nativeSkwir: "原版 Skwir",
    /** nsh-i18n key: `wulfperl.mode.wulfperlReader` */
    wulfperlReader: "Wulfperl 阅读器",
  },

  /** 侧栏标题、来源状态与空态 */
  sidebar: {
    /** nsh-i18n key: `wulfperl.sidebar.rootsTitle` */
    rootsTitle: "WULFPERL 位置与卷",
    /** nsh-i18n key: `wulfperl.sidebar.tagsTitle` */
    tagsTitle: "SKWIR 本地标签",
    tagSource: {
      /** nsh-i18n key: `wulfperl.sidebar.tagSource.tsi` */
      tsi: "TagSpaces 索引",
      /** nsh-i18n key: `wulfperl.sidebar.tagSource.scan` */
      scan: "实时扫描",
    },
    /** nsh-i18n key: `wulfperl.sidebar.tagSourceSummary` ({ source, count }) */
    tagSourceSummaryTemplate: "{source} · {count}",
    tagStatus: {
      /** nsh-i18n key: `wulfperl.sidebar.tagStatus.ready` */
      ready: "Skwir 就绪",
      /** nsh-i18n key: `wulfperl.sidebar.tagStatus.nameOnly` */
      nameOnly: "仅名称",
    },
    /** nsh-i18n key: `wulfperl.sidebar.clearTagFilter` ({ tag }) */
    clearTagFilterTemplate: "清除筛选: #{tag}",
    /** nsh-i18n key: `wulfperl.sidebar.emptyTags` */
    emptyTags:
      "当前目录暂无 TagSpaces / NameTag 标签，进入含标签目录或打开示例归档即可筛选。",
  },

  /** 浏览器工具栏与空目录提示 */
  browser: {
    /** nsh-i18n key: `wulfperl.browser.title` */
    title: "Wulfperl / Skwir",
    /** nsh-i18n key: `wulfperl.browser.subtitleFallback` */
    subtitleFallback: "本地图库与漫画直读引擎",
    /** nsh-i18n key: `wulfperl.browser.goParent` */
    goParent: "返回上级",
    /** nsh-i18n key: `wulfperl.browser.readCurrentDir` */
    readCurrentDir: "阅读当前目录",
    /** nsh-i18n key: `wulfperl.browser.openDemoCbz` */
    openDemoCbz: "打开示例 CBZ",
    /** 视图切换 — nsh-i18n key: `wulfperl.browser.switchToList` */
    switchToList: "列表视图",
    /** 视图切换 — nsh-i18n key: `wulfperl.browser.switchToGrid` */
    switchToGrid: "网格视图",
    /** nsh-i18n key: `wulfperl.browser.searchPlaceholder` */
    searchPlaceholder: "过滤文件名或 Skwir 标签…",
    /** nsh-i18n key: `wulfperl.browser.scanning` */
    scanning: "扫描中…",
    /** nsh-i18n key: `wulfperl.browser.itemCount` ({ count }) */
    itemCountTemplate: "{count} 项",
    /** nsh-i18n key: `wulfperl.browser.emptyTitle` */
    emptyTitle: "当前目录暂无匹配的媒体或子目录",
    /** nsh-i18n key: `wulfperl.browser.emptyHint` */
    emptyHint: "点击上方「打开示例 CBZ」或在左侧切换本地卷 / 目录即可浏览。",
  },

  /** 主题切换 */
  theme: {
    /** nsh-i18n key: `wulfperl.theme.light` */
    light: "浅色",
    /** nsh-i18n key: `wulfperl.theme.dark` */
    dark: "深色",
  },

  /** 列表 / 网格条目操作与状态 */
  entry: {
    /** nsh-i18n key: `wulfperl.entry.openDirAsComicA11y` ({ name }) */
    openDirAsComicA11yTemplate: "直接阅读目录 {name}",
    /** nsh-i18n key: `wulfperl.entry.read` */
    read: "阅读",
    /** nsh-i18n key: `wulfperl.entry.hasChildren` */
    hasChildren: "包含子项",
    /** nsh-i18n key: `wulfperl.entry.emptyDir` */
    emptyDir: "空目录",
  },

  /** 原生 Skwir 视图不可用回退文案 */
  native: {
    /** nsh-i18n key: `wulfperl.native.unavailable` ({ reason }) */
    unavailableTemplate: "原版 Skwir 原生视图不可用：{reason}",
    /** nsh-i18n key: `wulfperl.native.switchFallback` */
    switchFallback: "切回回退视图",
    /** nsh-i18n key: `common.unknown`（原生错误为空时的兜底原因） */
    unknownReason: "unknown",
  },
} as const;

export type WulfperlLabels = typeof WULFPERL_LABELS;

/** 格式化标签添加提示（对应 `wulfperl.tag.added`）。 */
export function formatTagAdded(tag: string): string {
  return `已添加标签 #${tag}`;
}

/** 格式化标签移除提示（对应 `wulfperl.tag.removed`）。 */
export function formatTagRemoved(shortOrText: string): string {
  return `已移除标签 #${shortOrText}`;
}

/** 读取条目类型徽标文案（对应 `wulfperl.badge.*`）。 */
export function getEntryBadgeLabel(kind: WulfperlEntryBadgeKind): string {
  return WULFPERL_LABELS.badge[kind];
}

/** 读取模式切换文案（对应 `wulfperl.mode.*`）。 */
export function getModeLabel(mode: "nativeSkwir" | "wulfperlReader"): string {
  return WULFPERL_LABELS.mode[mode];
}

/** 读取主题切换文案（对应 `wulfperl.theme.*`）。 */
export function getThemeToggleLabel(isDark: boolean): string {
  return isDark ? WULFPERL_LABELS.theme.light : WULFPERL_LABELS.theme.dark;
}

/** 读取视图切换文案（对应 `wulfperl.browser.switchToList` / `switchToGrid`）。 */
export function getViewSwitchLabel(isGrid: boolean): string {
  return isGrid
    ? WULFPERL_LABELS.browser.switchToList
    : WULFPERL_LABELS.browser.switchToGrid;
}

/** 格式化侧栏标签来源与数量摘要（对应 `wulfperl.sidebar.tagSourceSummary`）。 */
export function formatTagSourceSummary(
  source: WulfperlTagSourceKind,
  count: number,
): string {
  return `${WULFPERL_LABELS.sidebar.tagSource[source]} · ${count}`;
}

/** 格式化清除标签筛选按钮文案（对应 `wulfperl.sidebar.clearTagFilter`）。 */
export function formatClearTagFilter(tag: string): string {
  return `清除筛选: #${tag}`;
}

/** 格式化当前目录条目数量（对应 `wulfperl.browser.itemCount`）。 */
export function formatBrowserItemCount(count: number): string {
  return `${count} 项`;
}

/** 格式化直接阅读目录的无障碍标签（对应 `wulfperl.entry.openDirAsComicA11y`）。 */
export function formatOpenDirAsComicA11y(name: string): string {
  return `直接阅读目录 ${name}`;
}

/** 格式化原版 Skwir 原生视图不可用提示（对应 `wulfperl.native.unavailable`）。 */
export function formatNativeUnavailable(reason?: string | null): string {
  const normalized =
    reason && reason.trim().length > 0
      ? reason.trim()
      : WULFPERL_LABELS.native.unknownReason;
  return `原版 Skwir 原生视图不可用：${normalized}`;
}
