import { afterEach, expect, test } from "bun:test";
import { breezeComicReaderLaunch, restoreReaderProgress } from "./ptilo/readerLaunch";
import { normalizeWorkspaceRecord } from "./ptiloBackendCodec";
import { restoredWorkspaceId, workspaceList } from "./specialWorkspaces";
import {
  aggregateSearchBreeze, fetchBreezeHomeTabs, fetchBreezeScene, fetchBreezeComicDetail,
  fetchBreezeChapterPages, normalizeComicSummary, recordBreezeReadingProgress, setBreezeFacadeForRuntime,
  setBreezeFavorite, loadRossiPreferences, saveRossiThumbnailStrip, saveRossiReaderPreferences,
} from "./rossiBackend";
import { VenireBreezePictureUrl } from "./flutter_parity/venire_source_contracts/breeze_plugin_bridge";

test("single desktop aggregator, legacy plugin restoration and mobile Telegram exclusion", () => {
  const records = ["ptilo", "breeze.old", "rossi", "telegram", "rossi"].map(id => normalizeWorkspaceRecord({id}));
  const desktop = workspaceList(records, true);
  expect(desktop.map(w => w.id)).toEqual(["ptilo", "rossi", "telegram"]);
  expect(restoredWorkspaceId("breeze.old", desktop)).toBe("rossi");
  expect(workspaceList(records, false).map(w => w.id)).toEqual(["ptilo", "rossi"]);
  expect(workspaceList(records.slice(0,1), true).map(w => w.id)).toEqual(["ptilo","rossi","telegram"]);
});

