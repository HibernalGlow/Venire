/**
 * Pure TypeScript `MediaTransportCommand` -> `MpvOp` translator mirroring
 * `core/venire_media_core/src/mpv_commands.rs` (serde wire-compatible 1:1).
 *
 * Constraints:
 * - Zero external dependencies (only sibling `./media_player_mpv_types`)
 * - Zero side effects
 * - Zero DOM / Node dependencies
 */

import {
  FILTER_NEUTRAL,
  PLAYBACK_RATE_MAX,
  PLAYBACK_RATE_MIN,
  PLAYBACK_RATE_STEP,
  SUBTITLE_BG_OPACITY_MAX,
  SUBTITLE_BG_OPACITY_MIN,
  SUBTITLE_BOTTOM_MAX_PERCENT,
  SUBTITLE_BOTTOM_MIN_PERCENT,
  SUBTITLE_SIZE_MAX_EM,
  SUBTITLE_SIZE_MIN_EM,
  VOLUME_BOOST_MAX_PERCENT,
  VOLUME_MIN_PERCENT,
  type MediaTransportCommand,
} from "./media_player_mpv_types";

// ---------------------------------------------------------------------------
// MpvOp Union (wire-compatible with #[serde(tag = "kind", rename_all = "camelCase")])
// ---------------------------------------------------------------------------

export type MpvOp =
  | { kind: "setOptionString"; name: string; value: string }
  | { kind: "setPropertyString"; name: string; value: string }
  | { kind: "setPropertyDouble"; name: string; value: number }
  | { kind: "setPropertyFlag"; name: string; value: boolean }
  | { kind: "command"; args: string[] };

// ---------------------------------------------------------------------------
// Pure Value Conversion Helpers
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function toClampedInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return clamp(Math.round(value), min, max);
}

function toNonNegativeInt(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.round(value));
}

function formatSeconds(ms: number): string {
  const safeMs = Number.isFinite(ms) ? ms : 0;
  return (safeMs / 1000).toFixed(3);
}

export function clampPlaybackRate(rate: number): number {
  if (!Number.isFinite(rate)) {
    return 1.0;
  }
  const stepped = Math.round(rate / PLAYBACK_RATE_STEP) * PLAYBACK_RATE_STEP;
  const clamped = clamp(stepped, PLAYBACK_RATE_MIN, PLAYBACK_RATE_MAX);
  return Math.round(clamped * 100) / 100;
}

export function toMpvFilterDelta(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return clamp(Math.round(value) - FILTER_NEUTRAL, -100, 100);
}

export function toMpvSubPos(bottomPercent: number): number {
  return (
    100 -
    toClampedInt(bottomPercent, SUBTITLE_BOTTOM_MIN_PERCENT, SUBTITLE_BOTTOM_MAX_PERCENT, 0)
  );
}

export function toMpvSubBackColor(opacityPercent: number): string {
  const clamped = toClampedInt(
    opacityPercent,
    SUBTITLE_BG_OPACITY_MIN,
    SUBTITLE_BG_OPACITY_MAX,
    0,
  );
  const alpha = Math.round((clamped / 100) * 255);
  const hex = alpha.toString(16).toUpperCase().padStart(2, "0");
  return `#${hex}000000`;
}

export function formatMpvSubColor(colorHex: string): string {
  const trimmed = colorHex.trim().replace(/^#+/, "");
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `#${trimmed.toLowerCase()}`;
  }
  return "#ffffff";
}

// ---------------------------------------------------------------------------
// Command Translation
// ---------------------------------------------------------------------------

/**
 * Translates a `MediaTransportCommand` into deterministic ordered `MpvOp` entries.
 */
