import { FreyaWidgetBoard } from "../src/FreyaWidgetBoard";
import { DEFAULT_ME_WIDGET_PLACEMENTS } from "../../packages/venire-ui/src/components/widget_board";
/**
 * Extracted desktop/expanded boards & quick-control strip for `PtiloMePage`.
 * Keeps `PtiloMePage.tsx` strictly <= 1,000 lines ([V28-IMPL-NSH9-ME-DECOMPOSE-R43]).
 */

import { Text, View } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  ButtonGroup,
  ButtonGroupItem,
  Chip,
  Divider,
  Icon,
  Switch,
} from "nsh-m3";
import { VenireSuperellipseSurface } from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import { VenireCoverTintedBentoCard } from "../../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { ME_ICON_SVG } from "./ptilo_me_page_parts";
import {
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
  resolveMeFallbackGradients,
  type MeColorScheme,
  type MeThemePalette,
  type MeWidgetPlacement,
  type PtiloDownloadTaskSummary,
} from "../../packages/venire-ui/src/components/me";
import type {
  MeLibraryPreviewItem,
  MeQuickReviewLayout,
} from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
import type {
  MeCardAspectMode,
  MeDockLabelMode,
  MeImageHostMode,
  MeThemeMode,
} from "../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
import type { PtiloMePageProps } from "./PtiloMePage";

export interface MeDesktopBoardProps {
  isDark: () => boolean;
  pal: () => MeThemePalette;
  s: () => MeColorScheme;
  pLibrary: () => MeWidgetPlacement;
  pDownloads: () => MeWidgetPlacement;
  pStats: () => MeWidgetPlacement;
  pArtists: () => MeWidgetPlacement;
  pAppearance: () => MeWidgetPlacement;
  pFrequent: () => MeWidgetPlacement;
  pDock: () => MeWidgetPlacement;
  pCardStyle: () => MeWidgetPlacement;
  pSystem: () => MeWidgetPlacement;
  pQuickReview: () => MeWidgetPlacement;
  bookmarkCount: () => number;
  watchLaterCount: () => number;
  historyCount: () => number;
  downloadCount: () => number;
  followingArtistCount: () => number;
  bookmarkPreviews: () => readonly MeLibraryPreviewItem[] | undefined;
  watchLaterPreviews: () => readonly MeLibraryPreviewItem[] | undefined;
  historyPreviews: () => readonly MeLibraryPreviewItem[] | undefined;
  featuredBookmark: () => NonNullable<PtiloMePageProps["bookmarkItems"]>[number] | undefined;
  tasks: () => readonly PtiloDownloadTaskSummary[];
  completedDownloads: () => number;
  activeDownloads: () => number;
  failedDownloads: () => number;
  progressPct: () => number | undefined;
  sharedSiteBadgeText?: () => string;
  sharedSiteHasFailure?: () => boolean;
  diagBadgeText?: () => string;
  hasDiagIssue?: () => boolean;
  themeMode: () => MeThemeMode;
  sidebarExpanded: () => boolean;
  dockLabelMode: () => MeDockLabelMode;
  cardAspectMode: () => MeCardAspectMode;
  imageHostMode: () => MeImageHostMode;
  directConnect: () => boolean;
  quickReviewLayout: () => MeQuickReviewLayout;
  openLibrary: (() => void | undefined) | undefined;
  openDownloads: (() => void | undefined) | undefined;
  openStats: (() => void | undefined) | undefined;
  openSettings: (() => void | undefined) | undefined;
  openQuickReview: (() => void | undefined) | undefined;
  handleThemeModeChange: (mode: MeThemeMode) => void;
  handleDockLabelModeChange: (mode: MeDockLabelMode) => void;
  handleCardAspectChange: (mode: MeCardAspectMode) => void;
  handleImageHostChange: (mode: MeImageHostMode) => void;
  props: PtiloMePageProps;
  navTo: (tab: any) => (() => void | undefined) | undefined;
}

