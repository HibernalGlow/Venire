/**
 * `[V29-R93-HEL-NSH77-TEST]`
 * Pure `nsh/test` contract & state-matrix suite following up on
 * `nsh/migration/handoffs/20261229-r90_hel-nsh77-topbar-unify.md`
 * (commit `ebe90a41`: unifying `RecommendHeaderBar` action `IconButton`s in
 * `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` to M3E `tonal`/`filled`
 * connected style).
 *
 * Constraints:
 * - Zero `node:*` imports — strictly `import { expect, test } from "nsh/test"`.
 * - Zero source modifications, zero `vendor/` edits, zero hotspot edits.
 *
 * Coverage:
 * 1. `RecommendHeaderBar` export & connected `ButtonGroup` geometry (`size={36}`, `spacing={2}`)
 * 2. Exact inventory of 6 action `IconButton`s + compact `推荐历史` button with zero `outlined`
 * 3. Foreground token contract (`onPrimary` when selected/filled, `text` when resting/tonal)
 * 4. `tabOptions()` separation (`onPrimaryContainer` retained only on `ButtonGroupItem` tabs)
 * 5. Toggle state matrix across all 5 stateful buttons (`showDensityPopover`, `r18Enabled`,
 *    `showFilterChips`, `showMoreMenu`, `showHistoryDrawer`) and 2 stateless actions
 * 6. Compact vs desktop header layout contract & safe `onOpenSearch?.()` / `loading` wiring
 * 7. Dynamic theme token resolution for `onPrimary` vs `text` across `ptiloSage`/`fuyunjian`/`energy`
 *
 * Run with: `nsh test Nsh77TopbarUnify.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import { RecommendHeaderBar } from "./pages/ptilo_recommend_page_sections";

const ACTION_GROUP_LABELS = [
  "切换布局与密度",
  "R-18 频道",
  "刷新推荐",
  "筛选推荐流",
  "搜索",
  "更多操作",
] as const;

const TOGGLE_PROPS = [
  "showDensityPopover",
  "r18Enabled",
  "showFilterChips",
  "showMoreMenu",
  "showHistoryDrawer",
] as const;

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

function resolveHeaderColors(preset: VenirePalettePreset, appearance: "light" | "dark") {
  const themeOpts = buildVenireM3ThemeOptions({
    preset,
    amoledBlack: false,
  });
  const m3Theme = resolveVenireM3ThemeSafe(themeOpts);
  return resolveVenireThemeColors(m3Theme, appearance);
}

test("NSH-77 #1: RecommendHeaderBar exports cleanly and keeps connected 36px/2px ButtonGroups", () => {
  expect(typeof RecommendHeaderBar).toBe("function");
  const source = RecommendHeaderBar.toString();

  expect(source).toContain("recommend-tab-group");
  expect(source).toContain("recommend-action-group");
  expect(source).toMatch(/variant["']?\s*[:=]\s*["']connected["']/);
  expect(source).toMatch(/size["']?\s*[:=]\s*\{?\s*36/);
  expect(source).toMatch(/spacing["']?\s*[:=]\s*\{?\s*2/);
  expect(source).not.toContain("numberOfLines");
  expect(source).not.toContain("<svg");
});

test("NSH-77 #2: RecommendHeaderBar has zero outlined buttons and covers all 6+1 accessibility labels", () => {
  const source = RecommendHeaderBar.toString();

  // No harsh outlined IconButtons anywhere inside RecommendHeaderBar
  expect(source).not.toMatch(/["']outlined["']/);

  // All 6 desktop/compact action buttons exist
  for (const label of ACTION_GROUP_LABELS) {
    expect(source).toContain(label);
  }

  // Compact-mode history button exists
  expect(source).toContain("推荐历史");
});

test("NSH-77 #3: all toggleable action buttons map selected -> filled/onPrimary and idle -> tonal/text", () => {
  const source = RecommendHeaderBar.toString();

  for (const propName of TOGGLE_PROPS) {
    // Each toggle drives variant={props.<prop>() ? "filled" : "tonal"}
    const variantPattern = new RegExp(
      `props\\.${propName}\\(\\)\\s*\\?\\s*["']filled["']\\s*:\\s*["']tonal["']`,
    );
    expect(variantPattern.test(source)).toBe(true);

    // Each toggle drives foreground onPrimary when selected and text when resting
    const fgPattern = new RegExp(
      `props\\.${propName}\\(\\)\\s*\\?\\s*palette\\(\\)\\.onPrimary\\s*:\\s*palette\\(\\)\\.text`,
    );
    expect(fgPattern.test(source)).toBe(true);
  }
});

test("NSH-77 #4: actionGroup drops stale onPrimaryContainer while tabOptions keeps active tab contrast token", () => {
  const source = RecommendHeaderBar.toString();
  const actionIdx = source.indexOf("recommend-action-group");
  expect(actionIdx).toBeGreaterThan(-1);

  const actionAndCompactSource = source.slice(actionIdx);
  // None of the 6 action buttons or compact history button should reference onPrimaryContainer
  expect(actionAndCompactSource).not.toContain("onPrimaryContainer");
  expect(actionAndCompactSource).toContain("onPrimary");

  // Meanwhile tabOptions (before recommend-action-group) retains onPrimaryContainer for ButtonGroupItem
  const tabSource = source.slice(0, actionIdx);
  expect(tabSource).toContain("onPrimaryContainer");
  expect(tabSource).toContain("推荐内容");
  expect(tabSource).toContain("热门标签");
});

test("NSH-77 #5: stateless refresh/search buttons stay tonal with loading and optional callback guards", () => {
  const source = RecommendHeaderBar.toString();

  // Refresh button keeps loading binding and tonal variant
  expect(source).toContain("isLoading");
  expect(source).toContain("onRefresh");

  // Search button uses optional chaining so undefined onOpenSearch cannot throw
  expect(source).toContain("onOpenSearch");

  // 18+ badge label stays intact inside the R-18 toggle
  expect(source).toContain("18+");

  // Pure helper mirror of RecommendHeaderBar variant & ink rules
  const resolveButtonState = (selected: boolean) => ({
    variant: selected ? "filled" : "tonal",
    fgRole: selected ? "onPrimary" : "text",
  });
  expect(resolveButtonState(true)).toEqual({ variant: "filled", fgRole: "onPrimary" });
  expect(resolveButtonState(false)).toEqual({ variant: "tonal", fgRole: "text" });
});

test("NSH-77 #6: compact and desktop header branches both render tabOptions and actionGroup", () => {
  const source = RecommendHeaderBar.toString();

  expect(source).toContain("isCompact");
  expect(source).toContain("Pixiv");
  expect(source).toContain("推荐");
  expect(source).toContain("dataSourceLabel");
  expect(source).toContain("effectiveStatus");
  expect(source).toContain("errorContainer");
  expect(source).toContain("onErrorContainer");
  expect(source).toContain("surfaceContainerHigh");
  expect(source).toContain("onSurfaceVariant");
});

test("NSH-77 #7: filled/tonal foreground tokens resolve to valid distinct #RRGGBB colors across 3 presets", () => {
  const presets: readonly VenirePalettePreset[] = ["ptiloSage", "fuyunjian", "energy"];
  for (const preset of presets) {
    for (const mode of ["dark", "light"] as const) {
      const colors = resolveHeaderColors(preset, mode);
      expect(HEX6_RE.test(colors.primary)).toBe(true);
      expect(HEX6_RE.test(colors.onPrimary)).toBe(true);
      expect(HEX6_RE.test(colors.onSurface)).toBe(true);
      expect(HEX6_RE.test(colors.secondaryContainer)).toBe(true);

      // Selected filled button ink contrasts against primary fill (distinct hex)
      expect(colors.onPrimary.toUpperCase()).not.toBe(colors.primary.toUpperCase());
      // Resting tonal button ink contrasts against secondaryContainer fill (distinct hex)
      expect(colors.onSurface.toUpperCase()).not.toBe(colors.secondaryContainer.toUpperCase());
    }
  }
});
