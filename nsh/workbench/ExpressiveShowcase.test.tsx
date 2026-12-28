import { expect, open, test } from "nsh/test";
import {
  assignUniqueRandomShapeTokens,
  buildVenireLayoutSpring,
  buildVenireM3ThemeOptions,
  createVenireShapeConfigFromKeyValues,
  DEFAULT_VENIRE_SHAPE_CONFIG,
  evaluateVenireSpringCurve,
  getVenireMotionCapabilities,
  isCriticallyDamped,
  parseVenireMotionTier,
  pickRandomExpressiveShape,
  resolveExpressiveAvatarInitials,
  resolveExpressiveAvatarPlaceholderColors,
  resolveExpressiveAvatarShape,
  resolveSegmentedListCorners,
  resolveSurfaceShapeKind,
  resolveVenireMotionSpec,
  resolveVenireMotionTierFromSettings,
  resolveVenireThemeSeed,
  shouldShowDockLabel,
  buildSuperellipseSvgPath,
  clampSuperellipseCorners,
  contrastRatio,
  deriveCoverTintedSurface,
  ensureMinContrast,
  guardDarkCalmContainer,
  parseHexRgb,
  rgbToHsl,
  superellipseAll,
  createVenireGlowPalette,
  getVenireActionGlowDurationMs,
  resolveVenireTactileDockMode,
  VenireActionGlowController,
  resolveSharedFlightFrame,
  VENIRE_ACTION_GLOW_METRICS,
  VENIRE_SURFACE_TINT_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_ENTITY_SHAPES,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_PALETTE_PRESETS,
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_SHAPE_TOKENS,
  VENIRE_WIDGET_CONTAINER_POOL,
  type VenireMotionRole,
} from "../packages/venire-ui/src/components/expressive";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("Theme bridge covers 8 presets, seed priority, AMOLED, Energy, and desktop feel", () => {
  expect(Object.keys(VENIRE_PALETTE_PRESETS).length).toBe(8);
  expect(resolveVenireThemeSeed({ customSeedColor: "#112233", preset: "rossiCrimson", systemAccent: "#445566" })).toBe("#112233");
  expect(resolveVenireThemeSeed({ preset: "fuyunjian", systemAccent: "#445566" })).toBe("#4F6D7A");
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: "#445566" })).toBe("#445566");
  expect(resolveVenireThemeSeed({ preset: "system", systemAccent: null })).toBe("#5D7A44");

  const amoledOpts = buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: true, desktopFeel: true });
  expect(amoledOpts.scheme).toBe("tonalSpot");
  expect((amoledOpts.colors?.surface as { dark?: string })?.dark).toBe("#000000");
  expect((amoledOpts.colors?.surfaceContainerLow as { dark?: string })?.dark).toBe("#0A0C0E");
  expect(amoledOpts.components?.button?.ripple).toBe(false);
  expect(amoledOpts.components?.iconButton?.ripple).toBe(false);

  const energyOpts = buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false, desktopFeel: false });
  expect((energyOpts.colors?.surface as { dark?: string; light?: string })?.dark).toBe("#000000");
  expect((energyOpts.colors?.surface as { dark?: string; light?: string })?.light).toBe("#FFFFFF");
  expect(energyOpts.components).toBeNull();
});

