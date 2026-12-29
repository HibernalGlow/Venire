import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../expressive/expressive_theme";
import {
  AI_COMPARE_DIVIDER_WIDTH,
  AI_COMPARE_HANDLE_SIZE,
  AI_COMPARE_PRESET_TOLERANCE,
  AI_COMPARE_SPLIT_DEFAULT,
  AI_COMPARE_SPLIT_MAX,
  AI_COMPARE_SPLIT_MIN,
  AI_COMPARE_SPLIT_PRESETS,
  CompareBadge,
  PtiloAiCompareViewer,
  Tree__CompareBadge_build,
  Tree__PtiloAiCompareViewerState_build,
  Tree_showPtiloAiCompareDialog,
  clampAiCompareSplit,
  computeAiCompareGeometry,
  computeAiCompareSplitFromDrag,
  matchActiveAiComparePreset,
} from "./ptilo_ai_compare_viewer";

test("clampAiCompareSplit enforces [0.05, 0.95] bounds and 0.5 fallback for non-finite inputs", () => {
  expect(AI_COMPARE_SPLIT_MIN).toBe(0.05);
  expect(AI_COMPARE_SPLIT_MAX).toBe(0.95);
  expect(AI_COMPARE_SPLIT_DEFAULT).toBe(0.5);

  expect(clampAiCompareSplit(-0.5)).toBe(0.05);
  expect(clampAiCompareSplit(0)).toBe(0.05);
  expect(clampAiCompareSplit(0.049)).toBe(0.05);
  expect(clampAiCompareSplit(0.25)).toBe(0.25);
  expect(clampAiCompareSplit(0.5)).toBe(0.5);
  expect(clampAiCompareSplit(0.95)).toBe(0.95);
  expect(clampAiCompareSplit(1.2)).toBe(0.95);
  expect(clampAiCompareSplit(Number.NaN)).toBe(0.5);
  expect(clampAiCompareSplit(Number.POSITIVE_INFINITY)).toBe(0.5);
  expect(clampAiCompareSplit(Number.NEGATIVE_INFINITY)).toBe(0.5);
});

test("computeAiCompareSplitFromDrag normalizes horizontal drags and clamps invalid widths", () => {
  expect(computeAiCompareSplitFromDrag(200, 0, 400)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(200, 100, 400)).toBe(0.75);
  expect(computeAiCompareSplitFromDrag(200, -100, 400)).toBe(0.25);
  expect(computeAiCompareSplitFromDrag(200, -400, 400)).toBe(0.05);
  expect(computeAiCompareSplitFromDrag(200, 500, 400)).toBe(0.95);

  // Invalid width or coordinates safely fall back to 0.5
  expect(computeAiCompareSplitFromDrag(100, 20, 0)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(100, 20, -300)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(Number.NaN, 20, 400)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(100, Number.POSITIVE_INFINITY, 400)).toBe(
    0.5,
  );
});

test("computeAiCompareGeometry centers 3px divider and clamps 36px handle inside container", () => {
  expect(AI_COMPARE_DIVIDER_WIDTH).toBe(3);
  expect(AI_COMPARE_HANDLE_SIZE).toBe(36);

  const mid = computeAiCompareGeometry(0.5, 400);
  expect(mid.split).toBe(0.5);
  expect(mid.splitX).toBe(200);
  expect(mid.clipWidth).toBe(200);
  expect(mid.dividerLeft).toBe(198.5);
  expect(mid.handleLeft).toBe(182);

  // Left edge: 5% of 200 = 10px -> handleLeft clamps to 0 (not -8)
  const leftEdge = computeAiCompareGeometry(0.05, 200);
  expect(leftEdge.splitX).toBe(10);
  expect(leftEdge.clipWidth).toBe(10);
  expect(leftEdge.dividerLeft).toBe(8.5);
  expect(leftEdge.handleLeft).toBe(0);

  // Right edge: 95% of 200 = 190px -> handleLeft clamps to 200 - 36 = 164
  const rightEdge = computeAiCompareGeometry(0.95, 200);
  expect(rightEdge.splitX).toBe(190);
  expect(rightEdge.clipWidth).toBe(190);
  expect(rightEdge.dividerLeft).toBe(188.5);
  expect(rightEdge.handleLeft).toBe(164);

  // Zero width stays safe
  const zero = computeAiCompareGeometry(0.5, 0);
  expect(zero.splitX).toBe(0);
  expect(zero.handleLeft).toBe(0);
});

test("matchActiveAiComparePreset enforces [0.25, 0.5, 0.75] with < 0.03 tolerance", () => {
  expect(AI_COMPARE_SPLIT_PRESETS).toEqual([0.25, 0.5, 0.75]);
  expect(AI_COMPARE_PRESET_TOLERANCE).toBe(0.03);

  expect(matchActiveAiComparePreset(0.25)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.279)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.281)).toBeNull();
  expect(matchActiveAiComparePreset(0.5)).toBe(0.5);
  expect(matchActiveAiComparePreset(0.471)).toBe(0.5);
  expect(matchActiveAiComparePreset(0.469)).toBeNull();
  expect(matchActiveAiComparePreset(0.75)).toBe(0.75);
  expect(matchActiveAiComparePreset(0.779)).toBe(0.75);
  expect(matchActiveAiComparePreset(0.781)).toBeNull();
});

test("AI compare exports, taskLabel badge, interactive controls, a11y hooks, and zero hardcoded hex", () => {
  const exportedComponents = [
    CompareBadge,
    PtiloAiCompareViewer,
    Tree_showPtiloAiCompareDialog,
    Tree__PtiloAiCompareViewerState_build,
    Tree__CompareBadge_build,
  ];
  for (const fn of exportedComponents) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }

  const viewerSource = PtiloAiCompareViewer.toString();
  expect(viewerSource).toContain("ai_compare_task_badge");
  expect(viewerSource).toContain("ai_compare_reset_button");
  expect(viewerSource).toContain("ai_compare_close_button");
  expect(viewerSource).toContain("ai_compare_nudge_left");
  expect(viewerSource).toContain("ai_compare_nudge_right");
  expect(viewerSource).toContain("ai_compare_stage");
  expect(viewerSource).toContain("accessibilityLabel");
  expect(viewerSource).toContain("accessibilityValue");
  expect(viewerSource).toContain("accessibilityState");

  const darkTheme = resolveVenireM3ThemeSafe(
    buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false }),
  );
  const darkColors = resolveVenireThemeColors(darkTheme, "dark");
  const lightColors = resolveVenireThemeColors(darkTheme, "light");
  expect(darkColors.surfaceContainerLow).not.toBe(
    lightColors.surfaceContainerLow,
  );
  expect(darkColors.tertiaryContainer).not.toBe(lightColors.tertiaryContainer);
});
