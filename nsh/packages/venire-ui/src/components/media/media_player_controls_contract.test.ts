import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LIBMPV_CAPABILITIES,
  DEFAULT_SUBTITLE_STYLE,
  L1_NSH_VIDEO_CAPABILITIES,
  LARGE_YELLOW_SUBTITLE_STYLE,
  MEDIA_M3E_COMPONENT_BINDINGS,
  MEDIA_M3E_PACKAGE_VERSION,
  NEUTRAL_VIDEO_FILTER,
  PLAYBACK_RATE_PRESETS,
  SUBTITLE_COLOR_PRESETS,
  beginScrub,
  buildMoreMenuEntries,
  cancelScrub,
  clampPlaybackRate,
  clearAbLoop,
  commitScrub,
  computeAbLoopFractionRange,
  computeAdaptiveToolbarLayout,
  computeChapterMarkers,
  computeHoverPreviewBubbleX,
  computeScrubSliderProps,
  createInitialMediaControlsState,
  cycleLoopMode,
  formatBackendLabel,
  formatMediaTime,
  formatPlaybackRate,
  formatSubtitleDelay,
  isFilterDefault,
  isPlaybackCompletedAt,
  nextLoopMode,
  nudgeSubtitleDelay,
  openControlPanel,
  patchSubtitleStyle,
  patchVideoFilter,
  resetSubtitleDelay,
  resetVideoFilter,
  resolveMediaKeyboardAction,
  resolveMediaRoute,
  resolvePanelPresentation,
  resolveRestorePositionMs,
  setAudioOnly,
  setPlaybackRate,
  setVolumePercent,
  shouldAutoHideControls,
  shouldResumeMedia,
  stepPlaybackRate,
  stepVolumePercent,
  tapAbLoop,
  toMpvFilterDelta,
  toMpvSubBackColor,
  toMpvSubPos,
  toggleControlPanel,
  toggleMute,
  togglePlayPause,
  togglePlaybackRate,
  toggleSeekMode,
  updateScrubDraft,
  type AdaptiveToolbarItemSpec,
} from "./media_player_controls_contract.ts";

test("nsh-m3 0.3.3 component bindings and presets match Flutter & r72 spec", () => {
  assert.equal(MEDIA_M3E_PACKAGE_VERSION, "0.3.3");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.scrubSlider.component, "Slider");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.scrubSlider.valueIndicator, false);
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.floatingToolbar.variant, "floating");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.floatingToolbar.layoutSpringToken, "defaultSpatial");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.presetGroup.variant, "connected");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.moreMenu.placement, "top");
  assert.equal(MEDIA_M3E_COMPONENT_BINDINGS.trackList.variant, "segmented");
  assert.deepEqual(PLAYBACK_RATE_PRESETS, [0.5, 1.0, 1.5, 2.0]);
  assert.deepEqual(SUBTITLE_COLOR_PRESETS, [
    "ffffff",
    "ffe066",
    "7cc4ff",
    "ff8a8a",
    "a6e3a1",
  ]);
});