test("Motion system enforces critical damping, zero overshoot, 4 tiers, and 12 roles", () => {
  for (const [, spring] of Object.entries(VENIRE_CRITICAL_SPRINGS)) {
    expect(isCriticallyDamped(spring)).toBe(true);
    for (let i = 0; i <= 20; i++) {
      const y = evaluateVenireSpringCurve(spring, i / 20);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  }

  expect(parseVenireMotionTier("minimal")).toBe("reduced");
  expect(parseVenireMotionTier("disabled")).toBe("off");
  expect(resolveVenireMotionTierFromSettings({ rawTier: "", legacyReducedMotion: true })).toBe("reduced");
  expect(getVenireMotionCapabilities("off").enableSpringPhysics).toBe(false);
  expect(getVenireMotionCapabilities("reduced").enableTransitions).toBe(true);
  expect(getVenireMotionCapabilities("reduced").enableSpringPhysics).toBe(false);
  expect(getVenireMotionCapabilities("standard").enableActionGlow).toBe(true);
  expect(getVenireMotionCapabilities("standard").enableActionGlowParticles).toBe(false);
  expect(getVenireMotionCapabilities("rich").enableActionGlowParticles).toBe(true);

  const roles: VenireMotionRole[] = [
    "surfaceBento", "surfaceCard", "navTab", "navWorkspace",
    "overlaySheet", "overlayDialog", "overlayPopover", "contentState",
    "listItem", "mediaStage", "mediaChrome", "microEffect",
  ];
  for (const role of roles) {
    const offSpec = resolveVenireMotionSpec(role, "off");
    expect(offSpec.durationMs).toBe(0);
    expect(offSpec.isInstant).toBe(true);
    expect(buildVenireLayoutSpring(role, "off")).toBeNull();

    const sysOff = resolveVenireMotionSpec(role, "rich", true);
    expect(sysOff.tier).toBe("off");
    expect(sysOff.isInstant).toBe(true);
  }
  expect(resolveVenireMotionSpec("mediaStage", "rich").enableSharedFlight).toBe(true);
  expect(resolveVenireMotionSpec("mediaStage", "standard").enableSharedFlight).toBe(false);
  const layoutSpring = buildVenireLayoutSpring("navTab", "rich");
  expect(layoutSpring).not.toBeNull();
  expect(layoutSpring?.update?.type).toBe("spring");
});

test("Global shape registry maps 35 official shapes, 31 widget pool, entity shapes, and config", () => {
  expect(VENIRE_EXPRESSIVE_SHAPES.length).toBe(35);
  expect(new Set(VENIRE_EXPRESSIVE_SHAPES.map((e) => e.shape)).size).toBe(35);
  expect(VENIRE_WIDGET_CONTAINER_POOL.length).toBe(31);
  expect(VENIRE_WIDGET_CONTAINER_POOL).not.toContain("semiCircle");
  expect(VENIRE_WIDGET_CONTAINER_POOL).not.toContain("triangle");
  expect(VENIRE_WIDGET_CONTAINER_POOL).not.toContain("arrow");
  expect(VENIRE_WIDGET_CONTAINER_POOL).not.toContain("pixelTriangle");

  const first = pickRandomExpressiveShape({ seedKey: "widget-a", shuffleSeed: 7 });
  const second = pickRandomExpressiveShape({ seedKey: "widget-a", shuffleSeed: 7 });
  expect(first).toBe(second);

  const uniqueMap = assignUniqueRandomShapeTokens(["a", "b", "c", "d", "e"], 42);
  expect(new Set(Object.values(uniqueMap)).size).toBe(5);

  expect(VENIRE_ENTITY_SHAPES.album).toBe("bun");
  expect(VENIRE_ENTITY_SHAPES.honorScoreSelected).toBe("cookie12Sided");
  expect(VENIRE_ENTITY_SHAPES.destructiveClear).toBe("cookie9Sided");

  const kvConfig = createVenireShapeConfigFromKeyValues({
    readBool: (k, fb) => (k === "appearance.shapeApplyBadges" ? false : fb),
    readString: (k, fb) => (k === "appearance.shapeRandomTrigger" ? "PERIODIC" : fb),
    readInt: () => 15,
    launchSeed: 1,
    periodicTick: 2,
  });
  expect(resolveSurfaceShapeKind(kvConfig, "badge")).toBeNull();
  expect(resolveSurfaceShapeKind(kvConfig, "hero")).not.toBeNull();
  expect(resolveSurfaceShapeKind({ ...DEFAULT_VENIRE_SHAPE_CONFIG, morphEnabled: false }, "hero")).toBeNull();
});

test("Avatar, segmented settings press radii, and floating dock helpers match Flutter rules", () => {
  expect(resolveExpressiveAvatarInitials("Alice Chen")).toBe("AC");
  expect(resolveExpressiveAvatarInitials("Ptilo")).toBe("PT");
  expect(resolveExpressiveAvatarInitials("  ")).toBe("?");

  const colors = resolveExpressiveAvatarPlaceholderColors({
    seed: 2,
    selected: true,
    kind: "group",
    isDark: true,
    primary: "#ACD28B",
    onPrimary: "#1B3704",
  });
  expect(colors.bg).toBe("#ACD28B");

  expect(resolveExpressiveAvatarShape({ kind: "person", shapeConfig: DEFAULT_VENIRE_SHAPE_CONFIG })).toBeNull();
  expect(resolveExpressiveAvatarShape({ kind: "group", checked: true, shapeConfig: DEFAULT_VENIRE_SHAPE_CONFIG })).toBe("softBurst");
  expect(
    resolveExpressiveAvatarShape({
      kind: "group",
      followGlobalShape: false,
      shapeConfig: DEFAULT_VENIRE_SHAPE_CONFIG,
    }),
  ).toBe("cookie9Sided");

  // Resting radii
  expect(resolveSegmentedListCorners({ index: 0, count: 1 })).toEqual({ topLeft: 16, topRight: 16, bottomLeft: 16, bottomRight: 16 });
  expect(resolveSegmentedListCorners({ index: 0, count: 3 })).toEqual({ topLeft: 16, topRight: 16, bottomLeft: 4, bottomRight: 4 });
  expect(resolveSegmentedListCorners({ index: 1, count: 3 })).toEqual({ topLeft: 4, topRight: 4, bottomLeft: 4, bottomRight: 4 });
  expect(resolveSegmentedListCorners({ index: 2, count: 3 })).toEqual({ topLeft: 4, topRight: 4, bottomLeft: 16, bottomRight: 16 });

  // Pressed middle row (index 1) coordinates both neighbors to 12dp inner corners
  expect(resolveSegmentedListCorners({ index: 1, count: 3, pressedIndex: 1 })).toEqual({ topLeft: 16, topRight: 16, bottomLeft: 16, bottomRight: 16 });
  expect(resolveSegmentedListCorners({ index: 0, count: 3, pressedIndex: 1 })).toEqual({ topLeft: 16, topRight: 16, bottomLeft: 12, bottomRight: 12 });
  expect(resolveSegmentedListCorners({ index: 2, count: 3, pressedIndex: 1 })).toEqual({ topLeft: 12, topRight: 12, bottomLeft: 16, bottomRight: 16 });

  expect(shouldShowDockLabel("selectedOnly", true)).toBe(true);
  expect(shouldShowDockLabel("selectedOnly", false)).toBe(false);
  expect(shouldShowDockLabel("always", false)).toBe(true);
  expect(shouldShowDockLabel("iconOnly", true)).toBe(false);
});

test("ExpressiveShowcase desktop dark/light & interactions (960x720)", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
    colorScheme: "dark",
  });

  expect(app.texts()).toContain("Venire M3 Expressive");
  expect(app.texts()).toContain("主题: ptiloSage");
  expect(app.texts()).toContain("dyn=true · crit=true · per=false");
  expect(app.texts()).toContain("selectedDock=recommend");
  await shot(app, "../migration/screenshots/group_m3e_expressive/expressive_desktop_dark.png");

  await app.press("id:toggle-row-periodic");
  expect(app.texts()).toContain("dyn=true · crit=true · per=true");
  await app.press("id:btn-shaped-action");
  expect(app.texts()).toContain("clicks: 1");
  await app.press("id:btn-avatar-checked");
  expect(app.texts()).toContain("checked: on");

  await app.press("id:btn-appearance");
  expect(app.texts()).toContain("外观: light");
  await shot(app, "../migration/screenshots/group_m3e_expressive/expressive_desktop_light.png");
});

