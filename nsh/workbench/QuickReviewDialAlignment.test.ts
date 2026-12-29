import { expect, test } from "nsh/test";
import {
  addDialRadialSlot,
  DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
  isQuickReviewDialActionAvailable,
  parseQuickReviewControlConfig,
  QUICK_REVIEW_MAX_RADIAL_SLOTS,
  QUICK_REVIEW_MIN_RADIAL_SLOTS,
  removeDialRadialSlot,
  resolveQuickReviewDialLayout,
  serializeQuickReviewControlConfig,
  toggleDialSlotVisibility,
  type PtiloQuickReviewControlConfig,
  type QuickReviewDialActionId,
  type QuickReviewDialPlacement,
} from "../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";

/**
 * Mirrors `dialAdapterTestSlotName` in `PtiloQuickReviewChromeAdapter.tsx`
 * so `originalIndex` preservation after filtering & reversal stays locked.
 */
const LEGACY_RADIAL_SLOT_NAMES: readonly string[] = [
  "horizontal",
  "diagonal",
  "up",
  "extra",
];

function adapterSlotKey(originalIndex: number): string {
  if (originalIndex < 0) return "tap";
  return LEGACY_RADIAL_SLOT_NAMES[originalIndex] ?? `radial-${originalIndex}`;
}

test("radialActions 1..8 dynamic slots are preserved and bounded in layout resolution", () => {
  let cfg: PtiloQuickReviewControlConfig = {
    ...DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
    placement: "dial_bottom_left",
    radialActions: ["next_batch"],
    horizontalAction: "next_batch",
    diagonalAction: "none",
    upAction: "none",
    extraAction: "none",
  };

  // Minimum 1 radial slot
  const minLayout = resolveQuickReviewDialLayout(cfg, true);
  expect(minLayout.visibleRadial.length).toBe(QUICK_REVIEW_MIN_RADIAL_SLOTS);
  expect(minLayout.slots.map((s) => s.originalIndex)).toEqual([-1, 0]);
  expect(removeDialRadialSlot(cfg, 0).radialActions.length).toBe(QUICK_REVIEW_MIN_RADIAL_SLOTS);

  // Grow dynamically up to max 8 slots
  while (cfg.radialActions.length < QUICK_REVIEW_MAX_RADIAL_SLOTS) {
    cfg = addDialRadialSlot(cfg);
  }
  expect(cfg.radialActions.length).toBe(QUICK_REVIEW_MAX_RADIAL_SLOTS);

  const leftDial = resolveQuickReviewDialLayout(cfg, true);
  expect(leftDial.isDial).toBe(true);
  expect(leftDial.isRight).toBe(false);
  expect(leftDial.justifyContent).toBe("flex-start");
  expect(leftDial.visibleRadial.length).toBe(QUICK_REVIEW_MAX_RADIAL_SLOTS);
  expect(leftDial.visibleRadial.map((s) => s.action)).toEqual([...cfg.radialActions]);
  expect(leftDial.slots.map((s) => adapterSlotKey(s.originalIndex))).toEqual([
    "tap",
    "horizontal",
    "diagonal",
    "up",
    "extra",
    "radial-4",
    "radial-5",
    "radial-6",
    "radial-7",
  ]);
});

test("right-anchored dial reverses radialActions while keeping tap first and originalIndex intact", () => {
  const actions: readonly QuickReviewDialActionId[] = [
    "next_batch",
    "open_bubbles",
    "previous_batch",
    "end_batch",
    "toggle_layout",
    "open_settings",
  ];
  const cfg = parseQuickReviewControlConfig({
    placement: "dial_bottom_right",
    tap: "complete_batch",
    radialActions: [...actions],
  });

  const rightDial = resolveQuickReviewDialLayout(cfg, true);
  expect(rightDial.placement).toBe("dial_bottom_right");
  expect(rightDial.isDial).toBe(true);
  expect(rightDial.isRight).toBe(true);
  expect(rightDial.justifyContent).toBe("flex-end");
  expect(rightDial.showIconOnly).toBe(false);

  expect(rightDial.slots[0]).toEqual({
    slot: "tap",
    action: "complete_batch",
    originalIndex: -1,
  });
  expect(rightDial.visibleRadial.map((s) => s.action)).toEqual([...actions].reverse());
  expect(rightDial.visibleRadial.map((s) => s.originalIndex)).toEqual([5, 4, 3, 2, 1, 0]);
  expect(rightDial.slots.map((s) => adapterSlotKey(s.originalIndex))).toEqual([
    "tap",
    "radial-5",
    "radial-4",
    "extra",
    "up",
    "diagonal",
    "horizontal",
  ]);
});