test("resolveMediaRoute enforces L1 <Video>, L2 libmpv nshm, and L3 WebView fallback", () => {
  // Plain MP4 with no headers/advanced features -> L1
  const l1 = resolveMediaRoute({
    uri: "/tmp/sample.mp4",
    libmpvAvailable: true,
  });
  assert.equal(l1.tier, "L1_NSH_VIDEO");
  assert.equal(l1.reason, "l1_lightweight_mp4");
  assert.equal(l1.capabilities.supportsSubtitles, false);

  // MP4 with custom HTTP headers -> L2 libmpv
  const l2Headers = resolveMediaRoute({
    uri: "/remote/clip.mp4?token=abc",
    hasHttpHeaders: true,
    libmpvAvailable: true,
  });
  assert.equal(l2Headers.tier, "L2_LIBMPV_NSHM");
  assert.equal(l2Headers.capabilities.supportsSubtitles, true);

  // MKV container -> L2 libmpv
  const l2Mkv = resolveMediaRoute({
    uri: "/Movies/episode01.mkv",
    libmpvAvailable: true,
  });
  assert.equal(l2Mkv.tier, "L2_LIBMPV_NSHM");

  // L1 error fallback -> L2 when libmpv available, L3 when unavailable
  assert.equal(
    resolveMediaRoute({
      uri: "/tmp/sample.mp4",
      l1Failed: true,
      libmpvAvailable: true,
    }).tier,
    "L2_LIBMPV_NSHM",
  );
  const l3Missing = resolveMediaRoute({
    uri: "/Movies/episode01.mkv",
    libmpvAvailable: false,
  });
  assert.equal(l3Missing.tier, "L3_WEBVIEW_FALLBACK");
  assert.equal(l3Missing.reason, "libmpv_unavailable_fallback");

  // DRM/WebView required always chooses L3
  assert.equal(
    resolveMediaRoute({
      uri: "/remote/protected.mp4",
      requiresWebViewDrm: true,
      libmpvAvailable: true,
    }).tier,
    "L3_WEBVIEW_FALLBACK",
  );
});

test("scrubbing isolates UI draft from transport until commitScrub", () => {
  const initial = createInitialMediaControlsState({
    playing: true,
    phase: "ready",
    positionMs: 12_000,
    durationMs: 120_000,
  });

  // While playing and not scrubbing, wavy & playing are true
  const playingSlider = computeScrubSliderProps(initial);
  assert.equal(playingSlider.wavy, true);
  assert.equal(playingSlider.playing, true);
  assert.equal(playingSlider.value, 0.1);
  assert.equal(playingSlider.clockText, "00:12 / 02:00");

  // Begin scrub + multiple drag updates emit ZERO seek commands
  const s1 = beginScrub(initial, 30_000);
  assert.deepEqual(s1.commands, []);
  assert.equal(s1.state.scrubbing, true);

  const s2 = updateScrubDraft(s1.state, { fraction: 0.5 });
  assert.deepEqual(s2.commands, []);
  assert.equal(s2.state.scrubDraftMs, 60_000);
  assert.equal(s2.state.positionMs, 12_000); // committed position unchanged

  // Slider reflects draft while pausing wave animation during drag
  const draggingSlider = computeScrubSliderProps(s2.state);
  assert.equal(draggingSlider.value, 0.5);
  assert.equal(draggingSlider.playing, false);
  assert.equal(draggingSlider.clockText, "01:00 / 02:00");

  // Commit emits single seek command
  const committed = commitScrub(s2.state);
  assert.equal(committed.state.scrubbing, false);
  assert.equal(committed.state.scrubDraftMs, null);
  assert.equal(committed.state.positionMs, 60_000);
  assert.deepEqual(committed.commands, [{ type: "seek", positionMs: 60_000 }]);

  // Cancel discards draft without emitting seek
  const cancelled = cancelScrub(s2.state);
  assert.equal(cancelled.state.scrubbing, false);
  assert.equal(cancelled.state.scrubDraftMs, null);
  assert.equal(cancelled.state.positionMs, 12_000);
  assert.deepEqual(cancelled.commands, []);

  // reduceMotion disables wavy
  const reduced = computeScrubSliderProps(
    createInitialMediaControlsState({
      playing: true,
      durationMs: 60_000,
      reduceMotion: true,
    }),
  );
  assert.equal(reduced.wavy, false);
  assert.equal(reduced.playing, false);
});

