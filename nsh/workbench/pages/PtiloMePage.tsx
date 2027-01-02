import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SiteChrome, SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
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
 * [V28-M3-ME-R1]: Generic Material 3 base controls migrated to `nsh-m3@0.3.3`.
 * [V28-FIX-ME-BENTO-R2]: Honest empty/loading/disconnected states and Batch 2
 * expressive primitives (`VenireSuperellipseSurface`, `VenireCoverTintedBentoCard`).
 * [V29-R71-HEL-SPLIT-ME-1030]: Public types moved to `ptilo_me_page_types.ts` and
 * standalone UI sections moved to `ptilo_me_page_sections.tsx` (preserving all exports).
 */

import { cleanup, signal, View } from "nsh";
import {
  VenireFeatureFaultRegistry,
  VenirePerformanceMonitor,
  VenirePerformanceSeverity,
  type VenirePerformanceSnapshot,
} from "../src/flutter_parity/venire_diagnostics_core";
import {
  SharedDownloadSiteRegistry,
  SharedDownloadTransferCoordinator,
} from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import {
  FREYA_ME_PLACEMENTS,
  resolveMeSafeAreaTop,
  type MeThemePalette,
} from "../../packages/venire-ui/src/components/me";
import { Tree_showPtiloPersonalProfileDialog } from "../../packages/venire-ui/src/components/me/ptilo_me_profile_dialogs";
import {
  MeControlGroupStrip,
  MeDesktopCompactBoard,
  MeExpandedWidgetsBoard,
  MePhoneBoard,
  MeLiveBoard,
  type MeDesktopBoardProps,
} from "./ptilo_me_page_board";
import {
  computeProgressPct,
  EMPTY_DOWNLOAD_TASKS,
  findPlacement,
  meSchemeFromResolvedColors,
  profileFromAccount,
  toPreviewItems,
} from "./ptilo_me_page_parts";
import {
  MeDirectEntriesSection,
  MeDownloadStatusAndAuthBanners,
  MeHeroSection,
  MePageTitleRow,
  MeWorkbenchBoardHeader,
} from "./ptilo_me_page_sections";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import { PtiloDownloadStoragePanel } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import { projectVenireDownloadQueue } from "../../packages/venire-ui/src/components/me/download_queue_adapter";
import type { MeQuickReviewLayout } from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
import type {
  MeCardAspectMode,
  MeDockLabelMode,
  MeImageHostMode,
  MeThemeMode,
} from "../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
import {
  normalizeLocaleTag,
  readFreyaLanguagePreference,
  tr,
  writeFreyaLanguagePreference,
} from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { PtiloMeNavTabId, PtiloMePageProps } from "./ptilo_me_page_types";

export type {
  PtiloMeAccountSummaryLike,
  PtiloMeArtworkLike,
  PtiloMeNavTabId,
  PtiloMePageProps,
  PtiloMeSharedStoreLike,
} from "./ptilo_me_page_types";

/** Singleflight coordinator for "我的" page shared download refresh calls. */
const meDownloadCoordinator = new SharedDownloadTransferCoordinator();

