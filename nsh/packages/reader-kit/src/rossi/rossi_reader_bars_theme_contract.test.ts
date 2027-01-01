import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  VENIRE_CALM_SEEDS,
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../../venire-ui/src/tokens/venire_theme";
import {
  resolveRossiBottomBarLayout,
  resolveRossiBottomBarMaxWidth,
  resolveRossiTopBarLayout,
} from "./rossi_reader_contract";

const ROSSI_DIR = import.meta.dir;
const topBarSrc = readFileSync(join(ROSSI_DIR, "RossiReaderTopBar.tsx"), "utf8");
const topBarPanelSrc = readFileSync(join(ROSSI_DIR, "RossiReaderTopBarPanel.tsx"), "utf8");
const bottomBarSrc = readFileSync(join(ROSSI_DIR, "RossiReaderBottomBar.tsx"), "utf8");
const overlayHudSrc = readFileSync(join(ROSSI_DIR, "RossiReaderOverlayHud.tsx"), "utf8");
const upscalePopoverSrc = readFileSync(join(ROSSI_DIR, "RossiUpscalePopover.tsx"), "utf8");
const translatePopoverSrc = readFileSync(join(ROSSI_DIR, "RossiTranslatePopover.tsx"), "utf8");
const settingsPopoverSrc = readFileSync(join(ROSSI_DIR, "RossiReaderSettingsPopover.tsx"), "utf8");

const TARGET_FILES: readonly { name: string; src: string }[] = [
  { name: "RossiReaderTopBar.tsx", src: topBarSrc },
  { name: "RossiReaderBottomBar.tsx", src: bottomBarSrc },
];

const COLOR_AUDIT_FILES: readonly { name: string; src: string }[] = [
  ...TARGET_FILES,
  { name: "RossiReaderTopBarPanel.tsx", src: topBarPanelSrc },
  { name: "RossiReaderOverlayHud.tsx", src: overlayHudSrc },
  { name: "RossiUpscalePopover.tsx", src: upscalePopoverSrc },
  { name: "RossiTranslatePopover.tsx", src: translatePopoverSrc },
  { name: "RossiReaderSettingsPopover.tsx", src: settingsPopoverSrc },
];

const ALLOWED_CONTAINER_ROLES = new Set([
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
]);

const ALLOWED_ICON_COLOR_ROLES = new Set([
  "onSurface",
  "onSurfaceVariant",
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "onSecondaryContainer",
  "onTertiaryContainer",
]);

const ALLOWED_THEME_COLOR_ACCESS = new Set([
  "error",
  "onSurface",
  "onSurfaceVariant",
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiaryContainer",
  "onTertiaryContainer",
  "outline",
  "outlineVariant",
  "surface",
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
]);

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) {
    throw new Error(`Expected 6-digit hex color, got: ${hex}`);
  }
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function maxChannelSpread(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return Math.max(r, g, b) - Math.min(r, g, b);
}

