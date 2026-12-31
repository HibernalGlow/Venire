import {expect, test} from "bun:test";
import {readFileSync} from "node:fs";
import {createPreviewRequests, createReaderPreviewRequests} from "./rossi_preview_requests";

const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

test("a rematerialized native thumbnail can reuse the same session and page handle", async () => {
  const request = createReaderPreviewRequests(
    {kind:"local", path:"book.cbz"}, undefined,
    async (id, page) => "venire-thumb://" + id + "/" + page,
  );
  const uri = "venire-thumb://3/7";
  expect(await new Promise<string>(resolve => request(3, 7, resolve, uri))).toBe(uri);
});

test("55 mounted requests share loads, drop recycled cells and cap concurrency", async () => {
  const started: number[] = [];
  const finish: (() => void)[] = [];
  const seen: string[] = [];
  const request = createPreviewRequests((id, index) => new Promise<string>(resolve => {
    started.push(index);
    finish.push(() => resolve(id + "/" + index));
  }));
  const dispose = Array.from({length:55}, (_, i) => request(1, i, uri => seen.push(uri)));
  request(1, 1, uri => seen.push("second " + uri));
  await tick();
  expect(started).toEqual([0,1,2]);
  dispose[0]();
  for (let i = 3; i < 54; i++) dispose[i]();
  request(2, 1, uri => seen.push(uri));
  finish.splice(0).forEach(f => f());
  await tick();
  expect(started).toEqual([0,1,2,54,1]);
  finish.splice(0).forEach(f => f());
  await tick();
  expect(seen).toEqual(["1/1","second 1/1","1/2","1/54","2/1"]);
});

test("a failed thumbnail releases the worker and can be retried", async () => {
  let attempt = 0;
  const request = createPreviewRequests(async () => {
    if (!attempt++) throw Error("decode");
    return "file:///retry.png";
  });
  const read = () => new Promise<string>(resolve => request(42, 3, resolve));
  expect(await read()).toBe("");
  expect(await read()).toBe("file:///retry.png");
});

test("desktop counter and touch release share the virtual overview, never a numeric-only popup", () => {
  const source = (file: string) => readFileSync(import.meta.dir + "/" + file + ".tsx", "utf8");
  const reader = source("RossiNativeReader");
  const bar = source("RossiReaderBottomBar");
  const sheet = source("RossiPageOverview");
  expect(bar).toMatch(/rossi-bottombar-counter[\s\S]{0,240}onPress=\{props.onOpenOverview\}/);
  expect(bar).toContain('action === "overview"');
  expect(reader).toContain("releaseStrip={touchGrid ? ReaderPreview.release : undefined}");
  expect(reader).toContain("onOpenOverview={showOverview}");
  expect(reader).toContain("<RossiPageOverview");
  expect(reader).not.toContain('popup.set("jump")');
  expect(bar.match(/<RossiPageThumbnail /g)).toHaveLength(2);
  expect(sheet).toContain("<RossiPageThumbnail");
  expect(sheet).toContain("numColumns={columns()}");
  expect(sheet).toContain("ReaderPreview.matchPosition");
  expect(sheet).not.toContain("Array.from");
});

test("mounted previews reuse detail images, recover from empty native results and avoid video", async () => {
  const calls: number[] = [];
  const ref = "venire-breeze://pic?d=abc";
  const pages = [
    {src:ref, thumbnailUrl:"/cache/1"},
    {src:ref, thumbnailUrl:ref},
    {src:ref},
    {src:"/cache/4.webp"},
    {src:"/cache/5.mp4", standalone:true},
    {src:ref, thumbnailUrl:"/cache/stale"},
  ];
  const request = createReaderPreviewRequests(
    {kind:"breezeComic", pluginId:"a", comicId:"1", chapterId:"1", pages},
    async src => src === ref ? "file:///cache/webp" : "",
    async (_,i) => {
      calls.push(i);
      if (i === 3) throw Error("unavailable");
      if (i === 5) return "file:///cache/stale";
      return i === 0 ? "file:///derived/1.png" : "";
    },
  );
  const read = (i: number, failed?: string) =>
    new Promise<string>(resolve => request(12, i, resolve, failed));
  expect(await read(0)).toBe("file:///cache/1");
  expect(await read(1)).toBe("file:///cache/webp");
  expect(calls).toEqual([]);
  expect(await read(0, "file:///cache/1")).toBe("file:///derived/1.png");
  expect(await read(2)).toBe("file:///cache/webp");
  expect(await read(3)).toBe("file:///cache/4.webp");
  expect(await read(4)).toBe("");
  expect(await read(5, "file:///cache/stale")).toBe("file:///cache/webp");
  expect(calls).toEqual([0,2,3,4,5]);
});
