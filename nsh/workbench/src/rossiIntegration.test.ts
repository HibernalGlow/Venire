import { afterEach, expect, test } from "bun:test";
import { normalizeWorkspaceRecord } from "./ptiloBackendCodec";
import { restoredWorkspaceId, workspaceList } from "./specialWorkspaces";
import {
  aggregateSearchBreeze, fetchBreezeHomeTabs, fetchBreezeScene, fetchBreezeComicDetail,
  fetchBreezeChapterPages, normalizeComicSummary, recordBreezeReadingProgress, setBreezeFacadeForRuntime,
  setBreezeFavorite,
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