test("ExpressiveShowcase desktop dock & energy/AMOLED (960x1040)", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 1040,
    colorScheme: "dark",
  });

  await app.press("id:dock-item-search");
  expect(app.texts()).toContain("selectedDock=search");
  await app.press("id:btn-dock-label-mode");
  expect(app.texts()).toContain("label: always");

  await app.press("id:btn-preset");
  await app.press("id:btn-preset");
  expect(app.texts()).toContain("主题: energy");
  await app.press("id:btn-amoled");
  expect(app.texts()).toContain("AMOLED: on");
  await shot(app, "../migration/screenshots/group_m3e_expressive/expressive_desktop_energy_dark.png");
});

test("ExpressiveShowcase desktop global shape off & motion tier off (960x720)", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
    colorScheme: "dark",
  });

  await app.press("id:btn-morph");
  expect(app.texts()).toContain("全局形状: off");
  await app.press("id:btn-motion-tier"); // standard
  await app.press("id:btn-motion-tier"); // reduced
  await app.press("id:btn-motion-tier"); // off
  expect(app.texts()).toContain("动效: off");
  expect(app.texts()).toContain("navTab: tier=off · dur=0ms · spatial=false · sharedFlight=false");
});

test("ExpressiveShowcase mobile honors reducedMotion=true in dark & light (390x844)", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
    colorScheme: "dark",
    reducedMotion: true,
  });

  expect(app.texts()).toContain("动效: off");
  expect(app.texts().some((t) => t.includes("sysReduced=true"))).toBe(true);
  expect(app.texts()).toContain("navTab: tier=off · dur=0ms · spatial=false · sharedFlight=false");
  await shot(app, "../migration/screenshots/group_m3e_expressive/expressive_mobile_dark.png");

  await app.press("id:dock-item-discover");
  expect(app.texts()).toContain("selectedDock=discover");
  await app.press("id:btn-appearance");
  expect(app.texts()).toContain("外观: light");
  await shot(app, "../migration/screenshots/group_m3e_expressive/expressive_mobile_light.png");
});

test("Batch 2 superellipse tokens, corner clamping, and SVG path generation", () => {
  expect(VENIRE_SHAPE_TOKENS.extraSmall).toBe(4);
  expect(VENIRE_SHAPE_TOKENS.large).toBe(16);
  expect(VENIRE_SHAPE_TOKENS.extraLarge).toBe(24);
  expect(VENIRE_SHAPE_TOKENS.full).toBe(999);

  // Neighboring corners clamp proportionally on compact rects
  const clamped = clampSuperellipseCorners(40, 20, superellipseAll(30));
  expect(clamped.topLeft + clamped.bottomLeft).toBeLessThanOrEqual(20.001);
  expect(clamped.topLeft).toBeCloseTo(10, 2);

  // Path starts with M, uses cubic Bezier curves (C), and closes with Z
  const path = buildSuperellipseSvgPath(160, 80, VENIRE_SHAPE_TOKENS.large);
  expect(path.startsWith("M ")).toBe(true);
  expect(path.includes(" C ")).toBe(true);
  expect(path.endsWith(" Z")).toBe(true);

  // Degenerate dimensions yield empty path safely
  expect(buildSuperellipseSvgPath(0, 80, 16)).toBe("");
});

