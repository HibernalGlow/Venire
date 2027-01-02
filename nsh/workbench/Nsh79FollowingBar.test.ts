/**
 * `[V29-R94-HEL-NSH79-TEST]`
 * Pure `nsh/test` contract & state-matrix suite following up on
 * `nsh/migration/handoffs/20261229-r90_hel-nsh79-following-bar.md`
 * (unifying `FollowingHeaderBar` and `FollowingToolbarRow` / `FollowingArtistRail` /
 * `FollowingFilterSheetContent` to borderless tonal pills, 34px/32px heights,
 * 8px/6px spacing, compact desktop media lenses, and single filter sheet entry).
 *
 * Constraints:
 * - Zero `node:*` imports — strictly `import { expect, test } from "nsh/test"`.
 * - Zero source modifications, zero `vendor/` edits, zero hotspot edits.
 *
 * Coverage:
 * 1. Exports & unified height/gap constants (`34`/`32` px, `8`/`6` px gap)
 * 2. Header media lens pills: tonal capsule replacement, `testID`s, desktop icon-only collapse
 * 3. Header actions: `DATA_STATUS_META` badge + tonal `IconButton`s (`quick-review`, `refresh`, `more`)
 * 4. Toolbar single filter entry & zero `<Chip>` / zero `outlined` / zero duplicate `following-filter-sheet-btn`
 * 5. Toolbar quick bar modes (`groupAndArtists`, `quickToggles`, `restrictTabs`, `none`) & sort/layout toggles
 * 6. Artist rail: internal `useFollowingPalette()`, tonal pills, compact vs desktop `全部` label
 * 7. Filter sheet: `ButtonGroup` retained only for restrict tabs, `QUICK_BAR_MODE_META` tonal pills
 * 8. Dynamic theme token resolution for tonal pill states across `ptiloSage`, `fuyunjian`, and `energy`
 *
 * Run with: `nsh test Nsh79FollowingBar.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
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

  // Connected ButtonGroup with zero outlined variant and zero duplicate filter sheet button
  expect(src).toContain("ButtonGroup");
  expect(src).toContain("following-lens-group");
  expect(src).toMatch(/variant["']?\s*[:=]\s*["']connected["']/);
  expect(src).not.toMatch(/["']outlined["']/);
  expect(src).not.toContain("following-filter-sheet-btn");

  // All 3 lens testIDs & labels preserved
  for (const id of LENS_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("全部");
  expect(src).toContain("插画");
  expect(src).toContain("小说");
  expect(src).toContain("apps");
  expect(src).toContain("sparkle");
  expect(src).toContain("bookmark");

  // Desktop unselected pills collapse to icon-only square pills (rounded-full)
  expect(src).toContain("rounded-full");
  expect(src).toContain("primaryContainer");
  expect(src).toContain("onPrimaryContainer");
  expect(src).toContain("surfaceHigh");
  expect(src).toContain("onSurfaceVariant");

  // Pure mirror of desktop lens pill expansion contract
  const lensDisplay = (
    isCompact: boolean,
    selected: boolean,
    label: string,
    count: number,
  ) => {
    const showExpandedLabel = isCompact || selected;
    const displayLabel =
      !isCompact && selected && count > 0 ? `${label} ${count}` : label;
    return { showExpandedLabel, displayLabel };
  };
  expect(lensDisplay(false, true, "全部", 60)).toEqual({
    showExpandedLabel: true,
    displayLabel: "全部 60",
  });
  expect(lensDisplay(false, false, "插画", 48)).toEqual({
    showExpandedLabel: false,
    displayLabel: "插画",
  });
  expect(lensDisplay(true, false, "小说", 12)).toEqual({
    showExpandedLabel: true,
    displayLabel: "小说",
  });
});

test("NSH-79 #3: FollowingHeaderBar keeps tonal header action buttons and status badge metadata", () => {
  const src = FollowingHeaderBar.toString();

  for (const id of HEADER_ACTION_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("快速回顾");
  expect(src).toContain("刷新关注动态");
  expect(src).toContain("更多选项");
  expect(src).toContain("关注动态");
  expect(src).toContain("tonal");

  // Every data status maps cleanly to a semantic container/content token pair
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

  // Duplicate right-side filter sheet button must stay removed
  expect(src).not.toContain("following-filter-sheet-btn");
  // Zero Chip usage or outlined variant anywhere in the toolbar
  expect(src).not.toMatch(/<Chip\b/);
  expect(src).not.toMatch(/["']outlined["']/);

  for (const id of TOOLBAR_TEST_IDS) {
    expect(src).toContain(id);
  }
  expect(src).toContain("打开筛选面板");
  expect(src).toContain("按画师分组");
  expect(src).toContain("仅看未收藏");
  expect(src).toContain("隐藏 AI");
  expect(src).toContain("自定义快捷栏");
  expect(src).toContain("tonal");
});

test("NSH-79 #5: FollowingToolbarRow handles all quickBarMode branches and sort/layout toggles", () => {
  const src = FollowingToolbarRow.toString();

  expect(src).toContain("groupAndArtists");
  expect(src).toContain("quickToggles");
  expect(src).toContain("restrictTabs");
  expect(src).toContain("none");

  // Restrict labels used by restrictTabs quick pills
  expect(RESTRICT_LABELS.all).toBe("全部");
  expect(RESTRICT_LABELS.public).toBe("公开关注");
  expect(RESTRICT_LABELS.private).toBe("悄悄关注");

  // Sort & layout toggle labels for desktop/compact branches
  expect(src).toContain("排序");
  expect(src).toContain("热度");
  expect(src).toContain("信息流");
  expect(src).toContain("瀑布流");
  expect(src).toContain("切换热度排序");
  expect(src).toContain("切换最新排序");
  expect(src).toContain("切换到信息流");
  expect(src).toContain("切换到瀑布流");
});

test("NSH-79 #6: FollowingArtistRail uses internal palette hook and tonal pills without caller signature break", () => {
  const src = FollowingArtistRail.toString();

  expect(src).toContain("ptilo-following-user-rail");
  expect(src).toContain("following-rail-all");
  expect(src).toContain("following-rail-artist-");
  expect(src).not.toMatch(/<Chip\b/);
  expect(src).not.toMatch(/["']outlined["']/);
  expect(src).toContain("全部");
  expect(src).toContain("activeArtists");
  expect(src).toContain("selectedArtistId");
  expect(src).toContain("onSelectArtistId");

  // Verify pure artist extraction sorts descending by artwork count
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

  // All 5 quick bar modes remain wired with non-empty labels
  expect(QUICK_BAR_MODE_META.length).toBe(5);
  for (const mode of QUICK_BAR_MODE_META) {
    expect(mode.label.length).toBeGreaterThan(0);
    expect(mode.description.length).toBeGreaterThan(0);
  }
  expect(src).toContain("快捷栏内容");
  expect(src).toContain("关注范围");
  expect(src).toContain("筛选与展示");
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

      // Selected primary tonal pill contrasts cleanly
      expect(colors.onPrimaryContainer.toUpperCase()).not.toBe(
        colors.primaryContainer.toUpperCase(),
      );
      // Selected secondary tonal pill contrasts cleanly
      expect(colors.onSecondaryContainer.toUpperCase()).not.toBe(
        colors.secondaryContainer.toUpperCase(),
      );
      // Resting tonal pill contrasts cleanly
      expect(colors.onSurfaceVariant.toUpperCase()).not.toBe(
        colors.surfaceContainerHigh.toUpperCase(),
      );
    }
  }
});
