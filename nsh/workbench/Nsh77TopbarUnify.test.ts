/**
 * `[V29-R244AU-HEL-IMP-NSH77]`
 * Pure `nsh/test` contract & state-matrix suite verifying cross-page top-bar
 * action button unification across:
 * - `RecommendHeaderBar` (`nsh/workbench/pages/ptilo_recommend_page_sections.tsx`)
 * - `FollowingHeaderBar` (`nsh/workbench/pages/ptilo_following_page_header.tsx`)
 * - `TopBarConfiguredActions` (`nsh/workbench/src/topBarZoneAdapter.tsx`)
 * - `VenireSuperellipseConnectedItem` (`nsh/packages/venire-ui/src/components/expressive/VenireSuperellipseButtons.tsx`)
 *
 * Constraints:
 * - Zero `node:*` imports — strictly `import { expect, test } from "nsh/test"`.
 * - Zero `vendor/` edits, zero hotspot edits.
 *
 * Run with: `nsh test --target macos --offline Nsh77TopbarUnify.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
  superellipseConnectedCorners,
} from "../packages/venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { FollowingHeaderBar } from "./pages/ptilo_following_page_header";
import { RecommendHeaderBar } from "./pages/ptilo_recommend_page_sections";
import { TopBarConfiguredActions, TopBarInlineSearchSlot } from "./src/topBarZoneAdapter";

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;

function resolveHeaderColors(preset: VenirePalettePreset, appearance: "light" | "dark") {
  const themeOpts = buildVenireM3ThemeOptions({
    preset,
    amoledBlack: false,
  });
  const m3Theme = resolveVenireM3ThemeSafe(themeOpts);
  return resolveVenireThemeColors(m3Theme, appearance);
}

test("NSH-77 #1: RecommendHeaderBar and FollowingHeaderBar unify control heights (34/32) and brand badge (32/28)", () => {
  expect(typeof RecommendHeaderBar).toBe("function");
  expect(typeof FollowingHeaderBar).toBe("function");

  const recSrc = RecommendHeaderBar.toString();
  const folSrc = FollowingHeaderBar.toString();

  expect(recSrc).toContain("isCompact() ? 32 : 34");
  expect(recSrc).toContain("renderBrandBadge(32)");
  expect(recSrc).toContain("renderBrandBadge(28)");
  expect(recSrc).toContain("spacing={2}");

  expect(folSrc).toMatch(/(?:34|DESKTOP_CONTROL_HEIGHT)/);
  expect(folSrc).toMatch(/(?:32|COMPACT_CONTROL_HEIGHT)/);
  expect(folSrc).toMatch(/(?:32|DESKTOP_BRAND_SIZE)/);
  expect(folSrc).toMatch(/(?:28|COMPACT_BRAND_SIZE)/);
  expect(folSrc).toMatch(/CONNECTED_GROUP_SPACING|spacing=\{2\}/);
});

test("NSH-77 #2: both headers delegate actions to TopBarConfiguredActions with zero outlined buttons", () => {
  const recSrc = RecommendHeaderBar.toString();
  const folSrc = FollowingHeaderBar.toString();
  const adapterSrc = TopBarConfiguredActions.toString();

  expect(recSrc).toContain("recommend-tab-group");
  expect(recSrc).toContain("recommend-action-group");
  expect(recSrc).toContain("TopBarConfiguredActions");
  expect(recSrc).not.toMatch(/["']outlined["']/);
  expect(recSrc).not.toContain("<svg");

  expect(folSrc).toContain("following-lens-group");
  expect(folSrc).toContain("following-action-group");
  expect(folSrc).toContain("TopBarConfiguredActions");
  expect(folSrc).not.toMatch(/["']outlined["']/);

  expect(adapterSrc).toContain("VenireSuperellipseConnectedGroup");
  expect(adapterSrc).toContain("VenireSuperellipseConnectedItem");
  expect(adapterSrc).toContain("perItemContours");
  expect(adapterSrc).toContain("outerGap = 6");
  expect(adapterSrc).not.toMatch(/["']outlined["']/);
});

test("NSH-77 #3: TopBarInlineSearchSlot uses safe ternary instead of unimported <If>", () => {
  const slotSrc = TopBarInlineSearchSlot.toString();
  expect(slotSrc).not.toContain("<If");
  expect(slotSrc).toContain("showSearchBox");
  expect(slotSrc).toContain("onOpenSearch");
});

test("NSH-77 #4: VenireSuperellipseConnectedItem uses unified tonal surfaceContainerHigh resting fill", () => {
  expect(typeof VenireSuperellipseConnectedGroup).toBe("function");
  expect(typeof VenireSuperellipseConnectedItem).toBe("function");

  const itemSrc = VenireSuperellipseConnectedItem.toString();
  expect(itemSrc).toContain("surfaceContainerHigh");
  expect(itemSrc).toContain("secondaryContainer");
  expect(itemSrc).toContain("superellipseConnectedCorners");

  // Single item uses full outerRadius; multi-item group uses outer ends and inner seams
  expect(superellipseConnectedCorners(0, 1, { outerRadius: 17 })).toEqual({
    topLeft: 17,
    topRight: 17,
    bottomRight: 17,
    bottomLeft: 17,
  });
  expect(superellipseConnectedCorners(0, 3, { outerRadius: 17, innerRadius: 6 })).toEqual({
    topLeft: 17,
    bottomLeft: 17,
    topRight: 6,
    bottomRight: 6,
  });
  expect(superellipseConnectedCorners(1, 3, { outerRadius: 17, innerRadius: 6 })).toEqual({
    topLeft: 6,
    bottomLeft: 6,
    topRight: 6,
    bottomRight: 6,
  });
  expect(superellipseConnectedCorners(2, 3, { outerRadius: 17, innerRadius: 6 })).toEqual({
    topLeft: 6,
    bottomLeft: 6,
    topRight: 17,
    bottomRight: 17,
  });
});

test("NSH-77 #5: RecommendHeaderBar keeps all core action IDs, R-18 badge, and loading/search guards", () => {
  const recSrc = RecommendHeaderBar.toString();

  for (const id of ["layout", "r18", "refresh", "filter", "search", "history"]) {
    expect(recSrc).toContain(`"${id}"`);
  }
  expect(recSrc).toContain("18+");
  expect(recSrc).toContain("isLoading");
  expect(recSrc).toContain("onRefresh");
  expect(recSrc).toContain("onOpenSearch");
  expect(recSrc).toContain("onPrimaryContainer");
  expect(recSrc).toContain("onPrimary");
});

test("NSH-77 #6: tonal and selected theme tokens resolve to distinct valid hex colors across 3 presets", () => {
  const presets: readonly VenirePalettePreset[] = ["ptiloSage", "fuyunjian", "energy"];
  for (const preset of presets) {
    for (const mode of ["dark", "light"] as const) {
      const colors = resolveHeaderColors(preset, mode);
      expect(HEX6_RE.test(colors.primary)).toBe(true);
      expect(HEX6_RE.test(colors.onPrimary)).toBe(true);
      expect(HEX6_RE.test(colors.surfaceContainerHigh)).toBe(true);
      expect(HEX6_RE.test(colors.onSurfaceVariant)).toBe(true);
      expect(HEX6_RE.test(colors.secondaryContainer)).toBe(true);
      expect(HEX6_RE.test(colors.onSecondaryContainer)).toBe(true);

      expect(colors.onPrimary.toUpperCase()).not.toBe(colors.primary.toUpperCase());
      expect(colors.onSurfaceVariant.toUpperCase()).not.toBe(
        colors.surfaceContainerHigh.toUpperCase(),
      );
      expect(colors.onSecondaryContainer.toUpperCase()).not.toBe(
        colors.secondaryContainer.toUpperCase(),
      );
    }
  }
});
