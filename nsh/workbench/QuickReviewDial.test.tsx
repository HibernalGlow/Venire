import { expect, test } from "nsh/test";
import {
  addDialRadialSlot,
  computeQuickReviewDialInwardAngles,
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  moveDialRadialSlot,
  parseQuickReviewControlConfig,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_STORAGE_KEYS,
  removeDialRadialSlot,
  resolveQuickReviewDialPlacement,
  resolveQuickReviewKeyboardAction,
  resolveQuickReviewPresentation,
  serializeQuickReviewControlConfig,
  setDialCenterTapAction,
  toggleDialSlotVisibility,
  updateDialRadialSlot,
} from "../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";

test("parseQuickReviewControlConfig matches ~/.freya/ FREYA_PTILO_DEFAULTS schema", () => {
  const raw = FREYA_PTILO_DEFAULTS.quickReview.controlConfig;
  const parsed = parseQuickReviewControlConfig(raw as unknown as Record<string, unknown>);
  expect(parsed.placement).toBe("dial_bottom_right");
  expect(parsed.tapAction).toBe("complete_batch");
  expect(parsed.horizontalAction).toBe("previous_batch");
  expect(parsed.diagonalAction).toBe("open_bubbles");
  expect(parsed.upAction).toBe("end_batch");
  expect(parsed.extraAction).toBe("next_batch");
  expect(parsed.radialActions).toEqual([
    "previous_batch",
    "open_bubbles",
    "end_batch",
    "next_batch",
  ]);
  expect(parsed.radius).toBe(92.0);
  expect(parsed.buttonSize).toBe(52.0);
  expect(parsed.longPressDelayMs).toBe(140);
  expect(parsed.hapticsEnabled).toBe(true);
  expect(parsed.barDisplayMode).toBe("selectedLabel");

  // Round-trip emits both canonical radialActions and legacy 4-slot keys
  const serialized = serializeQuickReviewControlConfig(parsed);
  expect(serialized.placement).toBe("dial_bottom_right");
  expect(serialized.tap).toBe("complete_batch");
  expect(serialized.horizontal).toBe("previous_batch");
  expect(serialized.diagonal).toBe("open_bubbles");
  expect(serialized.up).toBe("end_batch");
  expect(serialized.extra).toBe("next_batch");
  expect(serialized.radialActions).toEqual([
    "previous_batch",
    "open_bubbles",
    "end_batch",
    "next_batch",
  ]);
  expect(serialized.barDisplayMode).toBe("selectedLabel");

  // JSON string round-trip
  const fromStr = parseQuickReviewControlConfig(JSON.stringify(serialized));
  expect(fromStr).toEqual(parsed);
});

test("legacy aliases (bottom_bar/left_dial/right_dial/longPress) & clamping", () => {
  const parsed = parseQuickReviewControlConfig({
    placement: "left_dial",
    tap: "open_settings",
    longPress: "toggle_layout",
    radius: 999,
    buttonSize: 10,
    longPressDelayMs: 999,
    hapticsEnabled: false,
    barDisplayMode: "iconOnly",
  });
  expect(parsed.placement).toBe("dial_bottom_left");
  expect(parsed.tapAction).toBe("open_settings");
  expect(parsed.extraAction).toBe("toggle_layout");
  expect(parsed.radius).toBe(128.0);
  expect(parsed.buttonSize).toBe(42.0);
  expect(parsed.longPressDelayMs).toBe(400);
  expect(parsed.hapticsEnabled).toBe(false);
  expect(parsed.barDisplayMode).toBe("iconOnly");

  expect(parseQuickReviewControlConfig({ placement: "bottom_bar" }).placement).toBe(
    "bar_bottom_center",
  );
  expect(parseQuickReviewControlConfig({ placement: "right_dial" }).placement).toBe(
    "dial_bottom_right",
  );
});

test("auto placement resolves phone->dial_bottom_left and desktop->bar_bottom_center", () => {
  expect(resolveQuickReviewDialPlacement("auto", true)).toBe("dial_bottom_left");
  expect(resolveQuickReviewDialPlacement("auto", false)).toBe("bar_bottom_center");
  expect(resolveQuickReviewDialPlacement("dial_bottom_right", true)).toBe("dial_bottom_right");
  expect(resolveQuickReviewDialPlacement("bar_bottom_left", false)).toBe("bar_bottom_left");
});