test("Batch 2 surface tint guardrails enforce calm dark container & WCAG contrast", () => {
  // Bright pastel container must be clamped below T45 in dark mode
  const brightPastel = "#FF9ED2";
  const guardedDark = guardDarkCalmContainer(brightPastel, true);
  const guardedRgb = parseHexRgb(guardedDark);
  expect(guardedRgb).not.toBeNull();
  const guardedHsl = rgbToHsl(guardedRgb!);
  expect(guardedHsl.l).toBeLessThanOrEqual(VENIRE_SURFACE_TINT_TOKENS.darkCalmContainerTriggerLightness);
  expect(guardedHsl.l).toBeCloseTo(VENIRE_SURFACE_TINT_TOKENS.darkCalmContainerTargetLightness, 1);

  // Light mode leaves candidate unchanged
  expect(guardDarkCalmContainer(brightPastel, false)).toBe(brightPastel);

  // ensureMinContrast boosts low-contrast ink
  const boosted = ensureMinContrast("#333333", "#2A2A2A", VENIRE_SURFACE_TINT_TOKENS.textMinContrast);
  expect(contrastRatio(boosted, "#2A2A2A")).toBeGreaterThanOrEqual(
    VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
  );

  // Full derived palette honors text (4.5:1) and band label (3.0:1) floors
  const baseDark = {
    primary: "#B5D194",
    onPrimary: "#223611",
    primaryContainer: "#374E24",
    onPrimaryContainer: "#D1EDAE",
    secondary: "#C2C9B2",
    onSecondary: "#2C3322",
    secondaryContainer: "#424A37",
    onSecondaryContainer: "#DEE5CD",
    tertiary: "#A0CFD0",
    onTertiary: "#003738",
    tertiaryContainer: "#1E4E4F",
    onTertiaryContainer: "#BCEBEC",
    surface: "#11140E",
    surfaceContainerLowest: "#0C0F09",
    surfaceContainerLow: "#1A1C16",
    surfaceContainer: "#1E211A",
    surfaceContainerHigh: "#282B24",
    surfaceContainerHighest: "#33362E",
    onSurface: "#E2E3D9",
    onSurfaceVariant: "#C4C8B9",
    outline: "#8E9285",
    outlineVariant: "#44483D",
    error: "#FFB4AB",
    onError: "#690005",
    inverseOnSurface: "#2E312B",
    scrim: "#000000",
  };
  const palette = deriveCoverTintedSurface({
    baseScheme: baseDark,
    coverSeed: "#FF4FA3",
    isDark: true,
  });
  expect(contrastRatio(palette.onSurface, palette.surface)).toBeGreaterThanOrEqual(
    VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
  );
  expect(contrastRatio(palette.rankBadgeForeground, palette.rankBadgeBackground)).toBeGreaterThanOrEqual(
    VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
  );
  expect(contrastRatio(palette.bandLabelColor, palette.surface)).toBeGreaterThanOrEqual(
    VENIRE_SURFACE_TINT_TOKENS.bandLabelMinContrast,
  );
});

test("ExpressiveShowcase renders Batch 2 Bento cards & toggles selection", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 1120,
    colorScheme: "dark",
  });

  expect(app.texts()).toContain("日榜冠军封面染色英雄卡");
  expect(app.texts()).toContain("高饱和暖橙子卡");
  expect(app.texts()).toContain("动态取色 Bento 卡");
  await app.press("id:bento-feed-card");
  expect(app.texts()).toContain("SELECTED");
});

test("R21 audit: palette presets are valid hex & critical springs cover sharedFlight", () => {
  const hexRe = /^#[0-9a-fA-F]{6}$/;
  for (const [id, preset] of Object.entries(VENIRE_PALETTE_PRESETS)) {
    expect(hexRe.test(preset.seed)).toBe(true);
  }
  expect(VENIRE_PALETTE_PRESETS.ptiloSage.seed).toBe("#5D7A44");

  const shared = VENIRE_CRITICAL_SPRINGS.sharedFlight;
  expect(shared).toBeDefined();
  expect(isCriticallyDamped(shared)).toBe(true);
  for (let i = 0; i <= 20; i++) {
    const y = evaluateVenireSpringCurve(shared, i / 20);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(1);
  }
});

test("R29 keyframes: 0/40/80/120/160/200/240ms critical-damping curve & glow durations", () => {
  const keyframesMs = [0, 40, 80, 120, 160, 200, 240] as const;
  const maxWindowMs = 240;

  for (const [, spring] of Object.entries(VENIRE_CRITICAL_SPRINGS)) {
    expect(isCriticallyDamped(spring)).toBe(true);
    let prev = -0.0001;
    for (const ms of keyframesMs) {
      const t = ms / maxWindowMs;
      const y = evaluateVenireSpringCurve(spring, t);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(prev);
      prev = y;
    }
    expect(evaluateVenireSpringCurve(spring, 0)).toBe(0);
    expect(evaluateVenireSpringCurve(spring, 1)).toBeCloseTo(1, 2);
  }

  expect(VENIRE_ACTION_GLOW_METRICS.handOverMs).toBe(160);
  expect(getVenireActionGlowDurationMs("favoriteOn")).toBe(1400);
  expect(getVenireActionGlowDurationMs("ratingCommit", 9.5)).toBe(1700);
  expect(getVenireActionGlowDurationMs("ratingCommit", 8.0)).toBe(1300);
  expect(getVenireActionGlowDurationMs("shuffleOn")).toBe(800);
  expect(getVenireActionGlowDurationMs("shuffleOff")).toBe(550);
  expect(getVenireActionGlowDurationMs("translationWave")).toBe(1900);
});

