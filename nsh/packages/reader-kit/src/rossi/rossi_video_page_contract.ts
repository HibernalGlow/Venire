/**
 * Pure TypeScript contract & session state machine for NSH-100: Rossi Reader Video Page.
 *
 * Reuses NSH-74 media contracts from `@venire/ui/components/media/` without modifying
 * any shared hotspot files (`index.ts`, `theme.json`, `ledger/`, `App.tsx`, `nsh.json`).
 *
 * Acceptance-criteria invariants (AC #1):
 * - Switching away from a video page pauses playback immediately and releases its handle.
 * - Returning to a previously watched video page restores synced progress cleanly.
 * - Closing the reading session pauses active playback and disposes video resources.
 * - When `libmpv` is unavailable, fallback routing and chapter page navigation remain usable.
 */

import {
  DEFAULT_SEEK_STEP_MS,
  MEDIA_M3E_COMPONENT_BINDINGS,
  PLAYBACK_RATE_PRESETS,
  PROGRESS_THROTTLE_MS,
  beginScrub,
  cancelScrub,
  clampPositionMs,
  commitScrub,
  computeScrubSliderProps,
  createInitialMediaControlsState,
  cycleLoopMode,
  formatMediaTime,
  formatPlaybackRate,
  isPlaybackCompletedAt,
  resolveMediaRoute,
  resolveRestorePositionMs,
  setPlaybackRate,
  setVolumePercent,
  tapAbLoop,
  toggleMute,
  togglePlayPause,
  updateScrubDraft,
  type MediaControlsState,
  type MediaRouteDecision,
  type MediaRouteInput,
  type MediaTransportCommand,
  type ScrubSliderPropsProjection,
} from "../../../venire-ui/src/components/media/media_player_controls_contract";
import {
  translateMediaCommandToMpvOps,
  type MpvOp,
} from "../../../venire-ui/src/components/media/media_player_mpv_ops";
import type { MediaTransportCommand as MpvWireCommand } from "../../../venire-ui/src/components/media/media_player_mpv_types";

export {
  DEFAULT_SEEK_STEP_MS,
  MEDIA_M3E_COMPONENT_BINDINGS,
  PLAYBACK_RATE_PRESETS,
  PROGRESS_THROTTLE_MS,
  formatMediaTime,
  formatPlaybackRate,
};

export type RossiVideoPageKind = "image" | "video";

export interface RossiVideoPageDescriptor {
  readonly index: number;
  readonly kind: RossiVideoPageKind;
  readonly uri: string;
  readonly title?: string;
  readonly mimeType?: string;
  readonly durationMs?: number;
  readonly hasHttpHeaders?: boolean;
  readonly hasExternalSubtitles?: boolean;
  readonly requiresAdvancedControls?: boolean;
  readonly requiresWebViewDrm?: boolean;
  readonly l1Failed?: boolean;
}

export interface RossiVideoSyncedProgress {
  readonly positionMs: number;
  readonly durationMs: number;
  readonly completed: boolean;
  readonly lastSyncedAtMs: number;
}

export type RossiVideoLifecycleEvent =
  | { readonly type: "attached"; readonly pageIndex: number; readonly restorePositionMs: number }
  | { readonly type: "paused_on_leave"; readonly pageIndex: number; readonly positionMs: number }
  | { readonly type: "released"; readonly pageIndex: number }
  | { readonly type: "session_closed"; readonly releasedPageIndex: number | null }
  | { readonly type: "fallback_notice"; readonly pageIndex: number; readonly reason: MediaRouteDecision["reason"] };

export interface RossiVideoSessionState {
  readonly currentPageIndex: number;
  readonly totalPages: number;
  readonly activeVideoPageIndex: number | null;
  readonly handleReleased: boolean;
  readonly sessionClosed: boolean;
  readonly libmpvAvailable: boolean;
  readonly route: MediaRouteDecision | null;
  readonly controls: MediaControlsState;
  readonly progressByPage: Readonly<Record<number, RossiVideoSyncedProgress>>;
  readonly releasedPageIndices: readonly number[];
  readonly lastRestorePositionMs: number;
  readonly events: readonly RossiVideoLifecycleEvent[];
}

