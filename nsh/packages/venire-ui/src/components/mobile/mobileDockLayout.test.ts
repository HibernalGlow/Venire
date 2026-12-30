import { describe, expect, test } from "nsh/test";
import {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
} from "./mobileDockLayout.ts";

describe("mobileDockLayout constants", () => {
  test("exports expected pixel layout constants", () => {
    expect(MOBILE_DOCK_OUTER_HEIGHT_PX).toBe(64);
    expect(MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX).toBe(52);
    expect(MOBILE_DOCK_ORB_SIZE_PX).toBe(56);
    expect(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX).toBe(14);
    expect(MOBILE_DOCK_MAX_CLEARANCE_PX).toBe(104);
  });
});

describe("normalizeSafeAreaBottom", () => {
  test("returns 0 for undefined, zero, negative, and non-finite inputs", () => {
    expect(normalizeSafeAreaBottom()).toBe(0);
    expect(normalizeSafeAreaBottom(undefined)).toBe(0);
    expect(normalizeSafeAreaBottom(0)).toBe(0);
    expect(normalizeSafeAreaBottom(-0)).toBe(0);
    expect(normalizeSafeAreaBottom(-1)).toBe(0);
    expect(normalizeSafeAreaBottom(-24.5)).toBe(0);
    expect(normalizeSafeAreaBottom(Number.NaN)).toBe(0);
    expect(normalizeSafeAreaBottom(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeSafeAreaBottom(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  test("rounds positive integers and decimal values", () => {
    expect(normalizeSafeAreaBottom(34)).toBe(34);
    expect(normalizeSafeAreaBottom(0.4)).toBe(0);
    expect(normalizeSafeAreaBottom(0.5)).toBe(1);
    expect(normalizeSafeAreaBottom(20.4)).toBe(20);
    expect(normalizeSafeAreaBottom(20.5)).toBe(21);
    expect(normalizeSafeAreaBottom(33.8)).toBe(34);
  });

  test("evaluates reactive function inputs across valid and invalid values", () => {
    let inset = 28;
    const readInset = () => inset;

    expect(normalizeSafeAreaBottom(readInset)).toBe(28);
    inset = 18.6;
    expect(normalizeSafeAreaBottom(readInset)).toBe(19);
    inset = 0;
    expect(normalizeSafeAreaBottom(readInset)).toBe(0);
    inset = -12;
    expect(normalizeSafeAreaBottom(readInset)).toBe(0);
    inset = Number.NaN;
    expect(normalizeSafeAreaBottom(readInset)).toBe(0);
    inset = Number.POSITIVE_INFINITY;
    expect(normalizeSafeAreaBottom(readInset)).toBe(0);
  });
});

describe("resolveMobileDockBottomOffset", () => {
  test("uses default or custom fallback when normalized safe area is 0", () => {
    expect(resolveMobileDockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
    expect(resolveMobileDockBottomOffset(0)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
    expect(resolveMobileDockBottomOffset(-16)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
    expect(resolveMobileDockBottomOffset(Number.NaN)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
    expect(resolveMobileDockBottomOffset(0.4)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
    expect(resolveMobileDockBottomOffset(() => -4)).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);

    expect(resolveMobileDockBottomOffset(undefined, 20)).toBe(20);
    expect(resolveMobileDockBottomOffset(0, 0)).toBe(0);
  });

  test("adds 8px clearance above positive normalized safe area", () => {
    expect(resolveMobileDockBottomOffset(34)).toBe(42);
    expect(resolveMobileDockBottomOffset(20.6)).toBe(29);
    expect(resolveMobileDockBottomOffset(() => 16)).toBe(24);
    expect(resolveMobileDockBottomOffset(34, 99)).toBe(42);
  });
});

describe("resolveMobileBottomPadding", () => {
  test("returns default or custom fallback when normalized safe area is 0", () => {
    expect(resolveMobileBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(0)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(-8)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(Number.NaN)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(0.4)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(() => 0)).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

    expect(resolveMobileBottomPadding(undefined, { fallback: 96 })).toBe(96);
    expect(resolveMobileBottomPadding(0, { base: 70 })).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
    expect(resolveMobileBottomPadding(undefined, { fallback: 0 })).toBe(0);
  });

  test("adds normalized safe area to default or custom base when positive", () => {
    const defaultBase = MOBILE_DOCK_OUTER_HEIGHT_PX + 20;
    expect(resolveMobileBottomPadding(34)).toBe(defaultBase + 34);
    expect(resolveMobileBottomPadding(20.6)).toBe(defaultBase + 21);
    expect(resolveMobileBottomPadding(() => 12)).toBe(defaultBase + 12);

    expect(resolveMobileBottomPadding(34, { base: 72 })).toBe(106);
    expect(resolveMobileBottomPadding(34, { base: 0 })).toBe(34);
    expect(resolveMobileBottomPadding(10, { base: 80, fallback: 200 })).toBe(90);
  });
});