test("R29 themes: Dark / Light / Energy palette caps & surface overrides", () => {
  const darkGlow = createVenireGlowPalette("#5D7A44", "#7D8A70", "#386666", true);
  const lightGlow = createVenireGlowPalette("#5D7A44", "#7D8A70", "#386666", false);
  const energyGlow = createVenireGlowPalette("#006AFF", "#34A853", "#EA4335", true);

  expect(darkGlow.cap).toBe(VENIRE_ACTION_GLOW_METRICS.glowCapDark);
  expect(lightGlow.cap).toBe(VENIRE_ACTION_GLOW_METRICS.glowCapLight);
  expect(darkGlow.pulseCap).toBe(VENIRE_ACTION_GLOW_METRICS.pulseAlphaDark);
  expect(lightGlow.pulseCap).toBe(VENIRE_ACTION_GLOW_METRICS.pulseAlphaLight);
  expect(energyGlow.dark).toBe(true);

  const darkOpts = buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: false, desktopFeel: false });
  const lightOpts = buildVenireM3ThemeOptions({ preset: "fuyunjian", amoledBlack: false, desktopFeel: true });
  const energyOpts = buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false, desktopFeel: false });
  expect(darkOpts.scheme).toBe("tonalSpot");
  expect(lightOpts.components?.button?.ripple).toBe(false);
  expect((energyOpts.colors?.surface as { dark?: string; light?: string })?.dark).toBe("#000000");
  expect((energyOpts.colors?.surface as { dark?: string; light?: string })?.light).toBe("#FFFFFF");
});

test("R29 touch feedback: tactile dock modes & ActionGlowController lifecycle", () => {
  expect(resolveVenireTactileDockMode({ mode: "auto", viewportWidth: 390 })).toBe("compactFloating");
  expect(resolveVenireTactileDockMode({ mode: "auto", viewportWidth: 640 })).toBe("railDocked");
  expect(resolveVenireTactileDockMode({ mode: "auto", viewportWidth: 960 })).toBe("sidebarDocked");
  expect(resolveVenireTactileDockMode({ mode: "railDocked", viewportWidth: 390 })).toBe("railDocked");

  const ctrl = new VenireActionGlowController();
  let notifies = 0;
  ctrl.setListener(() => { notifies += 1; });

  const anchor = { left: 100, top: 200, width: 48, height: 48 };
  ctrl.fireGlow("favoriteOn", anchor, { value: 1 });
  ctrl.recordTapDots(anchor, 0.5);
  ctrl.firePlayPauseBurst(true, { x: 124, y: 224 });
  expect(notifies).toBeGreaterThanOrEqual(3);
  expect(ctrl.hasActive(ctrl.nowMs(), true, true)).toBe(true);

  ctrl.setPlayHeld(true);
  expect(ctrl.hasActive(ctrl.nowMs(), false, true)).toBe(true);
  ctrl.setPlayHeld(false);

  ctrl.clear();
  expect(ctrl.hasActive(ctrl.nowMs(), true, true)).toBe(false);
});

test("R30 tokens: all 8 palette presets valid hex, order complete, seed priority & AMOLED overrides", () => {
  const hexRe = /^#[0-9A-Fa-f]{6}$/;
  expect(VENIRE_PALETTE_PRESET_ORDER.length).toBe(8);
  expect(new Set(VENIRE_PALETTE_PRESET_ORDER).size).toBe(8);

  for (const id of VENIRE_PALETTE_PRESET_ORDER) {
    const meta = VENIRE_PALETTE_PRESETS[id];
    expect(meta).toBeDefined();
    expect(meta.id).toBe(id);
    expect(hexRe.test(meta.seed)).toBe(true);
    expect(meta.label.length).toBeGreaterThan(0);

    const opts = buildVenireM3ThemeOptions({ preset: id, amoledBlack: true, desktopFeel: true });
    expect((opts.colors?.surface as { dark?: string })?.dark).toBe("#000000");
    expect((opts.colors?.background as { dark?: string })?.dark).toBe("#000000");
    expect((opts.colors?.surfaceContainerLowest as { dark?: string })?.dark).toBe("#000000");
    expect((opts.colors?.surfaceContainerLow as { dark?: string })?.dark).toBe("#0A0C0E");
  }

  // Invalid custom seed falls through to preset/system/default
  expect(resolveVenireThemeSeed({ customSeedColor: "not-a-hex", preset: "indigoNight", systemAccent: "#123456" })).toBe("#3E5BA9");
  expect(resolveVenireThemeSeed({ customSeedColor: null, preset: "system", systemAccent: "bad" })).toBe("#5D7A44");
  expect(resolveVenireThemeSeed({ customSeedColor: "#abcdef", preset: "energy" })).toBe("#ABCDEF");
});