describe("Rossi reader bars zero hardcoded pure-black / old-green audit", () => {
  test("neither bar nor overlay HUD contains hex colors, rgb/rgba/hsl functions, or 0xFF literals", () => {
    const colorLiteralPattern =
      /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(|0x[0-9a-fA-F]{6,8}\b/g;

    for (const file of COLOR_AUDIT_FILES) {
      const matches = file.src.match(colorLiteralPattern) ?? [];
      expect(matches, `${file.name} leaked color literals`).toEqual([]);
    }
  });

  test("neither bar nor overlay HUD contains pure-black, pure-white, or old-green utility/named colors", () => {
    const forbiddenPattern =
      /\b(?:bg-black|text-black|border-black|bg-white|text-white|border-white|bg-green|text-green|border-green)\b|["'](?:black|white|green)["']|5D7A44|3F552F|2E4121|4A6535|1B3704|314E19|ACD28B/gi;

    for (const file of COLOR_AUDIT_FILES) {
      const matches = file.src.match(forbiddenPattern) ?? [];
      expect(matches, `${file.name} leaked forbidden color token`).toEqual([]);
    }
  });

  test("neither bar uses deprecated numberOfLines or inline <svg>", () => {
    for (const file of TARGET_FILES) {
      expect(file.src).not.toContain("numberOfLines");
      expect(file.src).not.toContain("<svg");
    }
  });

  test("both bars bind dynamically to useVenireExpressiveTheme() and nsh-m3 rounded icons", () => {
    for (const file of TARGET_FILES) {
      expect(file.src).toContain("useVenireExpressiveTheme");
      expect(file.src).toContain('from "nsh-m3"');
      expect(file.src).toContain('from "nsh-m3/icons/rounded"');
    }
    expect(topBarSrc).toContain("ButtonGroup");
    expect(topBarSrc).toContain("Card");
    expect(topBarSrc).toContain("Chip");
    expect(topBarSrc).toContain("IconButton");
    expect(bottomBarSrc).toContain("ButtonGroup");
    expect(bottomBarSrc).toContain("Card");
    expect(bottomBarSrc).toContain("IconButton");
    expect(bottomBarSrc).toContain("Slider");
  });
});

describe("Rossi reader bars semantic color role contract", () => {
  test("all Card containerColor props use M3 tonal surface roles", () => {
    const rolePattern = /containerColor="([^"]+)"/g;
    for (const file of TARGET_FILES) {
      const roles = [...file.src.matchAll(rolePattern)].map((m) => m[1]);
      expect(roles.length).toBeGreaterThan(0);
      for (const role of roles) {
        expect(ALLOWED_CONTAINER_ROLES.has(role), `${file.name} unexpected containerColor=${role}`).toBe(true);
      }
    }
  });

  test("all Icon color literals and ternary branches use M3 semantic roles", () => {
    const staticColorPattern = /<Icon[^>]*\bcolor="([^"]+)"/g;
    const ternaryColorPattern = /<Icon[^>]*\bcolor=\{[^}]*\?\s*"([^"]+)"\s*:\s*"([^"]+)"\}/g;

    for (const file of TARGET_FILES) {
      const staticRoles = [...file.src.matchAll(staticColorPattern)].map((m) => m[1]);
      const ternaryRoles = [...file.src.matchAll(ternaryColorPattern)].flatMap((m) => [m[1], m[2]]);
      const allRoles = [...staticRoles, ...ternaryRoles];
      expect(allRoles.length).toBeGreaterThan(0);
      for (const role of allRoles) {
        expect(ALLOWED_ICON_COLOR_ROLES.has(role), `${file.name} unexpected Icon color=${role}`).toBe(true);
      }
    }
  });

  test("all theme().colors.* accesses reference valid reactive theme roles", () => {
    const accessPattern = /theme\(\)\.colors\.([a-zA-Z0-9_]+)/g;
    for (const file of TARGET_FILES) {
      const accessed = [...file.src.matchAll(accessPattern)].map((m) => m[1]);
      expect(accessed.length).toBeGreaterThan(0);
      for (const role of accessed) {
        expect(ALLOWED_THEME_COLOR_ACCESS.has(role), `${file.name} unknown theme role=${role}`).toBe(true);
      }
    }
  });

  test("bottom bar thumbnail strip separates active vs inactive via semantic tokens only", () => {
    expect(bottomBarSrc).toContain("theme().colors.primary");
    expect(bottomBarSrc).toContain("theme().colors.outlineVariant");
    expect(bottomBarSrc).toContain("theme().colors.primaryContainer");
    expect(bottomBarSrc).toContain("theme().colors.surfaceContainerLowest");
    expect(bottomBarSrc).toContain("theme().colors.onPrimaryContainer");
    expect(bottomBarSrc).toContain("<RossiPageThumbnail");
    const thumbnail = readFileSync(join(ROSSI_DIR, "RossiPageThumbnail.tsx"), "utf8");
    expect(thumbnail).toContain('color="onSurfaceVariant"');
    expect(bottomBarSrc).toContain("Math.max(10, props.safeAreaBottom ?? 0)");
  });
});

