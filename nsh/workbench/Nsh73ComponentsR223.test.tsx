import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloUgoiraControlsOverlay,
  Tree__PtiloUgoiraControlsOverlayState_build,
} from "../packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira";
import {
  PtiloDetailUgoiraPlayerLayout,
  Tree__PtiloDetailUgoiraPlayerState__layout,
  Tree__PtiloDetailUgoiraPlayerState_build,
  Tree_ptiloDetailPreview,
  UGOIRA_DEFAULT_FRAME_DELAY_MS,
  UGOIRA_MAX_DELAY_MS,
  UGOIRA_MIN_DELAY_MS,
  UGOIRA_SPEED_OPTIONS,
  UGOIRA_TIMETABLE_FALLBACK_DELAY_MS,
  buildUgoiraTimetable,
  clampUgoiraFrame,
  computeUgoiraFrameDelayMs,
  createUgoiraRetryState,
  cycleUgoiraSpeed,
  nextUgoiraLoopFrame,
  resolveUgoiraPlaybackTick,
  stepUgoiraFrame,
} from "../packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player";
import {
  PtiloUgoiraSettings,
  Tree_PtiloUgoiraSettings_build,
  ptiloUgoiraOverlayKey,
} from "../packages/venire-ui/src/components/detail/ptilo_ugoira_settings";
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
} from "../packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer";

test("Ugoira Player real helpers match Dart/Rust frame, delay, loop, and retry contracts", () => {
  expect(UGOIRA_SPEED_OPTIONS).toEqual([0.5, 1, 1.5, 2]);
  expect(UGOIRA_DEFAULT_FRAME_DELAY_MS).toBe(100);
  expect(UGOIRA_TIMETABLE_FALLBACK_DELAY_MS).toBe(60);
  expect(UGOIRA_MIN_DELAY_MS).toBe(10);
  expect(UGOIRA_MAX_DELAY_MS).toBe(5000);

  expect(clampUgoiraFrame(-5, 12)).toBe(0);
  expect(clampUgoiraFrame(4.9, 12)).toBe(4);
  expect(clampUgoiraFrame(99, 12)).toBe(11);
  expect(clampUgoiraFrame(Number.NaN, 12)).toBe(0);
  expect(clampUgoiraFrame(3, 0)).toBe(0);

  expect(stepUgoiraFrame(0, -1, 6)).toBe(0);
  expect(stepUgoiraFrame(2, 1, 6)).toBe(3);
  expect(stepUgoiraFrame(5, 1, 6)).toBe(5);
  expect(nextUgoiraLoopFrame(3, 4)).toBe(0);
  expect(nextUgoiraLoopFrame(0, 1)).toBe(0);

  expect(computeUgoiraFrameDelayMs(100, 0.5)).toBe(200);
  expect(computeUgoiraFrameDelayMs(100, 1)).toBe(100);
  expect(computeUgoiraFrameDelayMs(100, 1.5)).toBe(67);
  expect(computeUgoiraFrameDelayMs(100, 2)).toBe(50);
  expect(computeUgoiraFrameDelayMs(0, 2)).toBe(50);
  expect(computeUgoiraFrameDelayMs(80, 0)).toBe(80);
  expect(computeUgoiraFrameDelayMs(1, 10)).toBe(1);

  expect(cycleUgoiraSpeed(0.5)).toBe(1);
  expect(cycleUgoiraSpeed(1)).toBe(1.5);
  expect(cycleUgoiraSpeed(1.5)).toBe(2);
  expect(cycleUgoiraSpeed(2)).toBe(0.5);

  const table = buildUgoiraTimetable([
    { file: "000.jpg", delay: 4 },
    { file: "001.jpg", delayMs: 120 },
    { file: "002.jpg" },
    { file: "003.jpg", delay: 99999 },
  ]);
  expect(table.frameCount).toBe(4);
  expect(table.totalDurationMs).toBe(10 + 120 + 60 + 5000);
  expect(table.frames.map((f) => f.startMs)).toEqual([0, 10, 130, 190]);

  expect(
    resolveUgoiraPlaybackTick({ visible: true, playing: true, frameCount: 12 }),
  ).toBe(true);
  expect(
    resolveUgoiraPlaybackTick({ visible: false, playing: true, frameCount: 12 }),
  ).toBe(false);
  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: true,
      frameCount: 12,
      failed: true,
    }),
  ).toBe(false);
  expect(createUgoiraRetryState()).toEqual({
    failed: false,
    playing: true,
    speed: 1,
    frame: 0,
  });
  expect(ptiloUgoiraOverlayKey).toBe(
    "ptiloExtensions.detail.ugoiraProgressOverlay",
  );
});

