/**
 * Extracted sub-views, sheet hosts, fetch/filter/layout helpers for `PtiloFollowingPage`.
 */

import { Text, View } from "nsh";
import { BottomSheet, Button, Dialog, Divider, IconButton } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { dispatchRpc, fetchFeed, type LivePtiloArtwork } from "../src/ptiloBackend";
import {
  QUICK_BAR_MODE_META,
  RESTRICT_LABELS,
  artistKeyOf,
  type FollowingPalette,
  type PtiloFollowingArtistSummary,
  type PtiloFollowingDataStatus,
  type PtiloFollowingMediaLens,
  type PtiloFollowingQuickBarMode,
  type PtiloFollowingRestrict,
  type PtiloFollowingSortOrder,
} from "./ptilo_following_page_shared";
import { FollowingFilterSheetContent } from "./ptilo_following_page_sections";

export interface FollowingArtistGroupEntry {
  readonly id: string;
  readonly name: string;
  readonly works: LivePtiloArtwork[];
}

export async function executeFollowingFeedFetch(
  nextRestrict: PtiloFollowingRestrict,
  fallbackCovers: readonly string[],
): Promise<{ items: LivePtiloArtwork[]; source: "live" | "walkthrough" }> {
  if (nextRestrict !== "all") {
    const raw = await dispatchRpc<{ items?: Array<Record<string, unknown>> }>(
      "feed.following",
      { restrict: nextRestrict, limit: 24 },
    );
    const list = Array.isArray(raw?.items) ? raw.items : [];
    if (list.length > 0) {
      const res = await fetchFeed(
        "following",
        fallbackCovers,
        undefined,
        async () => ({ items: list }) as never,
      );
      return {
        items: res.items,
        source: res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live",
      };
    }
    return { items: [], source: "live" };
  }
  const res = await fetchFeed("following", fallbackCovers);
  return {
    items: res.items,
    source: res.sourceMethod === "feed.walkthrough" ? "walkthrough" : "live",
  };
}

export function filterAndSortFollowingItems(params: {
  readonly items: readonly LivePtiloArtwork[];
  readonly selectedArtistId: string | null;
  readonly bookmarkedSet: ReadonlySet<string>;
  readonly hideBookmarked: boolean;
  readonly hideAi: boolean;
  readonly sortOrder: PtiloFollowingSortOrder;
}): LivePtiloArtwork[] {
  const list = params.items.filter((a) => {
    if (params.selectedArtistId && artistKeyOf(a) !== params.selectedArtistId) return false;
    if (params.hideBookmarked && params.bookmarkedSet.has(a.id)) return false;
    if (params.hideAi && a.isAi) return false;
    return true;
  });
  if (params.sortOrder === "popular") {
    return [...list].sort((a, b) => b.bookmarkCount - a.bookmarkCount);
  }
  return [...list].sort((a, b) => (b.createDate || "").localeCompare(a.createDate || ""));
}

export function resolveFollowingDataStatus(params: {
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly filteredCount: number;
  readonly hasControlledItems: boolean;
  readonly dataSource?: PtiloFollowingDataStatus;
  readonly fetchedSource: "live" | "walkthrough" | null;
}): PtiloFollowingDataStatus {
  if (params.isLoading) return "loading";
  if (params.errorMessage) return "error";
  if (params.filteredCount === 0) return "empty";
  if (params.hasControlledItems) return params.dataSource ?? "preset";
  return params.fetchedSource ?? "live";
}

export function groupFollowingByArtist(
  items: readonly LivePtiloArtwork[],
): FollowingArtistGroupEntry[] {
  const map = new Map<string, FollowingArtistGroupEntry>();
  for (const art of items) {
    const id = artistKeyOf(art);
    const existing = map.get(id);
    if (existing) existing.works.push(art);
    else map.set(id, { id, name: art.artistName || tr("following.unknown_artist"), works: [art] });
  }
  return Array.from(map.values());
}

