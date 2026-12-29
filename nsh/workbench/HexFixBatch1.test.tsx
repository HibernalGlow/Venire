/**
 * `[V29-R97-HEL-HEX-FIX-BATCH1]`
 * Unit tests verifying dynamic theme integration for:
 * - `PtiloDownloadStorageTilesAdapter.tsx`
 * - `PtiloExpressiveSlimRail.tsx`
 *
 * Uses strictly `nsh/test` (`test` / `expect`) with zero `node:*` imports.
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  formatDownloadRootKindBadge,
  PtiloDownloadNomediaEntryTileAdapter,
  PtiloDownloadRootEntryTileAdapter,
  PtiloDownloadSelectableOptionTileAdapter,
  type FreyaDownloadRootEntry,
  type FreyaNomediaEntry,
} from "../packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter";
import { PtiloExpressiveSlimRail } from "./src/PtiloExpressiveSlimRail";

const DEAD_OLIVE_HEXES = new Set([
  "#2E3D21",
  "#D6E8C4",
  "#1E231B",
  "#EAEEE5",
  "#C6E5A6",
  "#25490F",
  "#EFF3EB",
  "#161B13",
  "#B0CE92",
  "#385A21",
  "#9DA696",
  "#566050",
  "#A7D37C",
  "#3E6B1E",
  "#25341A",
  "#E1F0D2",
  "#10130E",
  "#EEF2E9",
  "#1F251C",
  "#D6DFCF",
  "#1F261B",
  "#DFE8D7",
  "#CBE3B2",
  "#2E5B12",
  "#4E5947",
  "#E8F5DA",
  "#1B3B08",
]);

function collectStyles(node: unknown, out: Array<Record<string, unknown>> = []): Array<Record<string, unknown>> {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectStyles(item, out);
    return out;
  }
  const rec = node as Record<string, unknown>;
  if (rec.style && typeof rec.style === "object") {
    out.push(rec.style as Record<string, unknown>);
  }
  if (rec.props && typeof rec.props === "object") {
    const props = rec.props as Record<string, unknown>;
    if (props.style && typeof props.style === "object") {
      out.push(props.style as Record<string, unknown>);
    }
    if ("children" in props) {
      collectStyles(props.children, out);
    }
  }
  if ("children" in rec) {
    collectStyles(rec.children, out);
  }
  return out;
}

test("R97 batch1: PtiloDownloadStorageTilesAdapter badge formatting stays intact", () => {
  expect(formatDownloadRootKindBadge("appDefault")).toBe("应用默认");
  expect(formatDownloadRootKindBadge("androidSafTree")).toBe("SAF 目录");
  expect(formatDownloadRootKindBadge("customDirectory")).toBe("自定义目录");
});

test("R97 batch1: dynamic seed presets never return hardcoded dead olive literals", () => {
  const presets: readonly { preset: VenirePalettePreset; customSeedColor?: string }[] = [
    { preset: "ptiloSage" },
    { preset: "fuyunjian" },
    { preset: "energy" },
    { preset: "ptiloSage", customSeedColor: "#006A8E" },
  ];
  for (const tc of presets) {
    const opts = buildVenireM3ThemeOptions({
      preset: tc.preset,
      customSeedColor: tc.customSeedColor ?? null,
    });
    const theme = resolveVenireM3ThemeSafe(opts);
    for (const mode of ["dark", "light"] as const) {
      const c = resolveVenireThemeColors(theme, mode);
      for (const token of [
        c.primary,
        c.primaryContainer,
        c.onPrimaryContainer,
        c.surfaceContainer,
        c.surfaceContainerLow,
        c.surfaceContainerHigh,
        c.surfaceContainerHighest,
        c.outlineVariant,
      ]) {
        expect(DEAD_OLIVE_HEXES.has(token.toUpperCase())).toBe(false);
      }
    }
  }
});

test("R97 batch1: tiles adapter and slim rail render cleanly under dynamic VenireExpressiveThemeProvider", () => {
  const sampleRoot: FreyaDownloadRootEntry = {
    rootId: "r1",
    label: "主下载目录",
    location: "/Downloads/Freya",
    kind: "androidSafTree",
    isActive: true,
    permissionOk: true,
  };
  const sampleNomedia: FreyaNomediaEntry = {
    id: "n1",
    label: "可见下载域",
    path: "/Downloads/Freya",
    hasNomedia: true,
    locked: false,
  };

  for (const preset of ["ptiloSage", "fuyunjian", "energy"] as const) {
    for (const appearanceOverride of ["dark", "light"] as const) {
      const tree = VenireExpressiveThemeProvider({
        preset,
        appearanceOverride,
        children: [
          PtiloDownloadSelectableOptionTileAdapter({
            selected: () => true,
            icon: "storage",
            title: "直落可见目录",
            subtitle: "系统相册立即可见",
          }),
          PtiloDownloadRootEntryTileAdapter({
            root: () => sampleRoot,
            narrow: () => false,
            mutating: () => false,
          }),
          PtiloDownloadNomediaEntryTileAdapter({
            entry: () => sampleNomedia,
            mutating: () => false,
          }),
          PtiloExpressiveSlimRail({
            destinations: [
              { id: "recommend", label: "推荐", glyph: "home", group: "主要", family: "blue" },
              { id: "search", label: "搜索", glyph: "search", group: "主要", family: "violet" },
            ],
            workspaceIcon: () => "PT",
            selectedId: () => "recommend",
            onSelect: () => {},
            onToggleTheme: () => {},
            onOpenWorkspaceSwitcher: () => {},
          }),
        ],
      });
      expect(tree).toBeDefined();
      const styles = collectStyles(tree);
      for (const s of styles) {
        for (const val of Object.values(s)) {
          if (typeof val === "string" && val.startsWith("#")) {
            expect(DEAD_OLIVE_HEXES.has(val.toUpperCase())).toBe(false);
          }
        }
      }
    }
  }
});
