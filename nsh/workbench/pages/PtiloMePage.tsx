/**
 * Standalone `PtiloMePage` component for NSH 0.11 (`nsh-m3@0.3.3`).
 *
 * Faithful 1:1 port of:
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_page.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_account_header.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_content_widgets.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_control_widgets.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_downloads_widget.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_download_active_strip.dart`
 * - `vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart`
 *
 * [V28-M3-ME-R1]: Generic Material 3 base controls migrated to `nsh-m3@0.3.3`
 * (`ThemeProvider`, `Card`, `Shape`, `Icon`, `IconButton`, `Button`,
 * `ButtonGroup`, `ButtonGroupItem`, `Chip`, `Switch`, `Divider`, `Badge`,
 * `LinearProgressIndicator`).
 *
 * [V28-FIX-ME-BENTO-R2]:
 * - Removed all hardcoded fake placeholders (`canwang`, `user_hzas2448`,
 *   `CCさくらさん`, `30 / 11 / 187 / 3 / 41 / 100%`). Unprovided data now renders
 *   honest empty / loading / disconnected states (`未登录`, `暂无下载任务`, `—`).
 * - Integrated Batch 2 expressive primitives via direct paths (no broken barrel):
 *   `VenireSuperellipseSurface` (continuous-corner quick tiles & direct entries)
 *   and `VenireCoverTintedBentoCard` (live featured bookmark card in expanded view).
 */