export interface RossiVideoSessionTransition {
  readonly state: RossiVideoSessionState;
  readonly commands: readonly MediaTransportCommand[];
  readonly mpvOps: readonly MpvOp[];
}

function toMpvOps(commands: readonly MediaTransportCommand[]): MpvOp[] {
  const ops: MpvOp[] = [];
  for (const cmd of commands) {
    ops.push(...translateMediaCommandToMpvOps(cmd as unknown as MpvWireCommand));
  }
  return ops;
}

function buildRouteInput(
  page: RossiVideoPageDescriptor,
  libmpvAvailable: boolean,
): MediaRouteInput {
  return {
    uri: page.uri,
    mimeType: page.mimeType,
    hasHttpHeaders: page.hasHttpHeaders,
    hasExternalSubtitles: page.hasExternalSubtitles,
    requiresAdvancedControls: page.requiresAdvancedControls,
    requiresWebViewDrm: page.requiresWebViewDrm,
    l1Failed: page.l1Failed,
    libmpvAvailable,
  };
}

function recordReleasedIndex(
  existing: readonly number[],
  pageIndex: number,
): readonly number[] {
  return [...existing, pageIndex];
}

function saveProgressSnapshot(
  progressByPage: Readonly<Record<number, RossiVideoSyncedProgress>>,
  pageIndex: number,
  controls: MediaControlsState,
  nowMs: number,
): Readonly<Record<number, RossiVideoSyncedProgress>> {
  const durationMs = Math.max(0, Math.round(controls.durationMs));
  const positionMs = clampPositionMs(controls.positionMs, durationMs);
  return {
    ...progressByPage,
    [pageIndex]: {
      positionMs,
      durationMs,
      completed: isPlaybackCompletedAt(positionMs, durationMs),
      lastSyncedAtMs: nowMs,
    },
  };
}

export function resolveRossiVideoRoute(
  page: RossiVideoPageDescriptor,
  libmpvAvailable: boolean,
): MediaRouteDecision {
  return resolveMediaRoute(buildRouteInput(page, libmpvAvailable));
}

export function createRossiVideoSession(options: {
  readonly pages: readonly RossiVideoPageDescriptor[];
  readonly initialPageIndex?: number;
  readonly libmpvAvailable: boolean;
  readonly initialProgressByPage?: Readonly<Record<number, RossiVideoSyncedProgress>>;
  readonly nowMs?: number;
}): RossiVideoSessionState {
  const totalPages = options.pages.length;
  const clampedIndex =
    totalPages === 0
      ? 0
      : Math.max(0, Math.min(totalPages - 1, Math.floor(options.initialPageIndex ?? 0)));
  const page = options.pages[clampedIndex];
  const progressByPage = options.initialProgressByPage ?? {};
  const isVideo = page?.kind === "video";

  if (!isVideo || !page) {
    return {
      currentPageIndex: clampedIndex,
      totalPages,
      activeVideoPageIndex: null,
      handleReleased: true,
      sessionClosed: false,
      libmpvAvailable: options.libmpvAvailable,
      route: null,
      controls: createInitialMediaControlsState({
        playlistCount: totalPages,
        playlistIndex: clampedIndex,
      }),
      progressByPage,
      releasedPageIndices: [],
      lastRestorePositionMs: 0,
      events: [],
    };
  }

  const route = resolveRossiVideoRoute(page, options.libmpvAvailable);
  const saved = progressByPage[clampedIndex];
  const durationMs = Math.max(0, Math.round(page.durationMs ?? saved?.durationMs ?? 0));
  const restorePos =
    saved && durationMs > 0
      ? resolveRestorePositionMs(saved.positionMs, durationMs, saved.completed) ?? 0
      : 0;

  const events: RossiVideoLifecycleEvent[] = [
    { type: "attached", pageIndex: clampedIndex, restorePositionMs: restorePos },
  ];
  if (route.reason === "libmpv_unavailable_fallback") {
    events.push({ type: "fallback_notice", pageIndex: clampedIndex, reason: route.reason });
  }

  return {
    currentPageIndex: clampedIndex,
    totalPages,
    activeVideoPageIndex: clampedIndex,
    handleReleased: false,
    sessionClosed: false,
    libmpvAvailable: options.libmpvAvailable,
    route,
    controls: createInitialMediaControlsState({
      playing: false,
      phase: route.reason === "libmpv_unavailable_fallback" ? "failed" : "opening",
      positionMs: restorePos,
      durationMs,
      backendId: route.tier === "L2_LIBMPV_NSHM" ? "rossi.mpv" : route.tier === "L1_NSH_VIDEO" ? "rossi.l1" : "webview.fallback",
      playlistCount: totalPages,
      playlistIndex: clampedIndex,
      failureReason: route.reason === "libmpv_unavailable_fallback" ? "libmpv_unavailable_fallback" : null,
    }),
    progressByPage,
    releasedPageIndices: [],
    lastRestorePositionMs: restorePos,
    events,
  };
}

