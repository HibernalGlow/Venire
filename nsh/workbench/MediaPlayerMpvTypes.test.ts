import { expect, test } from "nsh/test";
import {
  DEFAULT_MEDIA_FILTER_STATE,
  DEFAULT_MEDIA_SUBTITLE_STYLE,
  DEFAULT_MPV_AUDIO_PITCH_CORRECTION,
  DEFAULT_MPV_BACKEND_ID,
  DEFAULT_MPV_DEBAND,
  DEFAULT_MPV_DEINTERLACE,
  DEFAULT_MPV_DEMUXER_MAX_BACK_BYTES_MIB,
  DEFAULT_MPV_DEMUXER_MAX_BYTES_MIB,
  DEFAULT_MPV_DITHER,
  DEFAULT_MPV_HARDWARE_DECODE,
  DEFAULT_MPV_NETWORK_TIMEOUT_SECS,
  DEFAULT_MPV_PROFILE,
  DEFAULT_PLAYBACK_RATE,
  DEFAULT_PLAYBACK_SNAPSHOT,
  DEFAULT_SUBTITLE_BG_OPACITY_PERCENT,
  DEFAULT_SUBTITLE_BOTTOM_PERCENT,
  DEFAULT_SUBTITLE_COLOR_HEX,
  DEFAULT_SUBTITLE_DELAY_MS,
  DEFAULT_SUBTITLE_SIZE_EM,
  FILTER_MAX,
  FILTER_MIN,
  FILTER_NEUTRAL,
  MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL,
  MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT,
  MEDIA_LOOP_MODES,
  MEDIA_ROUTE_REASONS,
  MEDIA_ROUTE_TIERS,
  MEDIA_TRANSPORT_COMMAND_TYPES,
  NETWORK_FAILURE_KINDS,
  PLAYBACK_RATE_MAX,
  PLAYBACK_RATE_MIN,
  PLAYBACK_RATE_STEP,
  PROGRESS_THROTTLE_MS,
  SUBTITLE_BG_OPACITY_MAX,
  SUBTITLE_BG_OPACITY_MIN,
  SUBTITLE_BOTTOM_MAX_PERCENT,
  SUBTITLE_BOTTOM_MIN_PERCENT,
  SUBTITLE_SIZE_MAX_EM,
  SUBTITLE_SIZE_MIN_EM,
  VIDEO_ENGINE_PHASES,
  VOLUME_BOOST_MAX_PERCENT,
  VOLUME_MAX_PERCENT,
  VOLUME_MIN_PERCENT,
  type MediaTransportCommand,
  type MediaTransportCommandType,
} from "../packages/venire-ui/src/components/media/media_player_mpv_types";

function describeCommandPayloadKeys(cmd: MediaTransportCommand): string[] {
  switch (cmd.type) {
    case "play":
      return [];
    case "pause":
      return [];
    case "seek":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "seekRelative":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "stepFrame":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "jumpChapter":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setRate":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setVolume":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setMuted":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setLoopFile":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setAbLoop":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setFilter":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setSubtitleStyle":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setSubtitleDelay":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "selectSubtitleTrack":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "selectAudioTrack":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "addSubtitleFile":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "setVideoEnabled":
      return Object.keys(cmd).filter((k) => k !== "type");
    case "screenshot":
      return [];
    default: {
      const _exhaustive: never = cmd;
      throw new Error(`Unhandled command branch: ${String(_exhaustive)}`);
    }
  }
}

