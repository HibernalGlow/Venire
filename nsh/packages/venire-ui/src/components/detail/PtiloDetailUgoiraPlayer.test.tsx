import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
} from "../expressive/expressive_theme";
import {
  PtiloUgoiraControlsOverlay,
  Tree__PtiloUgoiraControlsOverlayState_build,
} from "./ptilo_context_menu_and_ugoira";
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
} from "./ptilo_detail_ugoira_player";
import {
  PtiloUgoiraSettings,
  Tree_PtiloUgoiraSettings_build,
  ptiloUgoiraOverlayKey,
} from "./ptilo_ugoira_settings";

test("clampUgoiraFrame handles negative, out-of-range, float, NaN, and empty frame counts", () => {
  expect(clampUgoiraFrame(-5, 12)).toBe(0);
  expect(clampUgoiraFrame(0, 12)).toBe(0);
  expect(clampUgoiraFrame(4.9, 12)).toBe(4);
  expect(clampUgoiraFrame(11, 12)).toBe(11);
  expect(clampUgoiraFrame(99, 12)).toBe(11);
  expect(clampUgoiraFrame(Number.NaN, 12)).toBe(0);
  expect(clampUgoiraFrame(Number.POSITIVE_INFINITY, 12)).toBe(0);
  expect(clampUgoiraFrame(3, 0)).toBe(0);
  expect(clampUgoiraFrame(3, -4)).toBe(0);
  expect(clampUgoiraFrame(3, Number.NaN)).toBe(0);
});

test("stepUgoiraFrame and nextUgoiraLoopFrame clamp and wrap cleanly", () => {
  expect(stepUgoiraFrame(0, -1, 6)).toBe(0);
  expect(stepUgoiraFrame(2, -1, 6)).toBe(1);
  expect(stepUgoiraFrame(2, 1, 6)).toBe(3);
  expect(stepUgoiraFrame(5, 1, 6)).toBe(5);
  expect(stepUgoiraFrame(2, Number.NaN, 6)).toBe(2);

  expect(nextUgoiraLoopFrame(0, 4)).toBe(1);
  expect(nextUgoiraLoopFrame(2, 4)).toBe(3);
  expect(nextUgoiraLoopFrame(3, 4)).toBe(0);
  expect(nextUgoiraLoopFrame(0, 1)).toBe(0);
  expect(nextUgoiraLoopFrame(0, 0)).toBe(0);
});

test("computeUgoiraFrameDelayMs scales delays across all speed options and safe fallbacks", () => {
  expect(UGOIRA_SPEED_OPTIONS).toEqual([0.5, 1, 1.5, 2]);
  expect(UGOIRA_DEFAULT_FRAME_DELAY_MS).toBe(100);

  expect(computeUgoiraFrameDelayMs(100, 0.5)).toBe(200);
  expect(computeUgoiraFrameDelayMs(100, 1)).toBe(100);
  expect(computeUgoiraFrameDelayMs(100, 1.5)).toBe(67);
  expect(computeUgoiraFrameDelayMs(100, 2)).toBe(50);

  // Invalid / non-positive rawDelayMs falls back to 100ms
  expect(computeUgoiraFrameDelayMs(0, 2)).toBe(50);
  expect(computeUgoiraFrameDelayMs(-40, 1)).toBe(100);
  expect(computeUgoiraFrameDelayMs(Number.NaN, 0.5)).toBe(200);

  // Invalid speed falls back to 1x
  expect(computeUgoiraFrameDelayMs(80, 0)).toBe(80);
  expect(computeUgoiraFrameDelayMs(80, -2)).toBe(80);
  expect(computeUgoiraFrameDelayMs(80, Number.POSITIVE_INFINITY)).toBe(80);

  // Never returns below 1ms
  expect(computeUgoiraFrameDelayMs(1, 10)).toBe(1);
});

test("cycleUgoiraSpeed cycles 0.5 -> 1 -> 1.5 -> 2 -> 0.5", () => {
  expect(cycleUgoiraSpeed(0.5)).toBe(1);
  expect(cycleUgoiraSpeed(1)).toBe(1.5);
  expect(cycleUgoiraSpeed(1.5)).toBe(2);
  expect(cycleUgoiraSpeed(2)).toBe(0.5);
  expect(cycleUgoiraSpeed(3)).toBe(0.5);
  expect(cycleUgoiraSpeed(Number.NaN)).toBe(1);
});

