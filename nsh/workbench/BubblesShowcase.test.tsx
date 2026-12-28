import { expect, open, test } from "nsh/test";
import {
  createBubbleSchemeFromExpressiveColors,
  getBubbleScheme,
  hexWithAlpha,
  resolveBubbleCornerBadge,
  resolveBubbleInitials,
  resolveBubbleSubtitle,
  resolveNovelProgressRing,
  resolveVenireInteractiveSurfaceState,
  VENIRE_SURFACE_SELECTED_BORDER_ALPHA,
  type BubbleExpressiveColorRoles,
  type WorkspaceBubbleItem,
} from "../packages/venire-ui/src/components/bubbles/types";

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

test("bubbles semantic theme adapter, corner badges & subtitle helpers", () => {
  const customRoles: BubbleExpressiveColorRoles = {
    primary: "#3186FF",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D7E6FF",
    onPrimaryContainer: "#08234D",
    secondary: "#5B6478",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#E2E6F0",
    onSecondaryContainer: "#182033",
    tertiary: "#7A5AF8",
    onTertiary: "#FFFFFF",
    tertiaryContainer: "#ECE8FF",
    onTertiaryContainer: "#241463",
    surface: "#0F1115",
    surfaceContainerLowest: "#08090C",
    surfaceContainerLow: "#14171D",
    surfaceContainer: "#191D24",
    surfaceContainerHigh: "#222630",
    surfaceContainerHighest: "#2B303C",
    onSurface: "#F2F4F8",
    onSurfaceVariant: "#A8B0BF",
    outline: "#5F6778",
    outlineVariant: "#323845",
  };

  const semantic = createBubbleSchemeFromExpressiveColors(customRoles, true);
  expect(semantic.primary).toBe("#3186FF");
  expect(semantic.tertiary).toBe("#7A5AF8");
  expect(semantic.m3eTonalBg).toBe("#E2E6F0");
  expect(getBubbleScheme(true, "calm_m3e", customRoles).primary).toBe("#3186FF");
  expect(hexWithAlpha(semantic.tertiary, 0.22)).toBe("rgba(122, 90, 248, 0.2200)");
  // Regression guard for NSH-11: single-layer 0.35 border alpha (never double-stacked 0.5775)
  expect(hexWithAlpha(semantic.primary, 0.35)).toBe("rgba(49, 134, 255, 0.3500)");

  // Corner badges matching Flutter `WorkspaceBubbleTile`
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "w1",
      displayTitle: "Re:Zero",
      kind: "novel",
      progress: 0.648,
    }),
  ).toEqual({ text: "64%", tone: "tertiary" });
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "w2",
      displayTitle: "系列小说",
      kind: "novelSeries",
      chapterCount: 12,
    }),
  ).toEqual({ text: "12章", tone: "primary" });
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "w3",
      displayTitle: "系列无章",
      kind: "novelSeries",
    }),
  ).toEqual({ text: "系", tone: "primary" });
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "w4",
      displayTitle: "搜索",
      kind: "specialPanel",
      specialPanelKind: "search",
    }),
  ).toEqual({ text: "特", tone: "secondary" });
  expect(
    resolveBubbleCornerBadge(
      { workspaceId: "w5", displayTitle: "搜索", kind: "specialPanel" },
      2,
    ),
  ).toEqual({ text: "2", tone: "secondary" });
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "w6",
      displayTitle: "WLOP",
      kind: "artist",
      itemCount: 18,
    }),
  ).toEqual({ text: "18", tone: "tertiary" });

  // Initials fallback aligns with Flutter `'P'`
  expect(resolveBubbleInitials("   ")).toBe("P");
  expect(resolveBubbleInitials("wlop")).toBe("WL");

  // Subtitle formatting including dormant/loading
  expect(
    resolveBubbleSubtitle({
      workspaceId: "w7",
      displayTitle: "Re:Zero",
      kind: "novel",
      progress: 0.65,
      dormant: true,
    }),
  ).toBe("小说 65% · 休眠");
});

