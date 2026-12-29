/**
 * PtiloLibraryPage — standalone NSH 0.11 page component for Ptilo's
 * 「收藏 / 书库（library）」tab, migrated onto `nsh-m3@0.3.3` Material 3
 * Expressive primitives per `nsh-m3-flutter-design-system-ast-mapping.md`.
 *
 * Domain sources (`vendor/ptilo/flutter/lib/features/library/`):
 * - `ptilo_library_sections.dart`
 * - `ptilo_library_bookmarks.dart`
 * - `ptilo_library_filter_and_grid.dart`
 * - `ptilo_curation_folders_view.dart`
 * - `ptilo_keep_view.dart` / `ptilo_library_keep_section.dart`
 * - `ptilo_library_history_filter.dart`
 * - `ptilo_site_tag_panel.dart`
 *
 * Reuses shared contracts compatible with `freyaSharedStore.ts` & `ptiloBackend.ts`.
 * Strictly decoupled from `workbench/App.tsx`'s single-grid placeholder.
 */

import { Scroll, signal, Text, View, type ImageAsset } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  SearchBar,
  Shape,
  type MaterialShape,
} from "nsh-m3";
import {
  AUTO_AWESOME as ADD,
  APPS,
  APPS as GRID_VIEW,
  ARROW_BACK as CHEVRON_LEFT,
  AUTO_AWESOME,
  LAYERS as FOLDER,
  BOOKMARK,
  CHECK,
  CHECK as CLOUD_DONE,
  CHEVRON_RIGHT,
  CHEVRON_RIGHT as KEYBOARD_ARROW_DOWN,
  CLOSE,
  EXPLORE as LEFT_PANEL_OPEN,
  FAVORITE,
  BOOKMARK as BOX,
  LAYERS as CLOUD,
  LEADERBOARD,
  MORE_VERT as MENU,
  PERSON,
  REFRESH,
  SCHEDULE as HISTORY,
  SEARCH,
  SETTINGS,
  TUNE as SORT,
  TUNE,
  TUNE as FILTER_LIST,
} from "nsh-m3/icons/rounded";
// `nsh-m3/icons/rounded-filled` is avoided to keep icon imports consistent
// with `nsh-m3/icons/rounded` across all workbench pages and prevent TS2307.
const AUTO_AWESOME_FILLED = AUTO_AWESOME;
const BOOKMARK_FILLED = BOOKMARK;
const BOX_FILLED = BOX;
const CLOUD_DONE_FILLED = CLOUD_DONE;
const FAVORITE_FILLED = FAVORITE;
const FOLDER_FILLED = FOLDER;
const HISTORY_FILLED = HISTORY;
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  chunkMeIntoColumns,
  resolveMeFallbackGradients,
  resolveMeGridColumns,
  resolveMeSafeAreaTop,
  truncateMeLabel,
} from "../../packages/venire-ui/src/components/me";
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_FOLDERS,
  DEFAULT_HISTORY,
  DEFAULT_MIRROR_STATS,
  DEFAULT_PRIVATE_BOOKMARKS,
  DEFAULT_SITE_TAGS,
  EMPTY_MIRROR_STATS,
  formatVisitedLabel,
  HISTORY_TIME_FILTERS,
  LibraryArtworkCard,
  matchesHistoryTime,
  SECTION_META,
  SORT_LABELS,
  SORT_ORDER,
} from "./ptilo_library_page_fixtures";
import { createLibraryExtractedSections } from "./ptilo_library_page_sections";

// ---------------------------------------------------------------------------
// Shared Contracts (structurally compatible with freyaSharedStore / ptiloBackend)
// ---------------------------------------------------------------------------

/** Structurally compatible with `LibrarySharedStoreLike` (`../src/freyaSharedStore`). */
export interface LibrarySharedStoreLike {
  isDark(): boolean;
  cardCornerRadiusDp(): number;
  cardGridSpacingDp(): number;
  resolveThemeSeedConfig?: () => {
    readonly preset: string;
    readonly customSeedColor: string | null;
    readonly amoledBlack: boolean;
  };
}

/** Structurally compatible with `LibraryArtworkItem` (`../src/ptiloBackend`). */
export interface LibraryArtworkItem {
  readonly id: string;
  readonly illustId: number;
  readonly authorId: number;
  readonly title: string;
  readonly artistName: string;
  readonly artistRelation?: "followed" | "neutral" | "muted" | string;
  readonly bookmarkCount: number;
  readonly cover: string | ImageAsset;
  readonly previewUrl: string;
  readonly pageUrls: readonly string[];
  readonly pagePreviewUrls: readonly string[];
  readonly pageCount?: number;
  readonly hasSeries?: boolean;
  readonly isR18?: boolean;
  readonly isAi?: boolean;
  readonly tags?: readonly { readonly name: string; readonly kind?: string }[];
  readonly width: number;
  readonly height: number;
  readonly totalViews: number;
  readonly createDate: string;
  readonly seriesTitle?: string;
  readonly sourceLabel: string;
  readonly isBookmarked: boolean;
  readonly authorFollowed: boolean;
}