test("auto-hide suppression and responsive panel presentation", () => {
  const playingReady = createInitialMediaControlsState({
    playing: true,
    phase: "ready",
    durationMs: 60_000,
  });
  assert.equal(shouldAutoHideControls(playingReady), true);
  assert.equal(
    shouldAutoHideControls({ ...playingReady, pinned: true }),
    false,
  );
  assert.equal(
    shouldAutoHideControls({ ...playingReady, playing: false }),
    false,
  );
  assert.equal(
    shouldAutoHideControls({ ...playingReady, buffering: true }),
    false,
  );
  assert.equal(
    shouldAutoHideControls(openControlPanel(playingReady, "speed")),
    false,
  );
  assert.equal(
    shouldAutoHideControls(beginScrub(playingReady).state),
    false,
  );

  const toggled = toggleControlPanel(
    openControlPanel(playingReady, "subtitles"),
    "subtitles",
  );
  assert.equal(toggled.activePanel, null);

  assert.equal(resolvePanelPresentation("speed", 1280), "popover");
  assert.equal(resolvePanelPresentation("speed", 480), "bottomSheet");
  assert.equal(resolvePanelPresentation("playlist", 1280), "sideSheet");
  assert.equal(resolvePanelPresentation("playlist", 600), "bottomSheet");
  assert.equal(resolvePanelPresentation("info", 1280), "dialog");
  assert.equal(resolvePanelPresentation("info", 420), "dialog");
});

test("A-B loop 3-state machine handles set A, set B, inverted B<=A guard, and clear", () => {
  const base = createInitialMediaControlsState({
    durationMs: 120_000,
    positionMs: 20_000,
  });

  // Step 1: Mark A at 20s
  const stepA = tapAbLoop(base);
  assert.equal(stepA.state.pendingPointAMs, 20_000);
  assert.equal(stepA.state.abLoop, null);
  assert.deepEqual(stepA.commands, []);

  // Guard: If current position <= A, clears pending A and emits setAbLoop(null)
  const inverted = tapAbLoop({ ...stepA.state, positionMs: 15_000 });
  assert.equal(inverted.state.pendingPointAMs, null);
  assert.equal(inverted.state.abLoop, null);
  assert.deepEqual(inverted.commands, [{ type: "setAbLoop", range: null }]);

  // Step 2: Advance to 50s and tap again -> activates [20s, 50s]
  const active = tapAbLoop({ ...stepA.state, positionMs: 50_000 });
  assert.equal(active.state.pendingPointAMs, null);
  assert.deepEqual(active.state.abLoop, { aMs: 20_000, bMs: 50_000 });
  assert.deepEqual(active.commands, [
    { type: "setAbLoop", range: { aMs: 20_000, bMs: 50_000 } },
  ]);

  const frac = computeAbLoopFractionRange(active.state.abLoop, 120_000);
  assert.deepEqual(frac, { startFraction: 20_000 / 120_000, endFraction: 50_000 / 120_000 });

  // Step 3: Clear resets state and notifies transport
  const cleared = clearAbLoop(active.state);
  assert.equal(cleared.state.abLoop, null);
  assert.equal(cleared.state.pendingPointAMs, null);
  assert.deepEqual(cleared.commands, [{ type: "setAbLoop", range: null }]);
});

