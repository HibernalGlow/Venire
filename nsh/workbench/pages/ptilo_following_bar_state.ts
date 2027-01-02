/**
 * TypeScript contract mirror for the pure Rust Crux `following_bar` domain slice
 * (`core/venire_state_core/src/domain/following_bar.rs`).
 *
 * Keeps `PtiloFollowingPage.tsx` free of scattered parallel filter signals while
 * maintaining identical revision-monotonic, no-op deduplicated transition semantics.
 */

import type {
  PtiloFollowingMediaLens,
  PtiloFollowingQuickBarMode,
  PtiloFollowingRestrict,
  PtiloFollowingSortOrder,
} from "./ptilo_following_page_shared";

export interface FollowingBarSnapshot {
  readonly revision: number;
  readonly mediaLens: PtiloFollowingMediaLens;
  readonly restrict: PtiloFollowingRestrict;
  readonly sortOrder: PtiloFollowingSortOrder;
  readonly selectedArtistId: string | null;
  readonly groupByArtist: boolean;
  readonly hideBookmarked: boolean;
  readonly hideAi: boolean;
  readonly quickBarMode: PtiloFollowingQuickBarMode;
  readonly filterSheetOpen: boolean;
  readonly quickBarSheetOpen: boolean;
  readonly showRecommended: boolean;
  readonly isReordering: boolean;
  readonly hasActiveFilters: boolean;
  readonly activeFilterCount: number;
  readonly showGroupToggle: boolean;
  readonly showQuickTogglesDesktop: boolean;
  readonly showRestrictTabs: boolean;
}

export type FollowingBarEvent =
  | {
      readonly kind: "select_media_lens";
      readonly lens: PtiloFollowingMediaLens;
      readonly availableArtistIds?: readonly string[];
    }
  | { readonly kind: "select_restrict"; readonly restrict: PtiloFollowingRestrict }
  | { readonly kind: "toggle_sort_order" }
  | { readonly kind: "select_artist"; readonly artistId: string | null }
  | { readonly kind: "toggle_group_by_artist" }
  | { readonly kind: "set_group_by_artist"; readonly value: boolean }
  | { readonly kind: "toggle_hide_bookmarked" }
  | { readonly kind: "set_hide_bookmarked"; readonly value: boolean }
  | { readonly kind: "toggle_hide_ai" }
  | { readonly kind: "set_hide_ai"; readonly value: boolean }
  | { readonly kind: "select_quick_bar_mode"; readonly mode: PtiloFollowingQuickBarMode }
  | { readonly kind: "set_filter_sheet_open"; readonly open: boolean }
  | { readonly kind: "toggle_filter_sheet" }
  | { readonly kind: "set_quick_bar_sheet_open"; readonly open: boolean }
  | { readonly kind: "toggle_quick_bar_sheet" }
  | { readonly kind: "toggle_show_recommended" }
  | { readonly kind: "toggle_reordering" }
  | { readonly kind: "reset_all_filters" };

function normalizeArtistId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function withDerived(
  base: Omit<
    FollowingBarSnapshot,
    | "hasActiveFilters"
    | "activeFilterCount"
    | "showGroupToggle"
    | "showQuickTogglesDesktop"
    | "showRestrictTabs"
  >,
): FollowingBarSnapshot {
  let activeFilterCount = 0;
  if (base.restrict !== "all") activeFilterCount += 1;
  if (base.mediaLens !== "all") activeFilterCount += 1;
  if (base.sortOrder !== "newest") activeFilterCount += 1;
  if (base.selectedArtistId !== null) activeFilterCount += 1;
  if (base.groupByArtist) activeFilterCount += 1;
  if (base.hideBookmarked) activeFilterCount += 1;
  if (base.hideAi) activeFilterCount += 1;

  const showGroupToggle =
    base.quickBarMode === "groupAndArtists" || base.quickBarMode === "quickToggles";
  return {
    ...base,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    showGroupToggle,
    showQuickTogglesDesktop: showGroupToggle,
    showRestrictTabs: base.quickBarMode === "restrictTabs",
  };
}

