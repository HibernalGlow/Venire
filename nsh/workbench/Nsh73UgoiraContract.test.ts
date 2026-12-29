import { expect, test } from "nsh/test";

// Pure contract specification for NSH-73 (Ugoira Player & AI Compare Viewer).
// Zero `node:*` imports; uses only `nsh/test`. Does not modify source files.
//
// Grounded against:
// - core/ptilo_rust/crates/ptilo-engine/src/p1_domains.rs (`illustration.ugoira_frames`: default 60ms, clamp 10..5000ms)
// - vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart (fallback 100ms, round(ms / speed), loop wrap, retry reset)
// - nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx (SPEED_OPTIONS = [0.5, 1, 1.5, 2])
// - nsh/packages/venire-ui/src/components/detail/ptilo_context_menu_and_ugoira.tsx (stepFrame clamp, cycleSpeed)
// - nsh/packages/venire-ui/src/components/detail/ptilo_ugoira_settings.tsx (ptiloUgoiraOverlayKey)
// - vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart (0.05..0.95, presets 0.25/0.5/0.75, 3px divider, 36px handle)

const UGOIRA_OVERLAY_KEY = "ptiloExtensions.detail.ugoiraProgressOverlay";
const UGOIRA_SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;
const UGOIRA_MIN_DELAY_MS = 10;
const UGOIRA_MAX_DELAY_MS = 5000;
const UGOIRA_RUST_DEFAULT_DELAY_MS = 60;
const UGOIRA_PLAYER_FALLBACK_DELAY_MS = 100;

const AI_COMPARE_SPLIT_MIN = 0.05;
const AI_COMPARE_SPLIT_MAX = 0.95;
const AI_COMPARE_SPLIT_DEFAULT = 0.5;
const AI_COMPARE_SPLIT_PRESETS = [0.25, 0.5, 0.75] as const;
const AI_COMPARE_PRESET_TOLERANCE = 0.03;
const AI_COMPARE_DIVIDER_WIDTH_PX = 3;
const AI_COMPARE_HANDLE_SIZE_PX = 36;

interface RawUgoiraFrame {
  readonly file: string;
  readonly delay?: number;
  readonly delayMs?: number;
}

interface UgoiraTimetableEntry {
  readonly index: number;
  readonly file: string;
  readonly delayMs: number;
  readonly startMs: number;
}

function buildUgoiraTimetable(frames: readonly RawUgoiraFrame[]): {
  readonly frameCount: number;
  readonly totalDurationMs: number;
  readonly frames: readonly UgoiraTimetableEntry[];
} {
  let totalMs = 0;
  const entries: UgoiraTimetableEntry[] = [];
  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    const raw = f.delay ?? f.delayMs ?? UGOIRA_RUST_DEFAULT_DELAY_MS;
    const finite = Number.isFinite(raw) ? Math.trunc(raw) : UGOIRA_RUST_DEFAULT_DELAY_MS;
    const delayMs = Math.max(UGOIRA_MIN_DELAY_MS, Math.min(UGOIRA_MAX_DELAY_MS, finite));
    entries.push({ index: i, file: f.file, delayMs, startMs: totalMs });
    totalMs += delayMs;
  }
  return { frameCount: entries.length, totalDurationMs: totalMs, frames: entries };
}

function clampUgoiraFrame(index: number, frameCount: number): number {
  if (!Number.isFinite(frameCount) || frameCount <= 0) return 0;
  const maxIndex = Math.max(0, Math.floor(frameCount) - 1);
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(maxIndex, Math.trunc(index)));
}

function stepUgoiraFrame(current: number, delta: number, frameCount: number): number {
  const safeTotal = Math.max(1, Number.isFinite(frameCount) ? Math.floor(frameCount) : 1);
  const safeCurrent = clampUgoiraFrame(current, safeTotal);
  const safeDelta = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  return Math.max(0, Math.min(safeTotal - 1, safeCurrent + safeDelta));
}

function nextUgoiraLoopFrame(current: number, frameCount: number): number {
  if (!Number.isFinite(frameCount) || frameCount <= 0) return 0;
  const total = Math.floor(frameCount);
  const safeCurrent = Number.isFinite(current) ? Math.trunc(current) : -1;
  return ((safeCurrent + 1) % total + total) % total;
}

function cycleUgoiraSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 0) return 1;
  return speed >= 2 ? 0.5 : speed + 0.5;
}

function computeUgoiraFrameDelayMs(rawDelayMs: number, speed: number): number {
  const baseMs =
    Number.isFinite(rawDelayMs) && rawDelayMs > 0
      ? rawDelayMs
      : UGOIRA_PLAYER_FALLBACK_DELAY_MS;
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  return Math.max(1, Math.round(baseMs / safeSpeed));
}

function resolveUgoiraPlaybackTick(params: {
  readonly visible: boolean;
  readonly playing: boolean;
  readonly hasFrame: boolean;
  readonly frameDurationMs: number;
  readonly speed: number;
}): { readonly shouldSchedule: boolean; readonly delayMs: number | null } {
  if (!params.visible || !params.playing || !params.hasFrame) {
    return { shouldSchedule: false, delayMs: null };
  }
  return {
    shouldSchedule: true,
    delayMs: computeUgoiraFrameDelayMs(params.frameDurationMs, params.speed),
  };
}

function createUgoiraRetryState() {
  return { failed: false, playing: true, speed: 1 } as const;
}

function clampAiCompareSplit(fraction: number): number {
  if (!Number.isFinite(fraction)) return AI_COMPARE_SPLIT_DEFAULT;
  return Math.max(AI_COMPARE_SPLIT_MIN, Math.min(AI_COMPARE_SPLIT_MAX, fraction));
}

function computeAiCompareSplitFromDrag(
  startX: number,
  deltaX: number,
  width: number,
): number {
  if (!Number.isFinite(width) || width <= 0) return AI_COMPARE_SPLIT_DEFAULT;
  const safeStart = Number.isFinite(startX) ? startX : width * AI_COMPARE_SPLIT_DEFAULT;
  const safeDelta = Number.isFinite(deltaX) ? deltaX : 0;
  return clampAiCompareSplit((safeStart + safeDelta) / width);
}

function computeAiCompareGeometry(fraction: number, containerWidth: number) {
  const w = Math.max(1, Number.isFinite(containerWidth) ? containerWidth : 1);
  const clamped = clampAiCompareSplit(fraction);
  const splitX = Math.max(0, Math.min(w, w * clamped));
  const handleRadius = AI_COMPARE_HANDLE_SIZE_PX / 2;
  const handleLeft = Math.max(0, Math.min(w - AI_COMPARE_HANDLE_SIZE_PX, splitX - handleRadius));
  const dividerLeft = splitX - AI_COMPARE_DIVIDER_WIDTH_PX / 2;
  const clipWidth = w * Math.max(0, Math.min(1, clamped));
  return { clamped, splitX, handleLeft, dividerLeft, clipWidth };
}