afterEach(() => setBreezeFacadeForRuntime(null));
test("Breeze scene, plugin args, sorted detail, resume, image reference and mutations", async () => {
  const reply = (data: unknown) => JSON.stringify({ok:true,data});
  const mutations: [string,Record<string,unknown>][] = [];
  const request = {fnPath:"ranking",core:{rank:"day"},extern:{locale:"zh"}};
  const item = {id:"book",title:"Test",cover:{url:"image.png"},extern:{item:1}};
  const facade = {
    initStorage: () => reply({}),
    callPlugin: async (_id: string, fn: string, raw: string) => {
      const args = JSON.parse(raw);
      if (fn.endsWith("PagesBundle")) return reply({data:{pages:[],tabs:[{scene:{body:{request}}}]}});
      if (fn === "ranking") {
        expect(args).toEqual({rank:"day",page:2,extern:{locale:"zh"}});
        return reply({data:{items:[item],paging:{totalPages:2}}});
      }
      if (fn === "getComicDetail") {
        expect(args).toEqual({comicId:"book",extern:{item:1}});
        return reply({data:{normal:{comicInfo:item,eps:[
          {id:"c2",order:2},{id:"c1",order:1,requestId:"net1",storageChapterId:"disk1",extern:{section:1}},
        ]}}});
      }
      expect(fn).toBe("getChapter");
      expect(args.chapterId).toBe("net1");
      expect(args.extern).toEqual({section:1});
      return reply({data:{chapter:{pages:[{path:"1.png",fileServer:"https://example.org"}]}}});
    },
    resolvePictureFile: async () => reply({path:"/tmp/cover.png"}),
    bookshelfQuery: (op:string) => reply(op==="histories.get" ? {chapterId:"c2",pageIndex:9} : [{chapterId:"c1"}]),
    bookshelfMutate: (op:string,raw:string) => { mutations.push([op,JSON.parse(raw)]); return reply({}); },
    aggregateSearch: async (raw:string) => {
      expect(JSON.parse(raw).maskedKeywords).toEqual(["hidden"]);
      return reply({outcomes:[{pluginId:"p",ok:true,items:[item]},{pluginId:"q",ok:false,error:"timeout"}]});
    },
  };
  setBreezeFacadeForRuntime(facade as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  const tabs = await fetchBreezeHomeTabs("p");
  if (!tabs.ok) throw Error(tabs.error);
  const result = await fetchBreezeScene("p", tabs.tabs[0].scene!, 2);
  expect(result.more).toBe(false);
  const {detail} = await fetchBreezeComicDetail(result.items[0]);
  expect(detail.lastReadPageIndex).toBe(9);
  expect(detail.pageImages).toEqual(["file:///tmp/cover.png"]);
  expect(detail.chapters?.map(ch => ch.chapterId)).toEqual(["c1","c2"]);
  const pages = await fetchBreezeChapterPages({pluginId:"p",comicId:"book",...detail.chapters![0]});
  if (!pages.ok) throw Error(pages.error);
  expect(VenireBreezePictureUrl.tryDecode(pages.pages[0])?.storageChapterId).toBe("disk1");
  expect(normalizeComicSummary("p",{id:34,comicId:"book"}).comicId).toBe("book");
  expect(setBreezeFavorite(detail,true)).toBe(true);
  expect(recordBreezeReadingProgress({pluginId:"p",comicId:"book",title:"Test",chapterId:"c1",chapterTitle:"One",chapterOrder:1,pageIndex:3})).toBe(true);
  expect(mutations.map(([op])=>op)).toEqual(["favorites.save","reader.progress"]);
  const results = await aggregateSearchBreeze({keyword:"test",pluginIds:["p","q"],maskedKeywords:["hidden"]});
  expect(results.ok && results.outcomes.map(o=>o.ok)).toEqual([true,false]);
});

test("Rossi downloads open directly and a failed online detail can use the same local chapter", async () => {
  const reply = (data: unknown) => JSON.stringify({ok:true,data});
  let calls = 0;
  const facade = {
    initStorage: (raw: string) => {
      expect(Object.keys(JSON.parse(raw))).toEqual(["appVersion"]);
      return reply({});
    },
    callPlugin: async () => { calls++; throw new Error("offline"); },
    bookshelfQuery: (op:string, raw:string) => {
      const {source,comicId,chapterId} = JSON.parse(raw);
      if (op === "downloads.chapters") {
        expect([source,comicId]).toEqual(["plugin","comic"]);
        return reply([{chapterId:"c1", chapterTitle:"First", order:1,
          files:chapterId === "c1" ? ["/tmp/p1","/tmp/p2"] : null}]);
      }
      if (op === "histories.get") return reply({chapterId:"c1",pageIndex:1});
      return reply(null);
    },
  };
  setBreezeFacadeForRuntime(facade as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  for (const offline of [true,false]) {
    const summary = normalizeComicSummary("plugin",{comicId:"comic",title:"Book",offline});
    const {detail} = await fetchBreezeComicDetail(summary);
    expect(detail.lastReadPageIndex).toBe(1);
    expect(detail.pageImages).toEqual(["file:///tmp/p1"]);
    expect(detail.downloadedChapterIds).toEqual(["c1"]);
    expect(await fetchBreezeChapterPages({pluginId:"plugin",comicId:"comic",chapterId:"c1"}))
      .toEqual({ok:true,pages:["/tmp/p1","/tmp/p2"]});
    expect(calls).toBe(offline ? 0 : 1);
  }
});

test("Breeze uses Rossi progress even with a stale NSH bookmark snapshot", async () => {
  const launch = breezeComicReaderLaunch({pluginId:"demo",comicId:"b",title:"Demo",
    chapterId:"1",chapterTitle:"One",chapterOrder:1,chapters:[],pages:["/a","/b","/c"],requested:1})!;
  const view = {key:"breeze:demo:b:1",page:2,bookmarks:[2]};
  const writes: string[] = [];
  const storage = {
    getItem: async () => JSON.stringify(view),
    setItem: async (_:string,value:string) => {writes.push(value);},
  };
  const bridge = {
    dispatch(raw:string) {
      const {payload} = JSON.parse(raw);
      if (payload.action === "open") view.page = payload.requested ?? JSON.parse(payload.restored).page;
      if (payload.action === "page") view.page = payload.page;
      return '{"ok":true}';
    },
    getViewModel: () => JSON.stringify({data:{reader_progress:view}}),
  };
  const current = await restoreReaderProgress(bridge,launch,storage,()=>true);
  expect(current?.descriptor.page).toBe(1);
  current?.setPage(2);
  expect(writes).toHaveLength(0);
  const fresh = await restoreReaderProgress(bridge,{...launch,requested:undefined},storage,()=>true);
  expect(fresh?.descriptor.page).toBe(0);
  expect(fresh?.bookmarked(2)).toBe(true);
});

test("Breeze chapter video preserves headers and does not use picture decoding",async()=>{
  const reply=(data:unknown)=>JSON.stringify({ok:true,data});
  setBreezeFacadeForRuntime({
    initStorage:()=>reply({}), bookshelfQuery:()=>reply([]),
    callPlugin:async()=>reply({data:{chapter:{pages:[
      {fileServer:"https://example.org",path:"1.png"},
      {fileServer:"https://example.org",path:"/media",mimeType:"video/mp4",headers:{Referer:"https://example.org/"}},
    ]}}}),
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  const book={pluginId:"b",comicId:"c",chapterId:"chapter"};
  const chapter=await fetchBreezeChapterPages(book);
  if(!chapter.ok)throw Error();
  const launch=breezeComicReaderLaunch({...book,...chapter, title:"A",chapterOrder:0,chapterTitle:"1",chapters:[]})!;
  expect(launch.mediaItems?.[0].src.startsWith("venire-breeze://")).toBe(true);
  expect(launch.mediaItems?.[1].src).toBe("https://example.org/media");
  expect(launch.mediaItems?.[1].kind).toBe("video");
  expect(launch.mediaItems?.[1].headers?.Referer).toBe("https://example.org/");
});

test("strip toggles update the global Rossi record, failed saves leave it unchanged", () => {
  let showThumbnailStrip = false;
  let fail = false;
  const facade = {
    initStorage: () => JSON.stringify({ok:true}),
    bookshelfQuery: (op:string) => {
      expect(op).toBe("rossi.preferences");
      return JSON.stringify({ok:true, data:{showThumbnailStrip, thumbnailStripOriginalAspectRatio:true}});
    },
    bookshelfMutate: (op:string, raw:string) => {
      expect(op).toBe("rossi.thumbnailStrip");
      if (fail) return JSON.stringify({ok:false});
      showThumbnailStrip = JSON.parse(raw).showThumbnailStrip;
      return JSON.stringify({ok:true, data:true});
    },
  };
  setBreezeFacadeForRuntime(facade as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  expect(loadRossiPreferences("a:1").showThumbnailStrip).toBe(false);
  expect(saveRossiThumbnailStrip(true)).toBe(true);
  expect(loadRossiPreferences("b:2")).toMatchObject({showThumbnailStrip:true, thumbnailStripOriginalAspectRatio:true});
  fail = true;
  expect(saveRossiThumbnailStrip(false)).toBe(false);
  expect(loadRossiPreferences().showThumbnailStrip).toBe(true);
});

test("Breeze bare chapter image URLs use the plugin with chapter identity and retain video URLs", async () => {
  const reply=(data:unknown)=>JSON.stringify({ok:true,data});
  const pages=["https://cdn.invalid/a.png?signature=test","https://cdn.invalid/b.mp4","/tmp/download"];
  setBreezeFacadeForRuntime({
    initStorage:()=>reply({}), bookshelfQuery:()=>reply([]),
    callPlugin:async()=>reply({data:{chapter:{pages}}}),
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  const result=await fetchBreezeChapterPages({pluginId:"demo",comicId:"book",chapterId:"1",requestId:"remote",storageChapterId:"local"});
  if (!result.ok) throw Error(result.error);
  expect(VenireBreezePictureUrl.tryDecode(result.pages[0])).toMatchObject({
    pluginId:"demo",cartoonId:"book",chapterId:"remote",storageChapterId:"local",pictureType:"comic",url:pages[0],
  });
  expect(result.pages.slice(1)).toEqual(pages.slice(1));
});

test("reader settings submit one sparse book-aware patch and propagate storage errors", () => {
  const calls: unknown[] = [];
  setBreezeFacadeForRuntime({
    initStorage: () => JSON.stringify({ok:true}),
    bookshelfMutate: (op:string, raw:string) => {
      calls.push([op, JSON.parse(raw)]);
      return JSON.stringify({ok:calls.length === 1});
    },
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
  const patch = {readerFitMode:"contain", readMode:2, doublePageMode:false} as const;
  expect(saveRossiReaderPreferences("p:b",patch)).toBe(true);
  expect(saveRossiReaderPreferences("",{bottomBarPinned:false})).toBe(false);
  expect(calls).toEqual([
    ["rossi.readerSettings", {uniqueKey:"p:b",patch}],
    ["rossi.readerSettings", {uniqueKey:"",patch:{bottomBarPinned:false}}],
  ]);
});