test("scalar range and throttle constants match contracts.rs mirror", () => {
  expect(PLAYBACK_RATE_MIN).toBe(0.25);
  expect(PLAYBACK_RATE_MAX).toBe(16.0);
  expect(PLAYBACK_RATE_STEP).toBe(0.25);
  expect(PLAYBACK_RATE_MIN < PLAYBACK_RATE_MAX).toBe(true);
  expect((PLAYBACK_RATE_MAX - PLAYBACK_RATE_MIN) % PLAYBACK_RATE_STEP).toBe(0);

  expect(VOLUME_MIN_PERCENT).toBe(0);
  expect(VOLUME_MAX_PERCENT).toBe(100);
  expect(VOLUME_BOOST_MAX_PERCENT).toBe(130);
  expect(VOLUME_MIN_PERCENT < VOLUME_MAX_PERCENT).toBe(true);
  expect(VOLUME_MAX_PERCENT < VOLUME_BOOST_MAX_PERCENT).toBe(true);

  expect(FILTER_MIN).toBe(0);
  expect(FILTER_MAX).toBe(200);
  expect(FILTER_NEUTRAL).toBe(100);
  expect(FILTER_NEUTRAL).toBe((FILTER_MIN + FILTER_MAX) / 2);

  expect(SUBTITLE_SIZE_MIN_EM).toBe(0.5);
  expect(SUBTITLE_SIZE_MAX_EM).toBe(3.0);
  expect(SUBTITLE_SIZE_MIN_EM < SUBTITLE_SIZE_MAX_EM).toBe(true);

  expect(SUBTITLE_BG_OPACITY_MIN).toBe(0);
  expect(SUBTITLE_BG_OPACITY_MAX).toBe(100);
  expect(SUBTITLE_BG_OPACITY_MIN < SUBTITLE_BG_OPACITY_MAX).toBe(true);

  expect(SUBTITLE_BOTTOM_MIN_PERCENT).toBe(0);
  expect(SUBTITLE_BOTTOM_MAX_PERCENT).toBe(30);
  expect(SUBTITLE_BOTTOM_MIN_PERCENT < SUBTITLE_BOTTOM_MAX_PERCENT).toBe(true);

  expect(PROGRESS_THROTTLE_MS).toBe(100);
});

test("default parameter constants and composite defaults stay within bounds", () => {
  expect(DEFAULT_MPV_BACKEND_ID).toBe("rossi.mpv");
  expect(DEFAULT_PLAYBACK_RATE).toBe(1.0);
  expect(DEFAULT_PLAYBACK_RATE >= PLAYBACK_RATE_MIN).toBe(true);
  expect(DEFAULT_PLAYBACK_RATE <= PLAYBACK_RATE_MAX).toBe(true);

  expect(DEFAULT_SUBTITLE_SIZE_EM).toBe(1.0);
  expect(DEFAULT_SUBTITLE_SIZE_EM >= SUBTITLE_SIZE_MIN_EM).toBe(true);
  expect(DEFAULT_SUBTITLE_SIZE_EM <= SUBTITLE_SIZE_MAX_EM).toBe(true);

  expect(DEFAULT_SUBTITLE_COLOR_HEX).toBe("ffffff");

  expect(DEFAULT_SUBTITLE_BG_OPACITY_PERCENT).toBe(70);
  expect(DEFAULT_SUBTITLE_BG_OPACITY_PERCENT >= SUBTITLE_BG_OPACITY_MIN).toBe(true);
  expect(DEFAULT_SUBTITLE_BG_OPACITY_PERCENT <= SUBTITLE_BG_OPACITY_MAX).toBe(true);

  expect(DEFAULT_SUBTITLE_BOTTOM_PERCENT).toBe(5);
  expect(DEFAULT_SUBTITLE_BOTTOM_PERCENT >= SUBTITLE_BOTTOM_MIN_PERCENT).toBe(true);
  expect(DEFAULT_SUBTITLE_BOTTOM_PERCENT <= SUBTITLE_BOTTOM_MAX_PERCENT).toBe(true);

  expect(DEFAULT_SUBTITLE_DELAY_MS).toBe(0);

  expect(DEFAULT_MPV_HARDWARE_DECODE).toBe(true);
  expect(DEFAULT_MPV_DEINTERLACE).toBe(false);
  expect(DEFAULT_MPV_AUDIO_PITCH_CORRECTION).toBe(true);
  expect(DEFAULT_MPV_DEBAND).toBe(false);
  expect(DEFAULT_MPV_DITHER).toBe(false);
  expect(DEFAULT_MPV_NETWORK_TIMEOUT_SECS).toBe(20);
  expect(DEFAULT_MPV_DEMUXER_MAX_BYTES_MIB).toBe(64);
  expect(DEFAULT_MPV_DEMUXER_MAX_BACK_BYTES_MIB).toBe(16);

  expect(DEFAULT_MEDIA_FILTER_STATE).toEqual({
    brightness: FILTER_NEUTRAL,
    contrast: FILTER_NEUTRAL,
    saturation: FILTER_NEUTRAL,
  });

  expect(DEFAULT_MEDIA_SUBTITLE_STYLE).toEqual({
    sizeEm: DEFAULT_SUBTITLE_SIZE_EM,
    colorHex: DEFAULT_SUBTITLE_COLOR_HEX,
    backgroundOpacityPercent: DEFAULT_SUBTITLE_BG_OPACITY_PERCENT,
    bottomPercent: DEFAULT_SUBTITLE_BOTTOM_PERCENT,
  });

  expect(DEFAULT_MPV_PROFILE).toEqual({
    hardwareDecode: DEFAULT_MPV_HARDWARE_DECODE,
    deinterlace: DEFAULT_MPV_DEINTERLACE,
    audioPitchCorrection: DEFAULT_MPV_AUDIO_PITCH_CORRECTION,
    deband: DEFAULT_MPV_DEBAND,
    dither: DEFAULT_MPV_DITHER,
    networkTimeoutSecs: DEFAULT_MPV_NETWORK_TIMEOUT_SECS,
    demuxerMaxBytesMib: DEFAULT_MPV_DEMUXER_MAX_BYTES_MIB,
    demuxerMaxBackBytesMib: DEFAULT_MPV_DEMUXER_MAX_BACK_BYTES_MIB,
  });

  expect(DEFAULT_PLAYBACK_SNAPSHOT).toEqual({
    backendId: DEFAULT_MPV_BACKEND_ID,
    uri: null,
    playing: false,
    phase: "idle",
    buffering: false,
    positionMs: 0,
    durationMs: 0,
    bufferedPositionMs: 0,
    playbackRate: DEFAULT_PLAYBACK_RATE,
    volumePercent: VOLUME_MAX_PERCENT,
    muted: false,
    loopMode: "list",
    abLoop: null,
    audioOnly: false,
    filter: DEFAULT_MEDIA_FILTER_STATE,
    subtitleStyle: DEFAULT_MEDIA_SUBTITLE_STYLE,
    subtitleDelayMs: DEFAULT_SUBTITLE_DELAY_MS,
    selectedSubtitleTrackId: null,
    selectedAudioTrackId: null,
    subtitleTracks: [],
    audioTracks: [],
    chapters: [],
    failureReason: null,
  });
});