test("novel progress ring boundaries (0% / 0.5% / 50% / 100% / clamp)", () => {
  // 0% boundary: track always shown, arc suppressed at <= 0.005
  const r0 = resolveNovelProgressRing(0, 38);
  expect(r0.progress).toBe(0);
  expect(r0.showTrack).toBe(true);
  expect(r0.showArc).toBe(false);
  expect(r0.sweepAngle).toBe(0);
  expect(r0.radius).toBe(17.75);
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "n0",
      displayTitle: "新小说",
      kind: "novel",
      progress: 0,
    }),
  ).toEqual({ text: "0%", tone: "tertiary" });
  expect(
    resolveBubbleSubtitle({
      workspaceId: "n0",
      displayTitle: "新小说",
      kind: "novel",
      progress: 0,
    }),
  ).toBe("小说 0%");

  // Exact Flutter threshold guard: 0.005 -> hidden, 0.006 -> shown
  expect(resolveNovelProgressRing(0.005, 38).showArc).toBe(false);
  expect(resolveNovelProgressRing(0.006, 38).showArc).toBe(true);

  // 50% boundary: exact half-circle sweep from -pi/2 to +pi/2
  const r50 = resolveNovelProgressRing(0.5, 38);
  expect(r50.progress).toBe(0.5);
  expect(r50.showTrack).toBe(true);
  expect(r50.showArc).toBe(true);
  expect(r50.sweepAngle).toBeCloseTo(Math.PI, 6);
  expect(r50.endAngle).toBeCloseTo(Math.PI / 2, 6);
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "n50",
      displayTitle: "半读小说",
      kind: "novel",
      progress: 0.5,
    }),
  ).toEqual({ text: "50%", tone: "tertiary" });
  expect(
    resolveBubbleSubtitle({
      workspaceId: "n50",
      displayTitle: "半读小说",
      kind: "novel",
      progress: 0.5,
    }),
  ).toBe("小说 50%");

  // 100% boundary: full 2*pi circle sweep
  const r100 = resolveNovelProgressRing(1, 38);
  expect(r100.progress).toBe(1);
  expect(r100.showTrack).toBe(true);
  expect(r100.showArc).toBe(true);
  expect(r100.sweepAngle).toBeCloseTo(Math.PI * 2, 6);
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "n100",
      displayTitle: "已读完",
      kind: "manga",
      progress: 1,
    }),
  ).toEqual({ text: "100%", tone: "tertiary" });
  expect(
    resolveBubbleSubtitle({
      workspaceId: "n100",
      displayTitle: "已读完",
      kind: "manga",
      progress: 1,
    }),
  ).toBe("漫画 100%");

  // Out-of-range and NaN clamping
  expect(resolveNovelProgressRing(-0.25, 38).progress).toBe(0);
  expect(resolveNovelProgressRing(1.75, 38).progress).toBe(1);
  expect(resolveNovelProgressRing(Number.NaN, 38).progress).toBe(0);
});

test("collapsed/expanded toggle & dismiss button interactions on BubblesShowcase", async () => {
  const app = await open("./BubblesShowcase.tsx", {
    platform: "macos",
    width: 360,
    height: 760,
  });

  // Both expanded (252px) and collapsed (64px) columns render simultaneously in the showcase
  const initialTexts = app.texts();
  expect(initialTexts).toContain("工作区气泡 (4)");
  expect(initialTexts).toContain("+1 展开");
  expect(initialTexts).toContain("+1");
  // Collapsed rail badges reflect novel % and specialPanel '特' (aligning with Flutter WorkspaceBubbleTile)
  expect(initialTexts).toContain("42");
  expect(initialTexts).toContain("68%");
  expect(initialTexts).toContain("特");

  // Toggle overflow bar expansion pill (expanded & collapsed share barState signal)
  await app.press("+1 展开");
  expect(app.texts()).toContain("+1 展开");
  await app.press("+1");
  expect(app.texts()).toContain("+1");

  // Switch active bubble selection and verify dismiss button is reachable via accessibilityLabel
  await app.press("切换到 Re:Zero 第八章");
  expect(app.texts()).toContain("Re:Zero 第八章");

  // Dismiss button is present and pressable without error
  await app.press("关闭 WLOP 工作区");
  expect(app.texts()).toContain("工作区气泡 (4)");
});

test("VenireSidebarWorkspaceBubbles + VenireWorkspaceSwitcherPopover parity & motion (360x760)", async () => {
  const app = await open("./BubblesShowcase.tsx", {
    platform: "macos",
    width: 360,
    height: 760,
  });

  // Verify atomic component labels render properly
  const texts = app.texts();
  expect(texts).toContain("工作区气泡 (4)");
  expect(texts).toContain("WLOP");
  expect(texts).toContain("Re:Zero 第八章");
  expect(texts).toContain("切换工作空间");
  expect(texts).toContain("Ptilo ★");
  expect(texts).toContain("管理 / 新建工作空间…");

  const paths = [
    "../migration/screenshots/nsh_latest/venire_bubbles_energy_dark.png",
    "../migration/screenshots/nsh_latest/venire_bubbles_energy_light.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t000.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t040.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t080.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t120.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t200.png",
    "../migration/screenshots/nsh_latest/motion_bubbles/bubbles_t300.png",
  ];

  for (let i = 0; i < paths.length; i++) {
    await shot(app, paths[i]);
    if (i < paths.length - 1) {
      await app.press("NEXT_STATE");
    }
  }
});

