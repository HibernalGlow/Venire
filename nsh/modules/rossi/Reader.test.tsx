import { expect, open, test } from "nsh/test";
import type { Panel, Theme } from "venire-contracts";

const theme: Theme = {
  pack: "material_3_expressive",
  surface: "#ffffff",
  ink: "#112233",
  container: "#eeeeee",
  accent: "#335599",
  radius: 12,
  scale: 1,
  locale: "en",
  rtl: false,
  title: "Reader",
  cancel: "Back",
  revision: 1,
};

const ticket = {
  workspaceId: "rossi",
  viewId: "reader-1",
  generation: 1,
  requestId: 1,
  revision: "tab/3",
};

const readerParams: Panel = {
  ticket,
  theme,
  protocolVersion: 1,
  capabilities: ["reader.canvas"],
  images: [],
  reader: {
    sessionId: "reader-sess-1",
    sourceId: "local_file_manager",
    title: "Volume 1",
    initialPage: 0,
    pages: [
      { id: "p0", label: "Cover" },
      { id: "p1", label: "Page 1" },
      { id: "p2", label: "Page 2" },
      { id: "p3", label: "Page 3" },
      { id: "p4", label: "Page 4" },
    ],
    preferences: {
      mode: "ltr",
      fit: "contain",
      doublePageCoverSingle: true,
      showPageNumber: true,
      keepScreenOn: true,
    },
  },
};

function startReader(overrides: Partial<Panel> = {}) {
  return open("./App.tsx", {
    width: 900,
    height: 700,
    platform: "macos",
    host: {
      params: { ...readerParams, ...overrides },
      handlers: { "panel.event": null },
    },
  });
}

test("reader renders visible canvas, switches all 6 modes, updates preferences and progress", async () => {
  const app = await startReader();
  expect(app.shows("id:reader-canvas")).toBe(true);
  expect(app.shows("id:canvas-page-p0")).toBe(true);
  expect(app.texts()).toContain("1 / 5");

  await app.press("id:reader-prefs-btn");
  expect(app.shows("id:reader-prefs-sheet")).toBe(true);
  for (const mode of ["webtoon", "ltr", "rtl", "vertical", "double_ltr", "double_rtl"]) {
    await app.press(`id:mode-${mode}`);
  }
  await app.press("id:reader-next");
  expect(app.texts()).toContain("2 / 5");
  expect(app.shows("id:canvas-page-p1")).toBe(true);
  expect(app.shows("id:canvas-page-p2")).toBe(true);

  const kinds = app.host.posts().map(m => (m.data as { kind: string }).kind);
  expect(kinds[0]).toBe("frame");
  expect(kinds.filter(k => k === "preference").length).toBe(6);
  expect(kinds.filter(k => k === "progress").length).toBe(1);
});

test("reader drawer jumps page, theme refresh preserves page, escape unwinds stack once", async () => {
  const app = await startReader();
  await app.press("id:reader-drawer-btn");
  expect(app.shows("id:reader-drawer")).toBe(true);
  await app.press("id:drawer-page-3");
  expect(app.shows("id:reader-drawer")).toBe(false);
  expect(app.shows("id:canvas-page-p3")).toBe(true);
  expect(app.texts()).toContain("4 / 5");

  await app.host.send("theme", { ...theme, pack: "venire_energy", revision: 2 });
  expect(app.shows("id:canvas-page-p3")).toBe(true);

  await app.press("id:reader-prefs-btn");
  await app.keyboard.press("escape");
  expect(app.shows("id:reader-prefs-sheet")).toBe(false);
  expect(app.host.posts().some(m => (m.data as { kind: string }).kind === "back")).toBe(false);

  await app.keyboard.press("escape");
  await app.keyboard.press("escape");
  const backs = app.host.posts().filter(m => (m.data as { kind: string }).kind === "back");
  expect(backs.length).toBe(1);
  expect((backs[0].data as { pageIndex: number; sessionId: string }).pageIndex).toBe(3);
  expect((backs[0].data as { sessionId: string }).sessionId).toBe("reader-sess-1");
});

test("reader fails closed when session or pages are missing", async () => {
  const app = await startReader({
    reader: { ...readerParams.reader!, pages: [] },
  });
  expect(app.host.posts().map(m => (m.data as { kind: string }).kind)).toEqual(["failed"]);
});

test("reader fault triggers at most one rebuild preserving page, mode and zoom, then falls back once", async () => {
  const app = await startReader();
  await app.press("id:reader-prefs-btn");
  await app.press("id:mode-double_rtl");
  await app.press("id:pref-zoom-step");
  await app.press("id:reader-next");
  expect(app.texts()).toContain("2 / 5");

  // First fault: device_lost -> single rebuild to generation 2 on the same page/mode/zoom.
  await app.host.send("reader.fault", { fault: "device_lost", generation: 1 });
  expect(app.shows("id:reader-recovery-banner")).toBe(true);
  expect(app.shows("id:canvas-page-p1")).toBe(true);
  expect(app.shows("id:canvas-page-p2")).toBe(true);

  // Stale generation fault is ignored.
  await app.host.send("reader.fault", { fault: "black_frame", generation: 1 });

  // Recovery completes for generation 2.
  await app.host.send("reader.state", { recoveredGeneration: 2 });
  expect(app.shows("id:reader-recovery-banner")).toBe(false);

  // Second fault on generation 2 -> single fallback to legacy route, then settled.
  await app.host.send("reader.fault", { fault: "first_frame_timeout", generation: 2 });
  await app.host.send("reader.fault", { fault: "background_rebuild", generation: 2 });
  await app.keyboard.press("escape");

  const posts = app.host.posts().map(m => m.data as {
    kind: string;
    fault?: string;
    generation?: number;
    staleGeneration?: number;
    pageIndex?: number;
    mode?: string;
    zoomPercent?: number;
  });
  const recovers = posts.filter(p => p.kind === "recover");
  const fallbacks = posts.filter(p => p.kind === "fallback");
  const backs = posts.filter(p => p.kind === "back");

  expect(recovers.length).toBe(1);
  expect(recovers[0].fault).toBe("device_lost");
  expect(recovers[0].staleGeneration).toBe(1);
  expect(recovers[0].generation).toBe(2);
  expect(recovers[0].pageIndex).toBe(1);
  expect(recovers[0].mode).toBe("double_rtl");
  expect(recovers[0].zoomPercent).toBe(150);

  expect(fallbacks.length).toBe(1);
  expect(fallbacks[0].fault).toBe("first_frame_timeout");
  expect(fallbacks[0].staleGeneration).toBe(2);
  expect(fallbacks[0].pageIndex).toBe(1);
  expect(fallbacks[0].mode).toBe("double_rtl");
  expect(fallbacks[0].zoomPercent).toBe(150);
  expect(backs.length).toBe(0);
});
