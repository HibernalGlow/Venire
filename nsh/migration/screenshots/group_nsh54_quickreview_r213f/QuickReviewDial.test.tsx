import { expect, test } from "nsh/test";
import {
  addDialRadialSlot,
  applyQuickReviewSensitivityPreset,
  computeDialSensitivityLabel,
  computeQuickReviewDialInwardAngles,
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  moveDialRadialSlot,
  moveDialSlotMemory,
  parseQuickReviewControlConfig,
  QUICK_REVIEW_BAR_DISPLAY_MODES,
  QUICK_REVIEW_CONTROL_CONFIG_KEYS,
  QUICK_REVIEW_CONTROL_CONFIG_LEGACY_KEYS,
  QUICK_REVIEW_DIAL_ACTIONS,
  QUICK_REVIEW_LEGACY_PREFS_KEYS,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_PLACEMENT_OPTIONS,
  QUICK_REVIEW_SENSITIVITY_PRESETS,
  QUICK_REVIEW_STORAGE_KEYS,
  removeDialRadialSlot,
  resolveQuickReviewDialLayout,
  resolveQuickReviewDialPlacement,
  resolveQuickReviewKeyboardAction,
  resolveQuickReviewPresentation,
  resolveQuickReviewSensitivityPreset,
  serializeQuickReviewControlConfig,
  setDialCenterTapAction,
  toggleDialSlotVisibility,
  updateDialRadialSlot,
  updateDialTuning,
} from "../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import { FREYA_PTILO_DEFAULTS } from "../../../packages/venire-ui/src/tokens/freya_defaults";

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

test("sensitivity presets, tuning clamping, and label formatting", () => {
  expect(QUICK_REVIEW_SENSITIVITY_PRESETS.length).toBe(3);
  expect(resolveQuickReviewSensitivityPreset(90)).toBe("sensitive");
  expect(resolveQuickReviewSensitivityPreset(140)).toBe("balanced");
  expect(resolveQuickReviewSensitivityPreset(240)).toBe("careful");
  expect(resolveQuickReviewSensitivityPreset(180)).toBe("custom");

  const fast = applyQuickReviewSensitivityPreset(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, "sensitive");
  expect(fast.longPressDelayMs).toBe(90);
  expect(computeDialSensitivityLabel(90)).toBe("灵敏 · 90ms");
  expect(computeDialSensitivityLabel(140)).toBe("标准 · 140ms");
  expect(computeDialSensitivityLabel(240)).toBe("防误触 · 240ms");

  const clamped = updateDialTuning(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, {
    radius: 500,
    buttonSize: 12,
    longPressDelayMs: 999,
    hapticsEnabled: false,
  });
  expect(clamped.radius).toBe(128.0);
  expect(clamped.buttonSize).toBe(42.0);
  expect(clamped.longPressDelayMs).toBe(400);
  expect(clamped.hapticsEnabled).toBe(false);
});

test("hidden slot memory tracks reorder and serializes as 'none' for Flutter compat", () => {
  let cfg = DEFAULT_QUICK_REVIEW_CONTROL_CONFIG;
  const orig = cfg.radialActions[1]; // open_bubbles
  let mem: Record<number, typeof orig> = { 1: orig };

  cfg = toggleDialSlotVisibility(cfg, 1);
  expect(cfg.radialActions[1]).toBe("none");

  const serialized = serializeQuickReviewControlConfig(cfg);
  expect(serialized.diagonal).toBe("none");
  expect((serialized.radialActions as string[])[1]).toBe("none");

  // Move hidden slot 1 -> 2 and verify memory follows it
  cfg = moveDialRadialSlot(cfg, 1, 1);
  mem = moveDialSlotMemory(mem, cfg.radialActions.length, 1, 1);
  expect(cfg.radialActions[2]).toBe("none");
  expect(mem[2]).toBe(orig);

  // Restore restores exact prior action
  cfg = toggleDialSlotVisibility(cfg, 2, mem[2]);
  expect(cfg.radialActions[2]).toBe(orig);
});

test("~/.freya/ exact key schema & malformed JSON fallback", () => {
  const full = serializeQuickReviewControlConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, {
    includeLegacySlots: true,
  });
  expect(Object.keys(full).sort()).toEqual([
    "barDisplayMode",
    "buttonSize",
    "diagonal",
    "extra",
    "hapticsEnabled",
    "horizontal",
    "longPressDelayMs",
    "placement",
    "radialActions",
    "radius",
    "tap",
    "up",
  ]);

  const compact = serializeQuickReviewControlConfig(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, {
    includeLegacySlots: false,
  });
  expect(Object.keys(compact).sort()).toEqual([
    "barDisplayMode",
    "buttonSize",
    "hapticsEnabled",
    "longPressDelayMs",
    "placement",
    "radialActions",
    "radius",
    "tap",
  ]);

  expect(parseQuickReviewControlConfig("{bad json")).toEqual(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG);
  expect(parseQuickReviewControlConfig("[]")).toEqual(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG);
  expect(parseQuickReviewControlConfig("")).toEqual(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG);
});