export function MeDesktopCompactBoard(b: MeDesktopBoardProps) {
  const {
    isDark, pal, pLibrary, pDownloads, pStats, pArtists, pAppearance, pFrequent, pDock,
    bookmarkCount, watchLaterCount, historyCount, downloadCount, followingArtistCount,
    bookmarkPreviews, watchLaterPreviews, historyPreviews, tasks, completedDownloads,
    activeDownloads, failedDownloads, progressPct, themeMode, sidebarExpanded, dockLabelMode,
    openLibrary, openDownloads, openStats, openSettings, handleThemeModeChange,
    handleDockLabelModeChange, props, navTo,
  } = b;
  return (
            <View
              testID="me_desktop_compact_board"
              accessibilityLabel={tr("me.desktop_board_a11y", { mode: tr(isDark() ? "ptilo.dark" : "ptilo.light") })}
              class="flex-row items-start gap-[10px]"
            >
              {/* Left 2-col packed lane: me_library (210dp) + me_downloads (130dp) = 350dp */}
              <View
                accessibilityLabel={tr("me.lane_lib_downloads_a11y")}
                class="flex-col gap-[10px]"
                style={{ flex: 2, minWidth: 0 }}
              >
                <MeLibraryWidget
                  placement={{ ...pLibrary(), customHeightDp: 210 }}
                  isDark={isDark}
                palette={pal}
                  bookmarkCount={bookmarkCount()}
                  watchLaterCount={watchLaterCount()}
                  historyCount={historyCount()}
                  bookmarks={bookmarkPreviews()}
                  watchLater={watchLaterPreviews()}
                  history={historyPreviews()}
                  onOpenLibrary={openLibrary}
                  onOpenLibrarySection={props.onOpenLibrarySection}
                  onOpenDetail={props.onOpenDetail}
                />
                <MeDownloadsWidget
                  placement={{ ...pDownloads(), customHeightDp: 130 }}
                  isDark={isDark}
                palette={pal}
                  tasks={tasks()}
                  completedCount={completedDownloads()}
                  activeCount={activeDownloads()}
                  failedCount={failedDownloads()}
                  progressPct={progressPct()}
                  sharedSiteBadgeText={b.sharedSiteBadgeText?.() || undefined}
                  sharedSiteHasFailure={b.sharedSiteHasFailure?.()}
                  diagBadgeText={b.diagBadgeText?.() || undefined}
                  hasDiagIssue={b.hasDiagIssue?.()}
                  onOpenDownloads={openDownloads}
                  onOpenDirectory={props.onOpenDownloadDirectory}
                  onRefresh={props.onRefreshDownloads}
                  onRetryAllFailed={props.onRetryAllFailedDownloads}
                />
              </View>

              {/* Right 2-col packed lane: stats+artists (118dp) + appearance (108dp) + frequent+dock (112dp) = 350dp */}
              <View class="flex-col gap-[6px]" style={{ flex: 2, minWidth: 0 }}>
                <View accessibilityLabel={tr("me.lane_stats_artists_a11y")} class="flex-row gap-[10px]">
                  <MeStatisticsWidget
                    placement={{ ...pStats(), customHeightDp: 118 }}
                    isDark={isDark}
                palette={pal}
                    bookmarkCount={bookmarkCount()}
                    downloadCount={downloadCount()}
                    onOpenStats={openStats}
                  />
                  <MeFollowingArtistsWidget
                    placement={{ ...pArtists(), customHeightDp: 118 }}
                    isDark={isDark}
                palette={pal}
                    artistCount={followingArtistCount()}
                    onOpenFollowingUsers={
                      props.onOpenFollowingUsers ?? navTo("following")
                    }
                  />
                </View>
                <MeAppearanceWidget
                  placement={{ ...pAppearance(), customHeightDp: 108 }}
                  isDark={isDark}
                palette={pal}
                  themeMode={themeMode()}
                  onChangeThemeMode={handleThemeModeChange}
                  onOpenThemeSettings={openSettings}
                />
                <View accessibilityLabel={tr("me.lane_settings_dock_a11y")} class="flex-row gap-[10px]" style={{ minWidth: 0 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <MeFrequentSettingsWidget
                      placement={{ ...pFrequent(), customHeightDp: 112 }}
                      isDark={isDark}
                palette={pal}
                      rows={props.frequentSettings}
                      onOpenSettings={openSettings}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <MeDockNavWidget
                      placement={{ ...pDock(), customHeightDp: 112 }}
                      isDark={isDark}
                palette={pal}
                      sidebarExpanded={sidebarExpanded()}
                      labelDisplayMode={dockLabelMode()}
                      onChangeLabelDisplayMode={handleDockLabelModeChange}
                      onToggleSidebarExpanded={props.onToggleSidebarExpanded}
                      onOpenNavSettings={openSettings}
                    />
                  </View>
                </View>
              </View>
            </View>
  );
}

export function MeExpandedWidgetsBoard(b: MeDesktopBoardProps) {
  const {
    isDark, pal, s, pDownloads, pFrequent, pDock, pCardStyle, pSystem, pQuickReview,
    featuredBookmark, tasks, completedDownloads, activeDownloads, failedDownloads, progressPct,
    cardAspectMode, imageHostMode, directConnect, quickReviewLayout, sidebarExpanded, dockLabelMode,
    handleCardAspectChange, handleImageHostChange, handleDockLabelModeChange,
    openSettings, openQuickReview, openDownloads, props,
  } = b;
  return (
            /* Expanded settings/control panel exposing all 9 workbench widgets + Batch 2 featured Bento card */
            <View
              testID="me_expanded_widgets_board"
              accessibilityLabel={tr("me.expanded_board_a11y", { mode: tr(isDark() ? "ptilo.dark" : "ptilo.light") })}
              class="flex-col gap-[10px]"
            >
              {featuredBookmark() ? (
                <VenireCoverTintedBentoCard
                  testID="me_featured_bookmark_bento"
                  variant="rankSubCard"
                  coverHeight={76}
                  padding={10}
                  title={featuredBookmark()!.title}
                  subtitle={tr("me.featured_subtitle", { id: featuredBookmark()!.id })}
                  coverSeedColor={featuredBookmark()!.seedColor ?? s().primary}
                  rankBadgeText="1"
                  cover={
                    <View
                      accessibilityLabel={tr("me.featured_cover_a11y", { title: featuredBookmark()!.title })}
                      class="w-full h-full items-center justify-center"
                      style={{
                        backgroundColor: s().surfaceContainerHighest,
                        paddingHorizontal: 8,
                      }}
                    >
                      <Text
                        class="text-[11px] font-semibold truncate"
                        style={{ color: s().onSurface, maxWidth: "100%" }}
                      >
                        {featuredBookmark()!.title}
                      </Text>
                    </View>
                  }
                  onPress={
                    props.onOpenDetail
                      ? () =>
                          props.onOpenDetail?.({
                            id: featuredBookmark()!.id,
                            title: featuredBookmark()!.title,
                            top: resolveMeFallbackGradients(s())[0][0],
                            bottom: resolveMeFallbackGradients(s())[0][1],
                            coverUrl: featuredBookmark()!.previewUrl || undefined,
                          })
                      : undefined
                  }
                />
              ) : (
                <VenireSuperellipseSurface
                  testID="me_featured_bookmark_empty"
                  radius={14}
                  fillColor={isDark() ? s().surfaceContainer : s().surfaceContainerLow}
                  borderColor={s().outlineVariant}
                  borderWidth={1}
                >
                  <View
                    accessibilityLabel={tr("me.featured_empty_a11y")}
                    class="flex-col gap-[2px] px-[12px] py-[10px]"
                  >
                    <Text
                      class="text-[12px] font-semibold"
                      style={{ color: s().onSurface }}
                    >
                      {tr("me.featured_empty_title")}
                    </Text>
                    <Text
                      class="text-[11px]"
                      style={{ color: s().onSurfaceVariant }}
                    >
                      {tr("me.featured_empty_hint")}
                    </Text>
                  </View>
                </VenireSuperellipseSurface>
              )}
              <View
                accessibilityLabel={tr("me.lane_style_net_review_a11y")}
                class="flex-row items-stretch gap-[10px]"
                style={{ minWidth: 0 }}
              >
                <View style={{ flex: 2, minWidth: 0 }}>
                  <MeCardStyleWidget
                    placement={{ ...pCardStyle(), customHeightDp: 100 }}
                    isDark={isDark}
                palette={pal}
                    aspectMode={cardAspectMode()}
                    onChangeAspectMode={handleCardAspectChange}
                    onOpenCardSettings={openSettings}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <MeSystemQuickWidget
                    placement={{ ...pSystem(), customHeightDp: 100 }}
                    isDark={isDark}
                palette={pal}
                    imageHostMode={imageHostMode()}
                    directConnect={directConnect()}
                    onChangeImageHostMode={handleImageHostChange}
                    onOpenNetworkSettings={openSettings}
                  />
                </View>
                <View style={{ flex: 2, minWidth: 0 }}>
                  <MeQuickReviewWidget
                    placement={{ ...pQuickReview(), customHeightDp: 100 }}
                    isDark={isDark}
                palette={pal}
                    layoutMode={quickReviewLayout()}
                    onChangeLayout={(mode) => {
                      if (props.store) {
                        void props.store.setSettingValue("quickReview.layoutMode", mode);
                      }
                    }}
                    onOpenQuickReview={openQuickReview}
                  />
                </View>
              </View>
              <View
                accessibilityLabel={tr("me.lane_queue_settings_dock_a11y")}
                class="flex-row items-stretch gap-[10px]"
                style={{ minWidth: 0 }}
              >
                <View style={{ flex: 2, minWidth: 0 }}>
                  <MeDownloadsWidget
                    placement={{ ...pDownloads(), customHeightDp: 117 }}
                    isDark={isDark}
                palette={pal}
                    tasks={tasks()}
                    completedCount={completedDownloads()}
                    activeCount={activeDownloads()}
                    failedCount={failedDownloads()}
                    progressPct={progressPct()}
                    sharedSiteBadgeText={b.sharedSiteBadgeText?.() || undefined}
                    sharedSiteHasFailure={b.sharedSiteHasFailure?.()}
                    diagBadgeText={b.diagBadgeText?.() || undefined}
                    hasDiagIssue={b.hasDiagIssue?.()}
                    onOpenDownloads={openDownloads}
                    onOpenDirectory={props.onOpenDownloadDirectory}
                    onRefresh={props.onRefreshDownloads}
                    onRetryAllFailed={props.onRetryAllFailedDownloads}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <MeFrequentSettingsWidget
                    placement={{ ...pFrequent(), customHeightDp: 117 }}
                    isDark={isDark}
                palette={pal}
                    rows={props.frequentSettings}
                    onOpenSettings={openSettings}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <MeDockNavWidget
                    placement={{ ...pDock(), customHeightDp: 117 }}
                    isDark={isDark}
                palette={pal}
                    sidebarExpanded={sidebarExpanded()}
                    labelDisplayMode={dockLabelMode()}
                    onChangeLabelDisplayMode={handleDockLabelModeChange}
                    onToggleSidebarExpanded={props.onToggleSidebarExpanded}
                    onOpenNavSettings={openSettings}
                  />
                </View>
              </View>
            </View>
  );
}

export interface MeControlGroupStripProps {
  s: () => MeColorScheme;
  languageLabel: () => string;
  directConnect: () => boolean;
  themeMode: () => MeThemeMode;
  hasStore: boolean;
  handleCycleLanguage: () => void;
  handleToggleDirectConnect: () => void;
  handleThemeModeChange: (mode: MeThemeMode) => void;
}

export function MeControlGroupStrip(c: MeControlGroupStripProps) {
  const {
    s, languageLabel, directConnect, themeMode, hasStore,
    handleCycleLanguage, handleToggleDirectConnect, handleThemeModeChange,
  } = c;
  const props = { store: hasStore ? true : undefined };
  return (
            <VenireSuperellipseSurface
              testID="me_control_group_strip"
              radius={14}
              fillColor={s().surfaceContainerLow}
              borderColor={s().outlineVariant}
              borderWidth={1}
            >
              <View
                accessibilityLabel={tr("me.control_strip_a11y")}
                class="flex-col gap-[6px] px-[10px] py-[8px]"
              >
                <View class="flex-row items-center justify-between flex-wrap gap-[10px]" style={{ minWidth: 0 }}>
                  <View
                    accessibilityLabel={tr("me.control_lang_net_a11y")}
                    accessibilityState={{ disabled: !props.store }}
                    class="flex-row items-center flex-wrap gap-[8px]"
                    style={{ minWidth: 0 }}
                  >
                    <Chip
                      testID="me_quick_locale_btn"
                      variant="assist"
                      disabled={!props.store}
                      label={tr("me.control_lang_label", { label: languageLabel() })}
                      leadingIcon={
                        <Icon
                          source={ME_ICON_SVG.language}
                          size={14}
                          color="primary"
                        />
                      }
                      onPress={handleCycleLanguage}
                    />
                    <Switch
                      testID="me_quick_network_btn"
                      checked={directConnect()}
                      disabled={!props.store}
                      icons
                      label={tr("me.control_direct_connect")}
                      onChange={() => handleToggleDirectConnect()}
                    />
                  </View>
                  <Divider orientation="vertical" inset="middleInset" />
                  <ButtonGroup
                    testID="me_quick_theme_btn"
                    variant="connected"
                    size="extraSmall"
                  >
                    <ButtonGroupItem
                      label={tr("common.follow_system")}
                      selected={themeMode() === "system"}
                      disabled={!props.store}
                      onPress={() => handleThemeModeChange("system")}
                    />
                    <ButtonGroupItem
                      label={tr("ptilo.light")}
                      selected={themeMode() === "light"}
                      disabled={!props.store}
                      onPress={() => handleThemeModeChange("light")}
                    />
                    <ButtonGroupItem
                      label={tr("ptilo.dark")}
                      selected={themeMode() === "dark"}
                      disabled={!props.store}
                      onPress={() => handleThemeModeChange("dark")}
                    />
                  </ButtonGroup>
                </View>
                {!props.store ? (
                  <Text
                    testID="me_control_group_unbound_hint"
                    accessibilityLabel={tr("me.control_unbound_hint")}
                    class="text-[11px]"
                    style={{ color: s().onSurfaceVariant }}
                  >
                    {tr("me.control_unbound_hint")}
                  </Text>
                ) : null}
              </View>
            </VenireSuperellipseSurface>
  );
}

export function MePhoneBoard(b: MeDesktopBoardProps) {
  const {
    isDark, pal, pLibrary, pDownloads, pStats, pArtists, pAppearance, pFrequent, pDock,
    bookmarkCount, watchLaterCount, historyCount, downloadCount, followingArtistCount,
    bookmarkPreviews, watchLaterPreviews, historyPreviews, tasks, completedDownloads,
    activeDownloads, failedDownloads, progressPct, themeMode, sidebarExpanded, dockLabelMode,
    openLibrary, openDownloads, openStats, openSettings, handleThemeModeChange,
    handleDockLabelModeChange, props, navTo,
  } = b;
  return (
            <View
              testID="me_phone_board"
              accessibilityLabel={tr("me.phone_board_a11y", { mode: tr(isDark() ? "ptilo.dark" : "ptilo.light") })}
              class="flex-col gap-[8px]"
            >
              <MeLibraryWidget
                placement={{ ...pLibrary(), customHeightDp: 196 }}
                isDark={isDark}
                palette={pal}
                bookmarkCount={bookmarkCount()}
                watchLaterCount={watchLaterCount()}
                historyCount={historyCount()}
                bookmarks={bookmarkPreviews()}
                watchLater={watchLaterPreviews()}
                history={historyPreviews()}
                isPhone
                onOpenLibrary={openLibrary}
                onOpenLibrarySection={props.onOpenLibrarySection}
                onOpenDetail={props.onOpenDetail}
              />
              <View accessibilityLabel={tr("me.lane_stats_artists_a11y")} class="flex-row gap-[8px]">
                <MeStatisticsWidget
                  placement={{ ...pStats(), customHeightDp: 124 }}
                  isDark={isDark}
                palette={pal}
                  bookmarkCount={bookmarkCount()}
                  downloadCount={downloadCount()}
                  onOpenStats={openStats}
                />
                <MeFollowingArtistsWidget
                  placement={{ ...pArtists(), customHeightDp: 124 }}
                  isDark={isDark}
                palette={pal}
                  artistCount={followingArtistCount()}
                  onOpenFollowingUsers={
                    props.onOpenFollowingUsers ?? navTo("following")
                  }
                />
              </View>
              <MeAppearanceWidget
                placement={{ ...pAppearance(), customHeightDp: 108 }}
                isDark={isDark}
                palette={pal}
                themeMode={themeMode()}
                onChangeThemeMode={handleThemeModeChange}
                onOpenThemeSettings={openSettings}
              />
              <MeDownloadsWidget
                placement={{ ...pDownloads(), customHeightDp: 120 }}
                isDark={isDark}
                palette={pal}
                tasks={tasks()}
                completedCount={completedDownloads()}
                activeCount={activeDownloads()}
                failedCount={failedDownloads()}
                progressPct={progressPct()}
                sharedSiteBadgeText={b.sharedSiteBadgeText?.() || undefined}
                sharedSiteHasFailure={b.sharedSiteHasFailure?.()}
                diagBadgeText={b.diagBadgeText?.() || undefined}
                hasDiagIssue={b.hasDiagIssue?.()}
                onOpenDownloads={openDownloads}
                onOpenDirectory={props.onOpenDownloadDirectory}
                onRefresh={props.onRefreshDownloads}
                onRetryAllFailed={props.onRetryAllFailedDownloads}
              />
              <View accessibilityLabel={tr("me.lane_settings_dock_a11y")} class="flex-row gap-[8px]">
                <View style={{ flex: 1 }}>
                  <MeFrequentSettingsWidget
                    placement={{ ...pFrequent(), customHeightDp: 124 }}
                    isDark={isDark}
                palette={pal}
                    rows={props.frequentSettings}
                    onOpenSettings={openSettings}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <MeDockNavWidget
                    placement={{ ...pDock(), customHeightDp: 124 }}
                    isDark={isDark}
                palette={pal}
                    sidebarExpanded={sidebarExpanded()}
                    labelDisplayMode={dockLabelMode()}
                    onChangeLabelDisplayMode={handleDockLabelModeChange}
                    onToggleSidebarExpanded={props.onToggleSidebarExpanded}
                    onOpenNavSettings={openSettings}
                  />
                </View>
              </View>
            </View>
  );
}

export function MeLiveBoard(b: MeDesktopBoardProps & { editing: () => boolean; toggle: () => void }) {
  const {
    isDark, pal, bookmarkCount, watchLaterCount, historyCount, downloadCount, followingArtistCount,
    bookmarkPreviews, watchLaterPreviews, historyPreviews, tasks, completedDownloads,
    activeDownloads, failedDownloads, progressPct, themeMode, sidebarExpanded, dockLabelMode,
    openLibrary, openDownloads, openStats, openSettings, handleThemeModeChange,
    handleDockLabelModeChange, props, navTo, cardAspectMode, handleCardAspectChange,
    imageHostMode, directConnect, handleImageHostChange, quickReviewLayout, openQuickReview,
  } = b;
  return <FreyaWidgetBoard boardKey="me" title={tr("me.workbench_title")} defaults={DEFAULT_ME_WIDGET_PLACEMENTS}
    editing={b.editing} toggleEditing={b.toggle} alwaysShowHeader={true} cellHeight={128}
    selfShelled={id => id.startsWith("me_")}
    render={scope => {
      const placement: MeWidgetPlacement = {
        id: scope.id, ...scope.effectiveSpan, visible: true, customHeightDp: scope.heightDp,
        shapeToken: scope.shapeToken ?? "random", surfaceStyle: scope.surfaceStyle,
        chromeMode: scope.chromeMode === "minimal" ? "ambient" : scope.chromeMode,
      };
      switch (scope.id) {
        case "me_library": return <MeLibraryWidget
            placement={placement}
            isDark={isDark}
          palette={pal}
            bookmarkCount={bookmarkCount()}
            watchLaterCount={watchLaterCount()}
            historyCount={historyCount()}
            bookmarks={bookmarkPreviews()}
            watchLater={watchLaterPreviews()}
            history={historyPreviews()}
            onOpenLibrary={openLibrary}
            onOpenLibrarySection={props.onOpenLibrarySection}
            onOpenDetail={props.onOpenDetail}
          />;
        case "me_downloads": return <MeDownloadsWidget
            placement={placement}
            isDark={isDark}
          palette={pal}
            tasks={tasks()}
            completedCount={completedDownloads()}
            activeCount={activeDownloads()}
            failedCount={failedDownloads()}
            progressPct={progressPct()}
            sharedSiteBadgeText={b.sharedSiteBadgeText?.() || undefined}
            sharedSiteHasFailure={b.sharedSiteHasFailure?.()}
            diagBadgeText={b.diagBadgeText?.() || undefined}
            hasDiagIssue={b.hasDiagIssue?.()}
            onOpenDownloads={openDownloads}
            onOpenDirectory={props.onOpenDownloadDirectory}
            onRefresh={props.onRefreshDownloads}
            onRetryAllFailed={props.onRetryAllFailedDownloads}
          />;
        case "me_statistics": return <MeStatisticsWidget
              placement={placement}
              isDark={isDark}
          palette={pal}
              bookmarkCount={bookmarkCount()}
              downloadCount={downloadCount()}
              onOpenStats={openStats}
            />;
        case "me_following_artists": return <MeFollowingArtistsWidget
              placement={placement}
              isDark={isDark}
          palette={pal}
              artistCount={followingArtistCount()}
              onOpenFollowingUsers={
                props.onOpenFollowingUsers ?? navTo("following")
              }
            />;
        case "me_appearance": return <MeAppearanceWidget
            placement={placement}
            isDark={isDark}
          palette={pal}
            themeMode={themeMode()}
            onChangeThemeMode={handleThemeModeChange}
            onOpenThemeSettings={openSettings}
          />;
        case "settings:frequent": return <MeFrequentSettingsWidget
                placement={placement}
                isDark={isDark}
          palette={pal}
                rows={props.frequentSettings}
                onOpenSettings={openSettings}
              />;
        case "me_dock_nav": return <MeDockNavWidget
                placement={placement}
                isDark={isDark}
          palette={pal}
                sidebarExpanded={sidebarExpanded()}
                labelDisplayMode={dockLabelMode()}
                onChangeLabelDisplayMode={handleDockLabelModeChange}
                onToggleSidebarExpanded={props.onToggleSidebarExpanded}
                onOpenNavSettings={openSettings}
              />;
        case "me_card_style": return <MeCardStyleWidget
              placement={placement}
              isDark={isDark}
          palette={pal}
              aspectMode={cardAspectMode()}
              onChangeAspectMode={handleCardAspectChange}
              onOpenCardSettings={openSettings}
            />;
        case "me_system_quick": return <MeSystemQuickWidget
              placement={placement}
              isDark={isDark}
          palette={pal}
              imageHostMode={imageHostMode()}
              directConnect={directConnect()}
              onChangeImageHostMode={handleImageHostChange}
              onOpenNetworkSettings={openSettings}
            />;
        case "me_quick_review": return <MeQuickReviewWidget
              placement={placement}
              isDark={isDark}
          palette={pal}
              layoutMode={quickReviewLayout()}
              onChangeLayout={(mode) => {
                if (props.store) {
                  void props.store.setSettingValue("quickReview.layoutMode", mode);
                }
              }}
              onOpenQuickReview={openQuickReview}
            />;
        default: return null;
      }
    }} />;
}
