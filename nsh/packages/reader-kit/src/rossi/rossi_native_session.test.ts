import { fitPreference, layoutPreference, readerPreferenceWriter } from "./rossi_reader_preferences";
import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { applyReaderScale, openReaderSession, readerThumbs, type RossiControlsFacade, type RossiSourceDescriptor } from "./rossi_native_session";
import { wheelEventToInputDescriptor } from "./rossi_operation_binding";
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

test("explicit fit clears previous zoom, reset and unconfigured reopen request actual pixels", () => {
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
  const renderer = ["viewport.rs", "sr_gpu.rs"]
    .map(file => readFileSync(join(native, file), "utf8")).join("\n");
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
  expect(tsx).toContain("transitionMs={turnDuration()}");
  expect(tsx).toContain("preferences?.noAnimation || reduceMotion() ? 0 : mediaMotion().durationMs");
  expect(tsx).toContain("<Each of={layers()}>");
  expect(tsx).toContain("onLoad={e => { pixels.set(e.size); settleImage(item(), true); }}");
  expect(tsx).not.toMatch(/on(PanMove|Pinch|Scroll)=/);
  expect(tsx).toMatch(/onWheel=\{e => \{[^}]*dispatchWheel\(e, handle.session, bridge, activeBindings\(\)/);
  expect(tsx).toContain("readActiveWheelPaging(), bindingHandlers");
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

test("rossi-42 session close is idempotent and dismiss follows popup -> panel -> loupe -> close", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.dispose();
  handle.dispose();
  handle.run(r => r.next());
  expect(handle.owns(handle.session)).toBe(false);
  expect(calls).toEqual([local, ...original, "close"]);

  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  expect(tsx).toMatch(/let closing = false;/);
  expect(tsx).toMatch(/const close = \(\) => \{\s*if \(closing\) return;\s*closing = true;\s*session\(\)\?\.dispose\(\);\s*props\.onClose\(\);\s*\};/);
  expect(tsx).toMatch(
    /const dismiss = \(\) => \{\s*if \(nineGridPreview\(\)\) nineGridPreview\.set\(false\);\s*else if \(radialOpen\(\)\) radialOpen\.set\(false\);\s*else if \(popup\(\)\) popup\.set\(null\);\s*else if \(panel\(\)\) panel\.set\(null\);\s*else if \(loupe\(\)\) \{ loupe\.set\(false\); save\(\{magnifierEnabled: false\}\); \}\s*else close\(\);\s*\};/,
  );
  expect(tsx).toContain('keymap.bind("escape", dismiss);');
  expect(tsx).toContain("onBack={close}");
});

test("rossi-50 reading direction syncs top/bottom bars and ignores stale session settings", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.run(r => r.setDirection("rtl"));
  handle.run(r => r.setDirection("ltr"));
  handle.dispose();
  expect(calls).toEqual([local, ...original, ["direction", "rtl"], ["direction", "ltr"], "close"]);

  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  expect(tsx).toContain('const directionLabel = () => native()?.direction ?? preferredDirection(preferences);');
  expect(tsx).toMatch(/const toggleDirection = \(\) => session\(\)\?\.run\(r => \{\s*if \(layoutLabel\(\) === "vertical"\) return;\s*const direction = directionLabel\(\) === "ltr" \? "rtl" : "ltr";\s*r\.setDirection\(direction\);\s*save\(\{readMode: direction === "rtl" \? 2 : 1\}\);\s*\}\);/);
  expect(tsx).toMatch(/onSettingsChanged=\{e => \{\s*if \(!session\(\)\?\.owns\(e\.session\)\) return;\s*native\.set\(e\);\s*zoom\.set\(e\.zoom\);\s*\}\}/);
  expect(tsx.split('rtl={directionLabel() === "rtl"}').length - 1).toBe(2);
  expect(tsx.split("onToggleRtl={toggleDirection}").length - 1).toBe(2);
});

test("rossi-49 layout mode and double-page toggle reset transforms and forward mode intents", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.run(r => r.setMode("vertical"));
  handle.run(r => r.setMode("double"));
  handle.run(r => r.setMode("paged"));
  handle.dispose();
  expect(calls).toEqual([local, ...original, ["mode", "vertical"], ["mode", "double"], ["mode", "paged"], "close"]);

  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  expect(tsx).toContain('const layoutLabel = () => native()?.mode ?? preferredMode(preferences);');
  expect(tsx).toMatch(/const selectLayout = \(mode: RossiReaderLayoutMode \| "double"\) => session\(\)\?\.run\(r => \{\s*reset\(\);\s*r\.setMode\(mode\);\s*save\(layoutPreference\(mode, directionLabel\(\)\)\);\s*\}\);/);
  expect(tsx).toContain('layoutMode={layoutLabel() === "vertical" ? "vertical" : "paged"}');
  expect(tsx).toContain('doublePage={layoutLabel() === "double"}');
  expect(tsx).toContain("onLayoutModeChange={selectLayout}");
  expect(tsx).toContain('onToggleDoublePage={() => selectLayout(layoutLabel() === "double" ? "paged" : "double")}');
});

test("rossi-48 rotation step advances by 90 degrees and reset cancels accumulated angle", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.run(r => r.rotate(90));
  handle.run(r => r.rotate(90));
  handle.run(r => r.rotate(-180));
  handle.dispose();
  expect(calls).toEqual([local, ...original, ["rotate", 90], ["rotate", 90], ["rotate", -180], "close"]);

  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  expect(tsx).toContain("rotationDeg={native()?.rotation ?? 0}");
  expect(tsx).toContain("onRotateStep={() => session()?.run(r => r.rotate(90))}");
  expect(tsx).toContain("onResetRotation={() => session()?.run(r => r.rotate(-(native()?.rotation ?? 0)))}");
});