export function translateMediaCommandToMpvOps(cmd: MediaTransportCommand): MpvOp[] {
  switch (cmd.type) {
    case "play":
      return [{ kind: "setPropertyFlag", name: "pause", value: false }];
    case "pause":
      return [{ kind: "setPropertyFlag", name: "pause", value: true }];
    case "seek":
      return [
        {
          kind: "command",
          args: ["seek", formatSeconds(toNonNegativeInt(cmd.positionMs)), "absolute", "exact"],
        },
      ];
    case "seekRelative":
      return [
        {
          kind: "command",
          args: ["seek", formatSeconds(cmd.deltaMs), "relative"],
        },
      ];
    case "stepFrame":
      return [
        {
          kind: "command",
          args: [cmd.direction < 0 ? "frame-back-step" : "frame-step"],
        },
      ];
    case "jumpChapter":
      return [
        {
          kind: "command",
          args: ["add", "chapter", cmd.direction < 0 ? "-1" : "1"],
        },
      ];
    case "setRate":
      return [
        {
          kind: "setPropertyDouble",
          name: "speed",
          value: clampPlaybackRate(cmd.rate),
        },
      ];
    case "setVolume":
      return [
        {
          kind: "setPropertyDouble",
          name: "volume",
          value: toClampedInt(
            cmd.percent,
            VOLUME_MIN_PERCENT,
            VOLUME_BOOST_MAX_PERCENT,
            100,
          ),
        },
      ];
    case "setMuted":
      return [{ kind: "setPropertyFlag", name: "mute", value: cmd.muted }];
    case "setLoopFile":
      return [
        {
          kind: "setPropertyString",
          name: "loop-file",
          value: cmd.enabled ? "inf" : "no",
        },
      ];
    case "setAbLoop":
      if (
        cmd.range !== null &&
        Number.isFinite(cmd.range.aMs) &&
        Number.isFinite(cmd.range.bMs) &&
        cmd.range.bMs > cmd.range.aMs
      ) {
        return [
          {
            kind: "setPropertyString",
            name: "ab-loop-a",
            value: formatSeconds(toNonNegativeInt(cmd.range.aMs)),
          },
          {
            kind: "setPropertyString",
            name: "ab-loop-b",
            value: formatSeconds(toNonNegativeInt(cmd.range.bMs)),
          },
        ];
      }
      return [
        { kind: "setPropertyString", name: "ab-loop-a", value: "no" },
        { kind: "setPropertyString", name: "ab-loop-b", value: "no" },
      ];
    case "setFilter":
      return [
        {
          kind: "setPropertyDouble",
          name: "brightness",
          value: toMpvFilterDelta(cmd.filter.brightness),
        },
        {
          kind: "setPropertyDouble",
          name: "contrast",
          value: toMpvFilterDelta(cmd.filter.contrast),
        },
        {
          kind: "setPropertyDouble",
          name: "saturation",
          value: toMpvFilterDelta(cmd.filter.saturation),
        },
      ];
    case "setSubtitleStyle": {
      const scale = Number.isFinite(cmd.style.sizeEm)
        ? Math.round(clamp(cmd.style.sizeEm, SUBTITLE_SIZE_MIN_EM, SUBTITLE_SIZE_MAX_EM) * 100) /
          100
        : 1.0;
      return [
        { kind: "setPropertyDouble", name: "sub-scale", value: scale },
        {
          kind: "setPropertyString",
          name: "sub-color",
          value: formatMpvSubColor(cmd.style.colorHex),
        },
        {
          kind: "setPropertyString",
          name: "sub-back-color",
          value: toMpvSubBackColor(cmd.style.backgroundOpacityPercent),
        },
        {
          kind: "setPropertyDouble",
          name: "sub-pos",
          value: toMpvSubPos(cmd.style.bottomPercent),
        },
      ];
    }
    case "setSubtitleDelay":
      return [
        {
          kind: "setPropertyDouble",
          name: "sub-delay",
          value: Number.isFinite(cmd.delayMs) ? cmd.delayMs / 1000 : 0,
        },
      ];
    case "selectSubtitleTrack":
      if (cmd.trackId !== null && cmd.trackId.trim().length > 0) {
        return [
          { kind: "setPropertyString", name: "sid", value: cmd.trackId },
          { kind: "setPropertyFlag", name: "sub-visibility", value: true },
        ];
      }
      return [
        { kind: "setPropertyString", name: "sid", value: "no" },
        { kind: "setPropertyFlag", name: "sub-visibility", value: false },
      ];
    case "selectAudioTrack":
      return [
        {
          kind: "setPropertyString",
          name: "aid",
          value:
            cmd.trackId !== null && cmd.trackId.trim().length > 0 ? cmd.trackId : "auto",
        },
      ];
    case "addSubtitleFile":
      if (cmd.path.trim().length === 0) {
        return [];
      }
      return [{ kind: "command", args: ["sub-add", cmd.path] }];
    case "setVideoEnabled":
      return [
        {
          kind: "setPropertyString",
          name: "vid",
          value: cmd.enabled ? "auto" : "no",
        },
      ];
    case "screenshot":
      return [{ kind: "command", args: ["screenshot"] }];
  }
}