export function buildFollowingFilterSummary(params: {
  readonly restrict: PtiloFollowingRestrict;
  readonly selectedArtistId: string | null;
  readonly activeArtists: readonly PtiloFollowingArtistSummary[];
  readonly groupByArtist: boolean;
  readonly hideBookmarked: boolean;
  readonly hideAi: boolean;
}): string {
  const parts: string[] = [RESTRICT_LABELS[params.restrict]];
  if (params.selectedArtistId) {
    const hit = params.activeArtists.find((a) => a.id === params.selectedArtistId);
    if (hit) parts.push(hit.name);
  }
  if (params.groupByArtist) parts.push(tr("following.summary_group"));
  if (params.hideBookmarked) parts.push(tr("following.summary_unbookmarked"));
  if (params.hideAi) parts.push(tr("following.summary_no_ai"));
  return parts.join(" · ");
}

export function computeFollowingLayoutMetrics(width: number, isCompact: boolean) {
  const hPad = isCompact ? 12 : 24;
  const gap = isCompact ? 8 : 12;
  const w = width - hPad * 2;
  const colCount = isCompact ? 2 : w >= 960 ? 4 : w >= 640 ? 3 : 2;
  const usable = Math.max(240, width - hPad * 2 - gap * (colCount - 1));
  const cardWidth = Math.floor(usable / colCount);
  const cardHeight = Math.round(cardWidth * (isCompact ? 1.38 : 1.34));
  return { hPad, gap, colCount, cardWidth, cardHeight };
}

