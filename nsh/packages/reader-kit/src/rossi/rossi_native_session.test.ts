import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { applyReaderScale, openReaderSession, readerThumbs, type RossiControlsFacade, type RossiSourceDescriptor } from "./rossi_native_session";
import { originalPoints } from "./rossi_pixel_layout";

const original = [["fit", "original"], ["zoom", 1]];

const local = { kind: "local", path: "/book.cbz", initialPageName: "p.png" } as const;
function bridge() {
  const calls: unknown[] = [];
  let id = 0;
  const facade: RossiControlsFacade = {
    open: descriptor => {
      calls.push(descriptor);
      return ++id;
    },
    close: () => calls.push("close"),
    next: () => calls.push("next"),
    prev: () => calls.push("prev"),
    goTo: page => calls.push(["goTo", page]),
    setMode: mode => calls.push(["mode", mode]),
    setDirection: direction => calls.push(["direction", direction]),
    setFit: fit => calls.push(["fit", fit]),
    rotate: degrees => calls.push(["rotate", degrees]),
    zoomTo: zoom => calls.push(["zoom", zoom]),
    setSort: order => calls.push(["sort", order]),
    setSlideshow: ms => calls.push(["slides", ms]),
    pauseSlideshow: paused => calls.push(["pause", paused]),
  };
  return { facade, calls };
}

test("a removed route cannot turn pages, process events or close its successor", () => {
  const { facade, calls } = bridge();
  const first = openReaderSession(facade, local)!;
  const source: RossiSourceDescriptor = {
    kind: "ptilo", artworkId: "77", sourceId: "pixiv", page: 1,
    pages: [{ src: "/a" }, { src: "https://example.org/b", thumbnailUrl: "/thumb" }],
  };
  const current = openReaderSession(facade, source)!;
  first.run(r => r.next());
  first.dispose();
  expect(first.owns(first.session)).toBe(false);
  expect(current.owns(first.session)).toBe(false);
  expect(current.owns(current.session)).toBe(true);
  current.dispose();
  current.dispose();
  current.run(r => r.prev());
  expect(current.owns(current.session)).toBe(false);
  expect(calls).toEqual([local, ...original, source, ...original, "close"]);
});

test("rejected open leaves the current owner intact", () => {
  const { facade, calls } = bridge();
  const active = openReaderSession(facade, local)!;
  for (const invalid of [0, -1, NaN]) {
    expect(openReaderSession({ ...facade, open: () => invalid }, local)).toBeNull();
  }
  active.run(r => r.next());
  active.dispose();
  expect(calls).toEqual([local, ...original, "next", "close"]);
});

test("turns and view intents are forwarded without calculating spreads or prefetch in TS", () => {
  const { facade, calls } = bridge();
  const session = openReaderSession(facade, local)!;
  session.run(r => r.setMode("double"));
  session.run(r => r.setDirection("rtl"));
  session.run(r => r.next());
  session.run(r => r.prev());
  session.run(r => r.goTo(0));
  session.run(r => r.setFit("original"));
  session.run(r => r.rotate(90));
  session.run(r => r.zoomTo(4));
  session.dispose();
  expect(calls).toEqual([local, ...original, ["mode", "double"], ["direction", "rtl"], "next", "prev",
    ["goTo", 0], ["fit", "original"], ["rotate", 90], ["zoom", 4], "close"]);
});

test("explicit fit clears previous zoom, reset and reopen always request actual pixels", () => {
  const { facade, calls } = bridge();
  const first = openReaderSession(facade, local)!;
  first.run(r => applyReaderScale(r, "original", 4));
  first.run(r => applyReaderScale(r, "fit_width"));
  first.run(r => applyReaderScale(r, "fit_height"));
  first.run(r => applyReaderScale(r, "contain"));
  first.run(r => applyReaderScale(r));
  first.dispose();
  openReaderSession(facade, local)!.dispose();
  expect(calls).toEqual([local, ...original, ["fit", "original"], ["zoom", 4],
    ["fit", "fit_width"], ["zoom", 1], ["fit", "fit_height"], ["zoom", 1],
    ["fit", "contain"], ["zoom", 1], ...original, "close", local, ...original, "close"]);
});

test("failed original pixel setup closes the queued native session", () => {
  const { facade, calls } = bridge();
  expect(() => openReaderSession({ ...facade, zoomTo() { throw Error("rejected"); } }, local)).toThrow("rejected");
  expect(calls).toEqual([local, ["fit", "original"], "close"]);
});

test("fallback layout preserves even and odd source dimensions at physical display scale", () => {
  for (const [w, h, density] of [[4097, 2400, 2], [1080, 1921, 3], [500, 720, 1.25]]) {
    expect(originalPoints(w, density)! * density).toBeCloseTo(w);
    expect(originalPoints(h, density)! * density).toBeCloseTo(h);
  }
  expect(originalPoints(undefined, 2)).toBeUndefined();
});

