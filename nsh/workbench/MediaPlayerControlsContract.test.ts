import { expect, test } from "nsh/test";
import {
  DEFAULT_LIBMPV_CAPABILITIES,
  L1_NSH_VIDEO_CAPABILITIES,
  beginScrub,
  cancelScrub,
  clearAbLoop,
  commitScrub,
  computeAbLoopFractionRange,
  computeAdaptiveToolbarLayout,
  computeScrubSliderProps,
  createInitialMediaControlsState,
  openControlPanel,
  resolveMediaRoute,
  shouldAutoHideControls,
  tapAbLoop,
  toMpvFilterDelta,
  updateScrubDraft,
  type AdaptiveToolbarItemSpec,
} from "../packages/venire-ui/src/components/media/media_player_controls_contract";

test("resolveMediaRoute routes L1 <Video>, L2 libmpv nshm, and L3 WebView fallback", () => {
  const l1Mp4 = resolveMediaRoute({
    uri: "/tmp/clip.mp4?download=1#t=5",
    libmpvAvailable: true,
  });
  expect(l1Mp4.tier).toBe("L1_NSH_VIDEO");
  expect(l1Mp4.reason).toBe("l1_lightweight_mp4");
  expect(l1Mp4.capabilities).toEqual(L1_NSH_VIDEO_CAPABILITIES);

  const l1Mov = resolveMediaRoute({
    uri: "/tmp/clip.MOV",
    libmpvAvailable: true,
  });
  expect(l1Mov.tier).toBe("L1_NSH_VIDEO");

  const l1Mime = resolveMediaRoute({
    uri: "https://example.invalid/stream",
    mimeType: "video/mp4",
    libmpvAvailable: true,
  });
  expect(l1Mime.tier).toBe("L1_NSH_VIDEO");

  const l2Headers = resolveMediaRoute({
    uri: "/tmp/clip.mp4",
    hasHttpHeaders: true,
    libmpvAvailable: true,
  });
  expect(l2Headers.tier).toBe("L2_LIBMPV_NSHM");
  expect(l2Headers.reason).toBe("l2_advanced_or_container");
  expect(l2Headers.capabilities).toEqual(DEFAULT_LIBMPV_CAPABILITIES);

  expect(
    resolveMediaRoute({
      uri: "/tmp/clip.mp4",
      requiresAdvancedControls: true,
      libmpvAvailable: true,
    }).tier,
  ).toBe("L2_LIBMPV_NSHM");

  expect(
    resolveMediaRoute({
      uri: "/tmp/clip.mp4",
      hasExternalSubtitles: true,
      libmpvAvailable: true,
    }).tier,
  ).toBe("L2_LIBMPV_NSHM");

  expect(
    resolveMediaRoute({
      uri: "/Movies/episode.mkv",
      libmpvAvailable: true,
    }).tier,
  ).toBe("L2_LIBMPV_NSHM");

  expect(
    resolveMediaRoute({
      uri: "/tmp/clip.mp4",
      l1Failed: true,
      libmpvAvailable: true,
    }).tier,
  ).toBe("L2_LIBMPV_NSHM");

  const l3Unavailable = resolveMediaRoute({
    uri: "/Movies/episode.mkv",
    libmpvAvailable: false,
  });
  expect(l3Unavailable.tier).toBe("L3_WEBVIEW_FALLBACK");
  expect(l3Unavailable.reason).toBe("libmpv_unavailable_fallback");
  expect(l3Unavailable.capabilities).toEqual(L1_NSH_VIDEO_CAPABILITIES);

  const l3Drm = resolveMediaRoute({
    uri: "/tmp/protected.mp4",
    requiresWebViewDrm: true,
    libmpvAvailable: true,
  });
  expect(l3Drm.tier).toBe("L3_WEBVIEW_FALLBACK");
  expect(l3Drm.reason).toBe("drm_or_web_required");
});

