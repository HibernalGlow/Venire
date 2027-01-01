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
  VENIRE_SURFACE_TINT_TOKENS,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_ENTITY_SHAPES,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_PALETTE_PRESETS,
  VENIRE_SHAPE_TOKENS,
  VENIRE_WIDGET_CONTAINER_POOL,
  type VenireMotionRole,
} from "../packages/venire-ui/src/components/expressive";
import {
  diffMotionSnapshots,
  exportMotionConfigSnapshot,
  isMotionGpuBudgetSafe,
  parseMotionConfigSnapshot,
} from "../packages/venire-ui/src/components/expressive/motion_core_adapter";
import {
  diffShapeSnapshots,
  exportShapeConfigSnapshot,
  parseShapeConfigSnapshot,
} from "../packages/venire-ui/src/components/expressive/shape_core_adapter";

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

test("Rust Core adapters enforce motion GPU redlines and shape snapshot parity", () => {
  const richMotion = exportMotionConfigSnapshot("rich", false);
  expect(isMotionGpuBudgetSafe(richMotion.gpuBudget)).toBe(true);
  expect(richMotion.roles.length).toBe(12);
  const parsedMotion = parseMotionConfigSnapshot(JSON.stringify(richMotion));
  expect(parsedMotion).not.toBeNull();
  expect(diffMotionSnapshots(parsedMotion!, richMotion)).toEqual([]);

  const sysOffMotion = exportMotionConfigSnapshot("rich", true);
  expect(sysOffMotion.effectiveTier).toBe("off");
  expect(sysOffMotion.gpuBudget.maxConcurrentSprings).toBe(0);

  const shapeSnap = exportShapeConfigSnapshot({
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    randomIntervalSeconds: 2,
    applyBadges: false,
  });
  expect(shapeSnap.totalShapes).toBe(35);
  expect(shapeSnap.widgetPoolCount).toBe(31);
  expect(shapeSnap.config.randomIntervalSeconds).toBe(5);
  expect(shapeSnap.resolvedSurfaces.badge).toBeNull();
  expect(shapeSnap.resolvedSurfaces.hero).not.toBeNull();
  expect(shapeSnap.entityShapes.album).toBe("bun");
  const parsedShape = parseShapeConfigSnapshot(JSON.stringify(shapeSnap));
  expect(parsedShape).not.toBeNull();
  expect(diffShapeSnapshots(parsedShape!, shapeSnap)).toEqual([]);
});