export function FollowingQuickBarSheetContent(props: {
  readonly pal: () => FollowingPalette;
  readonly quickBarMode: () => PtiloFollowingQuickBarMode;
  readonly quickBarSaveError: () => string | null;
  readonly onSelectQuickBarMode: (mode: PtiloFollowingQuickBarMode) => void;
  readonly onClose: () => void;
}) {
  const { pal } = props;
  return (
    <View class="gap-[10px]">
      <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
        <Text
          class="text-[15px] font-extrabold"
          style={{ color: pal().onSurface, minWidth: 0, flexShrink: 1 }}
        >
          {tr("following.quick_bar_customize_a11y")}
        </Text>
        <View style={{ flexShrink: 0 }}>
          <IconButton
            accessibilityLabel={tr("following.quick_bar_close_a11y")}
            variant="tonal"
            size={28}
            onPress={props.onClose}
          >
            <VenireGlyph name="close" size={14} color={() => pal().onSurface} />
          </IconButton>
        </View>
      </View>
      <Divider />
      {props.quickBarSaveError() ? (
        <Text
          testID="following-quickbar-save-error"
          class="text-[11px] font-semibold"
          style={{ color: pal().error }}
        >
          {tr("following.quick_bar_save_retry_hint", {
            error: props.quickBarSaveError(),
          })}
        </Text>
      ) : null}
      {QUICK_BAR_MODE_META.map((mode) => {
        const sel = props.quickBarMode() === mode.id;
        return (
          <View
            role="button"
            accessibilityLabel={tr("following.quick_bar_mode_a11y", {
              label: mode.label,
              description: mode.description,
            })}
            accessibilityState={{ selected: sel }}
            onPress={() => {
              props.onSelectQuickBarMode(mode.id);
              props.onClose();
            }}
            class="rounded-[14px] px-[12px] py-[10px] gap-[2px]"
            style={{
              backgroundColor: sel ? pal().primaryContainer : pal().surfaceHigh,
            }}
          >
            <Text
              class="text-[13px] font-bold"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurface }}
            >
              {mode.label}
            </Text>
            <Text
              class="text-[11px]"
              style={{ color: sel ? pal().onPrimaryContainer : pal().onSurfaceVariant }}
            >
              {mode.description}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function FollowingLoadMoreButton(props: {
  readonly isLoading: () => boolean;
  readonly mediaLens: () => PtiloFollowingMediaLens;
  readonly onLoadMore?: () => void;
}) {
  const loading = () => props.isLoading();
  const lens = () => props.mediaLens();
  const label = () =>
    loading()
      ? tr("common.loading")
      : lens() === "novel"
        ? tr("following.load_more_novel")
        : lens() === "illust"
          ? tr("following.load_more_illust")
          : tr("following.load_more_feed");
  const a11yLabel = () =>
    loading()
      ? tr("following.loading_more_a11y")
      : lens() === "novel"
        ? tr("following.load_more_novel")
        : lens() === "illust"
          ? tr("following.load_more_illust")
          : tr("following.load_more_feed");

  return (
    <View
      class="items-center pt-[8px]"
      accessibilityState={{ busy: loading(), disabled: loading() || !props.onLoadMore }}
    >
      <Button
        testID="following-load-more-btn"
        variant="tonal"
        size="small"
        loading={loading()}
        accessibilityLabel={a11yLabel()}
        label={label()}
        onPress={props.onLoadMore}
      />
    </View>
  );
}

export function FollowingFilterSheetHost(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
  readonly open: () => boolean;
  readonly hasActiveFilters: () => boolean;
  readonly restrict: () => PtiloFollowingRestrict;
  readonly groupByArtist: () => boolean;
  readonly hideBookmarked: () => boolean;
  readonly hideAi: () => boolean;
  readonly quickBarMode: () => PtiloFollowingQuickBarMode;
  readonly onDismiss: () => void;
  readonly onResetAllFilters: () => void;
  readonly onSelectRestrict: (next: PtiloFollowingRestrict) => void;
  readonly onSetGroupByArtist: (v: boolean) => void;
  readonly onSetHideBookmarked: (v: boolean) => void;
  readonly onSetHideAi: (v: boolean) => void;
  readonly onSelectQuickBarMode: (mode: PtiloFollowingQuickBarMode) => void;
}) {
  const renderContent = () => (
    <FollowingFilterSheetContent
      pal={props.pal}
      hasActiveFilters={props.hasActiveFilters}
      restrict={props.restrict}
      groupByArtist={props.groupByArtist}
      hideBookmarked={props.hideBookmarked}
      hideAi={props.hideAi}
      quickBarMode={props.quickBarMode}
      onResetAllFilters={props.onResetAllFilters}
      onClose={props.onDismiss}
      onSelectRestrict={props.onSelectRestrict}
      onSetGroupByArtist={props.onSetGroupByArtist}
      onSetHideBookmarked={props.onSetHideBookmarked}
      onSetHideAi={props.onSetHideAi}
      onSelectQuickBarMode={props.onSelectQuickBarMode}
    />
  );

  return props.isCompact() ? (
    <BottomSheet
      testID="following-filter-sheet"
      open={props.open()}
      modal={true}
      showHandle={true}
      accessibilityLabel={tr("following.filter_panel_title")}
      onDismiss={props.onDismiss}
    >
      <View class="p-[16px] pb-[24px]">{renderContent()}</View>
    </BottomSheet>
  ) : (
    <Dialog
      testID="following-filter-sheet"
      variant="basic"
      open={props.open()}
      accessibilityLabel={tr("following.filter_panel_title")}
      closeOnBackdrop={true}
      onDismiss={props.onDismiss}
    >
      {renderContent()}
    </Dialog>
  );
}

export function FollowingQuickBarSheetHost(props: {
  readonly pal: () => FollowingPalette;
  readonly isCompact: () => boolean;
  readonly open: () => boolean;
  readonly quickBarMode: () => PtiloFollowingQuickBarMode;
  readonly quickBarSaveError: () => string | null;
  readonly onSelectQuickBarMode: (mode: PtiloFollowingQuickBarMode) => void;
  readonly onDismiss: () => void;
}) {
  const renderContent = () => (
    <FollowingQuickBarSheetContent
      pal={props.pal}
      quickBarMode={props.quickBarMode}
      quickBarSaveError={props.quickBarSaveError}
      onSelectQuickBarMode={props.onSelectQuickBarMode}
      onClose={props.onDismiss}
    />
  );

  return props.isCompact() ? (
    <BottomSheet
      open={props.open()}
      modal={true}
      showHandle={true}
      accessibilityLabel={tr("following.quick_bar_customize_a11y")}
      onDismiss={props.onDismiss}
    >
      <View class="p-[16px] pb-[24px]">{renderContent()}</View>
    </BottomSheet>
  ) : (
    <Dialog
      variant="basic"
      open={props.open()}
      accessibilityLabel={tr("following.quick_bar_customize_a11y")}
      closeOnBackdrop={true}
      onDismiss={props.onDismiss}
    >
      {renderContent()}
    </Dialog>
  );
}