/**
 * Navigates within the shared reading session.
 * Leaving a video page pauses playback, syncs progress, and releases its active handle.
 * Entering a video page restores its synced progress and resolves backend routing.
 */
export function navigateRossiVideoSession(
  state: RossiVideoSessionState,
  pages: readonly RossiVideoPageDescriptor[],
  targetPageIndex: number,
  nowMs = 0,
): RossiVideoSessionTransition {
  if (state.sessionClosed || pages.length === 0) {
    return { state, commands: [], mpvOps: [] };
  }

  const nextIndex = Math.max(0, Math.min(pages.length - 1, Math.floor(targetPageIndex)));
  if (nextIndex === state.currentPageIndex) {
    return { state, commands: [], mpvOps: [] };
  }

  const commands: MediaTransportCommand[] = [];
  const nextEvents: RossiVideoLifecycleEvent[] = [...state.events];
  let progressByPage = state.progressByPage;
  let releasedPageIndices = state.releasedPageIndices;

  // Step 1: leave & release active video handle if one is mounted.
  if (state.activeVideoPageIndex !== null && !state.handleReleased) {
    const leavingIndex = state.activeVideoPageIndex;
    progressByPage = saveProgressSnapshot(progressByPage, leavingIndex, state.controls, nowMs);
    if (state.controls.playing) {
      commands.push({ type: "pause" });
      nextEvents.push({
        type: "paused_on_leave",
        pageIndex: leavingIndex,
        positionMs: clampPositionMs(state.controls.positionMs, state.controls.durationMs),
      });
    }
    releasedPageIndices = recordReleasedIndex(releasedPageIndices, leavingIndex);
    nextEvents.push({ type: "released", pageIndex: leavingIndex });
  }

  // Step 2: mount target page.
  const targetPage = pages[nextIndex];
  if (!targetPage || targetPage.kind !== "video") {
    const nextState: RossiVideoSessionState = {
      ...state,
      currentPageIndex: nextIndex,
      totalPages: pages.length,
      activeVideoPageIndex: null,
      handleReleased: true,
      route: null,
      controls: createInitialMediaControlsState({
        playlistCount: pages.length,
        playlistIndex: nextIndex,
        playbackRate: state.controls.playbackRate,
        volumePercent: state.controls.volumePercent,
        muted: state.controls.muted,
        loopMode: state.controls.loopMode,
      }),
      progressByPage,
      releasedPageIndices,
      lastRestorePositionMs: 0,
      events: nextEvents,
    };
    return { state: nextState, commands, mpvOps: toMpvOps(commands) };
  }

  const route = resolveRossiVideoRoute(targetPage, state.libmpvAvailable);
  const saved = progressByPage[nextIndex];
  const durationMs = Math.max(0, Math.round(targetPage.durationMs ?? saved?.durationMs ?? 0));
  const restorePos =
    saved && durationMs > 0
      ? resolveRestorePositionMs(saved.positionMs, durationMs, saved.completed) ?? 0
      : 0;

  nextEvents.push({ type: "attached", pageIndex: nextIndex, restorePositionMs: restorePos });
  if (restorePos > 0) {
    commands.push({ type: "seek", positionMs: restorePos });
  }
  if (route.reason === "libmpv_unavailable_fallback") {
    nextEvents.push({ type: "fallback_notice", pageIndex: nextIndex, reason: route.reason });
  }

  const nextState: RossiVideoSessionState = {
    ...state,
    currentPageIndex: nextIndex,
    totalPages: pages.length,
    activeVideoPageIndex: nextIndex,
    handleReleased: false,
    route,
    controls: createInitialMediaControlsState({
      playing: false,
      phase: route.reason === "libmpv_unavailable_fallback" ? "failed" : "opening",
      positionMs: restorePos,
      durationMs,
      playbackRate: state.controls.playbackRate,
      volumePercent: state.controls.volumePercent,
      muted: state.controls.muted,
      loopMode: state.controls.loopMode,
      backendId:
        route.tier === "L2_LIBMPV_NSHM"
          ? "rossi.mpv"
          : route.tier === "L1_NSH_VIDEO"
            ? "rossi.l1"
            : "webview.fallback",
      playlistCount: pages.length,
      playlistIndex: nextIndex,
      failureReason:
        route.reason === "libmpv_unavailable_fallback"
          ? "libmpv_unavailable_fallback"
          : null,
    }),
    progressByPage,
    releasedPageIndices,
    lastRestorePositionMs: restorePos,
    events: nextEvents,
  };
  return { state: nextState, commands, mpvOps: toMpvOps(commands) };
}

