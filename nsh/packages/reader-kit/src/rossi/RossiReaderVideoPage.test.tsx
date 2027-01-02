import { expect, test } from "nsh/test";
import { RossiReaderVideoPage } from "./RossiReaderVideoPage";
import {
  PROGRESS_THROTTLE_MS,
  applyRossiVideoControlAction,
  closeRossiVideoSession,
  createRossiVideoSession,
  getRossiVideoScrubProps,
  navigateRossiVideoSession,
  resolveRossiVideoRoute,
  syncRossiVideoProgress,
  type RossiVideoPageDescriptor,
} from "./rossi_video_page_contract";

const MIXED_PAGES: readonly RossiVideoPageDescriptor[] = [
  { index: 0, kind: "image", uri: "file:///chapter/001.jpg", title: "Page 1" },
  {
    index: 1,
    kind: "video",
    uri: "file:///chapter/002.mkv",
    title: "Clip 2",
    mimeType: "video/x-matroska",
    durationMs: 120_000,
  },
  {
    index: 2,
    kind: "video",
    uri: "file:///chapter/003.mp4",
    title: "Clip 3",
    mimeType: "video/mp4",
    durationMs: 60_000,
  },
  { index: 3, kind: "image", uri: "file:///chapter/004.jpg", title: "Page 4" },
];

test("routing selects L1/L2/L3 cleanly based on container and libmpv availability", () => {
  expect(resolveRossiVideoRoute(MIXED_PAGES[2], true).tier).toBe("L1_NSH_VIDEO");
  expect(resolveRossiVideoRoute(MIXED_PAGES[2], false).tier).toBe("L1_NSH_VIDEO");
  expect(resolveRossiVideoRoute(MIXED_PAGES[1], true).tier).toBe("L2_LIBMPV_NSHM");

  const fallback = resolveRossiVideoRoute(MIXED_PAGES[1], false);
  expect(fallback.tier).toBe("L3_WEBVIEW_FALLBACK");
  expect(fallback.reason).toBe("libmpv_unavailable_fallback");
});

test("leaving video page pauses and releases handle; returning restores synced progress", () => {
  let session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: true,
    nowMs: 1000,
  });
  expect(session.activeVideoPageIndex).toBe(1);
  expect(session.handleReleased).toBe(false);

  const playTx = applyRossiVideoControlAction(session, { type: "togglePlayPause" });
  session = playTx.state;
  expect(session.controls.playing).toBe(true);
  expect(playTx.mpvOps[0]).toEqual({ kind: "setPropertyFlag", name: "pause", value: false });

  session = syncRossiVideoProgress(session, {
    positionMs: 42_500,
    durationMs: 120_000,
    nowMs: 2000,
  });

  // Switch away to image page 3: must pause and release handle.
  const leaveTx = navigateRossiVideoSession(session, MIXED_PAGES, 3, 2500);
  session = leaveTx.state;
  expect(session.currentPageIndex).toBe(3);
  expect(session.activeVideoPageIndex).toBe(null);
  expect(session.handleReleased).toBe(true);
  expect(session.releasedPageIndices).toContain(1);
  expect(leaveTx.commands).toEqual([{ type: "pause" }]);
  expect(leaveTx.mpvOps).toEqual([{ kind: "setPropertyFlag", name: "pause", value: true }]);
  expect(session.progressByPage[1]?.positionMs).toBe(42_500);

  // Return to video page 1: must restore synced progress.
  const returnTx = navigateRossiVideoSession(session, MIXED_PAGES, 1, 3000);
  session = returnTx.state;
  expect(session.activeVideoPageIndex).toBe(1);
  expect(session.handleReleased).toBe(false);
  expect(session.lastRestorePositionMs).toBe(42_500);
  expect(session.controls.positionMs).toBe(42_500);
  expect(returnTx.commands).toEqual([{ type: "seek", positionMs: 42_500 }]);
});

test("closing session pauses active playback and disposes video handle", () => {
  let session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: true,
    nowMs: 0,
  });
  session = applyRossiVideoControlAction(session, { type: "togglePlayPause" }).state;
  session = syncRossiVideoProgress(session, { positionMs: 15_000, nowMs: 500 });

  const closeTx = closeRossiVideoSession(session, 900);
  expect(closeTx.state.sessionClosed).toBe(true);
  expect(closeTx.state.handleReleased).toBe(true);
  expect(closeTx.state.activeVideoPageIndex).toBe(null);
  expect(closeTx.commands).toEqual([{ type: "pause" }]);
  expect(closeTx.state.progressByPage[1]?.positionMs).toBe(15_000);
  expect(closeTx.state.events.some((e) => e.type === "session_closed")).toBe(true);
});