// ---------------------------------------------------------------------------
// Public Types & Props
// ---------------------------------------------------------------------------

export type LibrarySectionId =
  | "bookmarks"
  | "curation"
  | "keep"
  | "history"
  | "cache";

export type LibraryLoadState = "idle" | "loading" | "ready" | "error";

export type BookmarkRestrictMode = "public" | "private";
export type LibrarySortKey = "recent" | "oldest" | "bookmarks" | "title";
export type HistoryTimeFilter = "all" | "today" | "yesterday" | "week" | "older";
export type HistoryViewMode = "grid" | "list";
export type SiteTagPanelMode = "favorite" | "muted" | "allowlist";

export interface LibraryCurationGroup {
  readonly groupKey: string;
  readonly name: string;
  readonly folderCount: number;
}

export interface LibraryCurationFolder {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly groupKey: string;
  readonly itemCount: number;
  readonly isPinned?: boolean;
  readonly cover?: string | ImageAsset;
}

export interface LibraryHistoryItem {
  readonly workId: string;
  readonly title: string;
  readonly authorName: string;
  readonly sourceId: string;
  readonly pageCount: number;
  readonly visitedAtMs: number;
  readonly tags: readonly string[];
  readonly cover?: string | ImageAsset;
}

export interface LibraryTagEntry {
  readonly sourceId: string;
  readonly tag: string;
  readonly mode: SiteTagPanelMode;
  readonly isRegex?: boolean;
  readonly enabled?: boolean;
}

export interface LibraryMirrorStats {
  readonly status: "READY" | "PARTIAL" | "SYNCING" | "ERROR" | "IDLE";
  readonly totalCount: number;
  readonly lastSyncedText: string;
  readonly onlineCount: number;
  readonly crossSourceCount: number;
}

export interface PtiloLibraryPageProps {
  readonly sharedStore?: LibrarySharedStoreLike;
  readonly viewportWidth?: number;
  /** Optional top safe-area inset in logical px (e.g. from native `safe_area().top`). */
  readonly safeAreaTop?: number | (() => number);
  /** Optional bottom safe-area inset in logical px (e.g. from native `safe_area().bottom`). */
  readonly safeAreaBottom?: number | (() => number);
  readonly isCompact?: boolean;
  readonly isDark?: boolean;
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  readonly initialSection?: LibrarySectionId;
  readonly initialRestrict?: BookmarkRestrictMode;
  readonly bookmarks?: readonly LibraryArtworkItem[];
  readonly privateBookmarks?: readonly LibraryArtworkItem[];
  readonly keepItems?: readonly LibraryArtworkItem[];
  readonly curationGroups?: readonly LibraryCurationGroup[];
  readonly curationFolders?: readonly LibraryCurationFolder[];
  readonly historyItems?: readonly LibraryHistoryItem[];
  readonly siteTags?: readonly LibraryTagEntry[];
  readonly mirrorStats?: LibraryMirrorStats;
  readonly activeSiteName?: string;
  readonly initialHighlightedId?: string;
  readonly showStandaloneShell?: boolean;
  /** Explicit fixture preview mode; defaults to false so real empty/loading/error states render. */
  readonly useFixtures?: boolean;
  readonly loadState?: LibraryLoadState;
  readonly errorMessage?: string | null;
  readonly onRetry?: (section: LibrarySectionId) => void;
  readonly onBack?: () => void;
  readonly onNavigateTab?: (tab: string) => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenQuickSettings?: () => void;
  readonly onToggleSidebarExpanded?: () => void;
  readonly onOpenMultiWindow?: () => void;
  readonly onOpenDetail?: (artwork: LibraryArtworkItem) => void;
  readonly onToggleBookmark?: (artwork: LibraryArtworkItem) => void;
  readonly onToggleKeep?: (artwork: LibraryArtworkItem) => void;
  readonly onRefresh?: (section: LibrarySectionId) => void;
  readonly onBatchOrganize?: (ids: readonly string[]) => void;
  readonly onBatchMoveToFolder?: (ids: readonly string[], folderId: string) => void;
  readonly onClearHistory?: () => void;
  readonly onCreateFolder?: (name: string, groupKey: string) => void;
  readonly onAddSiteTag?: (entry: LibraryTagEntry) => void;
  readonly onRemoveSiteTag?: (entry: LibraryTagEntry) => void;
}

// ---------------------------------------------------------------------------
// Constants & Default Fixtures
// ---------------------------------------------------------------------------

