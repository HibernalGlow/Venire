// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace.dart
// + flutter/packages/venire_design_system/lib/src/ui/venire_creator_profile_workspace.dart
// + flutter/packages/venire_workspace_bubbles/lib/src/workspace_context_bottom_bar.dart

import { Scroll, Text, View, signal, type ImageAsset, type JSX } from "nsh";
import { Button, Icon } from "nsh-m3";
import { PICTURE_IN_PICTURE } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { VenireSuperellipseConnectedGroup, VenireSuperellipseConnectedItem } from "../expressive/VenireSuperellipseButtons";
import { useVenireExpressiveTheme } from "../expressive";
import {
  Tree_PtiloCollectionActiveFilterChips_build,
  type PtiloActiveFilterChipItem,
} from "../search_workspace/ptilo_collection_filter_bar";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";
import {
  PtiloArtistHeroBanner,
  Tree__PtiloArtistImageViewerDialogState_build,
  type ArtistHeroMetric,
} from "./ptilo_artist_hero_banner";
import {
  PtiloArtistMangaSeriesSection,
  type ArtistMangaSeriesGroup,
} from "./ptilo_artist_manga_series_section";
import {
  PtiloArtistExpressiveNovelTile,
  PtiloArtistNovelSeriesSection,
  type ArtistNovelItem,
  type ArtistNovelSeriesGroup,
} from "./ptilo_artist_novel_series_section";
import {
  PtiloArtistTagFilterBar,
  PtiloRelatedArtistsSheet,
  type PtiloArtistTagFacet,
  type RelatedArtistSummary,
} from "./ptilo_artist_related_sheet";
import {
  PtiloArtistSelectionBar,
  type PtiloArtistSelectionBarProps,
} from "./ptilo_artist_selection_bar";
import {
  PtiloArtistWorkspaceHeader,
  type ArtistLayoutMode,
  type ArtistWorkspaceTabOption,
} from "./ptilo_artist_workspace_header";
import {
  PtiloArtistWorkspaceProfile,
  type PtiloArtistProfileData,
} from "./ptilo_artist_workspace_profile";

export type ArtistWorkspaceTabId =
  | "all"
  | "illustrations"
  | "manga"
  | "novels"
  | "bookmarks"
  | "info"
  | "tags"
  | "links"
  | "announcements";

const TAB_LABELS: Record<ArtistWorkspaceTabId, string> = {
  all: "全部",
  illustrations: "插画",
  manga: "漫画",
  novels: "小说",
  bookmarks: "收藏",
  info: "资料",
  tags: "标签",
  links: "链接",
  announcements: "公告",
};

const DEFAULT_ARTIST_TABS = ["all", "illustrations", "manga", "novels", "bookmarks", "info"] as const;
export function artistWorkspaceTabs(tabs: readonly ArtistWorkspaceTabId[] = DEFAULT_ARTIST_TABS) {
  return tabs.map(id => ({ id, label: TAB_LABELS[id] }));
}

export interface PtiloArtistWorkspaceStatusProps {
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
}

