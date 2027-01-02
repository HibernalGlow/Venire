import { expect, test } from "nsh/test";
import { artworkReaderLaunch, breezeComicReaderLaunch, downloadReaderLaunch, openReaderProgress, restoreReaderProgress } from "./readerLaunch";
import { SkwirReaderSessionController } from "../skwirReaderBridge";
import { openReaderSession, type RossiReaderFacade } from "../../../packages/reader-kit/src/rossi/rossi_native_session";
import type { LivePtiloArtwork } from "../ptiloBackend";
import type { PtiloArtworkDetailData } from "../../../packages/venire-ui/src/components/detail/detail_tokens";

const art = {
  id: "pixiv:712", title: "712", artistName: "author", pageCount: 2,
  pageUrls: ["https://i.pximg.net/0.jpg"], pagePreviewUrls: [],
  sourceLabel: "Pixiv", cover: "file:///cache/thumb.jpg",
} as unknown as LivePtiloArtwork;

test("full original slots supersede compact feed URLs and exclude cached previews", () => {
  expect(artworkReaderLaunch(art)).toBeNull();
  const data = {pageCount: 2, readerSlots: [
    "https://i.pximg.net/img-original/a.jpg", "https://i.pximg.net/img-original/b.jpg",
  ]} as unknown as PtiloArtworkDetailData;
  const result = artworkReaderLaunch(art, data, 1)!;
  expect(result.requested).toBe(1);
  expect(result.source).toEqual({
    kind: "ptilo", artworkId: art.id, sourceId: "pixiv",
    pages: [
      {src: "https://i.pximg.net/img-original/a.jpg", thumbnailUrl: "/cache/thumb.jpg"},
      {src: "https://i.pximg.net/img-original/b.jpg"},
    ],
  });
  expect(artworkReaderLaunch(art, {...data, readerSlots: ["", "data:image/png;base64,0"]})).toBeNull();
});

test("a missing original never falls back to a cropped preview, master or sample", () => {
  for (const path of ["c/600x600/img-master/a.jpg", "img-master/a.jpg", "img-zip-ugoira/x.zip", ""]) {
    expect(artworkReaderLaunch({...art, pageCount: 1, pageUrls:["https://i.pximg.net/" + path]})).toBeNull();
  }
  const post = {...art, sourceLabel:"Booru", pageCount:1, pageUrls:["https://example.org/sample.jpg"]};
  expect(artworkReaderLaunch(post)).toBeNull();
  const original = "https://example.org/file.png";
  const result = artworkReaderLaunch({...post, originalFileUrls:[original]})!;
  expect(result.source).toMatchObject({pages:[{src:original}]});
});

test("download opens completed images, archives and videos", () => {
  const task = {title: "manga", status: "completed", targetPath: "file:///tmp/a.CBZ"};
  expect(downloadReaderLaunch(task)?.source).toEqual({kind: "local", path: "/tmp/a.CBZ"});
  expect(downloadReaderLaunch({...task, status: "queued"})).toBeNull();
  expect(downloadReaderLaunch({...task, targetPath: "/tmp/a.mp4"})?.mediaItems?.[0].kind).toBe("video");
  expect(downloadReaderLaunch({...task, targetPath: "https://example.org/a.jpg"})).toBeNull();
});

test("host dispatches only metadata and uses Crux's returned position", () => {
  const events: unknown[] = [];
  const handle = openReaderProgress({
    dispatch: raw => { events.push(JSON.parse(raw)); return '{"ok":true}'; },
    getViewModel: () => '{"data":{"reader_progress":{"page":3,"bookmarks":[1]}}}',
  }, {title:"x", source:{kind:"local", path:"/tmp/x"}});
  expect(handle.descriptor.page).toBe(3);
  expect(handle.bookmarked(1)).toBe(true);
  handle.setPage(4);
  expect(events).toEqual([
    {domain:"reader_progress", payload:{key:"/tmp/x",action:"open"}},
    {domain:"reader_progress", payload:{key:"/tmp/x",action:"page",page:4}},
  ]);
});