test("playback rate, volume, loop, audio-only, filter, and subtitle state transitions", () => {
  assert.equal(clampPlaybackRate(0.1), 0.25);
  assert.equal(clampPlaybackRate(99), 16);
  assert.equal(clampPlaybackRate(1.37), 1.25);

  const s0 = createInitialMediaControlsState({ playbackRate: 1.0, volumePercent: 80 });

  const sPlay = togglePlayPause(s0);
  assert.equal(sPlay.state.playing, true);
  assert.deepEqual(sPlay.commands, [{ type: "play" }]);

  const sRate = setPlaybackRate(s0, 1.75);
  assert.equal(sRate.state.playbackRate, 1.75);
  assert.equal(sRate.state.previousPlaybackRate, 1.75);

  const sToggle1x = togglePlaybackRate(sRate.state);
  assert.equal(sToggle1x.state.playbackRate, 1.0);
  const sToggleBack = togglePlaybackRate(sToggle1x.state);
  assert.equal(sToggleBack.state.playbackRate, 1.75);

  const sStepUp = stepPlaybackRate(sToggleBack.state, 1);
  assert.equal(sStepUp.state.playbackRate, 2.0);

  // Volume clamping & mute coupling
  const vZero = setVolumePercent(s0, 0);
  assert.equal(vZero.state.volumePercent, 0);
  assert.equal(vZero.state.muted, true);
  const vBoost = stepVolumePercent(s0, 60, true);
  assert.equal(vBoost.state.volumePercent, 130);
  const vNoBoost = stepVolumePercent(s0, 60, false);
  assert.equal(vNoBoost.state.volumePercent, 100);
  const vMuted = toggleMute(vNoBoost.state);
  assert.equal(vMuted.state.muted, true);

  // Loop cycle list -> single -> none -> list
  assert.equal(nextLoopMode("list"), "single");
  const loopSingle = cycleLoopMode(s0);
  assert.equal(loopSingle.state.loopMode, "single");
  assert.deepEqual(loopSingle.commands, [{ type: "setLoopFile", enabled: true }]);
  const loopNone = cycleLoopMode(loopSingle.state);
  assert.equal(loopNone.state.loopMode, "none");
  assert.deepEqual(loopNone.commands, [{ type: "setLoopFile", enabled: false }]);

  // Seek mode & audio only
  assert.equal(toggleSeekMode(s0).seekMode, true);
  const audioOnly = setAudioOnly(s0, true);
  assert.equal(audioOnly.state.audioOnly, true);
  assert.deepEqual(audioOnly.commands, [{ type: "setVideoEnabled", enabled: false }]);

  // Filters & MPV delta mapping
  assert.equal(isFilterDefault(NEUTRAL_VIDEO_FILTER), true);
  const filtered = patchVideoFilter(s0, { brightness: 135, saturation: 250 });
  assert.deepEqual(filtered.state.filter, {
    brightness: 135,
    contrast: 100,
    saturation: 200,
  });
  assert.equal(toMpvFilterDelta(135), 35);
  assert.equal(toMpvFilterDelta(0), -100);
  assert.equal(isFilterDefault(resetVideoFilter(filtered.state).state.filter), true);

  // Subtitle delay & style & MPV property mapping
  const delayed = nudgeSubtitleDelay(s0, -500);
  assert.equal(delayed.state.subtitleDelayMs, -500);
  assert.equal(formatSubtitleDelay(delayed.state.subtitleDelayMs), "-500 ms");
  assert.equal(formatSubtitleDelay(1500), "+1.5 s");
  assert.equal(resetSubtitleDelay(delayed.state).state.subtitleDelayMs, 0);

  const styled = patchSubtitleStyle(s0, {
    ...LARGE_YELLOW_SUBTITLE_STYLE,
    bottomPercent: 12,
  });
  assert.equal(styled.state.subtitleStyle.sizeEm, 1.6);
  assert.equal(styled.state.subtitleStyle.colorHex, "ffe066");
  assert.equal(toMpvSubPos(styled.state.subtitleStyle.bottomPercent), 88);
  assert.equal(toMpvSubBackColor(DEFAULT_SUBTITLE_STYLE.backgroundOpacityPercent), "#B3000000");
});