test("'none' filtering removes hidden radial petals and center tap without corrupting originalIndex", () => {
  let cfg = parseQuickReviewControlConfig({
    placement: "dial_bottom_right",
    tap: "none",
    radialActions: [
      "next_batch",
      "none",
      "open_bubbles",
      "none",
      "end_batch",
      "open_settings",
    ],
  });

  const filtered = resolveQuickReviewDialLayout(cfg, true);
  expect(filtered.slots.every((s) => s.action !== "none")).toBe(true);
  expect(filtered.slots.length).toBe(4);
  expect(filtered.visibleRadial.map((s) => s.action)).toEqual([
    "open_settings",
    "end_batch",
    "open_bubbles",
    "next_batch",
  ]);
  expect(filtered.visibleRadial.map((s) => s.originalIndex)).toEqual([5, 4, 2, 0]);

  // Hiding one more slot via toggleDialSlotVisibility filters it out immediately
  cfg = toggleDialSlotVisibility(cfg, 4);
  const afterToggle = resolveQuickReviewDialLayout(cfg, true);
  expect(afterToggle.visibleRadial.map((s) => s.action)).toEqual([
    "open_settings",
    "open_bubbles",
    "next_batch",
  ]);
  expect(afterToggle.visibleRadial.map((s) => s.originalIndex)).toEqual([5, 2, 0]);

  // All slots set to "none" yields empty slots cleanly without crashing
  const allNone = parseQuickReviewControlConfig({
    placement: "bar_bottom_center",
    tap: "none",
    radialActions: ["none", "none", "none", "none"],
  });
  const emptyLayout = resolveQuickReviewDialLayout(allNone, false);
  expect(emptyLayout.visibleRadial).toEqual([]);
  expect(emptyLayout.slots).toEqual([]);
  expect(emptyLayout.justifyContent).toBe("center");
});

test("config passthrough preserves placement, justifyContent, and barDisplayMode iconOnly semantics", () => {
  const cases: readonly {
    readonly placement: QuickReviewDialPlacement;
    readonly isPhone: boolean;
    readonly expectedPlacement: string;
    readonly expectedIsDial: boolean;
    readonly expectedIsRight: boolean;
    readonly expectedJustify: "flex-start" | "center" | "flex-end";
    readonly expectedShowIconOnly: boolean;
  }[] = [
    {
      placement: "auto",
      isPhone: true,
      expectedPlacement: "dial_bottom_left",
      expectedIsDial: true,
      expectedIsRight: false,
      expectedJustify: "flex-start",
      expectedShowIconOnly: false,
    },
    {
      placement: "auto",
      isPhone: false,
      expectedPlacement: "bar_bottom_center",
      expectedIsDial: false,
      expectedIsRight: false,
      expectedJustify: "center",
      expectedShowIconOnly: true,
    },
    {
      placement: "bar_bottom_left",
      isPhone: false,
      expectedPlacement: "bar_bottom_left",
      expectedIsDial: false,
      expectedIsRight: false,
      expectedJustify: "flex-start",
      expectedShowIconOnly: true,
    },
    {
      placement: "bar_bottom_right",
      isPhone: true,
      expectedPlacement: "bar_bottom_right",
      expectedIsDial: false,
      expectedIsRight: true,
      expectedJustify: "flex-end",
      expectedShowIconOnly: true,
    },
    {
      placement: "dial_bottom_right",
      isPhone: false,
      expectedPlacement: "dial_bottom_right",
      expectedIsDial: true,
      expectedIsRight: true,
      expectedJustify: "flex-end",
      expectedShowIconOnly: false,
    },
  ];

  for (const c of cases) {
    const raw = serializeQuickReviewControlConfig({
      ...DEFAULT_QUICK_REVIEW_CONTROL_CONFIG,
      placement: c.placement,
      barDisplayMode: "iconOnly",
    });
    const roundTripped = parseQuickReviewControlConfig(JSON.stringify(raw));
    const layout = resolveQuickReviewDialLayout(roundTripped, c.isPhone);
    expect(layout.placement).toBe(c.expectedPlacement);
    expect(layout.isDial).toBe(c.expectedIsDial);
    expect(layout.isRight).toBe(c.expectedIsRight);
    expect(layout.justifyContent).toBe(c.expectedJustify);
    expect(layout.showIconOnly).toBe(c.expectedShowIconOnly);
  }

  // Non-iconOnly modes never set showIconOnly even in bar placement
  for (const mode of ["expanded", "selectedLabel"] as const) {
    const bar = resolveQuickReviewDialLayout(
      { ...DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, placement: "bar_bottom_center", barDisplayMode: mode },
      false,
    );
    expect(bar.showIconOnly).toBe(false);
  }
});

test("availability gating aligns for resolved dial slots across batch states", () => {
  const layout = resolveQuickReviewDialLayout(DEFAULT_QUICK_REVIEW_CONTROL_CONFIG, false);
  const actions = layout.slots.map((s) => s.action);

  // Without active batch, only non-batch actions remain available
  const idleAvailable = actions.filter((a) =>
    isQuickReviewDialActionAvailable(a, {
      enabled: true,
      hasActiveBatch: false,
      canGoPreviousBatch: false,
    }),
  );
  expect(idleAvailable).toEqual(["open_bubbles"]);

  // With active batch and no previous batch history, previous_batch is gated off
  const activeNoPrev = actions.filter((a) =>
    isQuickReviewDialActionAvailable(a, {
      enabled: true,
      hasActiveBatch: true,
      canGoPreviousBatch: false,
    }),
  );
  expect(activeNoPrev).toEqual(["complete_batch", "next_batch", "open_bubbles", "end_batch"]);

  // With active batch and previous history, all default non-none slots are enabled
  const activeWithPrev = actions.filter((a) =>
    isQuickReviewDialActionAvailable(a, {
      enabled: true,
      hasActiveBatch: true,
      canGoPreviousBatch: true,
    }),
  );
  expect(activeWithPrev).toEqual(actions);
});