test("all sources enter the production session in original physical pixels with unit zoom", () => {
  const online = artworkReaderLaunch({...art, pageCount:1,
    pageUrls:["https://i.pximg.net/img-original/a.jpg"]})!;
  const download = downloadReaderLaunch({status:"completed", title:"x", targetPath:"/books/x.cbz"})!;
  const folder = {title:"x", source:{kind:"local" as const, path:"/books", initialPageName:"2.png"}};
  for (const launch of [online, download, folder]) {
    const {descriptor} = openReaderProgress({
      dispatch: () => '{"ok":true}',
      getViewModel: () => '{"data":{"reader_progress":{"page":0,"bookmarks":[]}}}',
    }, launch);
    const calls: unknown[] = [];
    const facade = {
      open(source) { calls.push(source); return 1; },
      setFit(fit) { calls.push(fit); },
      zoomTo(zoom) { calls.push(zoom); },
      close() { calls.push("close"); },
    } as RossiReaderFacade;
    const session = openReaderSession(facade, descriptor)!;
    expect(calls).toEqual([descriptor, "original", 1]);
    session.dispose();
    expect(calls.at(-1)).toBe("close");
  }
});

test("native page survives switching books and stale callbacks after close", () => {
  const controller = new SkwirReaderSessionController();
  const first = controller.beginOpen({
    origin: "browser", location: "/books", selectedTag: "a", searchQuery: "q", viewMode: "list",
    source: "/books/a.cbz", bookNavigation: {items: ["/books/a.cbz","/books/b.cbz"], currentIndex: 0},
  })!;
  expect(controller.acceptNativePage(first.epoch, 12)).toBe(true);
  const second = controller.prepareBookStep(1)!;
  expect(controller.acceptNativePage(first.epoch, 4)).toBe(false);
  expect(controller.acceptNativePage(second.epoch, 8)).toBe(true);
  const plan = controller.closeAndBuildRestorePlan(true)!;
  expect(plan.returnContext.lastPageIndex).toBe(8);
  expect(plan.currentDir).toBe("/books");
  expect(plan.searchQuery).toBe("q");
  expect(plan.selectedTag).toBe("a");
  expect(controller.acceptNativePage(second.epoch, 1)).toBe(false);
});

test("host reopens persisted progress and bookmarks without writing stale callbacks", async () => {
  const launch = {title: "x", source: {kind: "local" as const, path: "/x.cbz"}};
  const rows = new Map<string,string>();
  const storage = {
    async getItem(key: string) { return rows.get(key) ?? null; },
    async setItem(key: string, value: string) { rows.set(key, value); },
  };
  const events: unknown[] = [];
  const view = {key: "/x.cbz", page: 0, bookmarks: [] as number[]};
  const bridge = {
    dispatch(event: string) { events.push(JSON.parse(event).payload); return '{"ok":true}'; },
    getViewModel: () => JSON.stringify({data:{reader_progress:view}}),
  };
  let active = true;
  const first = (await restoreReaderProgress(bridge, launch, storage, () => active))!;
  view.page = 7;
  first.setPage(7);
  expect(first.returnPage()).toBe(7);
  view.bookmarks.push(7);
  first.toggle(7);
  active = false;
  first.setPage(2);
  expect(first.returnPage()).toBe(undefined);
  expect(events.length).toBe(3);
  expect(rows.get("rossi.reader.v1:/x.cbz")).toBe(JSON.stringify(view));
  const next = (await restoreReaderProgress(bridge, launch, storage, () => true))!;
  expect(events.at(-1)).toEqual({action:"open", key:"/x.cbz",restored:JSON.stringify(view)});
  expect(next.descriptor.page).toBe(7);
  expect(next.bookmarked(7)).toBe(true);
  view.key = "/another.cbz";
  expect(next.returnPage()).toBe(undefined);
  expect(await restoreReaderProgress(bridge, launch, storage, () => false)).toBeNull();
  expect(events.length).toBe(4);
});