export function PtiloArtistWorkspaceStatus(
  props: PtiloArtistWorkspaceStatusProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View style={{ padding: 28, alignItems: "center", gap: 10 }}>
      {props.loading ? (
        <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
          正在加载画师内容…
        </Text>
      ) : (
        <View style={{ alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
            {props.failed ? "加载画师内容失败" : "暂无作品"}
          </Text>
          {props.failed && props.onRetry ? (
            <View
              accessibilityLabel="重试加载画师内容"
              onPress={() => props.onRetry?.()}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: c().onSecondaryContainer,
                }}
              >
                重试
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

export interface PtiloArtistWorkspaceDockProps {
  readonly loading?: boolean;
  readonly hosted?: boolean;
  readonly showFloatingAction?: boolean;
  readonly onBack?: () => void;
  readonly onRefresh?: () => void;
  readonly onToggleFloating?: () => void;
  readonly onCollapseBubble?: () => void;
  readonly stageHostsWindowActions?: boolean;
  readonly onClose?: () => void;
}

// The floating stage owns its window controls. Fullscreen desktop hides that
// title bar, so the artist dock must provide the window commands there.
export function PtiloArtistWorkspaceDock(props: PtiloArtistWorkspaceDockProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const items = () => {
    const list: {
      id: string;
      icon: "back" | "refresh" | "chevronDown" | "float" | "close";
      label: string;
      disabled?: boolean;
      onPress: () => void;
    }[] = [];
    if (!props.stageHostsWindowActions && props.onCollapseBubble) list.push({
      id: "minimize", icon: "chevronDown", label: tr("artist.collapse"), onPress: props.onCollapseBubble,
    });
    if (!props.stageHostsWindowActions && props.showFloatingAction && props.onToggleFloating) list.push({
      id: "float", icon: "float", label: tr("bubble.float"), onPress: props.onToggleFloating,
    });
    if (props.onBack) list.push({
      id: "back", icon: "back", label: tr("bubble.back"), onPress: props.onBack,
    });
    if (!props.hosted && props.onRefresh) list.push({
      id: "refresh", icon: "refresh", label: tr("common.refresh"), disabled: props.loading, onPress: props.onRefresh,
    });
    if (!props.stageHostsWindowActions && props.onClose) list.push({
      id: "close", icon: "close", label: tr("common.close"), onPress: props.onClose,
    });
    return list;
  };
  return (
    <View testID="ptilo_artist_workspace_dock" style={{
      paddingHorizontal: 6, paddingVertical: 5, borderRadius: 999, borderCurve: "continuous",
      borderWidth: 1, borderColor: detailHexAlpha(c().outlineVariant, 0.55),
      backgroundColor: detailHexAlpha(c().surfaceContainerLow, 0.94),
    }}>
      <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
        {items().map((item, index, all) => (
          <VenireSuperellipseConnectedItem
            testID={"ptilo_artist_workspace_" + item.id}
            index={index} count={all.length} size={38} outerRadius={19}
            style={{ width: 40, paddingHorizontal: 0, pointerEvents: "box-only" }}
            accessibilityLabel={item.label} disabled={item.disabled}
            onPress={item.onPress}
            fillColor={item.id === "close" ? detailHexAlpha(c().error, 0.18) : c().surfaceContainerHigh}
            leadingIcon={item.icon === "float" ? <Icon source={PICTURE_IN_PICTURE} size={18} color="onSurface" />
              : <DetailGlyph name={item.icon} size={18} color={() => item.id === "close" ? c().error : c().onSurface} />}
          />
        ))}
      </VenireSuperellipseConnectedGroup>
    </View>
  );
}

export interface PtiloArtistWorkspaceProps {
  readonly reactionSlot?: () => import("nsh").JSX.Element;
  readonly mergeHeaderRows?: boolean;
  readonly tabDisplayMode?: "expanded" | "compact" | "selectedOnly";
  readonly onCustomizeHeader?: () => void;
  readonly filterFailed?: boolean;
  readonly headerActionsSlot?: () => import("nsh").JSX.Element;
  readonly artistName?: string;
  readonly artistId?: string;
  readonly profile?: PtiloArtistProfileData | null;
  readonly avatar?: string | ImageAsset;
  readonly backgroundImage?: string | ImageAsset;
  readonly isFollowing?: boolean;
  readonly isMuted?: boolean;
  readonly activeTab?: ArtistWorkspaceTabId;
  readonly tabs?: readonly ArtistWorkspaceTabId[];
  readonly layoutMode?: ArtistLayoutMode;
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly selecting?: boolean;
  readonly selectedCount?: number;
  readonly totalCount?: number;
  readonly filterOpen?: boolean;
  readonly activeFilterChips?: readonly PtiloActiveFilterChipItem[];
  readonly activeFilterCount?: number;
  readonly scopedSearchActive?: boolean;
  readonly activeTag?: string | null;
  readonly tagFacets?: readonly PtiloArtistTagFacet[];
  readonly filteredCount?: number;
  readonly unfilteredCount?: number;
  readonly mangaSeries?: readonly ArtistMangaSeriesGroup[];
  readonly novelSeries?: readonly ArtistNovelSeriesGroup[];
  readonly novels?: readonly ArtistNovelItem[];
  readonly hasMoreWorks?: boolean;
  readonly loadingMoreWorks?: boolean;
  readonly relatedSheetOpen?: boolean;
  readonly relatedArtists?: readonly RelatedArtistSummary[];
  readonly relatedLoading?: boolean;
  readonly relatedPreviewCount?: number;
  readonly filterSheetSlot?: () => JSX.Element | null;
  readonly hosted?: boolean;
  readonly hostedContent?: unknown;
  readonly children?: unknown;
  readonly onSelectTab?: (tab: ArtistWorkspaceTabId) => void;
  readonly onToggleFollow?: () => void;
  readonly onToggleMute?: (nextMuted: boolean) => void;
  readonly onCycleLayout?: () => void;
  readonly onToggleFilter?: () => void;
  readonly onSelectTag?: (tag: string | null) => void;
  readonly onRemoveFilterChip?: (dimKey: string) => void;
  readonly onClearFilter?: () => void;
  readonly onQuickReview?: () => void;
  readonly onToggleSelect?: () => void;
  readonly onScopedSearch?: () => void;
  readonly onOpenExternal?: () => void;
  readonly onOpenRelated?: () => void;
  readonly onCloseRelated?: () => void;
  readonly onRefreshRelated?: () => void;
  readonly onOpenRelatedArtist?: (artistId: string, name: string) => void;
  readonly onToggleRelatedFollow?: (artistId: string, name: string) => void;
  readonly onOpenMangaSeries?: (
    group: ArtistMangaSeriesGroup,
    index: number,
  ) => void;
  readonly onOpenNovelSeries?: (
    group: ArtistNovelSeriesGroup,
    index: number,
  ) => void;
  readonly onOpenNovelSeriesByTitle?: (
    title: string,
    seriesId?: number | null,
  ) => void;
  readonly onOpenNovel?: (novel: ArtistNovelItem) => void;
  readonly onMergeNovelDownload?: () => void;
  readonly onLoadMoreWorks?: () => void;
  readonly onRetry?: () => void;
  readonly onRefresh?: () => void;
  readonly onBack?: () => void;
  readonly onClose?: () => void;
  readonly onToggleFloating?: () => void;
  readonly onCollapseBubble?: () => void;
  readonly stageHostsWindowActions?: boolean;
  readonly onSelectAll?: () => void;
  readonly onBatchBookmark?: () => void;
  readonly onBatchKeep?: () => void;
  readonly onBatchDownload?: () => void;
  readonly onExitSelection?: () => void;
}

export function PtiloArtistWorkspace(props: PtiloArtistWorkspaceProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const viewportWidth = signal(1280);
  const viewerImage = signal<{
    title: string;
    image?: string | ImageAsset;
  } | null>(null);

  const wideHeader = () => viewportWidth() >= 920;
  const wideHero = () => viewportWidth() >= 720;

  const availableTabs = (): readonly ArtistWorkspaceTabId[] =>
    props.tabs ?? DEFAULT_ARTIST_TABS;
  const currentTab = () => props.activeTab ?? availableTabs()[0];

  const tabOptions = (): ArtistWorkspaceTabOption[] => {
    const p = props.profile;
    return artistWorkspaceTabs(availableTabs()).map(({id, label}) => {
      let count: number | undefined;
      if (p) {
        if (id === "illustrations") count = p.totalIllusts;
        else if (id === "manga") count = p.totalManga;
        else if (id === "novels") count = p.totalNovels;
        else if (id === "bookmarks") count = p.totalIllustBookmarksPublic;
      }
      return { id, label, count };
    });
  };

  const displayName = () =>
    props.profile?.name?.trim() || props.artistName?.trim() || "未知画师";

  const subtitle = () => {
    const p = props.profile;
    const parts: string[] = [];
    if (typeof p?.account === "string" && p.account.trim()) {
      parts.push(`@${p.account.trim()}`);
    }
    const uid =
      p?.id != null
        ? String(p.id)
        : props.artistId != null
          ? String(props.artistId).replace(/^artist:/, "")
          : "";
    if (uid) parts.push(`UID ${uid}`);
    if (typeof p?.region === "string" && p.region.trim()) {
      parts.push(p.region.trim());
    }
    return parts.join(" · ");
  };

  const heroMetrics = (): ArtistHeroMetric[] => {
    const p = props.profile;
    if (!p) return [];
    const list: ArtistHeroMetric[] = [];
    if ((p.totalIllusts ?? 0) > 0) {
      list.push({
        label: "插画",
        count: p.totalIllusts ?? 0,
        highlighted: true,
      });
    }
    if ((p.totalManga ?? 0) > 0) {
      list.push({ label: "漫画", count: p.totalManga ?? 0 });
    }
    if ((p.totalNovels ?? 0) > 0) {
      list.push({ label: "小说", count: p.totalNovels ?? 0 });
    }
    if ((p.totalFollowUsers ?? 0) > 0) {
      list.push({ label: "关注", count: p.totalFollowUsers ?? 0 });
    }
    if ((p.totalIllustBookmarksPublic ?? 0) > 0) {
      list.push({ label: "收藏", count: p.totalIllustBookmarksPublic ?? 0 });
    }
    return list;
  };

  const hasFilterActive = () =>
    Boolean(props.activeTag && props.activeTag.trim().length > 0);
  const effectiveFilterCount = () =>
    props.activeFilterCount ??
    props.activeFilterChips?.length ??
    (hasFilterActive() ? 1 : 0);
  const hasAnyFilter = () => effectiveFilterCount() > 0;

  const showMangaSeries = () =>
    (currentTab() === "all" || currentTab() === "manga") &&
    (props.mangaSeries?.length ?? 0) > 0;

  const showNovels = () =>
    (currentTab() === "all" || currentTab() === "novels") &&
    ((props.novelSeries?.length ?? 0) > 0 || (props.novels?.length ?? 0) > 0);

  const hasBodyContent = () =>
    currentTab() === "info" ||
    Boolean(props.children) ||
    showMangaSeries() ||
    showNovels();

  if (props.hosted && props.hostedContent) {
    return (
      <View
        style={{
          flex: 1,
          minWidth: 0,
          position: "relative",
          backgroundColor: c().surface,
        }}
      >
        <View style={{ flex: 1 }}>{props.hostedContent as any}</View>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 18,
            alignItems: "center",
          }}
        >
          <PtiloArtistWorkspaceDock
            loading={false}
            hosted={true}
            showFloatingAction={Boolean(props.onToggleFloating)}
            onBack={props.onBack}
            onCollapseBubble={props.onCollapseBubble}
            stageHostsWindowActions={props.stageHostsWindowActions}
            onToggleFloating={props.onToggleFloating}
            onClose={props.onClose}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      testID="ptilo_artist_workspace"
      onLayout={(e) => {
        if (e.bounds.size.width > 0) viewportWidth.set(e.bounds.size.width);
      }}
      style={{
        flex: 1,
        minWidth: 0,
        position: "relative",
        flexDirection: "column",
        backgroundColor: c().surface,
      }}
    >
      {/* Top Adaptive Header Bar */}
      <PtiloArtistWorkspaceHeader
        artistName={displayName()}
        avatar={props.avatar}
        tabs={tabOptions()}
        activeTabId={currentTab()}
        wide={wideHeader()}
        mergeHeaderRows={props.mergeHeaderRows}
        tabDisplayMode={props.tabDisplayMode}
        onCustomize={props.onCustomizeHeader}
        isFollowing={props.isFollowing}
        layoutMode={props.layoutMode}
        filterActive={hasAnyFilter() || Boolean(props.filterOpen)}
        filterActiveCount={effectiveFilterCount()}
        scopedSearchActive={props.scopedSearchActive}
        selecting={props.selecting}
        hasWorks={Boolean(props.children)}
        showScopedSearch={Boolean(props.onScopedSearch)}
        actionsSlot={props.headerActionsSlot}
        onSelectTab={(id) => props.onSelectTab?.(id as ArtistWorkspaceTabId)}
        onToggleFollow={props.onToggleFollow}
        onCycleLayout={props.onCycleLayout}
        onToggleFilter={props.onToggleFilter}
        onQuickReview={props.onQuickReview}
        onToggleSelect={props.onToggleSelect}
        onScopedSearch={props.onScopedSearch}
        onOpenRelated={props.onOpenRelated}
        onOpenExternal={props.onOpenExternal}
      />

      {/* Thin top progress hairline when refreshing existing content */}
      {props.loading && hasBodyContent() ? (
        <View
          style={{
            height: 2,
            width: "100%",
            backgroundColor: c().primaryContainer,
          }}
        >
          <View
            style={{
              height: 2,
              width: "45%",
              backgroundColor: c().primary,
            }}
          />
        </View>
      ) : null}

      {/* Main Scrollable Content */}
      <Scroll class="flex-1">
        <View style={{ flexDirection: "column", paddingBottom: 96 }}>
          {/* Hero Banner */}
          <PtiloArtistHeroBanner
            artistName={displayName()}
            artistSubtitle={subtitle()}
            bio={props.profile?.comment}
            avatar={props.avatar}
            backgroundImage={props.backgroundImage}
            isPro={props.profile?.isPremium}
            isFollowing={props.isFollowing}
            metrics={heroMetrics()}
            wide={wideHero()}
            reactionSlot={props.reactionSlot}
            onToggleFollow={props.onToggleFollow}
            onPressBio={() => props.onSelectTab?.("info")}
            onPressAvatar={
              props.avatar
                ? () =>
                    viewerImage.set({
                      title: `${displayName()} · 头像`,
                      image: props.avatar,
                    })
                : undefined
            }
            onPressBackground={
              props.backgroundImage
                ? () =>
                    viewerImage.set({
                      title: `${displayName()} · 背景图`,
                      image: props.backgroundImage,
                    })
                : undefined
            }
          />

          {props.filterFailed ? <Text class="px-[12px] pb-[8px]" style={{ color: c().error }}>
            {tr("artist.filterFailed")}
          </Text> : null}
          {/* Active Collection Filter Chips (or legacy tag strip fallback) */}
          {(props.activeFilterChips?.length ?? 0) > 0 ? (
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <Tree_PtiloCollectionActiveFilterChips_build
                scopeKey={`artist:${props.artistId ?? ""}`}
                chips={props.activeFilterChips!}
                filteredCount={props.filteredCount}
                totalCount={props.unfilteredCount}
                onRemoveChip={(dimKey) => props.onRemoveFilterChip?.(dimKey)}
                onReset={props.onClearFilter}
              />
            </View>
          ) : props.activeFilterChips === undefined &&
            (props.filterOpen || hasFilterActive()) ? (
            <View style={{ flexDirection: "column", gap: 4, paddingBottom: 6 }}>
              {hasFilterActive() &&
              props.filteredCount !== undefined &&
              props.unfilteredCount !== undefined ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: 14,
                  }}
                >
                  <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                    {`已筛选 ${props.filteredCount} / ${props.unfilteredCount}（#${props.activeTag}）`}
                  </Text>
                  <View onPress={() => props.onClearFilter?.()}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: c().primary,
                      }}
                    >
                      清除筛选
                    </Text>
                  </View>
                </View>
              ) : null}
              <PtiloArtistTagFilterBar
                facets={props.tagFacets}
                activeTag={props.activeTag}
                onSelectTag={props.onSelectTag}
              />
            </View>
          ) : null}

          {/* Multi-select Bar */}
          {props.selecting ? (
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <PtiloArtistSelectionBar
                selectedCount={props.selectedCount}
                totalCount={props.totalCount}
                onSelectAll={props.onSelectAll}
                onBatchBookmark={props.onBatchBookmark}
                onBatchKeep={props.onBatchKeep}
                onBatchDownload={props.onBatchDownload}
                onExitSelection={props.onExitSelection}
              />
            </View>
          ) : null}

          {/* Tab Body */}
          {currentTab() === "info" ? (
            <PtiloArtistWorkspaceProfile
              profile={props.profile}
              artistId={props.artistId}
              displayName={displayName()}
              showHeaderCard={false}
              isMuted={props.isMuted}
              onToggleMute={props.onToggleMute}
            />
          ) : !hasBodyContent() ? (
            !props.loading && !props.failed && hasAnyFilter() ? (
              <View
                style={{
                  padding: 28,
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
                  没有符合当前筛选条件的作品
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {props.onToggleFilter ? (
                    <Button
                      variant="tonal"
                      size="small"
                      label="调整筛选"
                      onPress={props.onToggleFilter}
                    />
                  ) : null}
                  {props.onClearFilter ? (
                    <Button
                      variant="text"
                      size="small"
                      label="清除筛选"
                      onPress={props.onClearFilter}
                    />
                  ) : null}
                </View>
              </View>
            ) : (
              <PtiloArtistWorkspaceStatus
                loading={props.loading}
                failed={props.failed}
                onRetry={props.onRetry ?? props.onRefresh}
              />
            )
          ) : (
            <View style={{ flexDirection: "column", gap: 4 }}>
              {/* Manga Series Shelf */}
              {showMangaSeries() ? (
                <PtiloArtistMangaSeriesSection
                  groups={props.mangaSeries}
                  onOpenSeries={props.onOpenMangaSeries}
                />
              ) : null}

              {/* Works Grid Slot */}
              {props.children ? (
                <View style={{ paddingHorizontal: 12 }}>
                  {props.children as any}
                </View>
              ) : null}

              {/* Load More Works Tonal Button */}
              {props.hasMoreWorks && props.onLoadMoreWorks ? (
                <View
                  style={{
                    paddingHorizontal: 12,
                    paddingTop: 14,
                    paddingBottom: 8,
                    alignItems: "center",
                  }}
                >
                  <Button
                    variant="tonal"
                    size="small"
                    disabled={Boolean(props.loadingMoreWorks)}
                    label={
                      props.loadingMoreWorks ? "正在加载更多…" : "加载更多作品"
                    }
                    onPress={props.onLoadMoreWorks}
                  />
                </View>
              ) : null}

              {/* Novel Series Shelf & Novel List */}
              {showNovels() ? (
                <View style={{ flexDirection: "column", gap: 8 }}>
                  {(props.novelSeries?.length ?? 0) > 0 ? (
                    <PtiloArtistNovelSeriesSection
                      groups={props.novelSeries}
                      onOpenSeries={props.onOpenNovelSeries}
                      onMergeDownload={props.onMergeNovelDownload}
                    />
                  ) : null}

                  {(props.novels?.length ?? 0) > 0 ? (
                    <View
                      style={{
                        flexDirection: "column",
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingTop: 4,
                      }}
                    >
                      {currentTab() === "all" ? (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "800",
                              color: c().onSurface,
                            }}
                          >
                            小说
                          </Text>
                          <View
                            style={{
                              paddingHorizontal: 9,
                              paddingVertical: 3,
                              borderRadius: 999,
                              backgroundColor: c().secondaryContainer,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: "700",
                                color: c().onSecondaryContainer,
                              }}
                            >
                              {`${props.novels?.length ?? 0} 篇`}
                            </Text>
                          </View>
                        </View>
                      ) : null}
                      {(props.novels ?? []).map((novel) => (
                        <PtiloArtistExpressiveNovelTile
                          novel={novel}
                          onOpenNovel={props.onOpenNovel}
                          onOpenSeries={props.onOpenNovelSeriesByTitle}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          )}
        </View>
      </Scroll>

      {/* Centered Floating Context Bottom Dock */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 18,
          height: 50,
          pointerEvents: "box-none",
          zIndex: 2,
          alignItems: "center",
        }}
      >
        <PtiloArtistWorkspaceDock
          loading={props.loading}
          hosted={false}
          showFloatingAction={Boolean(props.onToggleFloating)}
          onBack={props.onBack}
          onRefresh={props.onRefresh}
          onCollapseBubble={props.onCollapseBubble}
          stageHostsWindowActions={props.stageHostsWindowActions}
          onToggleFloating={props.onToggleFloating}
          onClose={props.onClose}
        />
      </View>

      {/* Related Artists Modal Overlay */}
      {props.relatedSheetOpen ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 4,
            backgroundColor: detailHexAlpha(c().scrim, 0.54),
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <View
            accessibilityLabel="关闭相关画师遮罩"
            onPress={() => props.onCloseRelated?.()}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <View style={{ width: "100%", maxWidth: 780 }}>
            <PtiloRelatedArtistsSheet
              artistName={displayName()}
              items={props.relatedArtists}
              loading={props.relatedLoading}
              previewCount={props.relatedPreviewCount}
              onRefresh={props.onRefreshRelated}
              onClose={props.onCloseRelated}
              onOpenArtist={props.onOpenRelatedArtist}
              onToggleFollow={props.onToggleRelatedFollow}
            />
          </View>
        </View>
      ) : null}

      {/* Unified Collection Filter Sheet Slot */}
      {props.filterSheetSlot?.() ?? null}

      {/* Fullscreen Avatar / Background Image Viewer */}
      {viewerImage() ? (
        <Tree__PtiloArtistImageViewerDialogState_build
          visible={true}
          title={viewerImage()!.title}
          image={viewerImage()!.image}
          onClose={() => viewerImage.set(null)}
        />
      ) : null}
    </View>
  );
}

export function Tree__PtiloArtistWorkspaceState__hostCreatorPage(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} hosted={true} />;
}

export function Tree__PtiloArtistWorkspaceState__buildXUserPage(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} hosted={true} />;
}

export function Tree__PtiloArtistWorkspaceState_build(
  props: PtiloArtistWorkspaceProps,
) {
  return <PtiloArtistWorkspace {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__status(
  props: PtiloArtistWorkspaceStatusProps,
) {
  return <PtiloArtistWorkspaceStatus {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__dock(
  props: PtiloArtistWorkspaceDockProps,
) {
  return <PtiloArtistWorkspaceDock {...props} />;
}

export function Tree__PtiloArtistWorkspaceState__selectionBar(
  props: PtiloArtistSelectionBarProps,
) {
  return <PtiloArtistSelectionBar {...props} />;
}