function PtiloLibraryPageInner(props: PtiloLibraryPageProps) {
  const theme = useVenireExpressiveTheme();
  const isDark = () => theme().isDark;
  const width = () => props.viewportWidth ?? 1280;
  const isCompact = () => props.isCompact ?? width() < 760;
  const contentPadTop = () =>
    isCompact() ? resolveMeSafeAreaTop(props.safeAreaTop, 6, 4) : 6;
  const contentPadBottom = () =>
    isCompact()
      ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 })
      : 40;
  const cardRadius = () =>
    props.sharedStore ? props.sharedStore.cardCornerRadiusDp() : 8;
  const gridGap = () =>
    props.sharedStore ? Math.max(4, props.sharedStore.cardGridSpacingDp()) : 12;
  const siteName = () => props.activeSiteName ?? "Pixiv";
  const useFixtures = () => props.useFixtures === true;
  const mirrorStats = () =>
    props.mirrorStats ?? (useFixtures() ? DEFAULT_MIRROR_STATS : EMPTY_MIRROR_STATS);

  // Domain state signals
  const activeSection = signal<LibrarySectionId>(props.initialSection ?? "bookmarks");
  const restrictMode = signal<BookmarkRestrictMode>(props.initialRestrict ?? "public");
  const useLocalMirror = signal<boolean>(true);
  const lockToActiveSite = signal<boolean>(true);
  const searchQuery = signal<string>("");
  const sortKey = signal<LibrarySortKey>("recent");
  const selectedTag = signal<string | null>(null);
  const showTagFilterBar = signal<boolean>(false);
  const showOrganizeDrawer = signal<boolean>(false);
  const selecting = signal<boolean>(false);
  const selectedIds = signal<string[]>([]);
  const highlightedId = signal<string | null>(
    props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null),
  );
  const localRemovedBookmarkIds = signal<string[]>([]);
  const localKeptIds = signal<string[]>(
    useFixtures() ? ["illust:12400101", "illust:12400104"] : [],
  );
  const statusBanner = signal<string>("");

  // Curation / Keep / History / Cache state
  const selectedGroupKey = signal<string | null>(null);
  const curationSearch = signal<string>("");
  const customFolders = signal<LibraryCurationFolder[]>([
    ...(props.curationFolders ?? (useFixtures() ? DEFAULT_FOLDERS : [])),
  ]);
  const keepSort = signal<"recent" | "oldest" | "bookmarks">("recent");
  const historySearch = signal<string>("");
  const historyTimeFilter = signal<HistoryTimeFilter>("all");
  const historyViewMode = signal<HistoryViewMode>("grid");
  const localHistory = signal<LibraryHistoryItem[]>([
    ...(props.historyItems ?? (useFixtures() ? DEFAULT_HISTORY : [])),
  ]);
  const tagPanelMode = signal<SiteTagPanelMode>("favorite");
  const tagPanelSite = signal<string>("pixiv");
  const tagInput = signal<string>("");
  const allowRegexMode = signal<boolean>(false);
  const localSiteTags = signal<LibraryTagEntry[]>([
    ...(props.siteTags ?? (useFixtures() ? DEFAULT_SITE_TAGS : [])),
  ]);

  // Derived collections
  const sourceBookmarks = () => {
    const removed = new Set(localRemovedBookmarkIds());
    const base =
      restrictMode() === "public"
        ? (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : []))
        : (props.privateBookmarks ?? (useFixtures() ? DEFAULT_PRIVATE_BOOKMARKS : []));
    return base.filter((a) => !removed.has(a.id));
  };

  const allTags = () => {
    const counts = new Map<string, number>();
    for (const art of sourceBookmarks()) {
      for (const t of art.tags ?? []) {
        counts.set(t.name, (counts.get(t.name) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  };

  const filteredBookmarks = () => {
    const q = searchQuery().trim().toLowerCase();
    const tag = selectedTag();
    let list = sourceBookmarks().filter((a) => {
      if (tag && !(a.tags ?? []).some((t) => t.name === tag)) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.artistName.toLowerCase().includes(q) ||
        String(a.illustId).includes(q) ||
        (a.tags ?? []).some((t) => t.name.toLowerCase().includes(q))
      );
    });
    const order = sortKey();
    if (order === "oldest") list = [...list].reverse();
    else if (order === "bookmarks") list = [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
    else if (order === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  };

  const keepWorks = () => {
    const keptSet = new Set(localKeptIds());
    const base =
      props.keepItems ??
      (props.bookmarks ?? (useFixtures() ? DEFAULT_BOOKMARKS : [])).filter((a) => keptSet.has(a.id));
    const q = searchQuery().trim().toLowerCase();
    let list = base.filter((a) => {
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.artistName.toLowerCase().includes(q) ||
        (a.tags ?? []).some((t) => t.name.toLowerCase().includes(q))
      );
    });
    if (keepSort() === "oldest") list = [...list].reverse();
    else if (keepSort() === "bookmarks") list = [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
    return list;
  };

  const filteredFolders = () => {
    const gk = selectedGroupKey();
    const q = curationSearch().trim().toLowerCase();
    return customFolders().filter((f) => {
      if (gk !== null && f.groupKey !== gk) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || (f.description ?? "").toLowerCase().includes(q);
    });
  };

  const filteredHistory = () => {
    const q = historySearch().trim().toLowerCase();
    const tf = historyTimeFilter();
    return localHistory().filter((h) => {
      if (!matchesHistoryTime(h.visitedAtMs, tf)) return false;
      if (!q) return true;
      return (
        h.title.toLowerCase().includes(q) ||
        h.authorName.toLowerCase().includes(q) ||
        h.workId.includes(q) ||
        h.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  };

  const filteredSiteTags = () => {
    const mode = tagPanelMode();
    const site = tagPanelSite();
    const q = tagInput().trim().toLowerCase();
    return localSiteTags().filter(
      (t) => t.sourceId === site && t.mode === mode && (!q || t.tag.toLowerCase().includes(q)),
    );
  };

  // Actions
  const switchSection = (next: LibrarySectionId) => {
    activeSection.set(next);
    selecting.set(false);
    selectedIds.set([]);
    statusBanner.set("");
  };

  const cycleSort = () => {
    const idx = SORT_ORDER.indexOf(sortKey());
    sortKey.set(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  const toggleSelectId = (id: string) => {
    const cur = selectedIds();
    if (cur.includes(id)) selectedIds.set(cur.filter((x) => x !== id));
    else selectedIds.set([...cur, id]);
  };

  const toggleSelectAll = () => {
    const allIds = filteredBookmarks().map((a) => a.id);
    const cur = new Set(selectedIds());
    if (allIds.length > 0 && allIds.every((id) => cur.has(id))) selectedIds.set([]);
    else selectedIds.set(allIds);
  };

  const toggleBookmarkItem = (art: LibraryArtworkItem) => {
    props.onToggleBookmark?.(art);
    const removed = localRemovedBookmarkIds();
    if (removed.includes(art.id)) localRemovedBookmarkIds.set(removed.filter((x) => x !== art.id));
    else localRemovedBookmarkIds.set([...removed, art.id]);
  };

  const toggleKeepItem = (art: LibraryArtworkItem) => {
    props.onToggleKeep?.(art);
    const cur = localKeptIds();
    if (cur.includes(art.id)) localKeptIds.set(cur.filter((x) => x !== art.id));
    else localKeptIds.set([...cur, art.id]);
  };

  const handleBatchKeep = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localKeptIds.set(Array.from(new Set([...localKeptIds(), ...ids])));
    statusBanner.set(`已将 ${ids.length} 件作品加入本地 Keep`);
  };

  const handleBatchMove = (folderId: string) => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    props.onBatchMoveToFolder?.(ids, folderId);
    const target = customFolders().find((f) => f.id === folderId);
    statusBanner.set(`已将 ${ids.length} 件作品移入「${target?.name ?? "策展夹"}」`);
    selecting.set(false);
    selectedIds.set([]);
  };

  const handleBatchRemoveBookmarks = () => {
    const ids = selectedIds();
    if (ids.length === 0) return;
    localRemovedBookmarkIds.set(Array.from(new Set([...localRemovedBookmarkIds(), ...ids])));
    statusBanner.set(`已移除 ${ids.length} 件收藏`);
    selecting.set(false);
    selectedIds.set([]);
  };

  const handleAddTag = () => {
    const trimmed = tagInput().trim();
    if (!trimmed) return;
    const entry: LibraryTagEntry = {
      sourceId: tagPanelSite(),
      tag: trimmed,
      mode: tagPanelMode(),
      isRegex: tagPanelMode() === "allowlist" && allowRegexMode(),
      enabled: true,
    };
    localSiteTags.set([entry, ...localSiteTags()]);
    props.onAddSiteTag?.(entry);
    tagInput.set("");
  };

  const handleRemoveTag = (entry: LibraryTagEntry) => {
    localSiteTags.set(
      localSiteTags().filter(
        (t) => !(t.sourceId === entry.sourceId && t.mode === entry.mode && t.tag === entry.tag),
      ),
    );
    props.onRemoveSiteTag?.(entry);
  };

  const activeMeta = () =>
    SECTION_META.find((s) => s.id === activeSection()) ?? SECTION_META[0];
  const padH = () => (isCompact() ? 10 : 12);
  const cols = () => resolveMeGridColumns(width() - (props.showStandaloneShell && !isCompact() ? 64 : 0), isCompact());

  const mirrorStatusText = () => {
    const st = mirrorStats();
    const prefix =
      st.status === "READY"
        ? "已校准"
        : st.status === "SYNCING"
          ? "同步中"
          : st.status === "ERROR"
            ? "同步异常"
            : st.status === "IDLE"
              ? "未同步"
              : "未校准完";
    return `${prefix} · 本地 ${useLocalMirror() ? st.totalCount : st.onlineCount} 件`;
  };

  const handleOpenSettings = () => props.onOpenSettings?.() ?? props.onNavigateTab?.("settings");
  const canOpenSettings = Boolean(props.onOpenSettings || props.onNavigateTab);
  const canOpenQuickSettings = Boolean(props.onOpenQuickSettings || canOpenSettings);
  const handleQuickSettings = props.onOpenQuickSettings ?? (canOpenSettings ? handleOpenSettings : undefined);

  // Standalone collapsed left rail using `nsh-m3` IconButton + Icon
  const renderLeftRail = () => {
    const railItems: readonly { id: string; icon: string; label: string }[] = [
      { id: "recommend", icon: AUTO_AWESOME, label: "推荐" }, { id: "discover", icon: APPS, label: "发现" },
      { id: "ranking", icon: LEADERBOARD, label: "榜单" }, { id: "search", icon: SEARCH, label: "搜索" },
      { id: "me", icon: PERSON, label: "我的" }, { id: "settings", icon: SETTINGS, label: "设置" },
    ];
    return (
      <View style={{ width: 64, backgroundColor: theme().colors.surfaceContainerLow, borderRightWidth: 1, borderRightColor: theme().colors.outlineVariant, paddingTop: 12, paddingBottom: 12, alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ alignItems: "center", gap: 8 }}>
          <Shape shape="square" size={38} containerColor="primaryContainer" contentColor="onPrimaryContainer">
            <Text class="text-[20px] font-bold">p</Text>
          </Shape>
          {railItems.map((it) => {
            const onPress = it.id === "settings" ? (canOpenSettings ? handleOpenSettings : undefined) : props.onNavigateTab ? () => props.onNavigateTab?.(it.id) : undefined;
            return (
              <IconButton testID={`lib-rail-${it.id}`} accessibilityLabel={it.label} variant="text" size="small" disabled={!onPress} onPress={onPress}>
                <Icon source={it.icon} size={20} />
              </IconButton>
            );
          })}
        </View>
        <View style={{ alignItems: "center", gap: 8 }}>
          <Shape shape="circle" size={34} containerColor="secondaryContainer" contentColor="onSecondaryContainer">
            <Text class="text-[12px] font-bold">P</Text>
          </Shape>
          <IconButton testID="lib-rail-quick-settings" accessibilityLabel="快捷设置" variant="text" size="extraSmall" disabled={!canOpenQuickSettings} onPress={handleQuickSettings}>
            <Icon source={TUNE} size={18} />
          </IconButton>
          <IconButton testID="lib-rail-expand-sidebar" accessibilityLabel="展开侧栏" variant="text" size="extraSmall" disabled={!props.onToggleSidebarExpanded} onPress={props.onToggleSidebarExpanded}>
            <Icon source={LEFT_PANEL_OPEN} size={18} />
          </IconButton>
        </View>
      </View>
    );
  };

  // Connected 5-section switcher using `nsh-m3` ButtonGroup + ButtonGroupItem inside low-contrast capsule
  const renderSectionSwitcher = (compact: boolean) => (
    <View
      style={{
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderRadius: 999,
        padding: 2,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
      }}
    >
      <ButtonGroup variant="connected" size="extraSmall">
        {SECTION_META.map((sec) => {
          const isSel = activeSection() === sec.id;
          return (
            <ButtonGroupItem
              testID={`lib-sec-${sec.id}`}
              label={sec.shortLabel}
              selected={isSel}
              leadingIcon={<Icon source={isSel ? sec.iconFilled : sec.icon} size={compact ? 13 : 15} />}
              onPress={() => switchSection(sec.id)}
            />
          );
        })}
      </ButtonGroup>
    </View>
  );

  // Top Header Row (Desktop single-row / Mobile 2-row)
  const renderHeader = () => {
    const meta = activeMeta();
    if (isCompact()) {
      return (
        <View style={{ paddingHorizontal: padH(), paddingTop: contentPadTop(), paddingBottom: 4, gap: 4 }}>
          <View class="flex-row items-center justify-between">
            <View class="flex-row items-center" style={{ gap: 6 }}>
              <IconButton accessibilityLabel="返回" variant="tonal" size="extraSmall" onPress={props.onBack}>
                <Icon source={CHEVRON_LEFT} size={15} />
              </IconButton>
              <Text class="text-[17px] font-bold" style={{ color: theme().colors.onSurface }}>
                收藏
              </Text>
            </View>
            <View class="flex-row items-center" style={{ gap: 4 }}>
              <Shape shape="circle" size={28} containerColor="secondaryContainer" contentColor="onSecondaryContainer">
                <Text class="text-[11px] font-bold">P</Text>
              </Shape>
              <IconButton testID="lib-header-settings-btn" accessibilityLabel="设置" variant="tonal" size="extraSmall" disabled={!canOpenSettings} onPress={canOpenSettings ? handleOpenSettings : undefined}>
                <Icon source={SETTINGS} size={15} />
              </IconButton>
              <IconButton testID="lib-header-multiwindow-btn" accessibilityLabel="多窗口" variant="tonal" size="extraSmall" disabled={!props.onOpenMultiWindow} onPress={props.onOpenMultiWindow}>
                <Icon source={APPS} size={15} />
              </IconButton>
            </View>
          </View>
          <View class="flex-row items-center justify-between" style={{ gap: 6 }}>
            <View class="flex-row items-center" style={{ gap: 5, flexShrink: 1, overflow: "hidden" }}>
              <Shape shape={meta.badgeShape} size={26} containerColor="tertiaryContainer" contentColor="onTertiaryContainer">
                <Icon source={meta.iconFilled} size={13} />
              </Shape>
              <Text class="text-[13.5px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
                {meta.headerTitle}
              </Text>
            </View>
            <Scroll horizontal style={{ maxWidth: "68%" }}>
              {renderSectionSwitcher(true)}
            </Scroll>
          </View>
        </View>
      );
    }

    return (
      <View
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: padH(), paddingTop: 6, paddingBottom: 4 }}
      >
        <View class="flex-row items-center" style={{ gap: 8 }}>
          <IconButton accessibilityLabel="返回" variant="tonal" size="extraSmall" onPress={props.onBack}>
            <Icon source={CHEVRON_LEFT} size={15} />
          </IconButton>
          <Shape shape={meta.badgeShape} size={28} containerColor="tertiaryContainer" contentColor="onTertiaryContainer">
            <Icon source={meta.iconFilled} size={14} />
          </Shape>
          <Text class="text-[17px] font-bold" style={{ color: theme().colors.onSurface }}>
            {meta.headerTitle}
          </Text>
        </View>

        <View class="flex-row items-center" style={{ gap: 6 }}>
          <Icon source={KEYBOARD_ARROW_DOWN} size={15} color={theme().colors.onSurfaceVariant} />
          {renderSectionSwitcher(false)}
        </View>
      </View>
    );
  };

  // Filter & Organize Chip Strip (`nsh-m3` Chip + Button)
  const renderFilterChipStrip = () => {
    const compact = isCompact();
    const selCount = selectedIds().length;
    return (
      <View
        class="flex-row flex-wrap items-center"
        style={{ paddingHorizontal: padH(), marginBottom: 6, gap: 6 }}
      >
        <Chip
          testID="lib-site-lock-pill"
          variant="filter"
          label={compact ? siteName() : `仅看 ${siteName()}`}
          selected={lockToActiveSite()}
          leadingIcon={<Icon source={FILTER_LIST} size={14} />}
          onPress={() => lockToActiveSite.set(!lockToActiveSite())}
        />
        <Chip
          testID="lib-tags-chip"
          variant="filter"
          label="筛选"
          selected={showTagFilterBar()}
          leadingIcon={<Icon source={TUNE} size={14} />}
          onPress={() => showTagFilterBar.set(!showTagFilterBar())}
        />
        <Chip
          testID="lib-sort-chip"
          variant="assist"
          label="排序"
          leadingIcon={<Icon source={SORT} size={14} />}
          trailingIcon={<Icon source={KEYBOARD_ARROW_DOWN} size={14} />}
          onPress={cycleSort}
        />
        <Chip
          testID="lib-select-mode-btn"
          variant="filter"
          label={selecting() ? `已选 ${selCount}` : "多选作品"}
          selected={selecting()}
          leadingIcon={<Icon source={CHECK} size={14} />}
          onPress={() => {
            selecting.set(!selecting());
            selectedIds.set([]);
          }}
        />
        <Button
          testID="lib-organize-btn"
          variant="tonal"
          size="extraSmall"
          label="整理收藏与标签"
          leadingIcon={<Icon source={AUTO_AWESOME_FILLED} size={14} />}
          onPress={() => {
            showOrganizeDrawer.set(!showOrganizeDrawer());
            props.onBatchOrganize?.(selectedIds());
          }}
        />
      </View>
    );
  };

  // Collapsible Tag Filter Bar (`nsh-m3` Card + Chip)
  const renderTagFilterBar = () => {
    if (!showTagFilterBar()) return null;
    const tags = allTags();
    return (
      <Card
        testID="lib-tag-filter-bar"
        variant="outlined"
        radius={16}
        containerColor="surfaceContainerLow"
        style={{ marginHorizontal: padH(), marginBottom: 8 }}
      >
        <View style={{ padding: 12, gap: 8 }}>
          <View class="flex-row items-center justify-between">
            <Text class="text-[12px] font-bold" style={{ color: theme().colors.primary }}>
              按标签筛选（共 {tags.length} 个高频标签）
            </Text>
            {selectedTag() ? (
              <Button variant="text" size="extraSmall" label="清除筛选" onPress={() => selectedTag.set(null)} />
            ) : null}
          </View>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            <Chip
              variant="filter"
              label={`全部 (${sourceBookmarks().length})`}
              selected={selectedTag() === null}
              onPress={() => selectedTag.set(null)}
            />
            {tags.map(([tag, count]) => {
              const active = selectedTag() === tag;
              return (
                <Chip
                  variant="filter"
                  label={`#${tag} (${count})`}
                  selected={active}
                  onPress={() => selectedTag.set(active ? null : tag)}
                />
              );
            })}
          </View>
        </View>
      </Card>
    );
  };

  // Batch Selection & Organize Toolbar (`nsh-m3` Card + Button)
  const renderBatchToolbar = () => {
    if (!selecting() && !showOrganizeDrawer()) return null;
    const count = selectedIds().length;
    return (
      <Card
        testID="lib-batch-toolbar"
        variant="filled"
        radius={16}
        containerColor="secondaryContainer"
        style={{ marginHorizontal: padH(), marginBottom: 8 }}
      >
        <View
          class="flex-row flex-wrap items-center justify-between"
          style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}
        >
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <Text class="text-[13px] font-bold" style={{ color: theme().colors.onSecondaryContainer }}>
              {selecting() ? `已选择 ${count} 件作品` : "整理收藏与标签快捷工具"}
            </Text>
            <Button variant="outlined" size="extraSmall" label="全选 / 反选" onPress={toggleSelectAll} />
          </View>
          <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
            <Button variant="tonal" size="extraSmall" label="移入策展夹" onPress={() => handleBatchMove(customFolders()[0]?.id ?? "cf-1")} />
            <Button variant="tonal" size="extraSmall" label="加入 Keep" onPress={handleBatchKeep} />
            <Button variant="filled" size="extraSmall" label="取消收藏" onPress={handleBatchRemoveBookmarks} />
            <Button
              variant="text"
              size="extraSmall"
              label="完成"
              onPress={() => {
                selecting.set(false);
                showOrganizeDrawer.set(false);
                selectedIds.set([]);
              }}
            />
          </View>
        </View>
      </Card>
    );
  };

  // Multi-column masonry grid builder (domain layout preserved — nsh-m3 has no Masonry container)
  const renderMasonryGrid = (
    items: readonly LibraryArtworkItem[],
    emptyTitle: string,
    opts?: { allowRemoveKeep?: boolean },
  ) => {
    if (items.length === 0) {
      return (
        <Card
          testID="lib-bookmarks-empty-card"
          variant="outlined"
          radius={20}
          containerColor="surfaceContainerLow"
          accessibilityLabel="无收藏作品空态卡片"
          style={{ marginHorizontal: padH(), marginBottom: contentPadBottom() }}
        >
          <View
            class="items-center justify-center"
            style={{
              paddingHorizontal: isCompact() ? 16 : 24,
              paddingVertical: isCompact() ? 48 : 64,
              gap: isCompact() ? 10 : 8,
            }}
          >
            <Icon source={BOOKMARK} size={32} color={theme().colors.onSurfaceVariant} />
            <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
              {emptyTitle}
            </Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {searchQuery().trim().length > 0 || selectedTag() !== null
                ? "可尝试清除搜索或切换标签筛选"
                : "当前分区暂无数据，点击刷新或稍后再试"}
            </Text>
            {searchQuery().trim().length > 0 || selectedTag() !== null ? (
              <View style={{ marginTop: 4, flexShrink: 0 }}>
                <Button
                  testID="lib-empty-reset-btn"
                  variant="tonal"
                  size="extraSmall"
                  label="清除筛选"
                  accessibilityLabel="清除搜索与标签筛选"
                  onPress={() => {
                    searchQuery.set("");
                    selectedTag.set(null);
                  }}
                />
              </View>
            ) : null}
          </View>
        </Card>
      );
    }

    const colCount = cols();
    const gap = gridGap();
    const columns = chunkMeIntoColumns(items, colCount);
    const selSet = new Set(selectedIds());
    const keptSet = new Set(localKeptIds());

    return (
      <View
        class="flex-row items-start"
        style={{ paddingHorizontal: padH(), paddingBottom: contentPadBottom(), gap }}
      >
        {columns.map((colItems) => (
          <View style={{ flex: 1, minWidth: 0, overflow: "hidden", gap }}>
            {colItems.map((art, localIdx) => (
              <LibraryArtworkCard
                artwork={art}
                index={items.indexOf(art) >= 0 ? items.indexOf(art) : localIdx}
                radius={cardRadius()}
                isSelected={selSet.has(art.id)}
                isHighlighted={highlightedId() === art.id && !selecting()}
                selecting={selecting()}
                isKept={keptSet.has(art.id)}
                isBookmarked={!localRemovedBookmarkIds().includes(art.id)}
                isCompact={isCompact()}
                onPress={() => {
                  if (selecting()) toggleSelectId(art.id);
                  else {
                    highlightedId.set(art.id);
                    props.onOpenDetail?.(art);
                  }
                }}
                onToggleBookmark={() => toggleBookmarkItem(art)}
                onRemoveKeep={opts?.allowRemoveKeep ? () => toggleKeepItem(art) : undefined}
              />
            ))}
          </View>
        ))}
      </View>
    );
  };

  const {
    renderBackendStateCard,
    renderMirrorControlCard,
    renderCurationSection,
    renderKeepSection,
    renderHistorySection,
    renderCacheSection,
  } = createLibraryExtractedSections({
    props, theme, isDark, isCompact, padH, contentPadBottom, cardRadius,
    mirrorStats, mirrorStatusText, siteName, activeSection, useLocalMirror,
    restrictMode, sortKey, selectedTag, showTagFilterBar, selecting,
    selectedIds, searchQuery, curationSearch, selectedGroupKey, customFolders,
    keepSort, historySearch, historyTimeFilter, historyViewMode, localHistory, tagPanelMode,
    tagPanelSite, tagInput, allowRegexMode, statusBanner, filteredFolders,
    keepWorks, filteredHistory, filteredSiteTags, cycleSort, handleAddTag,
    handleRemoveTag, renderMasonryGrid,
  });
  const backendState = () => props.loadState;
  return (
    <View
      testID="ptilo-library-page"
      accessibilityLabel={`书库页面 ${isDark() ? "深色" : "浅色"} bottomInset:${contentPadBottom()}`}
      class="w-full h-full flex-row"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {props.showStandaloneShell && !isCompact() ? renderLeftRail() : null}
      <View style={{ flex: 1, height: "100%" }}>
        {renderHeader()}
        {statusBanner().length > 0 ? (
          <Card variant="filled" radius={12} containerColor="secondaryContainer" style={{ marginHorizontal: padH(), marginBottom: 8 }}>
            <View style={{ paddingHorizontal: 12, paddingVertical: 7 }}>
              <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSecondaryContainer }}>{statusBanner()}</Text>
            </View>
          </Card>
        ) : null}
        <Scroll style={{ flex: 1 }}>
          {backendState() === "loading" ? renderBackendStateCard("loading") : backendState() === "error" ? renderBackendStateCard("error") : (
            <>
              {activeSection() === "bookmarks" ? (
                <View>
                  {renderMirrorControlCard()}
                  {renderFilterChipStrip()}
                  {renderTagFilterBar()}
                  {renderBatchToolbar()}
                  {renderMasonryGrid(filteredBookmarks(), "暂无收藏作品")}
                </View>
              ) : null}
              {activeSection() === "curation" ? renderCurationSection() : null}
              {activeSection() === "keep" ? renderKeepSection() : null}
              {activeSection() === "history" ? renderHistorySection() : null}
              {activeSection() === "cache" ? renderCacheSection() : null}
            </>
          )}
        </Scroll>
      </View>
    </View>
  );
}

export function PtiloLibraryPage(props: PtiloLibraryPageProps) {
  const hasThemeOverride =
    props.themePreset !== undefined ||
    props.isDark !== undefined ||
    props.customSeedColor !== undefined ||
    props.amoledBlack !== undefined ||
    props.sharedStore !== undefined;
  if (!hasThemeOverride) {
    return <PtiloLibraryPageInner {...props} />;
  }
  const dark = () =>
    props.isDark ?? (props.sharedStore ? props.sharedStore.isDark() : true);
  const themeCfg = () => props.sharedStore?.resolveThemeSeedConfig?.() ?? null;
  const resolvedPreset = (): VenirePalettePreset =>
    props.themePreset ?? ((themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system");
  const resolvedCustomSeed = () =>
    props.customSeedColor !== undefined
      ? props.customSeedColor
      : (themeCfg()?.customSeedColor ?? null);
  const resolvedAmoled = () => props.amoledBlack ?? themeCfg()?.amoledBlack ?? false;
  return (
    <VenireExpressiveThemeProvider
      preset={resolvedPreset()}
      customSeedColor={resolvedCustomSeed()}
      amoledBlack={resolvedAmoled()}
      scheme="tonalSpot"
      appearanceOverride={dark() ? "dark" : "light"}
      containerColor="surface"
    >
      <PtiloLibraryPageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}

export default PtiloLibraryPage;
