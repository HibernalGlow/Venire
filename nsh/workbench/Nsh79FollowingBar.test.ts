/**
 * `[V29-R244G-HEL-IMP-NSH79]`
 * Pure `nsh/test` contract & state-matrix suite for NSH-79:
 * - Unifies `FollowingHeaderBar`, `FollowingToolbarRow`, `FollowingArtistRail`, and
 *   `FollowingFilterSheetContent` to borderless tonal pills, 34px/32px heights, 8px/6px spacing,
 *   connected `nsh-m3` media lens `ButtonGroup`, and single filter sheet entry.
 * - Verifies the i18n (`tr(...)`) contract keys and the Crux-mirrored `FollowingBar`
 *   state machine (`ptilo_following_bar_state.ts`).
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  createInitialFollowingBarSnapshot,
  reduceFollowingBar,
} from "./pages/ptilo_following_bar_state";
import { FollowingHeaderBar } from "./pages/ptilo_following_page_header";
import {
  FollowingArtistRail,
  FollowingFilterSheetContent,
  FollowingToolbarRow,
} from "./pages/ptilo_following_page_sections";
import {
  DATA_STATUS_META,
  QUICK_BAR_MODE_META,
  RESTRICT_LABELS,
  extractFollowingActiveArtists,
} from "./pages/ptilo_following_page_shared";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

const LENS_TEST_IDS = [
  "following-lens-all",
  "following-lens-illust",
  "following-lens-novel",
] as const;

const HEADER_ACTION_TEST_IDS = [
  "following-data-status-badge",
  "following-quick-review-btn",
  "following-refresh-btn",
  "following-more-btn",
] as const;

const TOOLBAR_TEST_IDS = [
  "following-filter-button",
  "following-quick-group-btn",
  "following-quick-hide-bookmarked-btn",
  "following-quick-hide-ai-btn",
  "following-quick-customize-btn",
  "following-sort-toggle",
  "following-layout-mode-toggle",
] as const;

function resolvePalette(preset: VenirePalettePreset, appearance: "light" | "dark") {
  const themeOpts = buildVenireM3ThemeOptions({
    preset,
    amoledBlack: false,
  });
  const m3Theme = resolveVenireM3ThemeSafe(themeOpts);
  return resolveVenireThemeColors(m3Theme, appearance);
}

test("NSH-79 #1: following bar components export cleanly with unified 34/32px height and 8/6px gap", () => {
  expect(typeof FollowingHeaderBar).toBe("function");
  expect(typeof FollowingToolbarRow).toBe("function");
  expect(typeof FollowingArtistRail).toBe("function");
  expect(typeof FollowingFilterSheetContent).toBe("function");

  const headerSrc = FollowingHeaderBar.toString();
  const toolbarSrc = FollowingToolbarRow.toString();
  const railSrc = FollowingArtistRail.toString();

  for (const src of [headerSrc, toolbarSrc, railSrc]) {
    expect(src).toContain("isCompact");
    expect(src).toMatch(/(?:34|DESKTOP_CONTROL_HEIGHT)/);
    expect(src).toMatch(/(?:32|COMPACT_CONTROL_HEIGHT)/);
    expect(src).toMatch(/\b6\b/);
    expect(src).toMatch(/\b8\b/);
  }
});

test("NSH-79 #2: FollowingHeaderBar uses connected tonal ButtonGroup for media lenses", () => {
  const src = FollowingHeaderBar.toString();

  expect(src).toContain("ButtonGroup");
  expect(src).toContain("following-lens-group");
  expect(src).toMatch(/variant["']?\s*[:=]\s*["']connected["']/);
  expect(src).not.toMatch(/["']outlined["']/);
  expect(src).not.toContain("following-filter-sheet-btn");

  for (const id of LENS_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("common.all");
  expect(src).toContain("following.lens_illust");
  expect(src).toContain("following.lens_novel");
  expect(src).toContain("apps");
  expect(src).toContain("sparkle");
  expect(src).toContain("bookmark");
  expect(src).toContain("resolveTabLabelForTopBarMode");
  expect(src).toContain("onPrimaryContainer");
  expect(src).toContain("onSurfaceVariant");
});

test("NSH-79 #3: FollowingHeaderBar keeps tonal header action buttons and status badge metadata", () => {
  const src = FollowingHeaderBar.toString();

  for (const id of HEADER_ACTION_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("following.quick_review_a11y");
  expect(src).toContain("following.refresh_a11y");
  expect(src).toContain("following.open_filter_more_a11y");
  expect(src).toContain("following.title");
  expect(src).toContain("tonal");

  const statuses = ["live", "preset", "walkthrough", "loading", "empty", "error"] as const;
  for (const status of statuses) {
    const meta = DATA_STATUS_META[status];
    expect(meta.label.length).toBeGreaterThan(0);
    expect(meta.container.length).toBeGreaterThan(0);
    expect(meta.content.length).toBeGreaterThan(0);
  }
});

test("NSH-79 #4: FollowingToolbarRow keeps a single filter entry with zero Chip or outlined leakage", () => {
  const src = FollowingToolbarRow.toString();

  expect(src).not.toContain("following-filter-sheet-btn");
  expect(src).not.toMatch(/<Chip\b/);
  expect(src).not.toMatch(/["']outlined["']/);

  for (const id of TOOLBAR_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("following.filter_open_a11y");
  expect(src).toContain("following.group_by_artist");
  expect(src).toContain("following.hide_bookmarked");
  expect(src).toContain("following.hide_ai_short");
  expect(src).toContain("following.quick_bar_customize_a11y");
  expect(src).toContain("tonal");
});

test("NSH-79 #5: FollowingToolbarRow handles all quickBarMode branches and sort/layout toggles", () => {
  const src = FollowingToolbarRow.toString();

  expect(src).toContain("groupAndArtists");
  expect(src).toContain("quickToggles");
  expect(src).toContain("restrictTabs");
  expect(src).toContain("none");

  expect(RESTRICT_LABELS.all.length).toBeGreaterThan(0);
  expect(RESTRICT_LABELS.public.length).toBeGreaterThan(0);
  expect(RESTRICT_LABELS.private.length).toBeGreaterThan(0);

  expect(src).toContain("following.sort_newest");
  expect(src).toContain("following.sort_popular");
  expect(src).toContain("following.layout_stream");
  expect(src).toContain("following.layout_masonry");
  expect(src).toContain("following.sort_to_popular_a11y");
  expect(src).toContain("following.sort_to_newest_a11y");
  expect(src).toContain("following.layout_to_stream_a11y");
  expect(src).toContain("following.layout_to_masonry_a11y");
  expect(src).toContain("chevronDown");
  expect(src).toContain("accessibilityState");
  expect(src).toContain("onPrimary");
});

test("NSH-79 #6: FollowingArtistRail uses internal palette hook and tonal pills without caller signature break", () => {
  const src = FollowingArtistRail.toString();

  expect(src).toContain("ptilo-following-user-rail");
  expect(src).toContain("following-rail-all");
  expect(src).toContain("following-rail-artist-");
  expect(src).not.toMatch(/<Chip\b/);
  expect(src).not.toMatch(/["']outlined["']/);
  expect(src).toContain("activeArtists");
  expect(src).toContain("selectedArtistId");
  expect(src).toContain("onSelectArtistId");

  const makeArtwork = (
    id: string,
    illustId: number,
    authorId: number,
    artistName: string,
    createDate: string,
  ) => ({
    id,
    illustId,
    authorId,
    title: id,
    artistName,
    artistRelation: "followed" as const,
    bookmarkCount: 1,
    cover: `https://example.com/${illustId}.jpg`,
    previewUrl: `https://example.com/${illustId}.jpg`,
    pageUrls: [`https://example.com/${illustId}.jpg`],
    pagePreviewUrls: [`https://example.com/${illustId}.jpg`],
    width: 100,
    height: 100,
    totalViews: 10,
    createDate,
    sourceLabel: "Pixiv",
    tags: [],
    pageCount: 1,
    isBookmarked: false,
    authorFollowed: true,
  });
  const artists = extractFollowingActiveArtists([
    makeArtwork("illust:1", 1, 10, "Alpha", "2026-12-29"),
    makeArtwork("illust:2", 2, 20, "Beta", "2026-12-29"),
    makeArtwork("illust:3", 3, 20, "Beta", "2026-12-28"),
  ]);
  expect(artists.length).toBe(2);
  expect(artists[0]?.name).toBe("Beta");
  expect(artists[0]?.count).toBe(2);
  expect(artists[1]?.name).toBe("Alpha");
  expect(artists[1]?.count).toBe(1);
});

test("NSH-79 #7: FollowingFilterSheetContent scopes connected ButtonGroup to restrict tabs and keeps tonal mode pills", () => {
  const src = FollowingFilterSheetContent.toString();

  expect(src).toContain("following-filter-reset-btn");
  expect(src).toContain("following-filter-close-btn");
  expect(src).toContain("following-restrict-all");
  expect(src).toContain("following-restrict-public");
  expect(src).toContain("following-restrict-private");
  expect(src).not.toMatch(/<Chip\b/);
  expect(src).not.toMatch(/["']outlined["']/);

  expect(QUICK_BAR_MODE_META.length).toBe(5);
  for (const mode of QUICK_BAR_MODE_META) {
    expect(mode.label.length).toBeGreaterThan(0);
    expect(mode.description.length).toBeGreaterThan(0);
  }
});

test("NSH-79 #8: tonal pill selected/unselected token pairs resolve to distinct valid hex colors across 3 presets", () => {
  const presets: readonly VenirePalettePreset[] = ["ptiloSage", "fuyunjian", "energy"];
  for (const preset of presets) {
    for (const mode of ["dark", "light"] as const) {
      const colors = resolvePalette(preset, mode);
      expect(HEX6_RE.test(colors.primaryContainer)).toBe(true);
      expect(HEX6_RE.test(colors.onPrimaryContainer)).toBe(true);
      expect(HEX6_RE.test(colors.secondaryContainer)).toBe(true);
      expect(HEX6_RE.test(colors.onSecondaryContainer)).toBe(true);
      expect(HEX6_RE.test(colors.surfaceContainerHigh)).toBe(true);
      expect(HEX6_RE.test(colors.onSurfaceVariant)).toBe(true);

      expect(colors.onPrimaryContainer.toUpperCase()).not.toBe(
        colors.primaryContainer.toUpperCase(),
      );
      expect(colors.onSecondaryContainer.toUpperCase()).not.toBe(
        colors.secondaryContainer.toUpperCase(),
      );
      expect(colors.onSurfaceVariant.toUpperCase()).not.toBe(
        colors.surfaceContainerHigh.toUpperCase(),
      );
    }
  }
});

test("NSH-79 #9: FollowingBar state machine enforces monotonic revision, no-op dedup, pruning, and reset", () => {
  const s0 = createInitialFollowingBarSnapshot();
  expect(s0.revision).toBe(0);
  expect(s0.hasActiveFilters).toBe(false);
  expect(s0.activeFilterCount).toBe(0);

  const noop = reduceFollowingBar(s0, { kind: "select_restrict", restrict: "all" });
  expect(noop).toBe(s0);
  expect(noop.revision).toBe(0);

  const s1 = reduceFollowingBar(s0, { kind: "toggle_hide_ai" });
  expect(s1.revision).toBe(1);
  expect(s1.hideAi).toBe(true);
  expect(s1.activeFilterCount).toBe(1);

  const s2 = reduceFollowingBar(s1, { kind: "select_artist", artistId: " 1001 " });
  expect(s2.selectedArtistId).toBe("1001");
  expect(s2.activeFilterCount).toBe(2);

  const s3 = reduceFollowingBar(s2, {
    kind: "select_media_lens",
    lens: "novel",
    availableArtistIds: ["2002"],
  });
  expect(s3.mediaLens).toBe("novel");
  expect(s3.selectedArtistId).toBeNull();
  expect(s3.activeFilterCount).toBe(2);

  const s4 = reduceFollowingBar(s3, {
    kind: "select_quick_bar_mode",
    mode: "restrictTabs",
  });
  expect(s4.showRestrictTabs).toBe(true);
  expect(s4.showGroupToggle).toBe(false);

  const s5 = reduceFollowingBar(s4, { kind: "reset_all_filters" });
  expect(s5.hasActiveFilters).toBe(false);
  expect(s5.activeFilterCount).toBe(0);
  expect(s5.quickBarMode).toBe("restrictTabs");
});