test("adaptive floating toolbar layout supports singleRow, twoRow, and anti-orphan wrap", () => {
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

  // Wide desktop -> singleRow
  const wide = computeAdaptiveToolbarLayout({
    maxWidthPx: 1100,
    clockIslandWidthPx: 110,
    backendItems,
    tuningItems,
    windowItems,
  });
  assert.equal(wide.tier, "singleRow");
  assert.equal(wide.secondaryRows.length, 1);

  // Medium width -> twoRow
  const medium = computeAdaptiveToolbarLayout({
    maxWidthPx: 580,
    clockIslandWidthPx: 110,
    backendItems,
    tuningItems,
    windowItems,
  });
  assert.equal(medium.tier, "twoRow");
  assert.equal(medium.secondaryRows.length, 1);

  // Narrow width where greedy wrap would leave 1 orphan item -> anti-orphan rule balances >= 2 items
  const narrow = computeAdaptiveToolbarLayout({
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
  assert.equal(narrow.tier, "wrapped");
  assert.equal(narrow.secondaryRows.length, 2);
  assert.ok(
    narrow.secondaryRows.every((row) => row.length >= 2),
    `expected every wrapped row to have >= 2 items, got ${narrow.secondaryRows.map((r) => r.length)}`,
  );
});

test("more menu entries, chapters, hover bubble clamping, resume/completion, and keyboard map", () => {
  const state = createInitialMediaControlsState({
    durationMs: 600_000,
    playlistCount: 3,
    playlistIndex: 1,
    abLoop: { aMs: 10_000, bMs: 30_000 },
    chapters: [
      { index: 0, title: "Intro", atMs: 0 },
      { index: 1, title: "Main", atMs: 150_000 },
    ],
  });

  const libmpvEntries = buildMoreMenuEntries(state, DEFAULT_LIBMPV_CAPABILITIES);
  assert.ok(libmpvEntries.some((e) => e.id === "playlist"));
  assert.ok(libmpvEntries.some((e) => e.id === "abClear"));
  assert.equal(
    libmpvEntries.find((e) => e.id === "screenshot")?.disabled,
    false,
  );

  const l1Entries = buildMoreMenuEntries(state, L1_NSH_VIDEO_CAPABILITIES);
  assert.equal(l1Entries.find((e) => e.id === "frameStepForward")?.disabled, true);
  assert.equal(l1Entries.find((e) => e.id === "screenshot")?.disabled, true);

  const markers = computeChapterMarkers(state.chapters, state.durationMs);
  assert.equal(markers.length, 2);
  assert.equal(markers[1]?.fraction, 0.25);

  assert.equal(computeHoverPreviewBubbleX(10, 400), 0);
  assert.equal(computeHoverPreviewBubbleX(395, 400), 240);
  assert.equal(computeHoverPreviewBubbleX(200, 400), 120);

  // Resume & completion helpers
  assert.equal(shouldResumeMedia("off", 900_000), false);
  assert.equal(shouldResumeMedia("longVideos", 300_000), false);
  assert.equal(shouldResumeMedia("longVideos", 600_000), true);
  assert.equal(isPlaybackCompletedAt(595_000, 600_000), true);
  assert.equal(isPlaybackCompletedAt(500_000, 600_000), false);
  assert.equal(resolveRestorePositionMs(120_000, 600_000, false), 120_000);
  assert.equal(resolveRestorePositionMs(596_000, 600_000, false), null);
  assert.equal(resolveRestorePositionMs(120_000, 600_000, true), null);

  // Formatters & keyboard shortcuts
  assert.equal(formatMediaTime(3_661_000), "1:01:01");
  assert.equal(formatMediaTime(65_000), "01:05");
  assert.equal(formatPlaybackRate(1.5), "1.5×");
  assert.equal(formatPlaybackRate(2.0), "2×");
  assert.equal(formatBackendLabel("rossi.mpv"), "Rossi");
  assert.equal(formatBackendLabel("fushi.mpv_compat"), "Fushi");
  assert.equal(formatBackendLabel("webview.local"), "WebView");

  assert.equal(resolveMediaKeyboardAction(" "), "playPause");
  assert.equal(resolveMediaKeyboardAction("k"), "playPause");
  assert.equal(resolveMediaKeyboardAction("j"), "seekBackward");
  assert.equal(resolveMediaKeyboardAction("l"), "seekForward");
  assert.equal(resolveMediaKeyboardAction(","), "frameStepBack");
  assert.equal(resolveMediaKeyboardAction("."), "frameStepForward");
  assert.equal(resolveMediaKeyboardAction("m"), "toggleMute");
  assert.equal(resolveMediaKeyboardAction("f"), "toggleFullscreen");
  assert.equal(resolveMediaKeyboardAction(" ", { meta: true }), null);
});