export function createInitialFollowingBarSnapshot(init?: {
  readonly restrict?: PtiloFollowingRestrict;
  readonly mediaLens?: PtiloFollowingMediaLens;
  readonly quickBarMode?: PtiloFollowingQuickBarMode;
  readonly groupByArtist?: boolean;
  readonly hideBookmarked?: boolean;
  readonly hideAi?: boolean;
  readonly selectedArtistId?: string | null;
  readonly filterSheetOpen?: boolean;
  readonly showRecommended?: boolean;
}): FollowingBarSnapshot {
  return withDerived({
    revision: 0,
    mediaLens: init?.mediaLens ?? "all",
    restrict: init?.restrict ?? "all",
    sortOrder: "newest",
    selectedArtistId: normalizeArtistId(init?.selectedArtistId),
    groupByArtist: init?.groupByArtist ?? false,
    hideBookmarked: init?.hideBookmarked ?? false,
    hideAi: init?.hideAi ?? false,
    quickBarMode: init?.quickBarMode ?? "groupAndArtists",
    filterSheetOpen: init?.filterSheetOpen ?? false,
    quickBarSheetOpen: false,
    showRecommended: init?.showRecommended ?? true,
    isReordering: false,
  });
}

function sameCoreState(a: FollowingBarSnapshot, b: FollowingBarSnapshot): boolean {
  return (
    a.mediaLens === b.mediaLens &&
    a.restrict === b.restrict &&
    a.sortOrder === b.sortOrder &&
    a.selectedArtistId === b.selectedArtistId &&
    a.groupByArtist === b.groupByArtist &&
    a.hideBookmarked === b.hideBookmarked &&
    a.hideAi === b.hideAi &&
    a.quickBarMode === b.quickBarMode &&
    a.filterSheetOpen === b.filterSheetOpen &&
    a.quickBarSheetOpen === b.quickBarSheetOpen &&
    a.showRecommended === b.showRecommended &&
    a.isReordering === b.isReordering
  );
}

export function reduceFollowingBar(
  current: FollowingBarSnapshot,
  event: FollowingBarEvent,
): FollowingBarSnapshot {
  const nextBase = { ...current };
  switch (event.kind) {
    case "select_media_lens": {
      nextBase.mediaLens = event.lens;
      if (
        nextBase.selectedArtistId !== null &&
        event.availableArtistIds &&
        event.availableArtistIds.length > 0 &&
        !event.availableArtistIds.includes(nextBase.selectedArtistId)
      ) {
        nextBase.selectedArtistId = null;
      }
      break;
    }
    case "select_restrict":
      nextBase.restrict = event.restrict;
      break;
    case "toggle_sort_order":
      nextBase.sortOrder = current.sortOrder === "newest" ? "popular" : "newest";
      break;
    case "select_artist":
      nextBase.selectedArtistId = normalizeArtistId(event.artistId);
      break;
    case "toggle_group_by_artist":
      nextBase.groupByArtist = !current.groupByArtist;
      break;
    case "set_group_by_artist":
      nextBase.groupByArtist = event.value;
      break;
    case "toggle_hide_bookmarked":
      nextBase.hideBookmarked = !current.hideBookmarked;
      break;
    case "set_hide_bookmarked":
      nextBase.hideBookmarked = event.value;
      break;
    case "toggle_hide_ai":
      nextBase.hideAi = !current.hideAi;
      break;
    case "set_hide_ai":
      nextBase.hideAi = event.value;
      break;
    case "select_quick_bar_mode":
      nextBase.quickBarMode = event.mode;
      break;
    case "set_filter_sheet_open":
      nextBase.filterSheetOpen = event.open;
      break;
    case "toggle_filter_sheet":
      nextBase.filterSheetOpen = !current.filterSheetOpen;
      break;
    case "set_quick_bar_sheet_open":
      nextBase.quickBarSheetOpen = event.open;
      break;
    case "toggle_quick_bar_sheet":
      nextBase.quickBarSheetOpen = !current.quickBarSheetOpen;
      break;
    case "toggle_show_recommended":
      nextBase.showRecommended = !current.showRecommended;
      break;
    case "toggle_reordering":
      nextBase.isReordering = !current.isReordering;
      break;
    case "reset_all_filters":
      nextBase.restrict = "all";
      nextBase.mediaLens = "all";
      nextBase.sortOrder = "newest";
      nextBase.selectedArtistId = null;
      nextBase.groupByArtist = false;
      nextBase.hideBookmarked = false;
      nextBase.hideAi = false;
      break;
  }
  const candidate = withDerived(nextBase);
  if (sameCoreState(current, candidate)) return current;
  return { ...candidate, revision: current.revision + 1 };
}