import { signal, Text, View } from "nsh";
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
  LinearProgressIndicator,
  Shape,
  Switch,
} from "nsh-m3";
import {
  resolveMeFallbackGradients,
  resolveMeSafeAreaTop,
} from "../../packages/venire-ui/src/components/me";
import {
  MeControlGroupStrip,
  MeDesktopCompactBoard,
  MeExpandedWidgetsBoard,
  MePhoneBoard,
  type MeDesktopBoardProps,
} from "./ptilo_me_page_board";
import {
  computeProgressPct,
  EMPTY_DOWNLOAD_TASKS,
  findPlacement,
  ME_ICON_SVG,
  MeDirectEntryTile,
  MeQuickActionTile,
  meSchemeFromResolvedColors,
  profileFromAccount,
  toPreviewItems,
} from "./ptilo_me_page_parts";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { VenireSuperellipseSurface } from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import {
  FREYA_ME_PLACEMENTS,
  MeAppearanceWidget,
  MeCardStyleWidget,
  MeDockNavWidget,
  MeDownloadsWidget,
  MeFollowingArtistsWidget,
  MeFrequentSettingsWidget,
  MeLibraryWidget,
  MeQuickReviewWidget,
  MeStatisticsWidget,
  MeSystemQuickWidget,
  PtiloDownloadActiveStrip,
  PtiloMeAccountHeader,
  type MeColorScheme,
  type MeThemePalette,
  type MeWidgetPlacement,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../../packages/venire-ui/src/components/me";
import {
  projectVenireDownloadQueue,
  type VenireDownloadQueueView,
} from "../../packages/venire-ui/src/components/me/download_queue_adapter";
import type {
  MeLibraryPreviewItem,
  MeQuickReviewLayout,
} from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
import type {
  MeCardAspectMode,
  MeDockLabelMode,
  MeFrequentSettingRow,
  MeImageHostMode,
  MeThemeMode,
} from "../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
import {
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  tr,
  writeFreyaLanguagePreference,
} from "../../packages/venire-ui/src/i18n/nsh_i18n";

/** Compatible structural subset of `PtiloNavTabId` from `src/freyaSharedStore.ts`. */
export type PtiloMeNavTabId =
  | "recommend"
  | "discover"
  | "ranking"
  | "following"
  | "search"
  | "library"
  | "keep"
  | "watchLater"
  | "quickReview"
  | "stats"
  | "me"
  | "downloads"
  | "settings"
  | "browser"
  | "wulfperl";

/** Structural subset of `FreyaSharedStore` (`src/freyaSharedStore.ts`). */
export interface PtiloMeSharedStoreLike {
  isDark(): boolean;
  sidebarExpanded(): boolean;
  stringValue(key: string, fallback: string): string;
  boolValue(key: string, fallback: boolean): boolean;
  setSettingValue(key: string, value: unknown): Promise<void>;
  resolveThemeSeedConfig?: () => {
    readonly preset: string;
    readonly customSeedColor: string | null;
    readonly amoledBlack: boolean;
  };
}

/** Structural subset of `AuthAccountSummary` (`src/ptiloBackend.ts`). */
export interface PtiloMeAccountSummaryLike {
  readonly userId: number;
  readonly userName: string;
  readonly userAccount: string;
  readonly avatarUrl?: string;
  readonly isPremium?: boolean;
}

/** Structural subset of `LivePtiloArtwork` (`src/ptiloBackend.ts`). */
export interface PtiloMeArtworkLike {
  readonly id: string;
  readonly title: string;
  readonly previewUrl?: string;
  readonly seedColor?: string;
}

export interface PtiloMePageProps {
  /** Shared reactive store bound to `~/.freya/` via `src/freyaSharedStore.ts`. */
  readonly store?: PtiloMeSharedStoreLike;
  /** Optional explicit dark-mode getter (overrides `store.isDark()`). */
  readonly isDark?: () => boolean;
  /** Optional semantic palette selector (`"ptilo_sage"` | `"energy"`). */
  readonly palette?: () => MeThemePalette;
  /** Optional dynamic theme overrides (defaults to `store.resolveThemeSeedConfig()` or `system`). */
  readonly themePreset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
  readonly amoledBlack?: boolean;
  /** Optional explicit compact/mobile viewport getter. */
  readonly isPhone?: () => boolean;
  /** Optional top safe-area inset in logical px (e.g. from native `safe_area().top`). */
  readonly safeAreaTop?: number | (() => number);
  /** Optional bottom safe-area inset in logical px (e.g. from native `safe_area().bottom`). */
  readonly safeAreaBottom?: number | (() => number);
  /** True while backend account/stats/downloads are still loading. */
  readonly isLoading?: boolean;
  /** Optional explicit account summary from `fetchAuthStatus()`. */
  readonly activeAccount?: PtiloMeAccountSummaryLike | null;
  /** Optional explicit profile (overrides `activeAccount`). */
  readonly profile?: PtiloMeAccountProfile;
  /** Optional live artwork items from `App.tsx` to populate library previews. */
  readonly bookmarkItems?: readonly PtiloMeArtworkLike[];
  readonly watchLaterItems?: readonly PtiloMeArtworkLike[];
  readonly historyItems?: readonly PtiloMeArtworkLike[];
  /** Explicit counts shown in `_MeDirectEntriesStrip` and widgets. */
  readonly bookmarkCount?: number;
  readonly keepCount?: number;
  readonly watchLaterCount?: number;
  readonly historyCount?: number;
  readonly downloadCount?: number;
  readonly followingArtistCount?: number;
  /** Download tasks for `MeDownloadsWidget` and active strip. */
  readonly downloadTasks?: readonly PtiloDownloadTaskSummary[];
  /** Optional `venire_state_core::domain::download::DownloadQueueView` projection. */
  readonly downloadQueueView?: VenireDownloadQueueView | null;
  /** Optional error message when reading the live download queue fails. */
  readonly downloadQueueError?: string | null;
  readonly completedDownloadCount?: number;
  readonly activeDownloadCount?: number;
  readonly failedDownloadCount?: number;
  readonly downloadProgressPct?: number;
  /** Custom placements (defaults to real `~/.freya/` `FREYA_ME_PLACEMENTS`). */
  readonly placements?: readonly MeWidgetPlacement[];
  /** Frequent settings rows (defaults to built-in order). */
  readonly frequentSettings?: readonly MeFrequentSettingRow[];
  /** Optional initial state overrides for headless parity testing. */
  readonly initialEditing?: boolean;
  readonly initialShowAllWidgets?: boolean;
  /** Optional back button state. */
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  /** Navigation & action callbacks. */
  readonly onNavigateTab?: (tab: PtiloMeNavTabId) => void;
  readonly onOpenLibrarySection?: (section: number) => void;
  readonly onOpenDetail?: (item: MeLibraryPreviewItem) => void;
  readonly onOpenAuth?: () => void;
  readonly onOpenProfile?: () => void;
  readonly onOpenRecommendHistory?: () => void;
  readonly onOpenSimilarity?: () => void;
  readonly onOpenFollowingUsers?: () => void;
  readonly onOpenDownloadDirectory?: () => void;
  readonly onRefreshDownloads?: () => void;
  readonly onRetryAllFailedDownloads?: () => void;
  readonly onToggleSidebarExpanded?: () => void;
}

function PtiloMePageInner(props: PtiloMePageProps) {
  const theme = useVenireExpressiveTheme();
  const isEditing = signal(Boolean(props.initialEditing));
  const showAllWidgets = signal(Boolean(props.initialShowAllWidgets));
  const shapeSeed = signal(0);

  const isDark = () => theme().isDark;
  const isPhone = () => (props.isPhone ? props.isPhone() : false);
  const isLoading = () => Boolean(props.isLoading);
  const contentPadTop = () =>
    isPhone() ? resolveMeSafeAreaTop(props.safeAreaTop, 22, 6) : 12;
  const contentPadBottom = () =>
    isPhone() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 12;
  const pal = (): MeThemePalette => (theme().isEnergy ? "energy" : "ptilo_sage");
  const s = () => meSchemeFromResolvedColors(theme().colors, theme().isDark);

  const profile = () =>
    props.profile ?? profileFromAccount(props.activeAccount, isLoading());
  const placements = () => props.placements ?? FREYA_ME_PLACEMENTS;

  const hasBookmarkSource = () =>
    props.bookmarkCount !== undefined || props.bookmarkItems !== undefined;
  const hasKeepSource = () => props.keepCount !== undefined;
  const hasWatchLaterSource = () =>
    props.watchLaterCount !== undefined || props.watchLaterItems !== undefined;
  const hasHistorySource = () =>
    props.historyCount !== undefined || props.historyItems !== undefined;
  const projectedQueue = () =>
    props.downloadQueueView ? projectVenireDownloadQueue(props.downloadQueueView) : null;

  const hasDownloadSource = () =>
    props.downloadTasks !== undefined ||
    (props.downloadQueueView !== undefined && props.downloadQueueView !== null) ||
    props.downloadCount !== undefined ||
    props.completedDownloadCount !== undefined;

  const bookmarkCount = () => props.bookmarkCount ?? props.bookmarkItems?.length ?? 0;
  const keepCount = () => props.keepCount ?? 0;
  const watchLaterCount = () => props.watchLaterCount ?? props.watchLaterItems?.length ?? 0;
  const historyCount = () => props.historyCount ?? props.historyItems?.length ?? 0;
  const downloadCount = () =>
    props.downloadCount ?? props.completedDownloadCount ?? projectedQueue()?.completedCount ?? 0;
  const followingArtistCount = () => props.followingArtistCount ?? 0;

  const formatEntryCount = (hasSource: boolean, value: number): string => {
    if (isLoading() && !hasSource) return "…";
    if (!hasSource) return "—";
    return String(value);
  };

  const tasks = () => props.downloadTasks ?? projectedQueue()?.tasks ?? EMPTY_DOWNLOAD_TASKS;
  const activeDownloads = () =>
    props.activeDownloadCount ??
    projectedQueue()?.activeCount ??
    tasks().filter(
      (t) =>
        t.status === "downloading" ||
        t.status === "running" ||
        t.status === "queued" ||
        t.status === "paused",
    ).length;

  const completedDownloads = () =>
    props.completedDownloadCount ??
    projectedQueue()?.completedCount ??
    tasks().filter((t) => t.status === "completed").length;

  const failedDownloads = () =>
    props.failedDownloadCount ??
    projectedQueue()?.failedCount ??
    tasks().filter((t) => t.status === "failed").length;

  const progressPct = () =>
    props.downloadProgressPct !== undefined
      ? computeProgressPct(props.downloadProgressPct, tasks())
      : (projectedQueue()?.progressPct ?? computeProgressPct(undefined, tasks()));

  // Bind control widget values directly to FreyaSharedStore when mounted live
  const themeMode = (): MeThemeMode => {
    if (!props.store) return "system";
    const raw = props.store.stringValue("appearance.themeMode", "system").toLowerCase();
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
    return "system";
  };

  const sidebarExpanded = (): boolean =>
    props.store ? props.store.sidebarExpanded() : false;

  const dockLabelMode = (): MeDockLabelMode => {
    if (!props.store) return "always";
    const raw = props.store.stringValue("navigation.dockLabelDisplayMode", "always");
    if (raw === "selected" || raw === "none") return raw;
    return "always";
  };

  const cardAspectMode = (): MeCardAspectMode => {
    if (!props.store) return "masonry";
    const raw = props.store.stringValue("cards.aspectMode", "masonry");
    if (raw === "square" || raw === "portrait" || raw === "landscape") return raw;
    return "masonry";
  };

  const imageHostMode = (): MeImageHostMode => {
    if (!props.store) return "PIXIV";
    const raw = props.store.stringValue("network.imageHostMode", "PIXIV").toUpperCase();
    if (raw === "PIXIV_CAT" || raw === "PIXIV_RE" || raw === "PIXIV_NL") return raw;
    return "PIXIV";
  };

  const directConnect = (): boolean =>
    props.store ? props.store.boolValue("network.directConnect", false) : false;

  const languageLabel = (): string => {
    if (!props.store) return "未绑定配置";
    const raw = readFreyaLanguagePreference(props.store);
    const tag = normalizeLocaleTag(raw);
    if (tag === "en") return "English";
    if (tag === "ja-JP") return "日本語";
    if (tag === null && raw.trim().toLowerCase() === "system") {
      return tr("ptilo.follow_system");
    }
    return "简体中文";
  };

  const quickReviewLayout = (): MeQuickReviewLayout => {
    if (!props.store) return "masonry";
    const raw = props.store.stringValue("quickReview.layoutMode", "masonry");
    return raw === "stack" ? "stack" : "masonry";
  };

  const handleThemeModeChange = (mode: MeThemeMode) => {
    if (!props.store) return;
    void props.store.setSettingValue("appearance.themeMode", mode);
  };

  const handleDockLabelModeChange = (mode: MeDockLabelMode) => {
    if (!props.store) return;
    void props.store.setSettingValue("navigation.dockLabelDisplayMode", mode);
  };

  const handleCardAspectChange = (mode: MeCardAspectMode) => {
    if (!props.store) return;
    void props.store.setSettingValue("cards.aspectMode", mode);
  };

  const handleImageHostChange = (mode: MeImageHostMode) => {
    if (!props.store) return;
    void props.store.setSettingValue("network.imageHostMode", mode);
  };

  const handleCycleLanguage = () => {
    if (!props.store) return;
    const cur = normalizeLocaleTag(readFreyaLanguagePreference(props.store)) ?? "zh-CN";
    const next = cur === "zh-CN" ? "en" : cur === "en" ? "ja-JP" : "zh-CN";
    void writeFreyaLanguagePreference(props.store, next);
  };

  const handleToggleDirectConnect = () => {
    if (!props.store) return;
    const cur = props.store.boolValue("network.directConnect", false);
    void props.store.setSettingValue("network.directConnect", !cur);
  };

  const pLibrary = () => findPlacement(placements(), "me_library");
  const pStats = () => findPlacement(placements(), "me_statistics");
  const pArtists = () => findPlacement(placements(), "me_following_artists");
  const pAppearance = () => findPlacement(placements(), "me_appearance");
  const pDownloads = () => findPlacement(placements(), "me_downloads");
  const pFrequent = () => findPlacement(placements(), "settings:frequent");
  const pDock = () => findPlacement(placements(), "me_dock_nav");
  const pCardStyle = () => findPlacement(placements(), "me_card_style");
  const pSystem = () => findPlacement(placements(), "me_system_quick");
  const pQuickReview = () => findPlacement(placements(), "me_quick_review");

  const navTo = (tab: PtiloMeNavTabId) =>
    props.onNavigateTab ? () => props.onNavigateTab?.(tab) : undefined;
  const openSettings = props.onNavigateTab ? () => props.onNavigateTab?.("settings") : undefined;
  const openLibrary = props.onNavigateTab ? () => props.onNavigateTab?.("library") : undefined;
  const openDownloads = props.onNavigateTab ? () => props.onNavigateTab?.("downloads") : undefined;
  const openStats = props.onNavigateTab ? () => props.onNavigateTab?.("stats") : undefined;
  const openQuickReview = props.onNavigateTab
    ? () => props.onNavigateTab?.("quickReview")
    : undefined;

  const bookmarkPreviews = () => toPreviewItems(props.bookmarkItems, s());
  const watchLaterPreviews = () => toPreviewItems(props.watchLaterItems, s());
  const historyPreviews = () => toPreviewItems(props.historyItems, s());
  const featuredBookmark = () => props.bookmarkItems?.[0];

  return (
      <View
        testID="ptilo_me_page"
        accessibilityLabel={`我的页面 ${isDark() ? "深色" : "浅色"} bottomInset:${contentPadBottom()}`}
        class="flex-1 flex-col items-center"
        style={{ flex: 1, width: "100%", height: "100%", backgroundColor: s().surface }}
      >
        <View
          class="w-full flex-col"
          style={{
            maxWidth: isPhone() ? 390 : 880,
            paddingHorizontal: isPhone() ? 10 : 0,
            paddingTop: contentPadTop(),
            paddingBottom: contentPadBottom(),
            gap: isPhone() ? 5 : 8,
          }}
        >
          {/* 1. Page Title Row (`Shape` + `Icon` badge + `IconButton` controls) */}
          <View
            accessibilityLabel="我的页面标题栏"
            class="flex-row items-center justify-between"
            style={{ height: isPhone() ? 26 : 24 }}
          >
            <View class="flex-row items-center gap-[6px]">
              {props.showBackButton && props.onBack ? (
                <IconButton
                  testID="ptilo_me_back_button"
                  accessibilityLabel="返回"
                  variant="tonal"
                  size="extraSmall"
                  onPress={props.onBack}
                >
                  <Icon
                    source={ME_ICON_SVG.chevronLeft}
                    size={16}
                    color="onSecondaryContainer"
                  />
                </IconButton>
              ) : null}
              <Shape
                shape="cookie9Sided"
                size={22}
                containerColor="tertiary"
                contentColor="onTertiary"
              >
                <Icon
                  source={ME_ICON_SVG.person}
                  size={13}
                  color="onTertiary"
                />
              </Shape>
              <Text
                class="font-extrabold"
                style={{
                  fontSize: isPhone() ? 14 : 16,
                  lineHeight: isPhone() ? 18 : 20,
                  color: s().onSurface,
                }}
              >
                我的
              </Text>
              {isLoading() ? (
                <Text
                  testID="me_loading_indicator_label"
                  class="font-medium"
                  style={{ fontSize: 10, lineHeight: 12, color: s().onSurfaceVariant }}
                >
                  同步中…
                </Text>
              ) : null}
            </View>

            {isPhone() ? (
              <View class="flex-row items-center gap-[4px]">
                <Badge
                  count={
                    activeDownloads() > 0
                      ? activeDownloads()
                      : downloadCount() > 0
                        ? downloadCount()
                        : null
                  }
                  containerColor="primary"
                  contentColor="onPrimary"
                >
                  <IconButton
                    testID="me_mobile_downloads_icon"
                    accessibilityLabel="下载管理"
                    variant="tonal"
                    size="extraSmall"
                    disabled={!openDownloads}
                    onPress={openDownloads}
                  >
                    <Icon
                      source={ME_ICON_SVG.keep}
                      size={15}
                      color="onSurface"
                    />
                  </IconButton>
                </Badge>
                <IconButton
                  testID="me_mobile_settings_icon"
                  accessibilityLabel="设置"
                  variant="tonal"
                  size="extraSmall"
                  disabled={!openSettings}
                  onPress={openSettings}
                >
                  <Icon
                    source={ME_ICON_SVG.settings}
                    size={15}
                    color="onSurface"
                  />
                </IconButton>
              </View>
            ) : null}
          </View>

          {/* 2. Hero Row: Domain Account Header + `VenireSuperellipseSurface` Quick Action Tiles */}
          {isPhone() ? (
            <View class="flex-col gap-[6px]">
              <PtiloMeAccountHeader
                profile={profile()}
                isPhone={() => true}
                isDark={isDark}
                palette={pal}
                onOpenAuth={props.onOpenAuth}
                onOpenProfile={props.onOpenProfile}
                onOpenSettings={openSettings}
              />
              <View class="flex-row gap-[6px]" style={{ height: 39 }}>
                <MeQuickActionTile
                  testID="me_recommend_history_bento_tile"
                  label="推荐历史"
                  kind="history"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
                  onPress={props.onOpenRecommendHistory ?? navTo("discover")}
                />
                <MeQuickActionTile
                  testID="me_settings_entry_bento_tile"
                  label="设置"
                  kind="settings"
                  usePrimaryContainer
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  disconnected={!openSettings}
                  onPress={openSettings}
                />
              </View>
              <View class="flex-row" style={{ height: 39 }}>
                <MeQuickActionTile
                  testID="me_bookmark_similarity"
                  label="收藏查重"
                  kind="similarity"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  disconnected={!props.onOpenSimilarity && !openLibrary}
                  onPress={props.onOpenSimilarity ?? openLibrary}
                />
              </View>
            </View>
          ) : (
            <View class="flex-row items-stretch gap-[10px]" style={{ height: 106 }}>
              <View class="flex-col justify-center" style={{ flex: 3 }}>
                <PtiloMeAccountHeader
                  profile={profile()}
                  isPhone={() => false}
                  isDark={isDark}
                palette={pal}
                  onOpenAuth={props.onOpenAuth}
                  onOpenProfile={props.onOpenProfile}
                  onOpenSettings={openSettings}
                />
              </View>
              <View class="flex-col gap-[8px]" style={{ flex: 1 }}>
                <MeQuickActionTile
                  testID="me_recommend_history_bento_tile"
                  label="推荐历史"
                  kind="history"
                  isPhone={() => false}
                  isDark={isDark}
                palette={pal}
                  disconnected={!props.onOpenRecommendHistory && !props.onNavigateTab}
                  onPress={props.onOpenRecommendHistory ?? navTo("discover")}
                />
                <MeQuickActionTile
                  testID="me_bookmark_similarity"
                  label="收藏查重"
                  kind="similarity"
                  isPhone={() => false}
                  isDark={isDark}
                palette={pal}
                  disconnected={!props.onOpenSimilarity && !openLibrary}
                  onPress={props.onOpenSimilarity ?? openLibrary}
                />
              </View>
            </View>
          )}

          {/* 3. Direct Entries Strip (`VenireSuperellipseSurface` + `Shape` + `Icon`) */}
          {isPhone() ? (
            <View class="flex-col gap-[6px]">
              <View class="flex-row gap-[6px]" style={{ height: 38 }}>
                <MeDirectEntryTile
                  testID="me_direct_entry_bookmarks"
                  label="收藏"
                  displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
                  tone="primary"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  onPress={openLibrary}
                />
                <MeDirectEntryTile
                  testID="me_direct_entry_keep"
                  label="本地留存"
                  displayCount={formatEntryCount(hasKeepSource(), keepCount())}
                  tone="secondary"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  onPress={navTo("keep")}
                />
              </View>
              <View class="flex-row gap-[6px]" style={{ height: 38 }}>
                <MeDirectEntryTile
                  testID="me_direct_entry_watch_later"
                  label="收件"
                  displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
                  tone="tertiary"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  onPress={navTo("watchLater")}
                />
                <MeDirectEntryTile
                  testID="me_direct_entry_history"
                  label="历史"
                  displayCount={formatEntryCount(hasHistorySource(), historyCount())}
                  tone="muted"
                  isPhone={() => true}
                  isDark={isDark}
                palette={pal}
                  onPress={() =>
                    props.onOpenLibrarySection
                      ? props.onOpenLibrarySection(3)
                      : openLibrary?.()
                  }
                />
              </View>
            </View>
          ) : (
            <View class="flex-row gap-[8px]" style={{ height: 45 }}>
              <MeDirectEntryTile
                testID="me_direct_entry_bookmarks"
                label="收藏"
                displayCount={formatEntryCount(hasBookmarkSource(), bookmarkCount())}
                tone="primary"
                isPhone={() => false}
                isDark={isDark}
                palette={pal}
                onPress={openLibrary}
              />
              <MeDirectEntryTile
                testID="me_direct_entry_keep"
                label="本地留存"
                displayCount={formatEntryCount(hasKeepSource(), keepCount())}
                tone="secondary"
                isPhone={() => false}
                isDark={isDark}
                palette={pal}
                onPress={navTo("keep")}
              />
              <MeDirectEntryTile
                testID="me_direct_entry_watch_later"
                label="收件"
                displayCount={formatEntryCount(hasWatchLaterSource(), watchLaterCount())}
                tone="tertiary"
                isPhone={() => false}
                isDark={isDark}
                palette={pal}
                onPress={navTo("watchLater")}
              />
              <MeDirectEntryTile
                testID="me_direct_entry_history"
                label="历史"
                displayCount={formatEntryCount(hasHistorySource(), historyCount())}
                tone="muted"
                isPhone={() => false}
                isDark={isDark}
                palette={pal}
                onPress={() =>
                  props.onOpenLibrarySection
                    ? props.onOpenLibrarySection(3)
                    : openLibrary?.()
                }
              />
            </View>
          )}

          {/* Active/Failed Download Strip (`nsh-m3` Badge + wavy LinearProgressIndicator) OR explicit empty/loading/error state */}
          {activeDownloads() > 0 || failedDownloads() > 0 ? (
            <View class="flex-col gap-[4px]">
              {activeDownloads() > 0 ? (
                <View class="flex-row items-center gap-[8px] px-[4px]">
                  <Badge
                    inline
                    count={activeDownloads()}
                    containerColor="primary"
                    contentColor="onPrimary"
                  />
                  <View class="flex-1">
                    <LinearProgressIndicator
                      value={Math.max(0, Math.min(1, progressPct() / 100))}
                      wavy
                      thickness={3}
                      accessibilityLabel="下载进度"
                    />
                  </View>
                </View>
              ) : null}
              <PtiloDownloadActiveStrip
                testIDPrefix="me_active_download_banner"
                tasks={tasks()}
                isDark={isDark}
                palette={pal}
                onOpen={openDownloads}
                onRetry={props.onRetryAllFailedDownloads}
              />
            </View>
          ) : props.downloadQueueError ? (
            <Card
              testID="me_downloads_error_hint"
              variant="outlined"
              radius={12}
              containerColor="surfaceContainerLow"
              accessibilityLabel="下载队列错误提示"
            >
              <View
                class="flex-row items-center justify-between"
                style={{
                  gap: isPhone() ? 10 : 12,
                  paddingHorizontal: isPhone() ? 12 : 10,
                  paddingVertical: isPhone() ? 8 : 6,
                }}
              >
                <Text
                  class="flex-1 font-medium truncate"
                  style={{ fontSize: isPhone() ? 10.5 : 10, lineHeight: 14, minWidth: 0, color: s().error }}
                >
                  {`下载队列读取失败 · ${props.downloadQueueError}`}
                </Text>
                {props.onRetryAllFailedDownloads || props.onRefreshDownloads ? (
                  <View style={{ flexShrink: 0 }}>
                    <Button
                      testID="me_downloads_error_retry_btn"
                      variant="tonal"
                      size="extraSmall"
                      label="重试"
                      accessibilityLabel="重试读取下载队列"
                      onPress={props.onRetryAllFailedDownloads ?? props.onRefreshDownloads}
                    />
                  </View>
                ) : null}
              </View>
            </Card>
          ) : !hasDownloadSource() || tasks().length === 0 ? (
            <Card
              testID="me_downloads_empty_hint"
              variant="outlined"
              radius={12}
              containerColor="surfaceContainerLow"
              accessibilityLabel="下载队列空态提示"
            >
              <View
                class="flex-row items-center justify-between"
                style={{
                  gap: isPhone() ? 10 : 12,
                  paddingHorizontal: isPhone() ? 12 : 10,
                  paddingVertical: isPhone() ? 8 : 6,
                }}
              >
                <Text
                  class="flex-1 font-medium truncate"
                  style={{ fontSize: isPhone() ? 10.5 : 10, lineHeight: 14, minWidth: 0, color: s().onSurfaceVariant }}
                >
                  {isLoading() ? "正在读取下载队列…" : "暂无下载任务"}
                </Text>
                {props.onRefreshDownloads ? (
                  <View style={{ flexShrink: 0 }}>
                    <Button
                      testID="me_downloads_empty_refresh_btn"
                      variant="tonal"
                      size="extraSmall"
                      label="刷新"
                      accessibilityLabel="刷新下载队列"
                      onPress={props.onRefreshDownloads}
                    />
                  </View>
                ) : null}
              </View>
            </Card>
          ) : null}

          {!profile().authenticated && !isLoading() ? (
            <Card
              testID="me_signed_out_empty_card"
              variant="outlined"
              radius={14}
              containerColor="surfaceContainerLow"
              accessibilityLabel="未登录账号引导卡片"
            >
              <View
                class="flex-row items-center justify-between"
                style={{
                  gap: isPhone() ? 10 : 12,
                  paddingHorizontal: isPhone() ? 12 : 14,
                  paddingVertical: isPhone() ? 10 : 10,
                }}
              >
                <View class="flex-1 flex-col" style={{ gap: 2, minWidth: 0 }}>
                  <Text
                    class="font-bold truncate"
                    style={{ fontSize: isPhone() ? 12 : 12.5, lineHeight: 16, color: s().onSurface }}
                  >
                    未登录账号
                  </Text>
                  <Text
                    class="font-medium truncate"
                    style={{ fontSize: isPhone() ? 10 : 10.5, lineHeight: 14, color: s().onSurfaceVariant }}
                  >
                    登录后可同步云端收藏、历史与下载队列
                  </Text>
                </View>
                {props.onOpenAuth ? (
                  <View style={{ flexShrink: 0 }}>
                    <Button
                      testID="me_signed_out_login_btn"
                      variant="filled"
                      size="extraSmall"
                      label="立即登录"
                      accessibilityLabel="前往登录账号"
                      onPress={props.onOpenAuth}
                    />
                  </View>
                ) : null}
              </View>
            </Card>
          ) : null}

          {/* 4. Workbench Board Header (`nsh-m3` Button pills) */}
          <View
            class="flex-row items-center justify-between"
            style={{ height: 24, marginTop: 4 }}
          >
            <View class="flex-row items-center gap-[6px]">
              <View
                class="w-[2.5px] h-[12px] rounded-full"
                style={{ backgroundColor: s().primary }}
              />
              <Text
                class="font-extrabold"
                style={{
                  fontSize: isPhone() ? 12.5 : 13,
                  lineHeight: 16,
                  color: s().onSurface,
                }}
              >
                我的工作台
              </Text>
            </View>
            <View class="flex-row items-center gap-[6px]">
              <Button
                testID="me_board_shuffle_toggle"
                variant={showAllWidgets() ? "tonal" : "outlined"}
                size="extraSmall"
                radius={999}
                label={showAllWidgets() ? "返回看板" : "随机换形"}
                leadingIcon={
                  <Icon
                    source={ME_ICON_SVG.shuffle}
                    size={13}
                    color={showAllWidgets() ? "onSecondaryContainer" : "onSurfaceVariant"}
                  />
                }
                onPress={() => {
                  shapeSeed.update((n) => n + 1);
                  showAllWidgets.update((v) => !v);
                }}
              />
              <Button
                testID="me_board_edit_toggle"
                variant={isEditing() ? "filled" : "tonal"}
                size="extraSmall"
                radius={999}
                label={isEditing() ? "完成布局" : "定制布局"}
                leadingIcon={
                  <Icon
                    source={ME_ICON_SVG.tune}
                    size={13}
                    color={isEditing() ? "onPrimary" : "onSecondaryContainer"}
                  />
                }
                onPress={() => isEditing.update((v) => !v)}
              />
            </View>
          </View>

          {/* Edit-mode helper banner (`nsh-m3` Card + Button) */}
          {isEditing() ? (
            <Card
              testID="me_board_edit_banner"
              variant="filled"
              radius={12}
              containerColor="secondaryContainer"
            >
              <View class="flex-row items-center justify-between gap-[8px] px-[10px] py-[6px]">
                <Text
                  class="flex-1 text-[10px] leading-[13px] font-medium"
                  style={{ color: s().onSecondaryContainer }}
                >
                  {props.store
                    ? "点击切换模块显隐与外观，或使用下方快捷开关调整语言、图床与网络策略。"
                    : "当前未绑定本地配置（只读预览），快捷开关暂不可持久化。"}
                </Text>
                <Button
                  testID="me_board_reset_btn"
                  variant="tonal"
                  size="extraSmall"
                  radius={999}
                  label="恢复默认"
                  onPress={() => {
                    isEditing.set(false);
                    showAllWidgets.set(false);
                  }}
                />
              </View>
            </Card>
          ) : null}

          {/* 5. Responsive ~/.freya Packed Workbench Board (domain widgets retained) */}
          {(() => {
            const boardProps: MeDesktopBoardProps = {
              isDark, pal, s, pLibrary, pDownloads, pStats, pArtists, pAppearance, pFrequent,
              pDock, pCardStyle, pSystem, pQuickReview, bookmarkCount, watchLaterCount,
              historyCount, downloadCount, followingArtistCount, bookmarkPreviews,
              watchLaterPreviews, historyPreviews, featuredBookmark, tasks, completedDownloads,
              activeDownloads, failedDownloads, progressPct, themeMode, sidebarExpanded,
              dockLabelMode, cardAspectMode, imageHostMode, directConnect, quickReviewLayout,
              openLibrary, openDownloads, openStats, openSettings, openQuickReview,
              handleThemeModeChange, handleDockLabelModeChange, handleCardAspectChange,
              handleImageHostChange, props, navTo,
            };
            if (isPhone()) return <MePhoneBoard {...boardProps} />;
            if (!showAllWidgets()) return <MeDesktopCompactBoard {...boardProps} />;
            return <MeExpandedWidgetsBoard {...boardProps} />;
          })()}
          {isEditing() || showAllWidgets() ? (
            <MeControlGroupStrip
              s={s}
              languageLabel={languageLabel}
              directConnect={directConnect}
              themeMode={themeMode}
              hasStore={Boolean(props.store)}
              handleCycleLanguage={handleCycleLanguage}
              handleToggleDirectConnect={handleToggleDirectConnect}
              handleThemeModeChange={handleThemeModeChange}
            />
          ) : null}
        </View>
      </View>
  );
}

export function PtiloMePage(props: PtiloMePageProps) {
  const dark = () => {
    if (props.isDark) return props.isDark();
    if (props.store) return props.store.isDark();
    return true;
  };
  const themeCfg = () => props.store?.resolveThemeSeedConfig?.() ?? null;
  const resolvedPreset = (): VenirePalettePreset => {
    if (props.themePreset) return props.themePreset;
    if (props.palette) return props.palette() === "energy" ? "energy" : "ptiloSage";
    return (themeCfg()?.preset as VenirePalettePreset | undefined) ?? "system";
  };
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
      containerColor="surface"
      appearanceOverride={dark() ? "dark" : "light"}
    >
      <PtiloMePageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