test("route enums, state enums, and backend capability defaults match contract", () => {
  expect(MEDIA_ROUTE_TIERS).toEqual([
    "L1_NSH_VIDEO",
    "L2_LIBMPV_NSHM",
    "L3_WEBVIEW_FALLBACK",
  ]);
  expect(new Set(MEDIA_ROUTE_TIERS).size).toBe(3);

  expect(MEDIA_ROUTE_REASONS).toEqual([
    "drm_or_web_required",
    "libmpv_unavailable_fallback",
    "l1_lightweight_mp4",
    "l2_advanced_or_container",
  ]);
  expect(new Set(MEDIA_ROUTE_REASONS).size).toBe(4);

  expect(NETWORK_FAILURE_KINDS).toEqual([
    "fatalHttpAuthOrMissing",
    "retryableTimeoutOrIo",
    "other",
  ]);
  expect(new Set(NETWORK_FAILURE_KINDS).size).toBe(3);

  expect(VIDEO_ENGINE_PHASES).toEqual([
    "idle",
    "opening",
    "prerolling",
    "ready",
    "failed",
  ]);
  expect(new Set(VIDEO_ENGINE_PHASES).size).toBe(5);

  expect(MEDIA_LOOP_MODES).toEqual(["list", "single", "none"]);
  expect(new Set(MEDIA_LOOP_MODES).size).toBe(3);

  const expectedCapabilityKeys = [
    "supportsSubtitles",
    "supportsExternalSubtitles",
    "supportsChapters",
    "supportsFilters",
    "supportsAudioTracks",
    "supportsFrameStep",
    "supportsScreenshot",
    "supportsPip",
  ];

  expect(Object.keys(MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT)).toEqual(
    expectedCapabilityKeys,
  );
  expect(Object.keys(MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL)).toEqual(
    expectedCapabilityKeys,
  );

  for (const key of expectedCapabilityKeys) {
    const k = key as keyof typeof MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT;
    expect(MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT[k]).toBe(true);
    expect(MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL[k]).toBe(false);
  }
});

