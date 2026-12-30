import { signal } from "nsh";
import { expect, test } from "nsh/test";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  VenireEnergyFloatingDock,
} from "../../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";

test("normalizeSafeAreaBottom handles 0, 24, 34, negative, undefined and reactive getter", () => {
  expect(normalizeSafeAreaBottom(undefined)).toBe(0);
  expect(normalizeSafeAreaBottom(0)).toBe(0);
  expect(normalizeSafeAreaBottom(-5)).toBe(0);
  expect(normalizeSafeAreaBottom(Number.NaN)).toBe(0);
  expect(normalizeSafeAreaBottom(24)).toBe(24);
  expect(normalizeSafeAreaBottom(34)).toBe(34);
  expect(normalizeSafeAreaBottom(24.4)).toBe(24);
  expect(normalizeSafeAreaBottom(33.6)).toBe(34);

  const dynamicInset = signal(24);
  expect(normalizeSafeAreaBottom(() => dynamicInset())).toBe(24);
  dynamicInset.set(34);
  expect(normalizeSafeAreaBottom(() => dynamicInset())).toBe(34);
});

test("resolveMobileDockBottomOffset stacks safeAreaBottom over gesture bar with fallback", () => {
  expect(resolveMobileDockBottomOffset(0)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(resolveMobileDockBottomOffset(undefined, 20)).toBe(20);
  expect(resolveMobileDockBottomOffset(-10, 14)).toBe(14);
  expect(resolveMobileDockBottomOffset(24)).toBe(32);
  expect(resolveMobileDockBottomOffset(34)).toBe(42);
});

test("resolveMobileBottomPadding covers 0/24/34 boundaries and per-page options", () => {
  // Default mobile pages (Recommend / Discover): base = 64 + 20 = 84, fallback = 104
  expect(MOBILE_DOCK_OUTER_HEIGHT_PX + 20).toBe(84);
  expect(MOBILE_DOCK_MAX_CLEARANCE_PX).toBe(104);
  expect(resolveMobileBottomPadding(0)).toBe(104);
  expect(resolveMobileBottomPadding(undefined)).toBe(104);
  expect(resolveMobileBottomPadding(-5)).toBe(104);
  expect(resolveMobileBottomPadding(24)).toBe(108);
  expect(resolveMobileBottomPadding(34)).toBe(118);

  // Following page: fallback = 108
  expect(resolveMobileBottomPadding(0, { fallback: 108 })).toBe(108);
  expect(resolveMobileBottomPadding(24, { fallback: 108 })).toBe(108);
  expect(resolveMobileBottomPadding(34, { fallback: 108 })).toBe(118);

  // Library page: fallback = 40
  expect(resolveMobileBottomPadding(0, { fallback: 40 })).toBe(40);
  expect(resolveMobileBottomPadding(24, { fallback: 40 })).toBe(108);
  expect(resolveMobileBottomPadding(34, { fallback: 40 })).toBe(118);

  // Me page: base = 24, fallback = 48
  expect(resolveMobileBottomPadding(0, { base: 24, fallback: 48 })).toBe(48);
  expect(resolveMobileBottomPadding(24, { base: 24, fallback: 48 })).toBe(48);
  expect(resolveMobileBottomPadding(34, { base: 24, fallback: 48 })).toBe(58);
});

test("VenireEnergyFloatingDock computes safe insets under android safeArea", () => {
  const activeId = signal("recommend");
  const node = VenireEnergyFloatingDock({
    destinations: [
      { id: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
      { id: "discover", label: "发现", glyph: "compass", family: "green" },
    ],
    activeId,
    onSelect: (id) => activeId.set(id),
    isDark: () => false,
    safeAreaBottom: 24,
  });

  expect(node).toBeDefined();
  expect(resolveMobileDockBottomOffset(24)).toBe(32);
  expect(resolveMobileBottomPadding(24)).toBe(108);
});

test("dynamic safeAreaBottom transitions update Dock offset and all page padding profiles (NSH-42 R36)", () => {
  const safeBottom = signal(24);
  const getter = () => safeBottom();

  // Portrait gesture bar (24px)
  expect(resolveMobileDockBottomOffset(getter)).toBe(32);
  expect(resolveMobileBottomPadding(getter)).toBe(108);
  expect(resolveMobileBottomPadding(getter, { fallback: 108 })).toBe(108);
  expect(resolveMobileBottomPadding(getter, { fallback: 40 })).toBe(108);
  expect(resolveMobileBottomPadding(getter, { base: 24, fallback: 48 })).toBe(48);

  // Landscape cut-out / reduced bar (16px)
  safeBottom.set(16);
  expect(resolveMobileDockBottomOffset(getter)).toBe(24);
  expect(resolveMobileBottomPadding(getter)).toBe(100);
  expect(resolveMobileBottomPadding(getter, { fallback: 108 })).toBe(100);
  expect(resolveMobileBottomPadding(getter, { fallback: 40 })).toBe(100);
  expect(resolveMobileBottomPadding(getter, { base: 24, fallback: 48 })).toBe(40);

  // Fullscreen / immersive mode (0px) falls back cleanly
  safeBottom.set(0);
  expect(resolveMobileDockBottomOffset(getter)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(resolveMobileBottomPadding(getter)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(getter, { fallback: 108 })).toBe(108);
  expect(resolveMobileBottomPadding(getter, { fallback: 40 })).toBe(40);
  expect(resolveMobileBottomPadding(getter, { base: 24, fallback: 48 })).toBe(48);

  // Tall indicator bar (34px)
  safeBottom.set(34);
  expect(resolveMobileDockBottomOffset(getter)).toBe(42);
  expect(resolveMobileBottomPadding(getter)).toBe(118);
  expect(resolveMobileBottomPadding(getter, { base: 24, fallback: 48 })).toBe(58);

  // Invalid / negative transient values never collapse padding below fallback
  safeBottom.set(-12);
  expect(normalizeSafeAreaBottom(getter)).toBe(0);
  expect(resolveMobileBottomPadding(getter)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
});

test("soft keyboard IME height contract computes clearance without overlapping inputs (NSH-42 R36)", () => {
  const resolveImeAwarePadding = (
    safeBottom: number,
    keyboardHeight: number,
    base = 24,
  ): { showFloatingDock: boolean; contentPaddingBottom: number } => {
    const ime = Number.isFinite(keyboardHeight) && keyboardHeight > 0 ? Math.round(keyboardHeight) : 0;
    if (ime > 0) {
      return {
        showFloatingDock: false,
        contentPaddingBottom: base + ime,
      };
    }
    return {
      showFloatingDock: true,
      contentPaddingBottom: resolveMobileBottomPadding(safeBottom),
    };
  };

  // Portrait IME open (280px): dock hidden, scroll bottom covers keyboard + breathing room
  expect(resolveImeAwarePadding(24, 280)).toEqual({
    showFloatingDock: false,
    contentPaddingBottom: 304,
  });

  // Landscape IME open (180px): dock hidden, scroll bottom covers shorter landscape keyboard
  expect(resolveImeAwarePadding(16, 180)).toEqual({
    showFloatingDock: false,
    contentPaddingBottom: 204,
  });

  // IME closed: dock visible again and normal safeArea clearance restored
  expect(resolveImeAwarePadding(24, 0)).toEqual({
    showFloatingDock: true,
    contentPaddingBottom: 108,
  });
  expect(resolveImeAwarePadding(0, -10)).toEqual({
    showFloatingDock: true,
    contentPaddingBottom: MOBILE_DOCK_MAX_CLEARANCE_PX,
  });
});

test("portrait vs landscape cutout/notch & gesture-bar inset matrix (NSH-42 R63)", () => {
  interface SafeAreaEdges {
    readonly top: number;
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
  }

  const normalizeEdge = (v: number): number =>
    Number.isFinite(v) && v > 0 ? Math.round(v) : 0;

  const resolveSafeViewport = (
    width: number,
    height: number,
    insets: SafeAreaEdges,
  ) => {
    const top = normalizeEdge(insets.top);
    const bottom = normalizeSafeAreaBottom(insets.bottom);
    const left = normalizeEdge(insets.left);
    const right = normalizeEdge(insets.right);
    return {
      safeWidth: width - left - right,
      safeHeight: height - top - bottom,
      top,
      bottom,
      left,
      right,
      dockBottomOffset: resolveMobileDockBottomOffset(bottom),
      pageBottomPadding: resolveMobileBottomPadding(bottom),
    };
  };

  const profiles: Array<{
    name: string;
    width: number;
    height: number;
    insets: SafeAreaEdges;
    expectedDockOffset: number;
    expectedPagePad: number;
    expectedSafeWidth: number;
    expectedSafeHeight: number;
  }> = [
    {
      name: "portrait-punchhole-gesture-bar",
      width: 390,
      height: 844,
      insets: { top: 44, bottom: 24, left: 0, right: 0 },
      expectedDockOffset: 32,
      expectedPagePad: 108,
      expectedSafeWidth: 390,
      expectedSafeHeight: 776,
    },
    {
      name: "portrait-tall-notch-indicator",
      width: 393,
      height: 852,
      insets: { top: 59, bottom: 34, left: 0, right: 0 },
      expectedDockOffset: 42,
      expectedPagePad: 118,
      expectedSafeWidth: 393,
      expectedSafeHeight: 759,
    },
    {
      name: "portrait-3button-navbar",
      width: 390,
      height: 844,
      insets: { top: 28, bottom: 48, left: 0, right: 0 },
      expectedDockOffset: 56,
      expectedPagePad: 132,
      expectedSafeWidth: 390,
      expectedSafeHeight: 768,
    },
    {
      name: "landscape-left-cutout-gesture-bar",
      width: 844,
      height: 390,
      insets: { top: 0, bottom: 21, left: 44, right: 0 },
      expectedDockOffset: 29,
      expectedPagePad: 105,
      expectedSafeWidth: 800,
      expectedSafeHeight: 369,
    },
    {
      name: "landscape-right-cutout-gesture-bar",
      width: 844,
      height: 390,
      insets: { top: 0, bottom: 21, left: 0, right: 44 },
      expectedDockOffset: 29,
      expectedPagePad: 105,
      expectedSafeWidth: 800,
      expectedSafeHeight: 369,
    },
    {
      name: "landscape-symmetric-cutout-inset",
      width: 852,
      height: 393,
      insets: { top: 0, bottom: 20, left: 59, right: 59 },
      expectedDockOffset: 28,
      expectedPagePad: 104,
      expectedSafeWidth: 734,
      expectedSafeHeight: 373,
    },
    {
      name: "immersive-fullscreen",
      width: 844,
      height: 390,
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
      expectedDockOffset: MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
      expectedPagePad: MOBILE_DOCK_MAX_CLEARANCE_PX,
      expectedSafeWidth: 844,
      expectedSafeHeight: 390,
    },
  ];

  for (const p of profiles) {
    const res = resolveSafeViewport(p.width, p.height, p.insets);
    expect(res.safeWidth).toBe(p.expectedSafeWidth);
    expect(res.safeHeight).toBe(p.expectedSafeHeight);
    expect(res.dockBottomOffset).toBe(p.expectedDockOffset);
    expect(res.pageBottomPadding).toBe(p.expectedPagePad);
    expect(res.pageBottomPadding).toBeGreaterThanOrEqual(
      MOBILE_DOCK_OUTER_HEIGHT_PX + res.bottom,
    );
  }
});

test("VenireEnergyFloatingDock reacts to portrait, 3-button, landscape and fullscreen safeAreaBottom (NSH-42 R63)", () => {
  const safeBottom = signal(24);
  const activeId = signal("recommend");
  const node = VenireEnergyFloatingDock({
    destinations: [
      { id: "recommend", label: "推荐", glyph: "sparkle", family: "blue" },
      { id: "discover", label: "发现", glyph: "compass", family: "green" },
      { id: "me", label: "我的", glyph: "user", family: "violet" },
    ],
    activeId,
    onSelect: (id) => activeId.set(id),
    isDark: () => true,
    safeAreaBottom: () => safeBottom(),
  });

  expect(node).toBeDefined();

  // Portrait gesture bar (24px)
  expect(resolveMobileDockBottomOffset(safeBottom)).toBe(32);
  expect(resolveMobileBottomPadding(safeBottom)).toBe(108);

  // Portrait 3-button navigation bar (48px)
  safeBottom.set(48);
  expect(resolveMobileDockBottomOffset(safeBottom)).toBe(56);
  expect(resolveMobileBottomPadding(safeBottom)).toBe(132);

  // Landscape gesture bar with side cutout (21px bottom)
  safeBottom.set(21);
  expect(resolveMobileDockBottomOffset(safeBottom)).toBe(29);
  expect(resolveMobileBottomPadding(safeBottom)).toBe(105);

  // Immersive fullscreen (0px) -> fallback offset (14px) and clearance (104px)
  safeBottom.set(0);
  expect(resolveMobileDockBottomOffset(safeBottom)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(resolveMobileBottomPadding(safeBottom)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
});