test("navigation stays usable when libmpv is unavailable", () => {
  let session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: false,
    nowMs: 0,
  });
  expect(session.route?.tier).toBe("L3_WEBVIEW_FALLBACK");
  expect(session.events.some((e) => e.type === "fallback_notice")).toBe(true);

  const nextTx = navigateRossiVideoSession(session, MIXED_PAGES, 2, 100);
  session = nextTx.state;
  expect(session.currentPageIndex).toBe(2);
  expect(session.route?.tier).toBe("L1_NSH_VIDEO");

  const prevTx = navigateRossiVideoSession(session, MIXED_PAGES, 0, 200);
  expect(prevTx.state.currentPageIndex).toBe(0);
  expect(prevTx.state.handleReleased).toBe(true);
});

test("scrub draft stays isolated until commit and progress sync respects throttle", () => {
  let session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: true,
    nowMs: 0,
  });
  session = syncRossiVideoProgress(session, { positionMs: 10_000, nowMs: 1000, force: true });
  const throttled = syncRossiVideoProgress(session, {
    positionMs: 12_000,
    nowMs: 1000 + Math.floor(PROGRESS_THROTTLE_MS / 2),
  });
  expect(throttled.progressByPage[1]?.positionMs).toBe(10_000);

  const begin = applyRossiVideoControlAction(session, { type: "beginScrub" });
  const drag = applyRossiVideoControlAction(begin.state, {
    type: "updateScrubDraft",
    fraction: 0.5,
  });
  expect(drag.commands).toEqual([]);
  expect(getRossiVideoScrubProps(drag.state).displayTimeMs).toBe(60_000);

  const commit = applyRossiVideoControlAction(drag.state, { type: "commitScrub" });
  expect(commit.commands).toEqual([{ type: "seek", positionMs: 60_000 }]);
  expect(commit.mpvOps).toEqual([
    { kind: "command", args: ["seek", "60.000", "absolute", "exact"] },
  ]);
});

test("completed video does not restore stale near-EOF position", () => {
  let session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: true,
    nowMs: 0,
  });
  session = syncRossiVideoProgress(session, {
    positionMs: 119_000,
    durationMs: 120_000,
    nowMs: 500,
    force: true,
  });
  expect(session.progressByPage[1]?.completed).toBe(true);

  const leaveTx = navigateRossiVideoSession(session, MIXED_PAGES, 0, 600);
  const backTx = navigateRossiVideoSession(leaveTx.state, MIXED_PAGES, 1, 700);
  expect(backTx.state.lastRestorePositionMs).toBe(0);
  expect(backTx.state.controls.positionMs).toBe(0);
});

test("RossiReaderVideoPage exports cleanly without numberOfLines or inline svg", () => {
  expect(typeof RossiReaderVideoPage).toBe("function");
  const src = RossiReaderVideoPage.toString();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
});

test("RossiReaderVideoPage supports compact, backend pill, pin, frame step, audio-only, and fullscreen props", () => {
  const session = createRossiVideoSession({
    pages: MIXED_PAGES,
    initialPageIndex: 1,
    libmpvAvailable: true,
    nowMs: 0,
  });
  const el = RossiReaderVideoPage({
    session,
    page: MIXED_PAGES[1],
    compact: false,
    pinned: true,
    audioOnly: true,
    activeBackendId: "rossi.mpv",
    onSwitchBackend: () => {},
    onTogglePin: () => {},
    onStepFrame: () => {},
    onToggleAudioOnly: () => {},
    onFullscreen: () => {},
    onTogglePlayPause: () => {},
    onSeekRelative: () => {},
    onScrubChange: () => {},
    onScrubCommit: () => {},
    onSetRate: () => {},
    onToggleMute: () => {},
    onCycleLoopMode: () => {},
    onPrevPage: () => {},
    onNextPage: () => {},
    onCloseSession: () => {},
  });
  expect(el).toBeTruthy();

  const compactEl = RossiReaderVideoPage({
    session,
    page: MIXED_PAGES[1],
    compact: true,
    onFullscreen: () => {},
    onTogglePlayPause: () => {},
    onSeekRelative: () => {},
    onScrubChange: () => {},
    onScrubCommit: () => {},
    onSetRate: () => {},
    onToggleMute: () => {},
    onCycleLoopMode: () => {},
    onPrevPage: () => {},
    onNextPage: () => {},
    onCloseSession: () => {},
  });
  expect(compactEl).toBeTruthy();
});