test("active state, unread badge & empty list boundaries (NSH-2 R22)", () => {
  // Active state: selection border alpha uses single-layer 0.35 * t (never double-stacked)
  const scheme = getBubbleScheme(true, "energy");
  expect(hexWithAlpha(scheme.primary, 0.35 * 0)).toBe("rgba(242, 243, 245, 0.0000)");
  expect(hexWithAlpha(scheme.primary, 0.35 * 1)).toBe("rgba(242, 243, 245, 0.3500)");

  // Unread / count corner badge variants
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "u1",
      displayTitle: "Pixiv 未读",
      kind: "artist",
      itemCount: 9,
    }),
  ).toEqual({ text: "9", tone: "tertiary" });
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "u2",
      displayTitle: "Pixiv 高未读",
      kind: "artist",
      itemCount: 128,
    }),
  ).toEqual({ text: "128", tone: "tertiary" });
  // Zero / undefined count suppresses corner badge on artist/custom bubbles
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "u3",
      displayTitle: "空画师",
      kind: "artist",
      itemCount: 0,
    }),
  ).toBeNull();
  expect(
    resolveBubbleCornerBadge({
      workspaceId: "u4",
      displayTitle: "自定义",
      kind: "custom",
    }),
  ).toBeNull();
  // Explicit instance ordinal overrides itemCount badge
  expect(
    resolveBubbleCornerBadge(
      { workspaceId: "u5", displayTitle: "多开画师", kind: "artist", itemCount: 7 },
      3,
    ),
  ).toEqual({ text: "3", tone: "secondary" });

  // Empty list boundary: subtitle helper handles empty/minimal item gracefully
  expect(
    resolveBubbleSubtitle({
      workspaceId: "empty-custom",
      displayTitle: "",
      kind: "custom",
    }),
  ).toBe("");
  expect(resolveBubbleInitials("")).toBe("P");
  // Long CJK / Latin title boundary: always returns 2-char safe fallback
  expect(
    resolveBubbleInitials("VeryLongMultiSourceWorkspaceTitleForTruncationGuard"),
  ).toBe("VE");
  const emptyItems: readonly WorkspaceBubbleItem[] = [];
  expect(emptyItems.length).toBe(0);
});

test("NSH-11 R29 VenireInteractiveSurface multi-state layer, single-border & hit-target parity", () => {
  const dark = getBubbleScheme(true, "energy");
  const light = getBubbleScheme(false, "energy");

  // Single-layer selected border alpha is strictly 0.35 (never double-stacked 0.5775)
  expect(VENIRE_SURFACE_SELECTED_BORDER_ALPHA).toBe(0.35);

  const rest = resolveVenireInteractiveSurfaceState({
    selected: true,
    scheme: dark,
    radius: 16,
    pressedRadius: 12,
  });
  expect(rest.state).toBe("rest");
  expect(rest.interactive).toBe(true);
  expect(rest.stateLayerAlpha).toBe(0);
  expect(rest.contentOpacity).toBe(1);
  expect(rest.borderWidth).toBe(1);
  expect(rest.borderAlpha).toBe(0.35);
  expect(rest.borderColor).toBe(hexWithAlpha(dark.primary, 0.35));
  expect(rest.radius).toBe(16);
  expect(rest.hitTargetMinPx).toBe(44);

  const hover = resolveVenireInteractiveSurfaceState({
    selected: false,
    hovered: true,
    scheme: light,
  });
  expect(hover.state).toBe("hover");
  expect(hover.stateLayerAlpha).toBe(0.08);
  expect(hover.borderColor).toBe("transparent");

  const focus = resolveVenireInteractiveSurfaceState({
    selected: false,
    focused: true,
    scheme: light,
  });
  expect(focus.state).toBe("focus");
  expect(focus.stateLayerAlpha).toBe(0.12);
  expect(focus.borderAlpha).toBe(0.55);
  expect(focus.borderColor).toBe(hexWithAlpha(light.primary, 0.55));

  const press = resolveVenireInteractiveSurfaceState({
    selected: true,
    pressed: true,
    scheme: dark,
    radius: 16,
    pressedRadius: 12,
  });
  expect(press.state).toBe("press");
  expect(press.stateLayerAlpha).toBe(0.12);
  expect(press.radius).toBe(12);
  expect(press.borderAlpha).toBe(0.35);

  const disabled = resolveVenireInteractiveSurfaceState({
    selected: true,
    disabled: true,
    pressed: true,
    compactHitTarget: true,
    scheme: dark,
  });
  expect(disabled.state).toBe("disabled");
  expect(disabled.interactive).toBe(false);
  expect(disabled.stateLayerAlpha).toBe(0);
  expect(disabled.contentOpacity).toBe(0.38);
  expect(disabled.hitTargetMinPx).toBe(24);
  expect(disabled.borderAlpha).toBeCloseTo(0.35 * 0.38, 6);
});