function PtiloMePageInner(props: PtiloMePageProps) {
  const material = SystemMaterial();
  const theme = useVenireExpressiveTheme();
  const isEditing = signal(Boolean(props.initialEditing));
  const showAllWidgets = signal(Boolean(props.initialShowAllWidgets));
  const profileDialogOpen = signal(false);
  const shapeSeed = signal(0);
  const sharedRegistryTick = signal(0);
  const perfSnap = signal<VenirePerformanceSnapshot>(
    VenirePerformanceMonitor.instance.snapshot.value,
  );

  cleanup(
    SharedDownloadSiteRegistry.instance.onChanged(() => {
      sharedRegistryTick.update((n) => n + 1);
    }),
  );
  cleanup(
    VenirePerformanceMonitor.instance.snapshot.addListener((next) => {
      perfSnap.set(next);
    }),
  );

  const isDark = () => theme().isDark;
  const isPhone = () => (props.isPhone ? props.isPhone() : false);
  const isLoading = () => Boolean(props.isLoading);
  const contentPadTop = () =>
    isPhone() ? resolveMeSafeAreaTop(props.safeAreaTop, 22, 6) : 12;
  const contentPadBottom = () =>
    isPhone() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 12;
  const pal = (): MeThemePalette =>
    theme().isEnergy ? "energy" : theme().isYoin ? "yoin" : "ptilo_sage";
  const s = () => meSchemeFromResolvedColors(theme().colors, theme().isDark);

  const profile = () =>
    props.profile ??
    profileFromAccount(props.activeAccount, isLoading(), {
      authenticated: props.authAuthenticated,
      backendReady: props.backendReady,
      sessionExpired: props.authSessionExpired,
    });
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

  const sharedSiteTasks = () => {
    sharedRegistryTick();
    return SharedDownloadSiteRegistry.instance.allTasks;
  };
  const sharedActiveCount = () =>
    sharedSiteTasks().filter(
      (t) => t.status === "downloading" || t.status === "queued" || t.status === "paused",
    ).length;
  const sharedCompletedCount = () =>
    sharedSiteTasks().filter((t) => t.status === "completed").length;
  const sharedFailedCount = () =>
    sharedSiteTasks().filter((t) => t.status === "failed").length;
  const sharedProviderCount = () => {
    sharedRegistryTick();
    return SharedDownloadSiteRegistry.instance.providers.length;
  };
  const quarantinedFaultCount = () => {
    perfSnap();
    return VenireFeatureFaultRegistry.shared.snapshot().filter((f) => f.quarantined).length;
  };
  const diagScore = () => Math.max(0, Math.min(100, Math.round(perfSnap().healthScore)));
  const diagWarningCount = () => perfSnap().warningOrCriticalCount;
  const hasDiagIssue = () =>
    perfSnap().overallSeverity === VenirePerformanceSeverity.warning ||
    perfSnap().overallSeverity === VenirePerformanceSeverity.critical ||
    quarantinedFaultCount() > 0;
  const diagBadgeText = () => {
    if (quarantinedFaultCount() > 0) {
      return `隔离 ${quarantinedFaultCount()} · 评分 ${diagScore()}`;
    }
    if (diagWarningCount() > 0) {
      return `预警 ${diagWarningCount()} · 评分 ${diagScore()}`;
    }
    return `运行健康 ${diagScore()}`;
  };
  const sharedSiteBadgeText = () => {
    const providers = sharedProviderCount();
    const total = sharedSiteTasks().length;
    if (providers === 0 && total === 0) return "";
    const parts: string[] = [];
    if (providers > 0) parts.push(`共享站点 ${providers}`);
    if (sharedActiveCount() > 0) parts.push(`进行 ${sharedActiveCount()}`);
    if (sharedFailedCount() > 0) parts.push(`失败 ${sharedFailedCount()}`);
    if (sharedCompletedCount() > 0) parts.push(`完成 ${sharedCompletedCount()}`);
    if (parts.length === 1 && total === 0) parts.push("待命");
    return parts.join(" · ");
  };

  const hasDownloadSource = () =>
    props.downloadTasks !== undefined ||
    (props.downloadQueueView !== undefined && props.downloadQueueView !== null) ||
    props.downloadCount !== undefined ||
    props.completedDownloadCount !== undefined ||
    sharedSiteTasks().length > 0;

  const bookmarkCount = () => props.bookmarkCount ?? props.bookmarkItems?.length ?? 0;
  const keepCount = () => props.keepCount ?? 0;
  const watchLaterCount = () => props.watchLaterCount ?? props.watchLaterItems?.length ?? 0;
  const historyCount = () => props.historyCount ?? props.historyItems?.length ?? 0;
  const downloadCount = () =>
    (props.downloadCount ?? props.completedDownloadCount ?? projectedQueue()?.completedCount ?? 0) +
    sharedCompletedCount();
  const followingArtistCount = () => props.followingArtistCount ?? 0;

  const formatEntryCount = (hasSource: boolean, value: number): string => {
    if (isLoading() && !hasSource) return "…";
    if (!hasSource) return "—";
    return String(value);
  };

  const tasks = () => props.downloadTasks ?? projectedQueue()?.tasks ?? EMPTY_DOWNLOAD_TASKS;
  const activeDownloads = () =>
    (props.activeDownloadCount ??
      projectedQueue()?.activeCount ??
      tasks().filter(
        (t) =>
          t.status === "downloading" ||
          t.status === "running" ||
          t.status === "queued" ||
          t.status === "paused",
      ).length) + sharedActiveCount();

  const completedDownloads = () =>
    (props.completedDownloadCount ??
      projectedQueue()?.completedCount ??
      tasks().filter((t) => t.status === "completed").length) + sharedCompletedCount();

  const failedDownloads = () =>
    (props.failedDownloadCount ??
      projectedQueue()?.failedCount ??
      tasks().filter((t) => t.status === "failed").length) + sharedFailedCount();

  const progressPct = () => {
    if (props.downloadProgressPct !== undefined) {
      return computeProgressPct(props.downloadProgressPct, tasks());
    }
    const basePct = projectedQueue()?.progressPct ?? computeProgressPct(undefined, tasks());
    const shared = sharedSiteTasks();
    if (shared.length === 0) return basePct;
    const sharedAvg = Math.round(
      (shared.reduce((acc, t) => acc + Math.max(0, Math.min(1, t.progress)), 0) / shared.length) *
        100,
    );
    return tasks().length === 0 ? sharedAvg : Math.round((basePct + sharedAvg) / 2);
  };

  const handleRefreshDownloads = props.onRefreshDownloads
    ? () => {
        void meDownloadCoordinator.resolveOnce("me:refresh-downloads", async () => {
          props.onRefreshDownloads?.();
          return "ok";
        });
      }
    : undefined;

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
  const openProfile = props.onOpenProfile ?? (() => profileDialogOpen.set(true));
  const openSettings =
    props.onOpenSettings ?? (props.onNavigateTab ? () => props.onNavigateTab?.("settings") : undefined);
  const openLibrary = props.onNavigateTab ? () => props.onNavigateTab?.("library") : undefined;
  const openFollowing = props.onNavigateTab ? () => props.onNavigateTab?.("following") : undefined;
  const openDownloads = props.onNavigateTab ? () => props.onNavigateTab?.("downloads") : undefined;
  const openStats = props.onNavigateTab ? () => props.onNavigateTab?.("stats") : undefined;
  const openQuickReview = props.onNavigateTab
    ? () => props.onNavigateTab?.("quickReview")
    : undefined;

  const bookmarkPreviews = () => toPreviewItems(props.bookmarkItems, s());
  const watchLaterPreviews = () => toPreviewItems(props.watchLaterItems, s());
  const historyPreviews = () => toPreviewItems(props.historyItems, s());
  const featuredBookmark = () => props.bookmarkItems?.[0];

  const chrome = SiteChrome();
  const title = () => (
    <MePageTitleRow
      isPhone={isPhone}
      isLoading={isLoading}
      s={s}
      zoneConfig={() => props.store?.resolveTopBarConfigForPage?.("me")}
      topBarBubble={props.topBarBubble}
      activeDownloads={activeDownloads}
      downloadCount={downloadCount}
      completedDownloads={completedDownloads}
      failedDownloads={failedDownloads}
      showBackButton={props.showBackButton}
      onBack={props.onBack}
      openDownloads={openDownloads}
      openSettings={openSettings}
      openTopBarCustomizer={props.onOpenTopBarCustomizer}
    />
  );
  const body = () => (
      <View
        class="w-full flex-col"
        style={{
          width: "100%",
          minWidth: 0,
          maxWidth: isPhone() ? undefined : 1160,
          paddingHorizontal: isPhone() ? 12 : 20,
          paddingTop: chrome ? 10 : contentPadTop(),
          paddingBottom: contentPadBottom(),
          gap: isPhone() ? 10 : 12,
        }}
      >
        {!chrome ? <SiteTitle>{title()}</SiteTitle> : null}
        <MeHeroSection
          isPhone={isPhone}
          isDark={isDark}
          pal={pal}
          profile={profile}
          props={props}
          openProfile={openProfile}
          openSettings={openSettings}
          openLibrary={openLibrary}
          navTo={navTo}
        />

        <MeDirectEntriesSection
          isPhone={isPhone}
          isDark={isDark}
          pal={pal}
          hasBookmarkSource={hasBookmarkSource}
          hasKeepSource={hasKeepSource}
          hasWatchLaterSource={hasWatchLaterSource}
          hasHistorySource={hasHistorySource}
          bookmarkCount={bookmarkCount}
          keepCount={keepCount}
          watchLaterCount={watchLaterCount}
          historyCount={historyCount}
          formatEntryCount={formatEntryCount}
          openLibrary={openLibrary}
          onOpenLibrarySection={props.onOpenLibrarySection}
          navTo={navTo}
        />

        {props.downloadQueueError ? (
          <MeDownloadStatusAndAuthBanners
            isPhone={isPhone}
            isDark={isDark}
            isLoading={isLoading}
            pal={pal}
            s={s}
            profile={profile}
            tasks={tasks}
            hasDownloadSource={hasDownloadSource}
            activeDownloads={activeDownloads}
            failedDownloads={failedDownloads}
            progressPct={progressPct}
            downloadQueueError={props.downloadQueueError}
            openDownloads={openDownloads}
            onRefreshDownloads={handleRefreshDownloads}
            onRetryAllFailedDownloads={props.onRetryAllFailedDownloads}
            onOpenAuth={props.onOpenAuth}
          />
        ) : null}

        {props.downloadStoragePanelProps ? (
          <View testID="me_download_storage_panel_slot">
            <PtiloDownloadStoragePanel
              {...props.downloadStoragePanelProps}
              isNarrow={props.downloadStoragePanelProps.isNarrow ?? isPhone()}
            />
          </View>
        ) : null}

        {props.store ? null : <MeWorkbenchBoardHeader
          isPhone={isPhone}
          s={s}
          showAllWidgets={showAllWidgets}
          isEditing={isEditing}
          hasStore={Boolean(props.store)}
          onToggleShuffle={() => {
            shapeSeed.update((n) => n + 1);
            showAllWidgets.update((v) => !v);
          }}
          onToggleEdit={() => isEditing.update((v) => !v)}
          onResetBoard={() => {
            isEditing.set(false);
            showAllWidgets.set(false);
          }}
        />}

        {(() => {
          const boardProps: MeDesktopBoardProps = {
            isDark, pal, s, pLibrary, pDownloads, pStats, pArtists, pAppearance, pFrequent,
            pDock, pCardStyle, pSystem, pQuickReview, bookmarkCount, watchLaterCount,
            historyCount, downloadCount, followingArtistCount, bookmarkPreviews,
            watchLaterPreviews, historyPreviews, featuredBookmark, tasks, completedDownloads,
            activeDownloads, failedDownloads, progressPct, sharedSiteBadgeText,
            sharedSiteHasFailure: () => sharedFailedCount() > 0,
            diagBadgeText, hasDiagIssue, themeMode, sidebarExpanded,
            dockLabelMode, cardAspectMode, imageHostMode, directConnect, quickReviewLayout,
            openLibrary, openDownloads, openStats, openSettings, openQuickReview,
            handleThemeModeChange, handleDockLabelModeChange, handleCardAspectChange,
            handleImageHostChange, props, navTo,
          };
          if (props.store) return <MeLiveBoard {...boardProps} editing={isEditing} toggle={() => isEditing.update(v => !v)} />;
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
  );
  const profileSubtitle = () => {
    const p = profile();
    if (p.handle) return `@${p.handle}${p.userId ? ` · UID ${p.userId}` : ""}`;
    if (p.userId) return `UID ${p.userId}`;
    return p.authenticated ? "Pixiv 个人主页" : "登录后可同步收藏与历史";
  };

  return (
    <View
      testID="ptilo_me_page"
      accessibilityLabel={`我的页面 ${isDark() ? "深色" : "浅色"} bottomInset:${contentPadBottom()}`}
      class={chrome ? "flex-1 flex-col relative" : "flex-1 flex-col items-center relative"}
      style={{ flex: 1, width: "100%", height: "100%", backgroundColor: material.content(s().surface) }}
    >
      {chrome ? (
        <>
          <SiteTitle><View class="w-full" style={{ width: "100%", paddingHorizontal: isPhone() ? 12 : 20, paddingTop: 10 }}>{title()}</View></SiteTitle>
          <SiteScroll class="flex-1 w-full" contentStyle={{ alignItems: isPhone() ? "stretch" : "center" }}>{body()}</SiteScroll>
        </>
      ) : body()}
      {profileDialogOpen() ? (
        <View
          testID="me_personal_profile_overlay"
          class="absolute inset-0 items-center justify-center"
          style={{ padding: 16, backgroundColor: "rgba(0,0,0,0.48)" }}
        >
          <View
            class="absolute inset-0"
            onPress={() => profileDialogOpen.set(false)}
          />
          <Tree_showPtiloPersonalProfileDialog
            open={profileDialogOpen}
            displayName={() => profile().displayName}
            subtitle={profileSubtitle}
            bookmarksCount={bookmarkCount}
            historyCount={historyCount}
            followingCount={followingArtistCount}
            onOpenLibrary={openLibrary}
            onOpenFollowing={openFollowing}
            onClose={() => profileDialogOpen.set(false)}
          />
        </View>
      ) : null}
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
      containerColor={null}
      appearanceOverride={dark() ? "dark" : "light"}
    >
      <PtiloMePageInner {...props} />
    </VenireExpressiveThemeProvider>
  );
}