/**
 * Throttled progress sync from playback backend into shared session state.
 * Skips syncing if called within `PROGRESS_THROTTLE_MS` unless `force` is true.
 */
export function syncRossiVideoProgress(
  state: RossiVideoSessionState,
  payload: {
    readonly positionMs: number;
    readonly durationMs?: number;
    readonly bufferedPositionMs?: number;
    readonly nowMs: number;
    readonly force?: boolean;
  },
): RossiVideoSessionState {
  if (state.sessionClosed || state.activeVideoPageIndex === null || state.handleReleased) {
    return state;
  }
  const pageIndex = state.activeVideoPageIndex;
  const previous = state.progressByPage[pageIndex];
  if (
    !payload.force &&
    previous &&
    payload.nowMs - previous.lastSyncedAtMs < PROGRESS_THROTTLE_MS
  ) {
    return state;
  }

  const durationMs = Math.max(
    0,
    Math.round(payload.durationMs ?? state.controls.durationMs),
  );
  const positionMs = clampPositionMs(payload.positionMs, durationMs);
  const bufferedPositionMs = clampPositionMs(
    payload.bufferedPositionMs ?? state.controls.bufferedPositionMs,
    durationMs,
  );
  const nextControls: MediaControlsState = {
    ...state.controls,
    positionMs,
    durationMs,
    bufferedPositionMs,
    phase: state.controls.phase === "opening" ? "ready" : state.controls.phase,
  };

  return {
    ...state,
    controls: nextControls,
    progressByPage: saveProgressSnapshot(
      state.progressByPage,
      pageIndex,
      nextControls,
      payload.nowMs,
    ),
  };
}

/**
 * Closes the shared reading session, pausing active video playback and releasing resources.
 */