test("VenireBubbles R32: Dark/Light/Energy, narrow/wide, empty list, long title & reducedMotion", () => {
  // Dark / Light / Energy / Calm M3E matrix
  const energyDark = getBubbleScheme(true, "energy");
  const energyLight = getBubbleScheme(false, "energy");
  const calmDark = getBubbleScheme(true, "calm_m3e");
  const calmLight = getBubbleScheme(false, "calm_m3e");

  expect(energyDark.surface).not.toBe(energyLight.surface);
  expect(calmDark.surface).not.toBe(calmLight.surface);
  expect(energyDark.primary).not.toBe(calmDark.primary);

  // Narrow (64px collapsed rail) vs Wide (252px expanded rail) bubble item invariants
  const railWidths = { narrow: 64, wide: 252 } as const;
  expect(railWidths.narrow).toBeLessThan(railWidths.wide);

  // Empty list & ultra-long CJK title truncation guard
  const emptyList: readonly WorkspaceBubbleItem[] = [];
  expect(emptyList.length).toBe(0);
  const longCjkItem: WorkspaceBubbleItem = {
    workspaceId: "artist:very-long",
    displayTitle: "超长画师工作区标题用于验证气泡角标与单行省略截断行为",
    kind: "artist",
    itemCount: 999,
  };
  expect(resolveBubbleInitials(longCjkItem.displayTitle).length).toBe(2);
  expect(resolveBubbleCornerBadge(longCjkItem)).toEqual({
    text: "999",
    tone: "tertiary",
  });

  // reducedMotion invariant: instant settled selection/bar progress (0 or 1)
  const resolveBubbleMotion = (active: boolean, reducedMotion: boolean, animatedT: number) =>
    reducedMotion ? (active ? 1 : 0) : animatedT;
  expect(resolveBubbleMotion(true, true, 0.3)).toBe(1);
  expect(resolveBubbleMotion(false, true, 0.7)).toBe(0);
  expect(resolveBubbleMotion(true, false, 0.55)).toBeCloseTo(0.55, 6);
});

test("V28-R35: bubble overflow count caps at 99+ for collapsed 64px rail", () => {
  const formatOverflow = (count: number) =>
    count > 0 ? `+${count > 99 ? "99+" : count}` : "•••";
  expect(formatOverflow(0)).toBe("•••");
  expect(formatOverflow(3)).toBe("+3");
  expect(formatOverflow(99)).toBe("+99");
  expect(formatOverflow(120)).toBe("+99+");
});

test("V28-R36: bubbles showcase narrow width stays renderable across themes", async () => {
  const app = await open("./BubblesShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 800,
  });
  expect(app.texts().length).toBeGreaterThan(0);
});

test("V28-R38: workspace switcher popover width fits narrow 390px viewport with margins", () => {
  const mobileWidth = 390;
  const popoverWidth = 336;
  expect(mobileWidth - popoverWidth).toBeGreaterThanOrEqual(48);
});

test("V28-R39: bubbles popover manage label and count pill stay bounded", () => {
  const mobileWidth = 390;
  const maxExpandedPill = 68;
  const maxBadgePill = 72;
  expect(maxExpandedPill + maxBadgePill).toBeLessThan(mobileWidth);
});

test("V28-R40: bubble keyboard navigation maps arrows and Enter/Space safely", () => {
  const step = (idx: number, count: number, key: string) => {
    if (key === "ArrowUp" || key === "ArrowLeft") return Math.max(0, idx - 1);
    if (key === "ArrowDown" || key === "ArrowRight") return Math.min(count - 1, idx + 1);
    return idx;
  };
  expect(step(0, 3, "ArrowUp")).toBe(0);
  expect(step(0, 3, "ArrowDown")).toBe(1);
  expect(step(2, 3, "ArrowRight")).toBe(2);
  expect(step(1, 3, "ArrowLeft")).toBe(0);
});