test("all Rossi Reader Dart files have ledger entries and resolvable symbols", () => {
  const root = resolve(import.meta.dir, "../../../../..");
  const ledger = JSON.parse(readFileSync(join(root, "nsh/migration/handoffs/reader-feature-ledger.json"), "utf8"));
  const files = new Set<string>();
  const ids = new Set<string>();
  for (const entry of ledger.features) {
    expect(ids.has(entry.id)).toBe(false);
    ids.add(entry.id);
    files.add(entry.source);
    expect(readFileSync(join(root, entry.source), "utf8")).toContain(entry.symbol);
    expect(["TSX", "Rust engine", "renderer"]).toContain(entry.layer);
    if (entry.status === "VERIFIED") expect(entry.evidence.length).toBeGreaterThan(0);
    for (const path of entry.evidence) expect(readFileSync(join(root, path)).length).toBeGreaterThan(0);
  }
  for (const dir of ["vendor/rossi/lib/reader", "vendor/rossi/lib/page/comic_read/view"]) {
    for (const file of readdirSync(join(root, dir), { recursive: true })) {
      if (file.endsWith(".dart")) expect(files.has(join(dir, file)), file).toBe(true);
    }
  }
});

test("NSH-84 renderer registration, animated props and event names match the TSX bridge", () => {
  const native = resolve(import.meta.dir, "../../../../workbench/ext/venire-reader/src");
  const rust = readFileSync(join(native, "lib.rs"), "utf8");
  const renderer = readFileSync(join(native, "viewport.rs"), "utf8");
  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  const name = rust.match(/gpu_renderer\(\s*"([^"]+)"/)?.[1];
  expect(name).toBe("venire-reader/viewport");
  expect(tsx).toContain(`"${name}"`);
  for (const method of Object.keys(bridge().facade)) {
    const nativeName = method.replace(/[A-Z]/g, c => "_" + c.toLowerCase());
    expect(rust).toContain("pub fn " + nativeName + "(");
  }
  for (const key of ["props", "events"]) {
    const fields = tsx.match(new RegExp(key + ": (\\[[^\\]]+\\])"))?.[1];
    expect(fields).toBeDefined();
    for (const field of JSON.parse(fields!)) {
      expect(renderer, field).toContain(`"${field}"`);
    }
  }
  expect(tsx).toContain("pinchScale={pinch}");
  expect(tsx).not.toMatch(/on(PanMove|Pinch|Wheel|Scroll)=/);
  const bar = readFileSync(join(import.meta.dir, "RossiReaderBottomBar.tsx"), "utf8");
  expect(bar).toMatch(/onChange=\{[^}]*preview\.set\([^}]*\}/);
  expect(bar).toMatch(/onChangeEnd=\{[^}]*props\.onPageChange\(/);
});

test("only a new valid page of the active session triggers a progress write", () => {
  const { facade } = bridge();
  const handle = openReaderSession(facade, local)!;
  const calls: unknown[] = [];
  const emit = (page: number, pageCount = 2, session = handle.session) =>
    handle.receive({ page, sourcePage: page, pageCount, session }, (...args) => calls.push(args));
  emit(0, 0);
  emit(-1);
  emit(2);
  emit(0.25);
  emit(0, 2, 99);
  emit(0);
  emit(0, 3);
  emit(1);
  handle.dispose();
  emit(0);
  expect(calls).toEqual([[0, 2, true, 0], [0, 3, false, 0], [1, 2, true, 1]]);
});

test("sort retains the original identity for progress, details and bookmarks", () => {
  const { facade } = bridge();
  const handle = openReaderSession(facade, local)!;
  const writes: number[] = [];
  const positions: number[] = [];
  const update = (page: number, sourcePage: number) => handle.receive(
    { page, sourcePage, pageCount: 5, session: handle.session },
    (display, _, changed, source) => {
      positions.push(display);
      if (changed) writes.push(source);
    },
  );
  update(1, 1);
  update(3, 1);
  update(3, 2);
  update(4, 5);
  update(4, -1);
  update(4, NaN);
  expect(writes).toEqual([1, 2]);
  expect(positions).toEqual([1, 3, 3]);
  handle.dispose();
});

test("thumbnail rows resolve source indices lazily and never load originals on native", () => {
  let touched = 0;
  const pages = [{ src: "/large.webp" }, { get thumbnailUrl() { touched++; return "/preview.webp"; } }];
  const list = readerThumbs(2, [1, 0], pages, true);
  expect(touched).toBe(0);
  expect(list.at(0)).toEqual({ sourcePage: 1, thumbnailUrl: "/preview.webp" });
  expect(list.at(1).thumbnailUrl).toBeUndefined();
  expect(touched).toBe(1);
  expect(readerThumbs(200000, [], [], true).at(199999).sourcePage).toBe(199999);
  expect(readerThumbs(2, [], pages, false).at(0).thumbnailUrl).toBe("/large.webp");
});

test("slideshow dwell, pause, resume and stop go to the live Rust session", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.run(r => r.setSort("reverse"));
  handle.run(r => r.setSlideshow(3000));
  handle.run(r => r.pauseSlideshow(true));
  handle.run(r => r.pauseSlideshow(false));
  handle.run(r => r.setSlideshow(0));
  handle.dispose();
  handle.run(r => r.setSlideshow(5000));
  expect(calls).toEqual([local, ...original, ["sort", "reverse"], ["slides", 3000],
    ["pause", true], ["pause", false], ["slides", 0], "close"]);
});