test("vendor/ptilo & venire_control_dial exact key/enum parity & precedence", () => {
  expect([...QUICK_REVIEW_CONTROL_CONFIG_KEYS]).toEqual([
    "placement",
    "tap",
    "radialActions",
    "radius",
    "buttonSize",
    "longPressDelayMs",
    "hapticsEnabled",
    "barDisplayMode",
  ]);
  expect([...QUICK_REVIEW_CONTROL_CONFIG_LEGACY_KEYS]).toEqual([
    "horizontal",
    "diagonal",
    "up",
    "extra",
  ]);
  expect(QUICK_REVIEW_LEGACY_PREFS_KEYS).toEqual({
    controlConfig: "ptilo.quick_review.control_config.v1",
    autoAdvance: "ptilo.quick_review.auto_advance.v1",
    autoEnterReview: "ptilo.quick_review.auto_enter_review.v1",
    feedLayout: "ptilo.quick_review.feed_layout.v1",
  });
  expect(QUICK_REVIEW_DIAL_ACTIONS.map((a) => a.storageKey)).toEqual([
    "complete_batch",
    "next_batch",
    "previous_batch",
    "open_bubbles",
    "end_batch",
    "toggle_layout",
    "open_settings",
    "open_emoji_reaction",
    "none",
  ]);
  expect(QUICK_REVIEW_PLACEMENT_OPTIONS.map((p) => p.id)).toEqual([
    "auto",
    "dial_bottom_right",
    "dial_bottom_left",
    "bar_bottom_center",
    "bar_bottom_left",
    "bar_bottom_right",
  ]);
  expect(QUICK_REVIEW_BAR_DISPLAY_MODES.map((m) => m.id)).toEqual([
    "expanded",
    "iconOnly",
    "selectedLabel",
  ]);

  // Dart .toInt() truncates toward zero
  expect(parseQuickReviewControlConfig({ longPressDelayMs: 140.9 }).longPressDelayMs).toBe(140);
  // `extra` takes precedence over deprecated `longPress`
  expect(
    parseQuickReviewControlConfig({ extra: "open_settings", longPress: "toggle_layout" })
      .extraAction,
  ).toBe("open_settings");
  // `radialActions` takes precedence over legacy 4-slot keys
  const mixed = parseQuickReviewControlConfig({
    radialActions: ["end_batch", "open_bubbles"],
    horizontal: "next_batch",
  });
  expect(mixed.radialActions).toEqual(["end_batch", "open_bubbles"]);
  expect(mixed.horizontalAction).toBe("end_batch");
});

test("resolveQuickReviewDialLayout unifies radialActions, 'none' filtering, anchor reversal, and iconOnly", () => {
  const sixSlots = parseQuickReviewControlConfig({
    placement: "dial_bottom_right",
    tap: "complete_batch",
    radialActions: [
      "next_batch",
      "none",
      "open_bubbles",
      "previous_batch",
      "end_batch",
      "open_settings",
    ],
    barDisplayMode: "iconOnly",
  });

  // Right-anchored dial reverses radial order, filters "none", and never uses iconOnly
  const rightDial = resolveQuickReviewDialLayout(sixSlots, true);
  expect(rightDial.placement).toBe("dial_bottom_right");
  expect(rightDial.isDial).toBe(true);
  expect(rightDial.isRight).toBe(true);
  expect(rightDial.justifyContent).toBe("flex-end");
  expect(rightDial.showIconOnly).toBe(false);
  expect(rightDial.visibleRadial.map((s) => s.action)).toEqual([
    "open_settings",
    "end_batch",
    "previous_batch",
    "open_bubbles",
    "next_batch",
  ]);
  expect(rightDial.visibleRadial.map((s) => s.originalIndex)).toEqual([5, 4, 3, 2, 0]);
  expect(rightDial.slots[0]).toEqual({ slot: "tap", action: "complete_batch", originalIndex: -1 });
  expect(rightDial.slots.length).toBe(6);

  // Desktop center bar keeps radial order, filters tap==="none", and enables iconOnly
  const centerBar = resolveQuickReviewDialLayout(
    { ...sixSlots, placement: "bar_bottom_center", tapAction: "none" },
    false,
  );
  expect(centerBar.placement).toBe("bar_bottom_center");
  expect(centerBar.isDial).toBe(false);
  expect(centerBar.isRight).toBe(false);
  expect(centerBar.justifyContent).toBe("center");
  expect(centerBar.showIconOnly).toBe(true);
  expect(centerBar.slots.map((s) => s.action)).toEqual([
    "next_batch",
    "open_bubbles",
    "previous_batch",
    "end_batch",
    "open_settings",
  ]);
  expect(centerBar.slots.every((s) => s.originalIndex >= 0)).toBe(true);
});