test("rossi-47 scale, fit modes, mod+0 reset and scaleText contract stay aligned", () => {
  const { facade, calls } = bridge();
  const handle = openReaderSession(facade, local)!;
  handle.run(r => applyReaderScale(r, "fit_width", 2.5));
  handle.run(r => applyReaderScale(r, "fit_height", 2.5));
  handle.run(r => applyReaderScale(r, "original", 1));
  handle.run(r => applyReaderScale(r, "original", 2));
  handle.dispose();
  expect(calls).toEqual([
    local, ...original,
    ["fit", "fit_width"], ["zoom", 2.5],
    ["fit", "fit_height"], ["zoom", 2.5],
    ["fit", "original"], ["zoom", 1],
    ["fit", "original"], ["zoom", 2],
    "close",
  ]);

  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  expect(tsx).toContain('const fitLabel = () => native()?.fit ?? preferences.readerFitMode ?? "original";');
  expect(tsx).toContain('if (mode === "vertical") r.setMode("paged");');
  expect(tsx).toContain("applyReaderScale(r, fit, scale);");
  expect(tsx).toContain("if (scale === undefined) save(fitPreference(fit, mode, directionLabel(), preferences));");
  expect(tsx).toContain('const zoomTo = (scale: number) => selectScale("original", scale);');
  expect(tsx).toContain('keymap.bind("mod+0", () => selectScale("original"));');
  expect(tsx).toContain("zoom={zoom() * pinchLabel()}");
  expect(tsx).toContain('fitMode={layoutLabel() === "vertical" ? "fit_width" : fitLabel()}');
  expect(tsx).toContain("subtitle={scaleText()}");
  expect(tsx).toContain('if (loading()) return readerLabel("loading");');
  expect(tsx).toContain('if (layoutLabel() === "vertical") return readerLabel("width");');
  expect(tsx).toContain("if (pinchLabel() !== 1) return `${Math.round(zoom() * pinchLabel() * 100)}%`;");
  expect(tsx).toContain('case "contain": return readerLabel("contain");');
  expect(tsx).toContain('case "fit_width": return readerLabel("width");');
  expect(tsx).toContain('case "fit_height": return readerLabel("height");');
  expect(tsx).toContain('case "original": return zoom() === 1 ? readerLabel("original") : `${Math.round(zoom() * 100)}%`;');
});

test("Rossi wheel inversion applies to the dominant axis and preserves modifiers", () => {
  const event = { delta: { x: 1, y: 4 }, modifiers: { shift: true } };
  expect(wheelEventToInputDescriptor(event)).toMatchObject({ direction: "down" });
  expect(wheelEventToInputDescriptor(event, true)).toMatchObject({ direction: "up", shift: true });
  expect(wheelEventToInputDescriptor({delta:{x:-4}}, true)).toMatchObject({ direction: "right" });
  expect(wheelEventToInputDescriptor({}, true)).toBeNull();
});