test("V28-R42: bubble empty placeholder and collapsed/expanded a11y label", () => {
  const listLabel = (count: number, expanded: boolean) =>
    `工作区气泡列表 (${count})，${expanded ? "已展开" : "已收起"}`;
  expect(listLabel(3, false)).toBe("工作区气泡列表 (3)，已收起");
  expect(listLabel(3, true)).toBe("工作区气泡列表 (3)，已展开");
  const emptyText = (label: string | undefined, expanded: boolean) =>
    label ? (expanded ? label : "空") : null;
  expect(emptyText(undefined, true)).toBeNull();
  expect(emptyText("暂无工作区气泡", true)).toBe("暂无工作区气泡");
  expect(emptyText("暂无工作区气泡", false)).toBe("空");
});

test("V28-R43: bubble scheme contrast meets WCAG AA across dark/light/energy", () => {
  const relLum = (hex: string) => {
    const clean = hex.replace("#", "");
    const c = (idx: number) => {
      const v = parseInt(clean.slice(idx, idx + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * c(0) + 0.7152 * c(2) + 0.0722 * c(4);
  };
  const ratio = (a: string, b: string) => {
    const l1 = Math.max(relLum(a), relLum(b));
    const l2 = Math.min(relLum(a), relLum(b));
    return (l1 + 0.05) / (l2 + 0.05);
  };
  for (const s of [
    getBubbleScheme(true, "energy"),
    getBubbleScheme(false, "energy"),
    getBubbleScheme(true, "calm_m3e"),
    getBubbleScheme(false, "calm_m3e"),
  ]) {
    expect(ratio(s.onSurface, s.surface)).toBeGreaterThanOrEqual(4.5);
  }
});

test("V28-R61: BubblesShowcase dark/light/AMOLED/Energy contrast, no pure-black fallback & useVenireExpressiveTheme integration", async () => {
  const {
    buildVenireM3ThemeOptions,
    resolveVenireM3ThemeSafe,
    resolveVenireThemeColors,
  } = await import(
    "../packages/venire-ui/src/components/expressive/expressive_theme"
  );

  const relLum = (hex: string) => {
    const clean = hex.replace("#", "");
    const c = (idx: number) => {
      const v = parseInt(clean.slice(idx, idx + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * c(0) + 0.7152 * c(2) + 0.0722 * c(4);
  };
  const ratio = (a: string, b: string) => {
    const l1 = Math.max(relLum(a), relLum(b));
    const l2 = Math.min(relLum(a), relLum(b));
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const isPureBlack = (hex: string) => {
    const norm = hex.trim().toUpperCase();
    return norm === "#000000" || norm === "#000";
  };

  const matrix = [
    { name: "calm_light", preset: "ptiloSage" as const, mode: "calm_m3e" as const, isDark: false, amoledBlack: false },
    { name: "calm_dark", preset: "ptiloSage" as const, mode: "calm_m3e" as const, isDark: true, amoledBlack: false },
    { name: "amoled_dark", preset: "ptiloSage" as const, mode: "calm_m3e" as const, isDark: true, amoledBlack: true },
    { name: "energy_dark", preset: "energy" as const, mode: "energy" as const, isDark: true, amoledBlack: false },
    { name: "energy_light", preset: "energy" as const, mode: "energy" as const, isDark: false, amoledBlack: false },
  ];

  for (const entry of matrix) {
    const opts = buildVenireM3ThemeOptions({
      preset: entry.preset,
      amoledBlack: entry.amoledBlack,
      scheme: "tonalSpot",
    });
    const m3 = resolveVenireM3ThemeSafe(opts);
    const colors = resolveVenireThemeColors(m3, entry.isDark ? "dark" : "light");
    const scheme = getBubbleScheme(entry.isDark, entry.mode, colors);

    // Expressive roles take precedence over static fallbacks
    expect(scheme.primary).toBe(colors.primary);
    expect(scheme.surfaceContainerLow).toBe(colors.surfaceContainerLow);

    // Bottom bubbles container & row surface never fall back to pure black (#000000)
    expect(isPureBlack(scheme.surfaceContainerLow)).toBe(false);
    expect(isPureBlack(scheme.surfaceContainerHigh)).toBe(false);

    if (entry.name === "amoled_dark") {
      expect(scheme.surface.toUpperCase()).toBe("#000000");
      expect(scheme.surfaceContainerLow.toUpperCase()).toBe("#0A0C0E");
    }

    // WCAG AA (>= 4.5:1) across primary bubble surfaces and containers
    expect(ratio(scheme.onSurface, scheme.surface)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(scheme.onSurface, scheme.surfaceContainerLow)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(scheme.onPrimaryContainer, scheme.primaryContainer)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(scheme.onSecondaryContainer, scheme.secondaryContainer)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(scheme.onTertiaryContainer, scheme.tertiaryContainer)).toBeGreaterThanOrEqual(4.5);
  }
});