test("breezeComic launch constructs zero-copy descriptor, chapter key, and opens native session", () => {
  const validPic = "venire-breeze://pic?d=eyJwIjoiam0iLCJ1IjoiaHR0cHM6Ly9leGFtcGxlLmNvbS8xLmpwZyJ9";
  expect(
    breezeComicReaderLaunch({
      title: "Comic A",
      pluginId: "jm",
      comicId: "9001",
      chapterId: "ch-1",
      chapterTitle: "第 1 话",
      chapterOrder: 1,
      chapters: [{ chapterId: "ch-1", title: "第 1 话", order: 1 }],
      pages: ["data:image/png;base64,123"],
    }),
  ).toBeNull();

  const launch = breezeComicReaderLaunch({
    title: "Comic A",
    artist: "Author X",
    pluginId: "jm",
    comicId: "9001",
    chapterId: "ch-2",
    chapterTitle: "第 2 话",
    chapterOrder: 2,
    chapters: [
      { chapterId: "ch-1", title: "第 1 话", order: 1 },
      { chapterId: "ch-2", title: "第 2 话", order: 2 },
    ],
    pages: [validPic, "https://example.com/2.jpg"],
    requested: 1,
  })!;
  expect(launch.title).toBe("Comic A · 第 2 话");
  expect(launch.count).toBe(2);
  expect(launch.source.kind).toBe("breezeComic");

  const dispatched: unknown[] = [];
  const progress = openReaderProgress(
    {
      dispatch: (raw) => {
        dispatched.push(JSON.parse(raw));
        return '{"ok":true}';
      },
      getViewModel: () =>
        '{"data":{"reader_progress":{"key":"breeze:jm:9001:ch-2","page":1,"bookmarks":[]}}}',
    },
    launch,
  );
  expect(dispatched).toEqual([
    {
      domain: "reader_progress",
      payload: { key: "breeze:jm:9001:ch-2", action: "open", requested: 1, count: 2 },
    },
  ]);
  expect(progress.descriptor.kind).toBe("breezeComic");
  expect(progress.descriptor.page).toBe(1);

  const calls: unknown[] = [];
  const facade = {
    open(source) { calls.push(source); return 7; },
    setFit(fit) { calls.push(fit); },
    zoomTo(zoom) { calls.push(zoom); },
    close() { calls.push("close"); },
  } as RossiReaderFacade;
  const session = openReaderSession(facade, progress.descriptor)!;
  expect(calls).toEqual([progress.descriptor, "original", 1]);
  session.dispose();
  expect(calls.at(-1)).toBe("close");
});

test("external Reader originals keep the provider key and per-file request context", () => {
  const src = "https://cdn.example.org/image.jpg";
  const headers = {Referer:"https://site.example.org/"};
  const source = artworkReaderLaunch({...art, sourceLabel:"Display name", pageCount:1,
    originalFileUrls:[src], mediaItems:[{kind:"image", mediaKey:"external:1", siteKey:"danbooru",
      src, headers, postId:"1"}]} as LivePtiloArtwork)?.source;
  expect(source).toMatchObject({kind:"ptilo", sourceId:"danbooru", pages:[{src, headers}]});
});