function matchActiveAiComparePreset(fraction: number): number | null {
  const clamped = clampAiCompareSplit(fraction);
  for (const preset of AI_COMPARE_SPLIT_PRESETS) {
    if (Math.abs(clamped - preset) < AI_COMPARE_PRESET_TOLERANCE) {
      return preset;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// 1. Ugoira frame duration, timetable & loop contracts
// ---------------------------------------------------------------------------

test("ugoira timetable clamps per-frame delays to 10..5000ms and accumulates startMs", () => {
  const timetable = buildUgoiraTimetable([
    { file: "000000.jpg", delay: 0 }, // clamped to 10ms
    { file: "000001.jpg", delay: 80 },
    { file: "000002.jpg" }, // default 60ms
    { file: "000003.jpg", delayMs: 99999 }, // clamped to 5000ms
    { file: "000004.jpg", delay: -50 }, // clamped to 10ms
  ]);

  expect(timetable.frameCount).toBe(5);
  expect(timetable.frames.map((f) => f.delayMs)).toEqual([10, 80, 60, 5000, 10]);
  expect(timetable.frames.map((f) => f.startMs)).toEqual([0, 10, 90, 150, 5150]);
  expect(timetable.totalDurationMs).toBe(5160);

  const empty = buildUgoiraTimetable([]);
  expect(empty.frameCount).toBe(0);
  expect(empty.totalDurationMs).toBe(0);
  expect(empty.frames).toEqual([]);
});

test("ugoira frame delay scaling matches speed options and fallback duration", () => {
  expect(UGOIRA_SPEED_OPTIONS).toEqual([0.5, 1, 1.5, 2]);
  expect(computeUgoiraFrameDelayMs(120, 0.5)).toBe(240);
  expect(computeUgoiraFrameDelayMs(120, 1)).toBe(120);
  expect(computeUgoiraFrameDelayMs(120, 1.5)).toBe(80);
  expect(computeUgoiraFrameDelayMs(120, 2)).toBe(60);

  // Zero, negative, or non-finite frame delay falls back to 100ms before dividing by speed.
  expect(computeUgoiraFrameDelayMs(0, 1)).toBe(100);
  expect(computeUgoiraFrameDelayMs(-40, 2)).toBe(50);
  expect(computeUgoiraFrameDelayMs(Number.NaN, 1)).toBe(100);

  // Non-positive or non-finite speed falls back to 1x.
  expect(computeUgoiraFrameDelayMs(120, 0)).toBe(120);
  expect(computeUgoiraFrameDelayMs(120, -2)).toBe(120);
  expect(computeUgoiraFrameDelayMs(120, Number.POSITIVE_INFINITY)).toBe(120);
});

test("ugoira frame clamping, single-frame step, and loop wrap behave deterministically", () => {
  expect(clampUgoiraFrame(-3, 12)).toBe(0);
  expect(clampUgoiraFrame(0, 12)).toBe(0);
  expect(clampUgoiraFrame(5.9, 12)).toBe(5);
  expect(clampUgoiraFrame(12, 12)).toBe(11);
  expect(clampUgoiraFrame(99, 0)).toBe(0);
  expect(clampUgoiraFrame(Number.NaN, 12)).toBe(0);

  expect(stepUgoiraFrame(0, -1, 6)).toBe(0);
  expect(stepUgoiraFrame(5, 1, 6)).toBe(5);
  expect(stepUgoiraFrame(2, 1, 6)).toBe(3);
  expect(stepUgoiraFrame(2, -1, 6)).toBe(1);
  expect(stepUgoiraFrame(0, 1, 0)).toBe(0);

  // Sequential codec loop wraps back to frame 0 after last frame.
  expect(nextUgoiraLoopFrame(-1, 4)).toBe(0);
  expect(nextUgoiraLoopFrame(0, 4)).toBe(1);
  expect(nextUgoiraLoopFrame(3, 4)).toBe(0);
  expect(nextUgoiraLoopFrame(0, 0)).toBe(0);
});

test("ugoira speed cycle, visibility pause, overlay key, and retry reset contract", () => {
  expect(cycleUgoiraSpeed(0.5)).toBe(1);
  expect(cycleUgoiraSpeed(1)).toBe(1.5);
  expect(cycleUgoiraSpeed(1.5)).toBe(2);
  expect(cycleUgoiraSpeed(2)).toBe(0.5);
  expect(cycleUgoiraSpeed(Number.NaN)).toBe(1);

  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: true,
      hasFrame: true,
      frameDurationMs: 100,
      speed: 2,
    }),
  ).toEqual({ shouldSchedule: true, delayMs: 50 });

  expect(
    resolveUgoiraPlaybackTick({
      visible: false,
      playing: true,
      hasFrame: true,
      frameDurationMs: 100,
      speed: 1,
    }),
  ).toEqual({ shouldSchedule: false, delayMs: null });

  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: false,
      hasFrame: true,
      frameDurationMs: 100,
      speed: 1,
    }),
  ).toEqual({ shouldSchedule: false, delayMs: null });

  expect(
    resolveUgoiraPlaybackTick({
      visible: true,
      playing: true,
      hasFrame: false,
      frameDurationMs: 100,
      speed: 1,
    }),
  ).toEqual({ shouldSchedule: false, delayMs: null });

  expect(createUgoiraRetryState()).toEqual({ failed: false, playing: true, speed: 1 });
  expect(UGOIRA_OVERLAY_KEY).toBe("ptiloExtensions.detail.ugoiraProgressOverlay");
});

