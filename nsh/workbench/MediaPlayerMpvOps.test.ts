import { expect, test } from "nsh/test";
import {
  clampPlaybackRate,
  formatMpvSubColor,
  toMpvFilterDelta,
  toMpvSubBackColor,
  toMpvSubPos,
  translateMediaCommandToMpvOps,
} from "../packages/venire-ui/src/components/media/media_player_mpv_ops";
import {
  FILTER_NEUTRAL,
  PLAYBACK_RATE_MAX,
  PLAYBACK_RATE_MIN,
  VOLUME_BOOST_MAX_PERCENT,
  VOLUME_MIN_PERCENT,
} from "../packages/venire-ui/src/components/media/media_player_mpv_types";

test("clampPlaybackRate rounds to 0.25 step, clamps bounds, and guards non-finite", () => {
  expect(clampPlaybackRate(1.0)).toBe(1.0);
  expect(clampPlaybackRate(1.13)).toBe(1.25);
  expect(clampPlaybackRate(1.12)).toBe(1.0);
  expect(clampPlaybackRate(0.01)).toBe(PLAYBACK_RATE_MIN);
  expect(clampPlaybackRate(-2)).toBe(PLAYBACK_RATE_MIN);
  expect(clampPlaybackRate(99)).toBe(PLAYBACK_RATE_MAX);
  expect(clampPlaybackRate(Number.NaN)).toBe(1.0);
  expect(clampPlaybackRate(Number.POSITIVE_INFINITY)).toBe(1.0);
  expect(clampPlaybackRate(Number.NEGATIVE_INFINITY)).toBe(1.0);
});

test("toMpvFilterDelta centers neutral at 0 and clamps to [-100, 100]", () => {
  expect(toMpvFilterDelta(FILTER_NEUTRAL)).toBe(0);
  expect(toMpvFilterDelta(0)).toBe(-100);
  expect(toMpvFilterDelta(200)).toBe(100);
  expect(toMpvFilterDelta(-50)).toBe(-100);
  expect(toMpvFilterDelta(250)).toBe(100);
  expect(toMpvFilterDelta(135)).toBe(35);
});

test("toMpvSubPos inverts bottom percent within [0, 30] -> [70, 100]", () => {
  expect(toMpvSubPos(0)).toBe(100);
  expect(toMpvSubPos(5)).toBe(95);
  expect(toMpvSubPos(30)).toBe(70);
  expect(toMpvSubPos(-10)).toBe(100);
  expect(toMpvSubPos(80)).toBe(70);
});

test("toMpvSubBackColor converts opacity percent to #AARRGGBB hex black", () => {
  expect(toMpvSubBackColor(0)).toBe("#00000000");
  expect(toMpvSubBackColor(100)).toBe("#FF000000");
  expect(toMpvSubBackColor(50)).toBe("#80000000");
  expect(toMpvSubBackColor(-20)).toBe("#00000000");
  expect(toMpvSubBackColor(150)).toBe("#FF000000");
});

test("formatMpvSubColor normalizes 6-digit hex and falls back to #ffffff", () => {
  expect(formatMpvSubColor("FFAA00")).toBe("#ffaa00");
  expect(formatMpvSubColor("  ##00CCFF  ")).toBe("#00ccff");
  expect(formatMpvSubColor("#fff")).toBe("#ffffff");
  expect(formatMpvSubColor("invalid")).toBe("#ffffff");
  expect(formatMpvSubColor("")).toBe("#ffffff");
});

