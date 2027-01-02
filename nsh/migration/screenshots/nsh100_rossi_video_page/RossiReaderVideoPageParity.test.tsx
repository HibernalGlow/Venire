import { expect, open, test } from "nsh/test";
import { RossiReaderVideoPage } from "../../../packages/reader-kit/src/rossi/RossiReaderVideoPage";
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
} from "../../../packages/reader-kit/src/rossi/rossi_video_page_contract";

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

test("routing, lifecycle, fallback, and scrub isolation pass in NSH 0.12.0", () => {
  expect(resolveRossiVideoRoute(MIXED_PAGES[2], true).tier).toBe("L1_NSH_VIDEO");
  expect(resolveRossiVideoRoute(MIXED_PAGES[1], true).tier).toBe("L2_LIBMPV_NSHM");
  expect(resolveRossiVideoRoute(MIXED_PAGES[1], false).tier).toBe("L3_WEBVIEW_FALLBACK");

  let s = createRossiVideoSession({ pages: MIXED_PAGES, initialPageIndex: 1, libmpvAvailable: true, nowMs: 1000 });
  s = applyRossiVideoControlAction(s, { type: "togglePlayPause" }).state;
  s = syncRossiVideoProgress(s, { positionMs: 42_500, durationMs: 120_000, nowMs: 2000, force: true });
  const throttled = syncRossiVideoProgress(s, { positionMs: 43_000, nowMs: 2000 + Math.floor(PROGRESS_THROTTLE_MS / 2) });
  expect(throttled.progressByPage[1]?.positionMs).toBe(42_500);

  const leave = navigateRossiVideoSession(s, MIXED_PAGES, 3, 2500);
  expect(leave.state.handleReleased).toBe(true);
  expect(leave.commands).toEqual([{ type: "pause" }]);

  const back = navigateRossiVideoSession(leave.state, MIXED_PAGES, 1, 3000);
  expect(back.state.lastRestorePositionMs).toBe(42_500);
  expect(back.commands).toEqual([{ type: "seek", positionMs: 42_500 }]);

  const close = closeRossiVideoSession(back.state, 3500);
  expect(close.state.sessionClosed).toBe(true);
  expect(close.state.handleReleased).toBe(true);

  const begin = applyRossiVideoControlAction(back.state, { type: "beginScrub" });
  const drag = applyRossiVideoControlAction(begin.state, { type: "updateScrubDraft", fraction: 0.5 });
  expect(drag.commands).toEqual([]);
  expect(getRossiVideoScrubProps(drag.state).displayTimeMs).toBe(60_000);
  expect(typeof RossiReaderVideoPage).toBe("function");
});

test("RossiReaderVideoPage renders normal, fallback, and compact screenshots", async () => {
  const app = await open("./RossiReaderVideoPageParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 760,
  });
  await app.screenshot("nsh/rossi_video_page_normal_dark.png");

  // Trigger fallback (no libmpv) via next page button or backend switch
  await app.press("id:rossi-video-next-page");
  await app.screenshot("nsh/rossi_video_page_fallback_dark.png");

  // Trigger compact mode via close session button in harness
  await app.press("id:rossi-video-close-session");
  await app.screenshot("nsh/rossi_video_page_compact_dark.png");
});