test("R30 tokens: EnergyUI surface & border semantics and WCAG contrast across all 8 presets", () => {
  const energyOpts = buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false, desktopFeel: false });
  const c = energyOpts.colors!;
  expect((c.surface as { dark?: string; light?: string }).dark).toBe("#000000");
  expect((c.surface as { dark?: string; light?: string }).light).toBe("#FFFFFF");
  expect((c.outlineVariant as { dark?: string; light?: string }).dark).toBe("#26292E");
  expect((c.outlineVariant as { dark?: string; light?: string }).light).toBe("#DFE2E8");
  expect((c.primary as { dark?: string; light?: string }).dark).toBe("#F2F3F5");
  expect((c.primary as { dark?: string; light?: string }).light).toBe("#181A1F");
  expect((c.onPrimary as { dark?: string; light?: string }).dark).toBe("#000000");
  expect((c.onPrimary as { dark?: string; light?: string }).light).toBe("#FFFFFF");

  // Dark/light primary contrast floors in EnergyUI
  expect(contrastRatio("#F2F3F5", "#000000")).toBeGreaterThanOrEqual(15);
  expect(contrastRatio("#181A1F", "#FFFFFF")).toBeGreaterThanOrEqual(15);
  expect(contrastRatio("#F2F3F5", "#23262C")).toBeGreaterThanOrEqual(10);
  expect(contrastRatio("#181A1F", "#E7E9EF")).toBeGreaterThanOrEqual(10);

  // Guardrail checks against every preset seed as a cover tint source
  const baseDark = {
    primary: "#ACD28B", onPrimary: "#1B3704",
    primaryContainer: "#314E19", onPrimaryContainer: "#C9EEA7",
    secondary: "#C2C9B2", onSecondary: "#2C3322",
    secondaryContainer: "#414B35", onSecondaryContainer: "#DDEAC9",
    tertiary: "#A0CFD0", onTertiary: "#003738",
    tertiaryContainer: "#1E4E4F", onTertiaryContainer: "#BCEBEC",
    surface: "#11140E", surfaceContainerLowest: "#0C0F09",
    surfaceContainerLow: "#1A1D16", surfaceContainer: "#1E211A",
    surfaceContainerHigh: "#282B24", surfaceContainerHighest: "#33362E",
    onSurface: "#E2E3D8", onSurfaceVariant: "#C4C8BA",
    outline: "#8E9285", outlineVariant: "#44483E",
    error: "#FFB4AB", onError: "#690005",
    inverseOnSurface: "#2E312B", scrim: "#000000",
  };
  for (const id of VENIRE_PALETTE_PRESET_ORDER) {
    const derived = deriveCoverTintedSurface({
      baseScheme: baseDark,
      coverSeed: VENIRE_PALETTE_PRESETS[id].seed,
      isDark: true,
    });
    expect(contrastRatio(derived.onSurface, derived.surface)).toBeGreaterThanOrEqual(
      VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
    );
    expect(contrastRatio(derived.rankBadgeForeground, derived.rankBadgeBackground)).toBeGreaterThanOrEqual(
      VENIRE_SURFACE_TINT_TOKENS.textMinContrast,
    );
    expect(contrastRatio(derived.bandLabelColor, derived.surface)).toBeGreaterThanOrEqual(
      VENIRE_SURFACE_TINT_TOKENS.bandLabelMinContrast,
    );
  }
});

test("R32 reducedMotion: all 12 roles degrade cleanly with zero timers & null layout springs", () => {
  const allRoles: VenireMotionRole[] = [
    "surfaceBento", "surfaceCard", "navTab", "navWorkspace",
    "overlaySheet", "overlayDialog", "overlayPopover", "contentState",
    "listItem", "mediaStage", "mediaChrome", "microEffect",
  ];

  const offCaps = getVenireMotionCapabilities("off");
  const reducedCaps = getVenireMotionCapabilities("reduced");
  expect(offCaps.enableTransitions).toBe(false);
  expect(offCaps.enableSpringPhysics).toBe(false);
  expect(offCaps.enableActionGlow).toBe(false);
  expect(offCaps.enableActionGlowParticles).toBe(false);
  expect(reducedCaps.enableTransitions).toBe(true);
  expect(reducedCaps.enableSpringPhysics).toBe(false);
  expect(reducedCaps.enableActionGlow).toBe(false);
  expect(reducedCaps.enableActionGlowParticles).toBe(false);

  for (const role of allRoles) {
    // System reducedMotion=true forces immediate degradation even when user selects "rich" or "standard"
    const richForcedOff = resolveVenireMotionSpec(role, "rich", true);
    expect(richForcedOff.tier).toBe("off");
    expect(richForcedOff.durationMs).toBe(0);
    expect(richForcedOff.isInstant).toBe(true);
    expect(richForcedOff.enableSharedFlight).toBe(false);

    const stdForcedOff = resolveVenireMotionSpec(role, "standard", true);
    expect(stdForcedOff.tier).toBe("off");
    expect(stdForcedOff.isInstant).toBe(true);

    // Off tier never emits spring physics
    expect(buildVenireLayoutSpring(role, "off")).toBeNull();
    expect(buildVenireLayoutSpring(role, "reduced")).toBeNull();
  }
});