describe("Dark / Light / Energy theme token contrast & separation contract", () => {
  test("calm_m3e dark floating bars sit above non-pure-black canvas with >= 4.5:1 text contrast", () => {
    const dark = VENIRE_EXPRESSIVE_SURFACES.dark;
    expect(dark.canvas.toUpperCase()).not.toBe("#000000");
    expect(dark.surfaceHigh).not.toBe(dark.canvas);
    expect(dark.surfaceHighest).not.toBe(dark.surfaceHigh);
    expect(contrastRatio(dark.onSurface, dark.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark.onSurface, dark.surfaceHighest)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark.onSurfaceVariant, dark.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark.onPrimaryContainer, dark.primaryContainer)).toBeGreaterThanOrEqual(4.5);
  });

  test("calm_m3e light floating bars separate cleanly from canvas with >= 4.5:1 text contrast", () => {
    const light = VENIRE_EXPRESSIVE_SURFACES.light;
    expect(light.surfaceHigh).not.toBe(light.canvas);
    expect(light.surfaceHighest).not.toBe(light.surfaceHigh);
    expect(contrastRatio(light.onSurface, light.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(light.onSurface, light.surfaceHighest)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(light.onSurfaceVariant, light.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(light.onPrimaryContainer, light.primaryContainer)).toBeGreaterThanOrEqual(4.5);
  });

  test("Energy dark uses neutral-ink grayscale floating surfaces elevated above black canvas", () => {
    const energyDark = VENIRE_ENERGY_SURFACES.dark;
    expect(energyDark.canvas.toUpperCase()).toBe("#000000");
    expect(energyDark.surfaceHigh).not.toBe(energyDark.canvas);
    expect(energyDark.neutralTonal).not.toBe(energyDark.surfaceHigh);
    // Resting chrome stays neutral grayscale (no old-green tint leakage)
    expect(maxChannelSpread(energyDark.surfaceHigh)).toBeLessThanOrEqual(12);
    expect(maxChannelSpread(energyDark.neutralTonal)).toBeLessThanOrEqual(12);
    expect(maxChannelSpread(energyDark.neutralInk)).toBeLessThanOrEqual(8);
    expect(contrastRatio(energyDark.neutralInk, energyDark.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(energyDark.neutralInk, energyDark.neutralTonal)).toBeGreaterThanOrEqual(4.5);
  });

  test("Energy light uses neutral-ink grayscale floating surfaces elevated above white canvas", () => {
    const energyLight = VENIRE_ENERGY_SURFACES.light;
    expect(energyLight.canvas.toUpperCase()).toBe("#FFFFFF");
    expect(energyLight.surfaceHigh).not.toBe(energyLight.canvas);
    expect(energyLight.neutralTonal).not.toBe(energyLight.surfaceHigh);
    expect(maxChannelSpread(energyLight.surfaceHigh)).toBeLessThanOrEqual(12);
    expect(maxChannelSpread(energyLight.neutralTonal)).toBeLessThanOrEqual(12);
    expect(maxChannelSpread(energyLight.neutralInk)).toBeLessThanOrEqual(8);
    expect(contrastRatio(energyLight.neutralInk, energyLight.surfaceHigh)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(energyLight.neutralInk, energyLight.neutralTonal)).toBeGreaterThanOrEqual(4.5);
  });

  test("calm seed registry keeps Energy blue distinct from sage green without leaking into bar TSX", () => {
    expect(VENIRE_CALM_SEEDS.ptiloSage).not.toBe(VENIRE_CALM_SEEDS.energyBlue);
    expect(topBarSrc).not.toContain(VENIRE_CALM_SEEDS.ptiloSage);
    expect(bottomBarSrc).not.toContain(VENIRE_CALM_SEEDS.ptiloSage);
    expect(topBarSrc).not.toContain(VENIRE_CALM_SEEDS.energyBlue);
    expect(bottomBarSrc).not.toContain(VENIRE_CALM_SEEDS.energyBlue);
  });
});

describe("Rossi bars responsive layout contract regression", () => {
  test("top bar switches cleanly between mobile 2-row, desktop split, and single-row", () => {
    expect(resolveRossiTopBarLayout(390, false).rowCount).toBe(2);
    expect(resolveRossiTopBarLayout(390, false).isMobile).toBe(true);
    expect(resolveRossiTopBarLayout(1000, false).usesSpaciousSplitRow).toBe(true);
    expect(resolveRossiTopBarLayout(1320, false).isSingleRow).toBe(true);
    expect(resolveRossiTopBarLayout(1400, true).isSingleRow).toBe(false);
    expect(resolveRossiTopBarLayout(1560, true).isSingleRow).toBe(true);
  });

  test("bottom bar preserves width clamp curve and compact/desktop strip heights", () => {
    expect(resolveRossiBottomBarMaxWidth(390)).toBe(370);
    expect(resolveRossiBottomBarMaxWidth(600)).toBe(580);
    expect(resolveRossiBottomBarMaxWidth(1000)).toBe(760);
    expect(resolveRossiBottomBarMaxWidth(1920)).toBe(880);
    expect(resolveRossiBottomBarLayout(390, true).fusedStripHeight).toBe(84);
    expect(resolveRossiBottomBarLayout(390, true).moveSettingsToMoreMenu).toBe(true);
    expect(resolveRossiBottomBarLayout(1280, true).fusedStripHeight).toBe(92);
    expect(resolveRossiBottomBarLayout(1280, true).moveSettingsToMoreMenu).toBe(false);
  });
});

describe("RossiNativeReader chrome visibility & pin contract (rossi-32)", () => {
  test("toggle clears popup/panel while top/bottom visibility respects pin & hover-reveal flags and motion timing", () => {
    const readerSrc = readFileSync(join(ROSSI_DIR, "RossiNativeReader.tsx"), "utf8");
    expect(readerSrc).toContain("const showTop = () => !forceHide() && (visible() || topPinned());");
    expect(readerSrc).toContain("const showBottom = () => !forceHide() && (visible() || bottomPinned());");
    expect(readerSrc).toContain("const topRevealed = () => !forceHide() && (showTop() || topHovered());");
    expect(readerSrc).toContain("const bottomRevealed = () => !forceHide() && (showBottom() || bottomHovered());");
    expect(readerSrc).toMatch(/const toggle = \(\) => \{\s*popup\.set\(null\);\s*panel\.set\(null\);\s*if \(forceHide\(\)\) \{ forceHide\.set\(false\); visible\.set\(true\); return; \}\s*if \(visible\(\)\) hoverCtrl\.reset\(\);\s*visible\.update\(v => !v\);\s*\};/);
    expect(settingsPopoverSrc).toContain('testID="rossi-pin-top"');
    expect(settingsPopoverSrc).toContain('testID="rossi-pin-bottom"');
    expect(settingsPopoverSrc).toContain('testID="rossi-force-hide-chrome"');
    expect(settingsPopoverSrc).toContain('testID="rossi-hover-trigger-top-slider"');
    expect(settingsPopoverSrc).toContain('testID="rossi-hover-trigger-bottom-slider"');
    expect(settingsPopoverSrc).toContain('testID="rossi-hover-hide-delay-slider"');
    expect(readerSrc).toContain("<RossiReaderSettingsSheet");
    expect(readerSrc).toContain("toggleForceHideChrome: toggleForceHide");
    expect(readerSrc).toContain("onTogglePinTop={toggleTop}");
    expect(readerSrc).toContain("onTogglePinBottom={toggleBottom}");
    expect(readerSrc).toContain("opacity: topRevealed() ? 1 : 0");
    expect(readerSrc).toContain('pointerEvents: topRevealed() ? "auto" : "none"');
    expect(readerSrc).toContain("opacity: bottomRevealed() ? 1 : 0");
    expect(readerSrc).toContain('pointerEvents: bottomRevealed() ? "auto" : "none"');
    expect(readerSrc).toContain("transitionDuration: reduceMotion() ? 110 : 190");
  });
});

describe("RossiNativeReader title trim fallback & thumbnail toggle contract (rossi-44, rossi-60)", () => {
  test("rossi-44 trims title and falls back through source name/artworkId to i18n reading label", () => {
    const readerSrc = readFileSync(join(ROSSI_DIR, "RossiNativeReader.tsx"), "utf8");
    expect(readerSrc).toContain('const title = (source.kind === "local" ? source.path.split("/").pop() : source.kind === "ptilo" ? source.artworkId : `${source.comicId}/${source.chapterId}`)?.trim() || undefined;');
    expect(readerSrc).toContain('<RossiReaderTopBar title={props.title?.trim() || title || readerLabel("reading")}');
    expect(readerSrc).toContain("subtitle={scaleText()}");
    expect(readerSrc).toContain("currentPage={page()} totalPages={count()}");
  });

  test("rossi-60 wires rossi-toggle-thumbs chip and bottom bar toggle to shared toggleThumbnails handler", () => {
    const readerSrc = readFileSync(join(ROSSI_DIR, "RossiNativeReader.tsx"), "utf8");
    expect(readerSrc).toContain("preferences.showThumbnailStrip ?? true");
    expect(readerSrc).toContain('const toggleThumbnails = () => flip("showThumbnailStrip", thumbnails);');
    expect(readerSrc).toContain('readerPreferenceWriter(props.rossiPreferences, props.onSavePreferences');
    expect(settingsPopoverSrc).toContain('testID="rossi-toggle-thumbs"');
    expect(readerSrc).toContain("showThumbnailStrip: thumbnails()");
    expect(readerSrc).toContain("onToggleThumbnailStrip={toggleThumbnails}");
  });
});

describe("Rossi original progress bar RTL direction & overlay HUD contract", () => {
  test("bottom bar slider follows reading direction, uses 1-based range, discrete ticks, drag preview & jump marks", () => {
    expect(bottomBarSrc).toContain("resolveRossiProgressDirection(props.rtl)");
    expect(bottomBarSrc).toContain("direction: sliderDirection()");
    expect(bottomBarSrc).toContain("min={1}");
    expect(bottomBarSrc).toContain("ticks={shouldShowRossiSliderTicks(total())}");
    expect(bottomBarSrc).toContain('testID="rossi-slider-drag-preview"');
    expect(bottomBarSrc).toContain('testID="rossi-slider-history-back"');
    expect(bottomBarSrc).toContain('testID="rossi-slider-history-forward"');
    expect(bottomBarSrc).toContain('testID="rossi-slider-jump-marks"');
    expect(bottomBarSrc).toContain("left: props.rtl ? 10 : undefined");
  });

  test("overlay HUD mirrors 3px edge progress bar, page badge, slideshow pill & pre-translate pill", () => {
    const readerSrc = readFileSync(join(ROSSI_DIR, "RossiNativeReader.tsx"), "utf8");
    expect(overlayHudSrc).toContain("useVenireExpressiveTheme");
    expect(overlayHudSrc).toContain('testID="rossi-edge-progress-bar"');
    expect(overlayHudSrc).toContain('direction: "ltr"');
    expect(overlayHudSrc).toContain('justifyContent: props.rtl ? "flex-end" : "flex-start"');
    expect(overlayHudSrc).toContain("computeRossiEdgeProgressRatio");
    expect(overlayHudSrc).toContain("<If when={show()}>");
    expect(overlayHudSrc).not.toContain("if (!show()) return null;");
    expect(overlayHudSrc).toContain('testID="rossi-page-info-badge"');
    expect(overlayHudSrc).toContain("left: props.rtl ? 12 : undefined");
    expect(overlayHudSrc).toContain('testID="rossi-slideshow-progress"');
    expect(overlayHudSrc).toContain('testID="rossi-pre-translate-progress"');
    expect(readerSrc).toContain('const edgeProgressRtl = () => layoutLabel() !== "vertical" && directionLabel() === "rtl";');
    expect(readerSrc).toContain("rtl={edgeProgressRtl()} visible={showEdgeProgress() && !bottomRevealed()}");
    expect(settingsPopoverSrc).toContain('testID="rossi-toggle-edge-progress-glow"');
  });
});

describe("Rossi upscale & translate Bento popover contract", () => {
  test("top bar mounts RossiUpscalePopover and RossiTranslatePopover instead of flat chip rows", () => {
    expect(topBarSrc).toContain("<RossiUpscalePopover");
    expect(topBarSrc).toContain("<RossiTranslatePopover");
    expect(topBarSrc).not.toContain("rossi-upscale-book-toggle");
    expect(topBarSrc).not.toContain("rossi-translate-page-toggle");
  });

  test("upscale popover replicates Bento cards, M3 Switch, threshold group & telemetry", () => {
    expect(upscalePopoverSrc).toContain("useVenireExpressiveTheme");
    expect(upscalePopoverSrc).toContain("Switch");
    expect(upscalePopoverSrc).toContain("ButtonGroup");
    expect(upscalePopoverSrc).toContain("Card");
    expect(upscalePopoverSrc).toContain('testID="rossi-topbar-panel-upscale"');
    expect(upscalePopoverSrc).toContain('testID="rossi-upscale-book-toggle"');
    expect(upscalePopoverSrc).toContain('testID="rossi-upscale-force-toggle"');
    expect(upscalePopoverSrc).toContain('testID="rossi-upscale-denoise-toggle"');
    expect(upscalePopoverSrc).toContain('testID="rossi-upscale-compare-toggle"');
    expect(upscalePopoverSrc).toContain("reader-force-upscale-card");
    expect(upscalePopoverSrc).toContain("reader-quick-auto-upscale-switch");
  });

  test("translate popover replicates Bento cards, stage pills, LinearProgressIndicator & page strip", () => {
    expect(translatePopoverSrc).toContain("useVenireExpressiveTheme");
    expect(translatePopoverSrc).toContain("Switch");
    expect(translatePopoverSrc).toContain("ButtonGroup");
    expect(translatePopoverSrc).toContain("Card");
    expect(translatePopoverSrc).toContain("LinearProgressIndicator");
    expect(translatePopoverSrc).toContain('testID="rossi-topbar-panel-translate"');
    expect(translatePopoverSrc).toContain('testID="rossi-translate-page-toggle"');
    expect(translatePopoverSrc).toContain('testID="rossi-translate-bilingual-toggle"');
    expect(translatePopoverSrc).toContain('testID="rossi-translate-chapter-start"');
    expect(translatePopoverSrc).toContain('testID="rossi-translate-chapter-pause"');
    expect(translatePopoverSrc).toContain('testID="rossi-translate-chapter-stop"');
  });
});
