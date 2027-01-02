import { describe, expect, test } from "bun:test";
import {
  computeVenireSheetGeometry,
  resolveVenireSheetDetentIndex,
  resolveVenireSheetFractionForIndex,
  settleSheetFraction,
  stepSheetFractionDown,
  stepSheetFractionUp,
  toggleSheetFullscreenFraction,
  VENIRE_M3_SHEET_DETENTS,
  VENIRE_SHEET_DETENTS,
  VENIRE_SHEET_INITIAL_FRACTION,
  VENIRE_SHEET_SIDEBAR_BREAKPOINT,
} from "./venire_expandable_sheet_contract";

describe("VenireExpandableSheet 3-tier detent & responsive geometry contract", () => {
  test("initial fraction is 0.72 and steps cleanly through 0.72 -> 0.90 -> 1.00", () => {
    expect(VENIRE_SHEET_INITIAL_FRACTION).toBe(0.72);
    expect(VENIRE_SHEET_DETENTS).toEqual([0.5, 0.72, 0.9, 1.0]);

    const tier2 = stepSheetFractionUp(0.72);
    expect(tier2).toBe(0.9);
    const tier3 = stepSheetFractionUp(tier2);
    expect(tier3).toBe(1.0);
    // Clamped at fullscreen
    expect(stepSheetFractionUp(tier3)).toBe(1.0);
  });

  test("step down moves 1.00 -> 0.90 -> 0.72 -> 0.50 -> dismiss(null)", () => {
    expect(stepSheetFractionDown(1.0)).toBe(0.9);
    expect(stepSheetFractionDown(0.9)).toBe(0.72);
    expect(stepSheetFractionDown(0.72)).toBe(0.5);
    expect(stepSheetFractionDown(0.5)).toBeNull();
  });

  test("toggleSheetFullscreenFraction jumps to 1.0 and restores initial tier", () => {
    expect(toggleSheetFullscreenFraction(0.72)).toBe(1.0);
    expect(toggleSheetFullscreenFraction(0.9)).toBe(1.0);
    expect(toggleSheetFullscreenFraction(1.0)).toBe(0.72);
    expect(toggleSheetFullscreenFraction(1.0, 0.5)).toBe(0.5);
  });

  test("settleSheetFraction snaps nearest detent and supports flick up/down/dismiss", () => {
    // Low velocity snaps to nearest detent
    expect(settleSheetFraction(0.84, 0)).toBe(0.9);
    expect(settleSheetFraction(0.66, 0)).toBe(0.72);
    expect(settleSheetFraction(0.96, 0)).toBe(1.0);
    // Below dismiss threshold dismisses
    expect(settleSheetFraction(0.28, 0)).toBeNull();
    // Fast downward flick dismisses from lowest tier or steps down
    expect(settleSheetFraction(0.51, 900)).toBeNull();
    expect(settleSheetFraction(0.9, 900)).toBe(0.72);
    // Fast upward flick steps up
    expect(settleSheetFraction(0.72, -900)).toBe(0.9);
  });

  test("radius morphs smoothly from 28px (floating) to 0px (fullscreen) and applies safe area", () => {
    const mid = computeVenireSheetGeometry(0.72, 390, 844);
    expect(mid.isFullscreen).toBe(false);
    expect(mid.topRadius).toBe(28);
    expect(mid.applyTopSafeArea).toBe(false);
    expect(mid.useSidebar).toBe(false);
    expect(mid.cardWidth).toBe(390);
    expect(mid.cardHeight).toBe(Math.round(844 * 0.72));

    const extended = computeVenireSheetGeometry(0.9, 390, 844);
    expect(extended.isFullscreen).toBe(false);
    expect(extended.topRadius).toBe(28);
    expect(extended.applyTopSafeArea).toBe(false);

    const full = computeVenireSheetGeometry(1.0, 390, 844);
    expect(full.isFullscreen).toBe(true);
    expect(full.topRadius).toBe(0);
    expect(full.applyTopSafeArea).toBe(true);
    expect(full.cardHeight).toBe(844);
  });

  test("desktop wide viewport interpolates centered card width to edge-to-edge and switches sidebar at 720px", () => {
    expect(VENIRE_SHEET_SIDEBAR_BREAKPOINT).toBe(720);
    const narrow = computeVenireSheetGeometry(0.72, 719, 800);
    expect(narrow.useSidebar).toBe(false);

    const wideMid = computeVenireSheetGeometry(0.72, 1280, 800);
    expect(wideMid.useSidebar).toBe(true);
    expect(wideMid.cardWidth).toBe(1120);

    const wideFull = computeVenireSheetGeometry(1.0, 1280, 800);
    expect(wideFull.useSidebar).toBe(true);
    expect(wideFull.isFullscreen).toBe(true);
    expect(wideFull.cardWidth).toBe(1280);
    expect(wideFull.topRadius).toBe(0);
  });

  test("VENIRE_M3_SHEET_DETENTS and index/fraction mapping stay aligned with nsh-m3 0.5.0", () => {
    expect(VENIRE_M3_SHEET_DETENTS).toEqual([
      { fraction: 0.5 },
      { fraction: 0.72 },
      { fraction: 0.9 },
      "fullscreen",
    ]);
    expect(resolveVenireSheetDetentIndex(0.5)).toBe(0);
    expect(resolveVenireSheetDetentIndex(0.72)).toBe(1);
    expect(resolveVenireSheetDetentIndex(0.86)).toBe(2);
    expect(resolveVenireSheetDetentIndex(0.98)).toBe(3);
    expect(resolveVenireSheetDetentIndex(1.0)).toBe(3);
    expect(resolveVenireSheetFractionForIndex(-1)).toBe(0.5);
    expect(resolveVenireSheetFractionForIndex(0)).toBe(0.5);
    expect(resolveVenireSheetFractionForIndex(1)).toBe(0.72);
    expect(resolveVenireSheetFractionForIndex(2)).toBe(0.9);
    expect(resolveVenireSheetFractionForIndex(3)).toBe(1.0);
    expect(resolveVenireSheetFractionForIndex(9)).toBe(1.0);
  });
});