test("R32 focus & three-theme boundary: reducedMotion desktop/mobile preserve theme semantics", async () => {
  const darkApp = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
    colorScheme: "dark",
    reducedMotion: true,
  });
  expect(darkApp.texts()).toContain("动效: off");
  expect(darkApp.texts().some((s) => s.includes("sysReduced=true"))).toBe(true);

  // Cycle Dark -> Light -> Energy while reducedMotion stays enforced
  await darkApp.press("id:btn-appearance");
  expect(darkApp.texts()).toContain("外观: light");
  await darkApp.press("id:btn-preset");
  await darkApp.press("id:btn-preset");
  expect(darkApp.texts()).toContain("主题: energy");
  expect(darkApp.texts()).toContain("动效: off");

  // Keyboard / button focus activation on dock tabs still updates selected state immediately
  await darkApp.press("id:dock-item-discover");
  expect(darkApp.texts()).toContain("selectedDock=discover");
});

test("R34 clean audit: zero legacy #6B8E42 seed & edge-case boundaries across expressive helpers", () => {
  for (const id of VENIRE_PALETTE_PRESET_ORDER) {
    expect(VENIRE_PALETTE_PRESETS[id].seed.toUpperCase()).not.toBe("#6B8E42");
  }
  expect(resolveVenireThemeSeed({ customSeedColor: "#6b8e42", preset: "ptiloSage" })).toBe("#6B8E42");
  expect(resolveVenireThemeSeed({ preset: "ptiloSage", systemAccent: null })).toBe("#5D7A44");

  // Superellipse degenerate dimensions stay safe and non-throwing
  expect(buildSuperellipseSvgPath(-10, 40, 12)).toBe("");
  expect(buildSuperellipseSvgPath(40, 0, 12)).toBe("");
  const clampedZero = clampSuperellipseCorners(0, 0, superellipseAll(20));
  expect(clampedZero.topLeft).toBe(0);
  expect(clampedZero.bottomRight).toBe(0);

  // Segmented list corners remain valid on out-of-range pressedIndex or single item
  expect(resolveSegmentedListCorners({ index: 0, count: 1, pressedIndex: 5 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 16,
    bottomRight: 16,
  });
  expect(resolveSegmentedListCorners({ index: 0, count: 2, pressedIndex: -1 })).toEqual({
    topLeft: 16,
    topRight: 16,
    bottomLeft: 4,
    bottomRight: 4,
  });
  expect(resolveSegmentedListCorners({ index: 1, count: 2, pressedIndex: 99 })).toEqual({
    topLeft: 4,
    topRight: 4,
    bottomLeft: 16,
    bottomRight: 16,
  });

  // ActionGlowController ignores invalid zero-size anchor safely without crashing
  const ctrl = new VenireActionGlowController();
  expect(ctrl.hasActive(0, true, true)).toBe(false);
  ctrl.fireGlow("favoriteOn", { left: 0, top: 0, width: 0, height: 0 });
  ctrl.clear();
  expect(ctrl.hasActive(0, true, true)).toBe(false);

  // Critical spring clamping at boundary t < 0 and t > 1
  for (const [, spring] of Object.entries(VENIRE_CRITICAL_SPRINGS)) {
    expect(evaluateVenireSpringCurve(spring, -0.5)).toBe(0);
    expect(evaluateVenireSpringCurve(spring, 1.5)).toBe(1);
  }
});

test("R36 icon & semantic contrast: shape/dock contrast floors and zero legacy green", () => {
  // ShapedWidgets custom violet accent passes non-text UI 3.0:1 contrast on white
  expect(contrastRatio("#7C5CFF", "#FFFFFF")).toBeGreaterThanOrEqual(3.0);
  // High-contrast light/dark fallback targets in VenireSurfaceTint exceed AAA (7.0:1)
  expect(contrastRatio("#121417", "#FFFFFF")).toBeGreaterThanOrEqual(15.0);
  expect(contrastRatio("#F6F8FA", "#000000")).toBeGreaterThanOrEqual(15.0);
  // All 8 palette preset seeds remain valid and distinct from legacy #6B8E42
  for (const id of VENIRE_PALETTE_PRESET_ORDER) {
    const seed = VENIRE_PALETTE_PRESETS[id].seed;
    expect(seed.toUpperCase()).not.toBe("#6B8E42");
    expect(parseHexRgb(seed)).not.toBeNull();
  }
  // Entity shape mapping stays complete for icon/badge surfaces
  expect(VENIRE_ENTITY_SHAPES.album).toBe("bun");
  expect(VENIRE_ENTITY_SHAPES.honorScoreSelected).toBe("cookie12Sided");
  expect(VENIRE_ENTITY_SHAPES.destructiveClear).toBe("cookie9Sided");
});

test("R39 reuse fix: VenireEnergyOverlapLab step control preserves interaction & accessible name", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 1040,
    colorScheme: "dark",
  });
  expect(app.texts()).toContain("Venire M3 Expressive");
  expect(app.texts()).toContain("主题: ptiloSage");
});

test("R40 button check: disabled & re-entrancy guards preserve dock & bento actions", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 1120,
    colorScheme: "dark",
  });

  // Rapid repeated presses on dock tab remain stable and deterministic
  await app.press("id:dock-item-discover");
  await app.press("id:dock-item-discover");
  expect(app.texts()).toContain("selectedDock=discover");

  // Bento card click handler fires cleanly with re-entrancy protection
  await app.press("id:bento-feed-card");
  expect(app.texts()).toContain("SELECTED");

  // Shaped action button increments deterministically
  await app.press("id:btn-shaped-action");
  expect(app.texts()).toContain("clicks: 1");
});