test("translateMediaCommandToMpvOps handles transport, seek, frame, chapter, rate, volume, mute", () => {
  expect(translateMediaCommandToMpvOps({ type: "play" })).toEqual([
    { kind: "setPropertyFlag", name: "pause", value: false },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "pause" })).toEqual([
    { kind: "setPropertyFlag", name: "pause", value: true },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "seek", positionMs: 12345 })).toEqual([
    { kind: "command", args: ["seek", "12.345", "absolute", "exact"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "seekRelative", deltaMs: -5000 })).toEqual([
    { kind: "command", args: ["seek", "-5.000", "relative"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "stepFrame", direction: -1 })).toEqual([
    { kind: "command", args: ["frame-back-step"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "stepFrame", direction: 1 })).toEqual([
    { kind: "command", args: ["frame-step"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "jumpChapter", direction: -2 })).toEqual([
    { kind: "command", args: ["add", "chapter", "-1"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "jumpChapter", direction: 0 })).toEqual([
    { kind: "command", args: ["add", "chapter", "1"] },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setRate", rate: 1.63 })).toEqual([
    { kind: "setPropertyDouble", name: "speed", value: 1.75 },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setVolume", percent: -5 })).toEqual([
    { kind: "setPropertyDouble", name: "volume", value: VOLUME_MIN_PERCENT },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setVolume", percent: 200 })).toEqual([
    { kind: "setPropertyDouble", name: "volume", value: VOLUME_BOOST_MAX_PERCENT },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setMuted", muted: true })).toEqual([
    { kind: "setPropertyFlag", name: "mute", value: true },
  ]);
});

test("translateMediaCommandToMpvOps handles loop, A-B loop, filter, subtitle style/delay", () => {
  expect(translateMediaCommandToMpvOps({ type: "setLoopFile", enabled: true })).toEqual([
    { kind: "setPropertyString", name: "loop-file", value: "inf" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setLoopFile", enabled: false })).toEqual([
    { kind: "setPropertyString", name: "loop-file", value: "no" },
  ]);
  expect(
    translateMediaCommandToMpvOps({ type: "setAbLoop", range: { aMs: 1000, bMs: 2500 } }),
  ).toEqual([
    { kind: "setPropertyString", name: "ab-loop-a", value: "1.000" },
    { kind: "setPropertyString", name: "ab-loop-b", value: "2.500" },
  ]);
  // Degenerate or null ranges clear A-B loop
  expect(
    translateMediaCommandToMpvOps({ type: "setAbLoop", range: { aMs: 2500, bMs: 2500 } }),
  ).toEqual([
    { kind: "setPropertyString", name: "ab-loop-a", value: "no" },
    { kind: "setPropertyString", name: "ab-loop-b", value: "no" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setAbLoop", range: null })).toEqual([
    { kind: "setPropertyString", name: "ab-loop-a", value: "no" },
    { kind: "setPropertyString", name: "ab-loop-b", value: "no" },
  ]);
  expect(
    translateMediaCommandToMpvOps({
      type: "setFilter",
      filter: { brightness: 120, contrast: 80, saturation: 300 },
    }),
  ).toEqual([
    { kind: "setPropertyDouble", name: "brightness", value: 20 },
    { kind: "setPropertyDouble", name: "contrast", value: -20 },
    { kind: "setPropertyDouble", name: "saturation", value: 100 },
  ]);
  expect(
    translateMediaCommandToMpvOps({
      type: "setSubtitleStyle",
      style: {
        sizeEm: 9.0,
        colorHex: "#AABBCC",
        backgroundOpacityPercent: 100,
        bottomPercent: 12,
      },
    }),
  ).toEqual([
    { kind: "setPropertyDouble", name: "sub-scale", value: 3.0 },
    { kind: "setPropertyString", name: "sub-color", value: "#aabbcc" },
    { kind: "setPropertyString", name: "sub-back-color", value: "#FF000000" },
    { kind: "setPropertyDouble", name: "sub-pos", value: 88 },
  ]);
  expect(
    translateMediaCommandToMpvOps({
      type: "setSubtitleStyle",
      style: {
        sizeEm: Number.NaN,
        colorHex: "bad",
        backgroundOpacityPercent: 0,
        bottomPercent: -5,
      },
    }),
  ).toEqual([
    { kind: "setPropertyDouble", name: "sub-scale", value: 1.0 },
    { kind: "setPropertyString", name: "sub-color", value: "#ffffff" },
    { kind: "setPropertyString", name: "sub-back-color", value: "#00000000" },
    { kind: "setPropertyDouble", name: "sub-pos", value: 100 },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setSubtitleDelay", delayMs: -250 })).toEqual([
    { kind: "setPropertyDouble", name: "sub-delay", value: -0.25 },
  ]);
});

test("translateMediaCommandToMpvOps handles tracks, external subtitles, video toggle, screenshot", () => {
  expect(
    translateMediaCommandToMpvOps({ type: "selectSubtitleTrack", trackId: "2" }),
  ).toEqual([
    { kind: "setPropertyString", name: "sid", value: "2" },
    { kind: "setPropertyFlag", name: "sub-visibility", value: true },
  ]);
  expect(
    translateMediaCommandToMpvOps({ type: "selectSubtitleTrack", trackId: "   " }),
  ).toEqual([
    { kind: "setPropertyString", name: "sid", value: "no" },
    { kind: "setPropertyFlag", name: "sub-visibility", value: false },
  ]);
  expect(
    translateMediaCommandToMpvOps({ type: "selectSubtitleTrack", trackId: null }),
  ).toEqual([
    { kind: "setPropertyString", name: "sid", value: "no" },
    { kind: "setPropertyFlag", name: "sub-visibility", value: false },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "selectAudioTrack", trackId: "3" })).toEqual([
    { kind: "setPropertyString", name: "aid", value: "3" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "selectAudioTrack", trackId: "" })).toEqual([
    { kind: "setPropertyString", name: "aid", value: "auto" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "selectAudioTrack", trackId: null })).toEqual([
    { kind: "setPropertyString", name: "aid", value: "auto" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "addSubtitleFile", path: "  " })).toEqual([]);
  expect(
    translateMediaCommandToMpvOps({ type: "addSubtitleFile", path: "/tmp/sub.srt" }),
  ).toEqual([{ kind: "command", args: ["sub-add", "/tmp/sub.srt"] }]);
  expect(translateMediaCommandToMpvOps({ type: "setVideoEnabled", enabled: true })).toEqual([
    { kind: "setPropertyString", name: "vid", value: "auto" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setVideoEnabled", enabled: false })).toEqual([
    { kind: "setPropertyString", name: "vid", value: "no" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "screenshot" })).toEqual([
    { kind: "command", args: ["screenshot"] },
  ]);
});

test("r145 guards: non-finite, fractional integer fields, and whitespace IDs", () => {
  expect(toMpvFilterDelta(Number.NaN)).toBe(0);
  expect(toMpvFilterDelta(Number.POSITIVE_INFINITY)).toBe(0);
  expect(toMpvFilterDelta(100.5)).toBe(1);
  expect(toMpvFilterDelta(99.5)).toBe(0);
  expect(toMpvFilterDelta(101.2)).toBe(1);

  expect(toMpvSubPos(Number.NaN)).toBe(100);
  expect(toMpvSubPos(12.5)).toBe(87);

  expect(toMpvSubBackColor(Number.NaN)).toBe("#00000000");
  expect(toMpvSubBackColor(50.6)).toBe("#82000000");
  expect(toMpvSubBackColor(50.6)).toMatch(/^#[0-9A-F]{2}000000$/);

  expect(translateMediaCommandToMpvOps({ type: "setRate", rate: -0.5 })).toEqual([
    { kind: "setPropertyDouble", name: "speed", value: PLAYBACK_RATE_MIN },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setVolume", percent: Number.NaN })).toEqual([
    { kind: "setPropertyDouble", name: "volume", value: 100 },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setVolume", percent: 50.6 })).toEqual([
    { kind: "setPropertyDouble", name: "volume", value: 51 },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "seek", positionMs: 1234.5 })).toEqual([
    { kind: "command", args: ["seek", "1.235", "absolute", "exact"] },
  ]);
  expect(
    translateMediaCommandToMpvOps({ type: "setAbLoop", range: { aMs: 1.5, bMs: 5.5 } }),
  ).toEqual([
    { kind: "setPropertyString", name: "ab-loop-a", value: "0.002" },
    { kind: "setPropertyString", name: "ab-loop-b", value: "0.006" },
  ]);
  expect(
    translateMediaCommandToMpvOps({ type: "setAbLoop", range: { aMs: Number.NaN, bMs: 5000 } }),
  ).toEqual([
    { kind: "setPropertyString", name: "ab-loop-a", value: "no" },
    { kind: "setPropertyString", name: "ab-loop-b", value: "no" },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "setSubtitleDelay", delayMs: Number.NaN })).toEqual([
    { kind: "setPropertyDouble", name: "sub-delay", value: 0 },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "selectSubtitleTrack", trackId: " 2 " })).toEqual([
    { kind: "setPropertyString", name: "sid", value: " 2 " },
    { kind: "setPropertyFlag", name: "sub-visibility", value: true },
  ]);
  expect(translateMediaCommandToMpvOps({ type: "selectAudioTrack", trackId: " 1 " })).toEqual([
    { kind: "setPropertyString", name: "aid", value: " 1 " },
  ]);
});