test("beginScrub, updateScrubDraft, and commitScrub isolate UI drag state with commands: []", () => {
  const initial = createInitialMediaControlsState({
    playing: true,
    phase: "ready",
    positionMs: 12_000,
    durationMs: 120_000,
    controlsVisible: false,
  });

  const started = beginScrub(initial, 24_000);
  expect(started.commands).toEqual([]);
  expect(started.state.scrubbing).toBe(true);
  expect(started.state.controlsVisible).toBe(true);
  expect(started.state.scrubDraftMs).toBe(24_000);

  const dragA = updateScrubDraft(started.state, { fraction: 0.25 });
  expect(dragA.commands).toEqual([]);
  expect(dragA.state.scrubDraftMs).toBe(30_000);
  expect(dragA.state.positionMs).toBe(12_000);

  const dragB = updateScrubDraft(dragA.state, { positionMs: 90_000 });
  expect(dragB.commands).toEqual([]);
  expect(dragB.state.scrubDraftMs).toBe(90_000);
  expect(dragB.state.positionMs).toBe(12_000);

  const dragClamped = updateScrubDraft(dragB.state, { fraction: 1.5 });
  expect(dragClamped.commands).toEqual([]);
  expect(dragClamped.state.scrubDraftMs).toBe(120_000);

  const sliderDuringDrag = computeScrubSliderProps(dragB.state);
  expect(sliderDuringDrag.value).toBe(0.75);
  expect(sliderDuringDrag.playing).toBe(false);
  expect(sliderDuringDrag.wavy).toBe(true);
  expect(sliderDuringDrag.clockText).toBe("01:30 / 02:00");

  const committed = commitScrub(dragB.state);
  expect(committed.state.scrubbing).toBe(false);
  expect(committed.state.scrubDraftMs).toBe(null);
  expect(committed.state.positionMs).toBe(90_000);
  expect(committed.commands).toEqual([{ type: "seek", positionMs: 90_000 }]);

  // Committing again when not scrubbing is a no-op.
  expect(commitScrub(committed.state).commands).toEqual([]);

  // Cancelling a scrub discards the draft without emitting seek.
  const cancelled = cancelScrub(dragA.state);
  expect(cancelled.state.scrubbing).toBe(false);
  expect(cancelled.state.scrubDraftMs).toBe(null);
  expect(cancelled.state.positionMs).toBe(12_000);
  expect(cancelled.commands).toEqual([]);

  // Zero-duration media disables slider and emits no seek on commit.
  const zeroDuration = createInitialMediaControlsState({ durationMs: 0, positionMs: 0 });
  expect(computeScrubSliderProps(zeroDuration).disabled).toBe(true);
  expect(commitScrub(beginScrub(zeroDuration, 0).state).commands).toEqual([]);
});

test("shouldAutoHideControls suppresses auto-hide for interactive and non-ready states", () => {
  const readyPlaying = createInitialMediaControlsState({
    playing: true,
    phase: "ready",
    durationMs: 60_000,
  });

  expect(shouldAutoHideControls(readyPlaying)).toBe(true);
  expect(shouldAutoHideControls({ ...readyPlaying, pinned: true })).toBe(false);
  expect(shouldAutoHideControls({ ...readyPlaying, playing: false })).toBe(false);
  expect(shouldAutoHideControls({ ...readyPlaying, buffering: true })).toBe(false);
  expect(shouldAutoHideControls(beginScrub(readyPlaying).state)).toBe(false);
  expect(shouldAutoHideControls(openControlPanel(readyPlaying, "speed"))).toBe(false);
  expect(shouldAutoHideControls({ ...readyPlaying, phase: "opening" })).toBe(false);
  expect(shouldAutoHideControls({ ...readyPlaying, phase: "prerolling" })).toBe(false);
  expect(shouldAutoHideControls({ ...readyPlaying, phase: "failed" })).toBe(false);
});

test("tapAbLoop and clearAbLoop enforce 3-state machine and inverted B<=A guard", () => {
  const base = createInitialMediaControlsState({
    durationMs: 120_000,
    positionMs: 20_000,
  });

  // First tap marks point A.
  const setA = tapAbLoop(base);
  expect(setA.state.pendingPointAMs).toBe(20_000);
  expect(setA.state.abLoop).toBe(null);
  expect(setA.commands).toEqual([]);

  // Equal or earlier timestamp clears pending A instead of creating an inverted range.
  const equalB = tapAbLoop({ ...setA.state, positionMs: 20_000 });
  expect(equalB.state.pendingPointAMs).toBe(null);
  expect(equalB.state.abLoop).toBe(null);
  expect(equalB.commands).toEqual([{ type: "setAbLoop", range: null }]);

  const earlierB = tapAbLoop({ ...setA.state, positionMs: 10_000 });
  expect(earlierB.state.pendingPointAMs).toBe(null);
  expect(earlierB.state.abLoop).toBe(null);
  expect(earlierB.commands).toEqual([{ type: "setAbLoop", range: null }]);

  // Valid point B activates the A-B loop range.
  const active = tapAbLoop({ ...setA.state, positionMs: 50_000 });
  expect(active.state.pendingPointAMs).toBe(null);
  expect(active.state.abLoop).toEqual({ aMs: 20_000, bMs: 50_000 });
  expect(active.commands).toEqual([
    { type: "setAbLoop", range: { aMs: 20_000, bMs: 50_000 } },
  ]);
  expect(computeAbLoopFractionRange(active.state.abLoop, 120_000)).toEqual({
    startFraction: 20_000 / 120_000,
    endFraction: 50_000 / 120_000,
  });

  // Tapping again when an A-B loop is active resets the old range and marks a new A.
  const resetToNewA = tapAbLoop({ ...active.state, positionMs: 75_000 });
  expect(resetToNewA.state.pendingPointAMs).toBe(75_000);
  expect(resetToNewA.state.abLoop).toBe(null);
  expect(resetToNewA.commands).toEqual([{ type: "setAbLoop", range: null }]);

  // clearAbLoop clears both pending A and active range.
  const cleared = clearAbLoop(active.state);
  expect(cleared.state.pendingPointAMs).toBe(null);
  expect(cleared.state.abLoop).toBe(null);
  expect(cleared.commands).toEqual([{ type: "setAbLoop", range: null }]);
  expect(computeAbLoopFractionRange(null, 120_000)).toBe(null);
  expect(computeAbLoopFractionRange(active.state.abLoop, 0)).toBe(null);
});