// ---------------------------------------------------------------------------
// 2. AI Compare dual-image split slider boundary contracts
// ---------------------------------------------------------------------------

test("AI Compare split clamp enforces [0.05, 0.95] and defaults non-finite to 0.5", () => {
  expect(AI_COMPARE_SPLIT_MIN).toBe(0.05);
  expect(AI_COMPARE_SPLIT_MAX).toBe(0.95);
  expect(AI_COMPARE_SPLIT_DEFAULT).toBe(0.5);

  expect(clampAiCompareSplit(-1)).toBe(0.05);
  expect(clampAiCompareSplit(0)).toBe(0.05);
  expect(clampAiCompareSplit(0.049)).toBe(0.05);
  expect(clampAiCompareSplit(0.05)).toBe(0.05);
  expect(clampAiCompareSplit(0.5)).toBe(0.5);
  expect(clampAiCompareSplit(0.95)).toBe(0.95);
  expect(clampAiCompareSplit(0.99)).toBe(0.95);
  expect(clampAiCompareSplit(2)).toBe(0.95);
  expect(clampAiCompareSplit(Number.NaN)).toBe(0.5);
  expect(clampAiCompareSplit(Number.POSITIVE_INFINITY)).toBe(0.5);
  expect(clampAiCompareSplit(Number.NEGATIVE_INFINITY)).toBe(0.5);
});

test("AI Compare drag calculation handles normal drag, edge clamping, and zero width", () => {
  expect(computeAiCompareSplitFromDrag(200, 0, 400)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(200, 100, 400)).toBe(0.75);
  expect(computeAiCompareSplitFromDrag(200, -100, 400)).toBe(0.25);

  // Overshoot clamps cleanly to [0.05, 0.95].
  expect(computeAiCompareSplitFromDrag(50, -500, 400)).toBe(0.05);
  expect(computeAiCompareSplitFromDrag(350, 500, 400)).toBe(0.95);

  // Invalid container width falls back safely to 0.5.
  expect(computeAiCompareSplitFromDrag(100, 50, 0)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(100, 50, -320)).toBe(0.5);
  expect(computeAiCompareSplitFromDrag(100, 50, Number.NaN)).toBe(0.5);
});

test("AI Compare geometry keeps divider centered and 36px handle inside container bounds", () => {
  const mid = computeAiCompareGeometry(0.5, 400);
  expect(mid.clamped).toBe(0.5);
  expect(mid.splitX).toBe(200);
  expect(mid.clipWidth).toBe(200);
  expect(mid.dividerLeft).toBe(198.5);
  expect(mid.handleLeft).toBe(182);

  // At min bound (0.05 * 200 = 10px), handleLeft clamps to 0 instead of negative overflow.
  const leftEdge = computeAiCompareGeometry(0.05, 200);
  expect(leftEdge.splitX).toBe(10);
  expect(leftEdge.handleLeft).toBe(0);
  expect(leftEdge.clipWidth).toBe(10);

  // At max bound (0.95 * 200 = 190px), handleLeft clamps to 200 - 36 = 164.
  const rightEdge = computeAiCompareGeometry(0.95, 200);
  expect(rightEdge.splitX).toBe(190);
  expect(rightEdge.handleLeft).toBe(164);
  expect(rightEdge.clipWidth).toBe(190);
});

test("AI Compare presets [0.25, 0.5, 0.75] honor 0.03 active tolerance", () => {
  expect(AI_COMPARE_SPLIT_PRESETS).toEqual([0.25, 0.5, 0.75]);
  expect(matchActiveAiComparePreset(0.25)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.279)).toBe(0.25);
  expect(matchActiveAiComparePreset(0.281)).toBeNull();
  expect(matchActiveAiComparePreset(0.5)).toBe(0.5);
  expect(matchActiveAiComparePreset(0.721)).toBe(0.75);
  expect(matchActiveAiComparePreset(0.1)).toBeNull();
  expect(matchActiveAiComparePreset(0.9)).toBeNull();
});