test("buildUgoiraTimetable clamps delays to 10..5000ms and accumulates startMs/totalDurationMs", () => {
  expect(UGOIRA_TIMETABLE_FALLBACK_DELAY_MS).toBe(60);
  expect(UGOIRA_MIN_DELAY_MS).toBe(10);
  expect(UGOIRA_MAX_DELAY_MS).toBe(5000);

  expect(buildUgoiraTimetable([])).toEqual({
    frameCount: 0,
    totalDurationMs: 0,
    frames: [],
  });

  const table = buildUgoiraTimetable([
    { file: "000.jpg", delay: 4 },
    { file: "001.jpg", delayMs: 120 },
    { file: "002.jpg" },
    { file: "003.jpg", delay: 99999 },
  ]);

  expect(table.frameCount).toBe(4);
  expect(table.totalDurationMs).toBe(10 + 120 + 60 + 5000);
  expect(table.frames).toEqual([
    { index: 0, file: "000.jpg", delayMs: 10, startMs: 0 },
    { index: 1, file: "001.jpg", delayMs: 120, startMs: 10 },
    { index: 2, file: "002.jpg", delayMs: 60, startMs: 130 },
    { index: 3, file: "003.jpg", delayMs: 5000, startMs: 190 },
  ]);
});

test("resolveUgoiraPlaybackTick and createUgoiraRetryState enforce lifecycle and reset invariants", () => {
  expect(
    resolveUgoiraPlaybackTick({ visible: true, playing: true, frameCount: 12 }),
  ).toBe(true);
  expect(
    resolveUgoiraPlaybackTick({ visible: false, playing: true, frameCount: 12 }),
  ).toBe(false);
  expect(
    resolveUgoiraPlaybackTick({ visible: true, playing: false, frameCount: 12 }),
  ).toBe(false);
  expect(
    resolveUgoiraPlaybackTick({ visible: true, playing: true, frameCount: 0 }),
  ).toBe(false);
  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: true,
      frameCount: 12,
      failed: true,
    }),
  ).toBe(false);
  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: true,
      frameCount: 12,
      loading: true,
    }),
  ).toBe(false);

  expect(createUgoiraRetryState()).toEqual({
    failed: false,
    playing: true,
    speed: 1,
    frame: 0,
  });
});

test("ugoira settings key, controls overlay, Tree aliases, and dynamic theme tokens without hardcoded hex", () => {
  expect(ptiloUgoiraOverlayKey).toBe(
    "ptiloExtensions.detail.ugoiraProgressOverlay",
  );

  const exportedComponents = [
    PtiloDetailUgoiraPlayerLayout,
    Tree_ptiloDetailPreview,
    Tree__PtiloDetailUgoiraPlayerState_build,
    Tree__PtiloDetailUgoiraPlayerState__layout,
    PtiloUgoiraControlsOverlay,
    Tree__PtiloUgoiraControlsOverlayState_build,
    PtiloUgoiraSettings,
    Tree_PtiloUgoiraSettings_build,
  ];
  for (const fn of exportedComponents) {
    expect(typeof fn).toBe("function");
    expect(fn.toString()).not.toMatch(/#[0-9a-fA-F]{6}/);
  }

  // Verify accessibility & interactive control hooks exist in player implementation
  const playerSource = PtiloDetailUgoiraPlayerLayout.toString();
  expect(playerSource).toContain("ugoira_play_toggle");
  expect(playerSource).toContain("ugoira_prev_frame");
  expect(playerSource).toContain("ugoira_next_frame");
  expect(playerSource).toContain("ugoira_speed_cycle");
  expect(playerSource).toContain("ugoira_retry_button");
  expect(playerSource).toContain("accessibilityLabel");
  expect(playerSource).toContain("accessibilityState");

  // Verify dynamic theme roles differ across light/dark presets
  const darkTheme = resolveVenireM3ThemeSafe(
    buildVenireM3ThemeOptions({ preset: "ptiloSage", amoledBlack: false }),
  );
  const darkColors = resolveVenireThemeColors(darkTheme, "dark");
  const lightColors = resolveVenireThemeColors(darkTheme, "light");
  expect(darkColors.surfaceContainerHighest).not.toBe(
    lightColors.surfaceContainerHighest,
  );
  expect(darkColors.primaryContainer).not.toBe(lightColors.primaryContainer);
});