test("AI Compare Viewer real helpers match Dart split, drag, geometry, and preset contracts", () => {
  expect(AI_COMPARE_SPLIT_MIN).toBe(0.05);
  expect(AI_COMPARE_SPLIT_MAX).toBe(0.95);
  expect(AI_COMPARE_SPLIT_DEFAULT).toBe(0.5);
  expect(AI_COMPARE_SPLIT_PRESETS).toEqual([0.25, 0.5, 0.75]);
  expect(AI_COMPARE_PRESET_TOLERANCE).toBe(0.03);
  expect(AI_COMPARE_DIVIDER_WIDTH).toBe(3);
  expect(AI_COMPARE_HANDLE_SIZE).toBe(36);

  expect(clampAiCompareSplit(-0.5)).toBe(0.05);
  expect(clampAiCompareSplit(1.2)).toBe(0.95);
  expect(clampAiCompareSplit(Number.NaN)).toBe(0.5);

  expect(computeAiCompareSplitFromDrag(200, 100, 400)).toBe(0.75);
  expect(computeAiCompareSplitFromDrag(200, -400, 400)).toBe(0.05);
  expect(computeAiCompareSplitFromDrag(100, 20, 0)).toBe(0.5);

  const mid = computeAiCompareGeometry(0.5, 400);
  expect(mid.splitX).toBe(200);
  expect(mid.dividerLeft).toBe(198.5);
  expect(mid.handleLeft).toBe(182);

  const leftEdge = computeAiCompareGeometry(0.05, 200);
  expect(leftEdge.handleLeft).toBe(0);
  const rightEdge = computeAiCompareGeometry(0.95, 200);
  expect(rightEdge.handleLeft).toBe(164);

  expect(matchActiveAiComparePreset(0.279)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.281)).toBeNull();
  expect(matchActiveAiComparePreset(0.471)).toBe(0.5);
  expect(matchActiveAiComparePreset(0.779)).toBe(0.75);
});

test("NSH-73 real component exports, a11y/testID hooks, zero hardcoded hex, and dynamic theme tokens", () => {
  const allComponents = [
    PtiloDetailUgoiraPlayerLayout,
    Tree_ptiloDetailPreview,
    Tree__PtiloDetailUgoiraPlayerState_build,
    Tree__PtiloDetailUgoiraPlayerState__layout,
    PtiloUgoiraControlsOverlay,
    Tree__PtiloUgoiraControlsOverlayState_build,
    PtiloUgoiraSettings,
    Tree_PtiloUgoiraSettings_build,
    CompareBadge,
    PtiloAiCompareViewer,
    Tree_showPtiloAiCompareDialog,
    Tree__PtiloAiCompareViewerState_build,
    Tree__CompareBadge_build,
  ];
  for (const fn of allComponents) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }

  const ugoiraSrc = PtiloDetailUgoiraPlayerLayout.toString();
  expect(ugoiraSrc).toContain("ugoira_player_root");
  expect(ugoiraSrc).toContain("ugoira_player_stage");
  expect(ugoiraSrc).toContain("ugoira_retry_button");
  expect(ugoiraSrc).toContain("accessibilityLabel");

  const compareSrc = PtiloAiCompareViewer.toString();
  expect(compareSrc).toContain("ai_compare_root");
  expect(compareSrc).toContain("ai_compare_stage");
  expect(compareSrc).toContain("accessibilityValue");
  expect(compareSrc).toContain("accessibilityState");

  const sageTheme = resolveVenireM3ThemeSafe(
    buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: false }),
  );
  const sageDark = resolveVenireThemeColors(sageTheme, "dark");
  const sageLight = resolveVenireThemeColors(sageTheme, "light");
  expect(sageDark.surfaceContainerHighest).not.toBe(
    sageLight.surfaceContainerHighest,
  );
  expect(sageDark.primaryContainer).not.toBe(sageLight.primaryContainer);

  const energyTheme = resolveVenireM3ThemeSafe(
    buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false }),
  );
  const energyDark = resolveVenireThemeColors(energyTheme, "dark");
  const energyLight = resolveVenireThemeColors(energyTheme, "light");
  expect(energyDark.surfaceContainerLow).not.toBe(
    energyLight.surfaceContainerLow,
  );
  expect(energyDark.tertiaryContainer).not.toBe(energyLight.tertiaryContainer);
});