test("toMpvFilterDelta maps 0..200 neutral-100 values to clamped -100..100 deltas", () => {
  expect(toMpvFilterDelta(100)).toBe(0);
  expect(toMpvFilterDelta(0)).toBe(-100);
  expect(toMpvFilterDelta(200)).toBe(100);
  expect(toMpvFilterDelta(-50)).toBe(-100);
  expect(toMpvFilterDelta(275)).toBe(100);
  expect(toMpvFilterDelta(135.4)).toBe(35);
  expect(toMpvFilterDelta(135.6)).toBe(36);
  expect(toMpvFilterDelta(Number.NaN)).toBe(0);
  expect(toMpvFilterDelta(Number.POSITIVE_INFINITY)).toBe(0);
});

test("computeAdaptiveToolbarLayout handles singleRow, twoRow, and anti-orphan wrapping", () => {
  const backendItems: AdaptiveToolbarItemSpec[] = [
    { id: "backend", group: "backend", estimatedWidthPx: 92 },
  ];
  const tuningItems: AdaptiveToolbarItemSpec[] = [
    { id: "speed", group: "tuning", estimatedWidthPx: 68 },
    { id: "volume", group: "tuning", estimatedWidthPx: 74 },
    { id: "subtitles", group: "tuning", estimatedWidthPx: 78 },
    { id: "filters", group: "tuning", estimatedWidthPx: 72 },
  ];
  const windowItems: AdaptiveToolbarItemSpec[] = [
    { id: "fullscreen", group: "window", estimatedWidthPx: 44 },
    { id: "pin", group: "window", estimatedWidthPx: 44 },
  ];

  const empty = computeAdaptiveToolbarLayout({
    maxWidthPx: 900,
    clockIslandWidthPx: 110,
    backendItems: [],
    tuningItems: [],
    windowItems: [],
  });
  expect(empty.tier).toBe("singleRow");
  expect(empty.secondaryRows).toEqual([]);

  const wide = computeAdaptiveToolbarLayout({
    maxWidthPx: 1100,
    clockIslandWidthPx: 110,
    backendItems,
    tuningItems,
    windowItems,
  });
  expect(wide.tier).toBe("singleRow");
  expect(wide.secondaryRows.length).toBe(1);

  const medium = computeAdaptiveToolbarLayout({
    maxWidthPx: 580,
    clockIslandWidthPx: 110,
    backendItems,
    tuningItems,
    windowItems,
  });
  expect(medium.tier).toBe("twoRow");
  expect(medium.secondaryRows.length).toBe(1);

  // Greedy wrap would yield [4 items, 1 orphan]; anti-orphan rule shifts 1 item to yield [3, 2].
  const balanced = computeAdaptiveToolbarLayout({
    maxWidthPx: 360,
    clockIslandWidthPx: 110,
    backendItems: [],
    tuningItems: [
      { id: "speed", group: "tuning", estimatedWidthPx: 80 },
      { id: "volume", group: "tuning", estimatedWidthPx: 80 },
      { id: "subtitles", group: "tuning", estimatedWidthPx: 80 },
      { id: "filters", group: "tuning", estimatedWidthPx: 80 },
      { id: "pin", group: "window", estimatedWidthPx: 80 },
    ],
    windowItems: [],
  });
  expect(balanced.tier).toBe("wrapped");
  expect(balanced.secondaryRows.length).toBe(2);
  expect(balanced.secondaryRows.map((row) => row.length)).toEqual([3, 2]);
  expect(balanced.secondaryRows.every((row) => row.length >= 2)).toBe(true);

  // When the previous row has only 2 items, do not shift an item down (preserves [2, 1]).
  const twoPlusOne = computeAdaptiveToolbarLayout({
    maxWidthPx: 200,
    clockIslandWidthPx: 110,
    backendItems: [],
    tuningItems: [
      { id: "speed", group: "tuning", estimatedWidthPx: 80 },
      { id: "volume", group: "tuning", estimatedWidthPx: 80 },
      { id: "pin", group: "window", estimatedWidthPx: 80 },
    ],
    windowItems: [],
  });
  expect(twoPlusOne.tier).toBe("wrapped");
  expect(twoPlusOne.secondaryRows.map((row) => row.length)).toEqual([2, 1]);
});