test("GPUI archive handles reach the native page and its load acknowledgement promotes the spread", async () => {
  const host = resolve(import.meta.dir, "../../../../workbench/hosts");
  const reader = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  const component = readFileSync(join(host, "archive_component.rs"), "utf8");
  for (const name of ["venire-skwir-gpui-host", "venire-gpui-host"]) {
    expect(readFileSync(join(host, name, "src/main.rs"), "utf8")).toContain("media_component::register");
  }
  expect(readFileSync(join(host, "media_component.rs"), "utf8")).toContain("archive_component::register");
  for (const marker of ["dev.venire/archive-page", "venire-page://", '"settled"']) {
    expect(reader).toContain(marker);
    expect(component).toContain(marker);
  }
  expect(component).toContain("local_viewport::request_frame(");
  expect(reader).toContain("Reader.imagePageUri(view.session, index)");
  expect(reader).not.toContain('source.kind === "local" && item().src.startsWith("venire-page://")');
  expect(reader).toContain("onSettled={ok => settleImage(item(), ok)}");
  const { createImageBuffer } = await import("./rossi_image_buffer");
  let front = "";
  let commits = 0;
  let first!: import("./rossi_image_buffer").PageImage;
  const uri = async (index: number) => "venire-page://9/" + index;
  const buffer = createImageBuffer(layers => {
    first = layers[0].items[0];
    front = first.src;
  }, () => ++commits, () => { throw new Error("unexpected decode failure"); });
  await buffer.request([0], uri, () => true);
  expect(front).toBe("venire-page://9/0");
  expect(commits).toBe(0);
  buffer.settled(first, true);
  expect(commits).toBe(1);
});

test("local, Pixiv and Breeze restore the selected mode before first projection", () => {
  const sources: RossiSourceDescriptor[] = [local,
    {kind:"ptilo", artworkId:"42", pages:[{src:"p"}]},
    {kind:"breezeComic", pluginId:"p", comicId:"b", chapterId:"ch", pages:[{src:"p"}]},
  ];
  for (const source of sources) {
    const {facade, calls} = bridge();
    const handle = openReaderSession(facade, source, () => calls.push("project"),
      {readerFitMode:"contain", readMode:2, doublePageMode:true, slideshowIntervalMs:5000})!;
    expect(calls).toEqual([source, ["direction", "rtl"], ["mode", "double"], ["fit", "contain"], ["zoom", 1]]);
    handle.dispose();
  }
});

test("explicit fit exits vertical permanently, manual zoom does not write or change the next open", () => {
  const {facade, calls} = bridge();
  const writes: unknown[] = [];
  const {save, preferences} = readerPreferenceWriter({...layoutPreference("vertical", "ltr"), doublePageMode:true},
    patch => { writes.push(patch); return true; }, failed => expect(failed).toBe(false));
  const first = openReaderSession(facade, local, undefined, preferences)!;
  expect(calls[2]).toEqual(["mode", "vertical"]);
  save(fitPreference("fit_height", "vertical", "ltr", preferences));
  first.run(r => applyReaderScale(r, "original", 4));
  first.dispose();
  openReaderSession(facade, local, undefined, preferences)!.dispose();
  expect(writes).toEqual([{readMode:1, doublePageMode:false, readerFitMode:"fit_height"}]);
  expect(calls.slice(-6)).toEqual([local, ["direction","ltr"], ["mode","paged"], ["fit","fit_height"], ["zoom",1], "close"]);
});

test("failed menu and toolbar writes never flip the saved switch, successful retries clear the error", () => {
  let value = true;
  const signal = Object.assign(() => value, {set: (v:boolean) => {value = v;}});
  const errors: boolean[] = [];
  let attempt = 0;
  const writer = readerPreferenceWriter({showThumbnailStrip:true}, patch => {
    expect(patch).toEqual({showThumbnailStrip:false});
    if (++attempt === 1) throw Error("offline");
    return attempt === 3;
  }, failed => errors.push(failed));
  for (const expected of [true,true,false]) {
    writer.toggle("showThumbnailStrip", signal);
    expect(value).toBe(expected);
    expect(writer.preferences.showThumbnailStrip).toBe(expected);
  }
  expect(errors).toEqual([true,true,false]);
});