test("computeQuickReviewDialInwardAngles matches Dart formula for 1..8 slots", () => {
  expect(computeQuickReviewDialInwardAngles(0)).toEqual([]);
  expect(computeQuickReviewDialInwardAngles(1)).toEqual([45.0]);
  expect(computeQuickReviewDialInwardAngles(2)).toEqual([15.0, 75.0]);
  expect(computeQuickReviewDialInwardAngles(3)).toEqual([0.0, 45.0, 90.0]);
  expect(computeQuickReviewDialInwardAngles(4)).toEqual([0.0, 45.0, 90.0, 115.0]);
  const five = computeQuickReviewDialInwardAngles(5);
  expect(five.length).toBe(5);
  expect(five[0]).toBe(-10.0);
  expect(five[4]).toBe(120.0);
});

test("dynamic radial slot add/remove/reorder/bind/hide-show & max/min bounds", () => {
  let cfg = DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  expect(cfg.radialActions.length).toBe(4);

  // Bind center tap
  cfg = setDialCenterTapAction(cfg, "open_emoji_reaction");
  expect(cfg.tapAction).toBe("open_emoji_reaction");

  // Reorder slot 0 -> 1
  cfg = moveDialRadialSlot(cfg, 0, 1);
  expect(cfg.radialActions[0]).toBe("open_bubbles");
  expect(cfg.radialActions[1]).toBe("next_batch");
  expect(cfg.horizontalAction).toBe("open_bubbles");
  expect(cfg.diagonalAction).toBe("next_batch");

  // Update slot binding
  cfg = updateDialRadialSlot(cfg, 2, "toggle_layout");
  expect(cfg.radialActions[2]).toBe("toggle_layout");

  // Hide/show toggle sets action to "none" and restores it
  cfg = toggleDialSlotVisibility(cfg, 2);
  expect(cfg.radialActions[2]).toBe("none");
  cfg = toggleDialSlotVisibility(cfg, 2, "open_settings");
  expect(cfg.radialActions[2]).toBe("open_settings");

  // Add up to max 8 slots
  while (cfg.radialActions.length < QUICK_REVIEW_MAX_RADIAL_SLOTS + 2) {
    const next = addDialRadialSlot(cfg);
    if (next === cfg) break;
    cfg = next;
  }
  expect(cfg.radialActions.length).toBe(QUICK_REVIEW_MAX_RADIAL_SLOTS);

  // Remove down to min 1 slot
  while (cfg.radialActions.length > 0) {
    const next = removeDialRadialSlot(cfg, 0);
    if (next === cfg) break;
    cfg = next;
  }
  expect(cfg.radialActions.length).toBe(1);
});

test("keyboard shortcut mapping & action availability gating", () => {
  const cfg = DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  expect(resolveQuickReviewKeyboardAction("Enter", cfg)).toBe("complete_batch");
  expect(resolveQuickReviewKeyboardAction("ArrowRight", cfg)).toBe("next_batch");
  expect(resolveQuickReviewKeyboardAction("B", cfg)).toBe("open_bubbles");
  expect(resolveQuickReviewKeyboardAction("e", cfg)).toBeNull(); // not bound by default

  expect(
    isQuickReviewDialActionAvailable("none", {
      enabled: true,
      hasActiveBatch: true,
      canGoPreviousBatch: true,
    }),
  ).toBe(false);
  expect(
    isQuickReviewDialActionAvailable("previous_batch", {
      enabled: true,
      hasActiveBatch: true,
      canGoPreviousBatch: false,
    }),
  ).toBe(false);
  expect(
    isQuickReviewDialActionAvailable("open_settings", {
      enabled: false,
      hasActiveBatch: false,
      canGoPreviousBatch: false,
    }),
  ).toBe(true);
  expect(
    isQuickReviewDialActionAvailable("complete_batch", {
      enabled: true,
      hasActiveBatch: false,
      canGoPreviousBatch: false,
    }),
  ).toBe(false);
});

test("canonical storage keys & presentation fallback match Flutter Dart", () => {
  expect(QUICK_REVIEW_STORAGE_KEYS.controlConfig).toBe("quickReview.controlConfig");
  expect(QUICK_REVIEW_STORAGE_KEYS.presentation).toBe("quickReview.presentation");
  expect(QUICK_REVIEW_STORAGE_KEYS.autoAdvance).toBe("ptiloExtensions.completeBatchAdvances");
  expect(QUICK_REVIEW_STORAGE_KEYS.autoEnterReview).toBe("quickReview.autoEnterReview");

  expect(
    resolveQuickReviewPresentation(
      (k) => (k === "quickReview.presentation" ? "stack" : ""),
      () => false,
    ),
  ).toBe("stack");
  expect(
    resolveQuickReviewPresentation(
      (k) => (k === "quickReview.layout" ? "grid" : ""),
      () => false,
    ),
  ).toBe("masonry");
  expect(
    resolveQuickReviewPresentation(
      () => "",
      (k) => k === "ptiloExtensions.quickReviewUseStackMode",
    ),
  ).toBe("stack");
});