test("MEDIA_TRANSPORT_COMMAND_TYPES and command union cover all 19 branches", () => {
  const expectedTypes: readonly MediaTransportCommandType[] = [
    "play",
    "pause",
    "seek",
    "seekRelative",
    "stepFrame",
    "jumpChapter",
    "setRate",
    "setVolume",
    "setMuted",
    "setLoopFile",
    "setAbLoop",
    "setFilter",
    "setSubtitleStyle",
    "setSubtitleDelay",
    "selectSubtitleTrack",
    "selectAudioTrack",
    "addSubtitleFile",
    "setVideoEnabled",
    "screenshot",
  ];

  expect(MEDIA_TRANSPORT_COMMAND_TYPES.length).toBe(19);
  expect(new Set(MEDIA_TRANSPORT_COMMAND_TYPES).size).toBe(19);
  expect(MEDIA_TRANSPORT_COMMAND_TYPES).toEqual(expectedTypes);

  const sampleByType: Record<MediaTransportCommandType, MediaTransportCommand> = {
    play: { type: "play" },
    pause: { type: "pause" },
    seek: { type: "seek", positionMs: 12_000 },
    seekRelative: { type: "seekRelative", deltaMs: -5_000 },
    stepFrame: { type: "stepFrame", direction: 1 },
    jumpChapter: { type: "jumpChapter", direction: -1 },
    setRate: { type: "setRate", rate: DEFAULT_PLAYBACK_RATE },
    setVolume: { type: "setVolume", percent: VOLUME_MAX_PERCENT },
    setMuted: { type: "setMuted", muted: true },
    setLoopFile: { type: "setLoopFile", enabled: false },
    setAbLoop: { type: "setAbLoop", range: { aMs: 1_000, bMs: 5_000 } },
    setFilter: { type: "setFilter", filter: DEFAULT_MEDIA_FILTER_STATE },
    setSubtitleStyle: {
      type: "setSubtitleStyle",
      style: DEFAULT_MEDIA_SUBTITLE_STYLE,
    },
    setSubtitleDelay: { type: "setSubtitleDelay", delayMs: 250 },
    selectSubtitleTrack: { type: "selectSubtitleTrack", trackId: "sub-1" },
    selectAudioTrack: { type: "selectAudioTrack", trackId: "aud-1" },
    addSubtitleFile: { type: "addSubtitleFile", path: "/tmp/sub.ass" },
    setVideoEnabled: { type: "setVideoEnabled", enabled: true },
    screenshot: { type: "screenshot" },
  };

  const expectedPayloadKeys: Record<MediaTransportCommandType, string[]> = {
    play: [],
    pause: [],
    seek: ["positionMs"],
    seekRelative: ["deltaMs"],
    stepFrame: ["direction"],
    jumpChapter: ["direction"],
    setRate: ["rate"],
    setVolume: ["percent"],
    setMuted: ["muted"],
    setLoopFile: ["enabled"],
    setAbLoop: ["range"],
    setFilter: ["filter"],
    setSubtitleStyle: ["style"],
    setSubtitleDelay: ["delayMs"],
    selectSubtitleTrack: ["trackId"],
    selectAudioTrack: ["trackId"],
    addSubtitleFile: ["path"],
    setVideoEnabled: ["enabled"],
    screenshot: [],
  };

  for (const cmdType of MEDIA_TRANSPORT_COMMAND_TYPES) {
    const cmd = sampleByType[cmdType];
    expect(cmd.type).toBe(cmdType);
    expect(describeCommandPayloadKeys(cmd)).toEqual(expectedPayloadKeys[cmdType]);
  }

  // Nullable payload variants preserve exact wire field keys.
  const clearAbLoop: MediaTransportCommand = { type: "setAbLoop", range: null };
  const clearSubTrack: MediaTransportCommand = {
    type: "selectSubtitleTrack",
    trackId: null,
  };
  const clearAudioTrack: MediaTransportCommand = {
    type: "selectAudioTrack",
    trackId: null,
  };
  expect(describeCommandPayloadKeys(clearAbLoop)).toEqual(["range"]);
  expect(describeCommandPayloadKeys(clearSubTrack)).toEqual(["trackId"]);
  expect(describeCommandPayloadKeys(clearAudioTrack)).toEqual(["trackId"]);
});
