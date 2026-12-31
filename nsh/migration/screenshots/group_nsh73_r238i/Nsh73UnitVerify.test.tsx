import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloUgoiraControlsOverlay,
  Tree__PtiloUgoiraControlsOverlayState_build,
} from "../../../packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira";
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
} from "../../../packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player";
import {
  PtiloUgoiraSettings,
  Tree_PtiloUgoiraSettings_build,
  ptiloUgoiraOverlayKey,
} from "../../../packages/venire-ui/src/components/detail/ptilo_ugoira_settings";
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
} from "../../../packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer";

test("NSH-73 Ugoira Player timing, stepping, loop, speed, visibility & retry parity", () => {
  expect(UGOIRA_SPEED_OPTIONS).toEqual([0.5, 1, 1.5, 2]);
  expect(UGOIRA_DEFAULT_FRAME_DELAY_MS).toBe(100);
  expect(UGOIRA_TIMETABLE_FALLBACK_DELAY_MS).toBe(60);
  expect(UGOIRA_MIN_DELAY_MS).toBe(10);
  expect(UGOIRA_MAX_DELAY_MS).toBe(5000);

  expect(clampUgoiraFrame(-3, 12)).toBe(0);
  expect(clampUgoiraFrame(5.8, 12)).toBe(5);
  expect(clampUgoiraFrame(99, 12)).toBe(11);
  expect(stepUgoiraFrame(0, -1, 6)).toBe(0);
  expect(stepUgoiraFrame(2, 1, 6)).toBe(3);
  expect(stepUgoiraFrame(5, 1, 6)).toBe(5);
  expect(nextUgoiraLoopFrame(3, 4)).toBe(0);

  expect(computeUgoiraFrameDelayMs(100, 0.5)).toBe(200);
  expect(computeUgoiraFrameDelayMs(100, 1)).toBe(100);
  expect(computeUgoiraFrameDelayMs(100, 1.5)).toBe(67);
  expect(computeUgoiraFrameDelayMs(100, 2)).toBe(50);

  expect(cycleUgoiraSpeed(0.5)).toBe(1);
  expect(cycleUgoiraSpeed(1)).toBe(1.5);
  expect(cycleUgoiraSpeed(1.5)).toBe(2);
  expect(cycleUgoiraSpeed(2)).toBe(0.5);

  const tt = buildUgoiraTimetable([
    { file: "000.jpg", delay: 4 },
    { file: "001.jpg", delayMs: 120 },
    { file: "002.jpg" },
    { file: "003.jpg", delay: 99999 },
  ]);
  expect(tt.frameCount).toBe(4);
  expect(tt.totalDurationMs).toBe(10 + 120 + 60 + 5000);
  expect(tt.frames.map((f) => f.startMs)).toEqual([0, 10, 130, 190]);

  expect(resolveUgoiraPlaybackTick({ visible: true, playing: true, frameCount: 6 })).toBe(true);
  expect(resolveUgoiraPlaybackTick({ visible: false, playing: true, frameCount: 6 })).toBe(false);
  expect(resolveUgoiraPlaybackTick({ visible: true, playing: true, frameCount: 6, failed: true })).toBe(false);
  expect(createUgoiraRetryState()).toEqual({ failed: false, playing: true, speed: 1, frame: 0 });
  expect(ptiloUgoiraOverlayKey).toBe("ptiloExtensions.detail.ugoiraProgressOverlay");
});

test("NSH-73 AI Compare Viewer split, drag, geometry, preset & boundary parity", () => {
  expect(AI_COMPARE_SPLIT_MIN).toBe(0.05);
  expect(AI_COMPARE_SPLIT_MAX).toBe(0.95);
  expect(AI_COMPARE_SPLIT_DEFAULT).toBe(0.5);
  expect(AI_COMPARE_SPLIT_PRESETS).toEqual([0.25, 0.5, 0.75]);
  expect(AI_COMPARE_PRESET_TOLERANCE).toBe(0.03);
  expect(AI_COMPARE_DIVIDER_WIDTH).toBe(3);
  expect(AI_COMPARE_HANDLE_SIZE).toBe(36);

  expect(clampAiCompareSplit(-1)).toBe(0.05);
  expect(clampAiCompareSplit(2)).toBe(0.95);
  expect(clampAiCompareSplit(Number.NaN)).toBe(0.5);

  expect(computeAiCompareSplitFromDrag(200, 100, 400)).toBe(0.75);
  expect(computeAiCompareSplitFromDrag(200, -400, 400)).toBe(0.05);
  expect(computeAiCompareSplitFromDrag(100, 20, 0)).toBe(0.5);

  const mid = computeAiCompareGeometry(0.5, 400);
  expect(mid.splitX).toBe(200);
  expect(mid.dividerLeft).toBe(198.5);
  expect(mid.handleLeft).toBe(182);

  expect(matchActiveAiComparePreset(0.279)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.281)).toBeNull();
  expect(matchActiveAiComparePreset(0.5)).toBe(0.5);
  expect(matchActiveAiComparePreset(0.75)).toBe(0.75);
});

test("NSH-73 component exports, zero hardcoded hex, and dynamic theme tokens", () => {
  const fns = [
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
  for (const fn of fns) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }

  const sage = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: false }));
  expect(resolveVenireThemeColors(sage, "dark").primaryContainer).not.toBe(
    resolveVenireThemeColors(sage, "light").primaryContainer,
  );
  const energy = resolveVenireM3ThemeSafe(buildVenireM3ThemeOptions({ preset: "energy", amoledBlack: false }));
  expect(resolveVenireThemeColors(energy, "dark").tertiaryContainer).not.toBe(
    resolveVenireThemeColors(energy, "light").tertiaryContainer,
  );
});