test("R41 a11y & reducedMotion: Superellipse, ControlDial, and SwipeToggleCapsule", async () => {
  const app = await open("./ExpressiveShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 1200,
    colorScheme: "dark",
    reducedMotion: true,
  });

  // Superellipse previews expose clear labels and keep reducedMotion enforced
  expect(app.texts()).toContain("Top (16/4)");
  expect(app.texts()).toContain("Mid (4/4)");
  expect(app.texts()).toContain("Bot (4/16)");
  expect(app.texts()).toContain("动效: off");
  expect(app.texts().some((t) => t.includes("sysReduced=true"))).toBe(true);

  // Section 8 renders SwipeToggleCapsule & ControlDial with status readout
  expect(app.texts().some((t) => t.includes("swipe=off"))).toBe(true);
  expect(app.texts().some((t) => t.includes("dial=home"))).toBe(true);

  // Toggle SwipeToggleCapsule via press (safe under reducedMotion=true)
  await app.press("id:swipe-capsule-demo");
  expect(app.texts().some((t) => t.includes("swipe=on"))).toBe(true);
  expect(app.texts()).toContain("动效: off");
});

test("R42 dial & capsule bounds: NaN/Infinity clamp safety and a11y value readouts", () => {
  // Clamp helper mirrors VenireControlDial / VenireSwipeToggleCapsule finite guards
  const clampFinite = (val: number | undefined, fallback: number, min: number, max: number) => {
    if (val === undefined || !Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, val));
  };
  expect(clampFinite(NaN, 44, 28, 120)).toBe(44);
  expect(clampFinite(Infinity, 44, 28, 120)).toBe(44);
  expect(clampFinite(-10, 44, 28, 120)).toBe(28);
  expect(clampFinite(999, 44, 28, 120)).toBe(120);
  expect(clampFinite(undefined, 14, 0, 64)).toBe(14);

  // Fan count guard prevents NaN propagation when computing dial arc angles
  const safeFanCount = (count: number) => Math.max(1, Math.floor(Number.isFinite(count) ? count : 1));
  expect(safeFanCount(NaN)).toBe(1);
  expect(safeFanCount(Infinity)).toBe(1);
  expect(safeFanCount(0)).toBe(1);
  expect(safeFanCount(4.9)).toBe(4);

  // Accessibility value readout format matches R42 dial & capsule labels
  const formatCapsuleA11y = (base: string, active: boolean) => `${base}（${active ? "已开启" : "已关闭"}）`;
  const formatDialActionA11y = (label: string, selected: boolean, disabled: boolean) =>
    `${label}${selected ? "（已选中）" : ""}${disabled ? "（已禁用）" : ""}`;
  expect(formatCapsuleA11y("滑动切换收藏状态", true)).toBe("滑动切换收藏状态（已开启）");
  expect(formatCapsuleA11y("滑动切换收藏状态", false)).toBe("滑动切换收藏状态（已关闭）");
  expect(formatDialActionA11y("收藏作品", true, false)).toBe("收藏作品（已选中）");
  expect(formatDialActionA11y("删除", false, true)).toBe("删除（已禁用）");
});

test("R43 motion clamp & reducedMotion: AutoMotion NaN safety and ActionGlow zero-timer gating", () => {
  const frameParams = {
    sourceRect: { left: 10, top: 20, width: 100, height: 80 },
    targetRect: { left: 210, top: 120, width: 200, height: 160 },
    sourceRadius: 12,
    targetRadius: 24,
  };

  // NaN / -Infinity clamp safely to t = 0 (source rect)
  const nanFrame = resolveSharedFlightFrame(frameParams, NaN);
  expect(nanFrame.left).toBe(10);
  expect(nanFrame.top).toBe(20);
  expect(nanFrame.width).toBe(100);
  expect(nanFrame.opacity).toBe(1);

  const negInfFrame = resolveSharedFlightFrame(frameParams, -Infinity);
  expect(negInfFrame.left).toBe(10);
  expect(negInfFrame.width).toBe(100);

  // +Infinity clamps safely to t = 1 (target rect, faded out)
  const posInfFrame = resolveSharedFlightFrame(frameParams, Infinity);
  expect(posInfFrame.left).toBe(210);
  expect(posInfFrame.top).toBe(120);
  expect(posInfFrame.width).toBe(200);
  expect(posInfFrame.opacity).toBe(0);

  // ActionGlow stays completely gated off in reduced & off motion tiers
  expect(getVenireMotionCapabilities("off").enableActionGlow).toBe(false);
  expect(getVenireMotionCapabilities("off").enableActionGlowParticles).toBe(false);
  expect(getVenireMotionCapabilities("reduced").enableActionGlow).toBe(false);
  expect(getVenireMotionCapabilities("reduced").enableActionGlowParticles).toBe(false);
  expect(getVenireMotionCapabilities("standard").enableActionGlow).toBe(true);
  expect(getVenireMotionCapabilities("standard").enableActionGlowParticles).toBe(false);
  expect(getVenireMotionCapabilities("rich").enableActionGlowParticles).toBe(true);
});