test("matched-only local archive opens do not read or overwrite full-archive progress", async () => {
  const launch = {
    title: "vol1.cbz",
    source: {
      kind: "local" as const,
      path: "/books/vol1.cbz",
      initialPageName: "03.png",
      matchedPages: ["03.png", "07.png"],
    },
  };
  let reads = 0;
  let writes = 0;
  const storage = {
    async getItem() {
      reads += 1;
      return JSON.stringify({ key: "/books/vol1.cbz", page: 42, bookmarks: [1] });
    },
    async setItem() {
      writes += 1;
    },
  };
  const events: unknown[] = [];
  const handle = (await restoreReaderProgress(
    {
      dispatch: (raw) => {
        events.push(JSON.parse(raw).payload);
        return '{"ok":true}';
      },
      getViewModel: () =>
        JSON.stringify({ data: { reader_progress: { key: "matched:/books/vol1.cbz", page: 0, bookmarks: [] } } }),
    },
    launch,
    storage,
    () => true,
  ))!;
  expect(reads).toBe(0);
  expect(handle.descriptor.page).toBe(0);
  expect(events).toEqual([
    { key: "matched:/books/vol1.cbz", action: "open", requested: 0 },
  ]);
  handle.setPage(1);
  expect(writes).toBe(0);
});

test("ptilo and local launches drive Crux rossi_reader_session and download ReaderActivityGate", async () => {
  const { resolveReaderSessionTarget } = await import("./readerLaunch");
  const {
    closeRossiReaderSession,
    openRossiReaderSession,
    setRossiStateFacadeForTest,
    turnRossiReaderPage,
  } = await import("../rossiCruxBridge");

  const events: Array<{ domain: string; payload: Record<string, unknown> }> = [];
  setRossiStateFacadeForTest({
    dispatch: (raw) => {
      events.push(JSON.parse(raw));
      return '{"ok":true,"changed":true,"revision":1}';
    },
    getViewModel: () => '{"data":{}}',
  });
  try {
    const ptiloLaunch = artworkReaderLaunch({
      ...art,
      pageCount: 2,
      pageUrls: [
        "https://i.pximg.net/img-original/a.jpg",
        "https://i.pximg.net/img-original/b.jpg",
      ],
    })!;
    const ptiloTarget = resolveReaderSessionTarget(ptiloLaunch);
    expect(ptiloTarget).toEqual({ uniqueKey: "ptilo:pixiv:pixiv:712", chapterId: "ptilo" });

    openRossiReaderSession({
      uniqueKey: ptiloTarget.uniqueKey,
      chapterId: ptiloTarget.chapterId,
      pageIndex: 0,
    });
    turnRossiReaderPage(1);
    closeRossiReaderSession();

    const localLaunch = downloadReaderLaunch({
      title: "vol1",
      status: "completed",
      targetPath: "/books/vol1.cbz",
    })!;
    const localTarget = resolveReaderSessionTarget(localLaunch);
    expect(localTarget).toEqual({ uniqueKey: "local:/books/vol1.cbz", chapterId: "local" });

    openRossiReaderSession({
      uniqueKey: localTarget.uniqueKey,
      chapterId: localTarget.chapterId,
      pageIndex: 3,
    });
    closeRossiReaderSession();

    expect(events).toEqual([
      { domain: "rossi_download", payload: { op: "set_reader_active", active: true } },
      {
        domain: "rossi_reader_session",
        payload: {
          op: "open_book",
          unique_key: "ptilo:pixiv:pixiv:712",
          chapter_id: "ptilo",
          page_index: 0,
          shelf_context_keys: [],
        },
      },
      { domain: "rossi_reader_session", payload: { op: "turn_page", page_index: 1 } },
      { domain: "rossi_download", payload: { op: "set_reader_active", active: false } },
      { domain: "rossi_reader_session", payload: { op: "close_book" } },
      { domain: "rossi_download", payload: { op: "set_reader_active", active: true } },
      {
        domain: "rossi_reader_session",
        payload: {
          op: "open_book",
          unique_key: "local:/books/vol1.cbz",
          chapter_id: "local",
          page_index: 3,
          shelf_context_keys: [],
        },
      },
      { domain: "rossi_download", payload: { op: "set_reader_active", active: false } },
      { domain: "rossi_reader_session", payload: { op: "close_book" } },
    ]);
  } finally {
    setRossiStateFacadeForTest(undefined);
  }
});