export function closeRossiVideoSession(
  state: RossiVideoSessionState,
  nowMs = 0,
): RossiVideoSessionTransition {
  if (state.sessionClosed) {
    return { state, commands: [], mpvOps: [] };
  }

  const commands: MediaTransportCommand[] = [];
  const nextEvents: RossiVideoLifecycleEvent[] = [...state.events];
  let progressByPage = state.progressByPage;
  let releasedPageIndices = state.releasedPageIndices;
  let releasedPageIndex: number | null = null;

  if (state.activeVideoPageIndex !== null && !state.handleReleased) {
    releasedPageIndex = state.activeVideoPageIndex;
    progressByPage = saveProgressSnapshot(
      progressByPage,
      releasedPageIndex,
      state.controls,
      nowMs,
    );
    if (state.controls.playing) {
      commands.push({ type: "pause" });
    }
    releasedPageIndices = recordReleasedIndex(releasedPageIndices, releasedPageIndex);
    nextEvents.push({ type: "released", pageIndex: releasedPageIndex });
  }

  nextEvents.push({ type: "session_closed", releasedPageIndex });

  const nextState: RossiVideoSessionState = {
    ...state,
    activeVideoPageIndex: null,
    handleReleased: true,
    sessionClosed: true,
    controls: {
      ...state.controls,
      playing: false,
      phase: "idle",
    },
    progressByPage,
    releasedPageIndices,
    events: nextEvents,
  };
  return { state: nextState, commands, mpvOps: toMpvOps(commands) };
}

export function applyRossiVideoControlAction(
  state: RossiVideoSessionState,
  action:
    | { readonly type: "togglePlayPause" }
    | { readonly type: "seekRelative"; readonly deltaMs: number }
    | { readonly type: "setRate"; readonly rate: number }
    | { readonly type: "setVolume"; readonly percent: number }
    | { readonly type: "toggleMute" }
    | { readonly type: "cycleLoopMode" }
    | { readonly type: "tapAbLoop" }
    | { readonly type: "beginScrub"; readonly draftMs?: number }
    | { readonly type: "updateScrubDraft"; readonly fraction?: number; readonly positionMs?: number }
    | { readonly type: "commitScrub" }
    | { readonly type: "cancelScrub" },
): RossiVideoSessionTransition {
  if (state.sessionClosed || state.activeVideoPageIndex === null) {
    return { state, commands: [], mpvOps: [] };
  }

  let controls = state.controls;
  let commands: readonly MediaTransportCommand[] = [];

  switch (action.type) {
    case "togglePlayPause": {
      const next = togglePlayPause(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "seekRelative": {
      const targetMs = clampPositionMs(controls.positionMs + action.deltaMs, controls.durationMs);
      controls = { ...controls, positionMs: targetMs };
      commands = [{ type: "seekRelative", deltaMs: action.deltaMs }];
      break;
    }
    case "setRate": {
      const next = setPlaybackRate(controls, action.rate);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "setVolume": {
      const next = setVolumePercent(controls, action.percent);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "toggleMute": {
      const next = toggleMute(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "cycleLoopMode": {
      const next = cycleLoopMode(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "tapAbLoop": {
      const next = tapAbLoop(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "beginScrub": {
      const next = beginScrub(controls, action.draftMs);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "updateScrubDraft": {
      const next = updateScrubDraft(controls, {
        fraction: action.fraction,
        positionMs: action.positionMs,
      });
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "commitScrub": {
      const next = commitScrub(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
    case "cancelScrub": {
      const next = cancelScrub(controls);
      controls = next.state;
      commands = next.commands;
      break;
    }
  }

  return {
    state: { ...state, controls },
    commands,
    mpvOps: toMpvOps(commands),
  };
}

export function getRossiVideoScrubProps(
  state: RossiVideoSessionState,
): ScrubSliderPropsProjection {
  return computeScrubSliderProps(state.controls);
}

export function formatRossiVideoRouteLabel(route: MediaRouteDecision | null): string {
  if (!route) return "IDLE";
  switch (route.tier) {
    case "L1_NSH_VIDEO":
      return "L1 Native";
    case "L2_LIBMPV_NSHM":
      return "L2 libmpv";
    case "L3_WEBVIEW_FALLBACK":
      return route.reason === "libmpv_unavailable_fallback"
        ? "L3 Fallback (no libmpv)"
        : "L3 WebView";
  }
}
