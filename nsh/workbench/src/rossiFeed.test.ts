import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  aggregateSearchBreeze, breezeCardInfo, fetchBreezeComicDetail, fetchBreezeComments,
  normalizeComicSummary, releaseBreezeCard, rossiHighlights, setBreezeFacadeForRuntime,
} from "./rossiBackend";
import { asArtwork } from "./rossiArtwork";
import { comicMetadata, rossiTagSearch } from "./rossiDetail";

const ok = (data: unknown) => JSON.stringify({ok:true, data});
function setup(overrides: Record<string, unknown>) {
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    bookshelfQuery: () => ok([]),
    ...overrides,
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
}
afterEach(() => setBreezeFacadeForRuntime(null));

test("scenes, sections, grids and grouped or merged results use the recommendation page", () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
  const feed = read("../pages/rossi/RossiFeed.tsx");
  const scene = read("../pages/rossi/RossiScene.tsx");
  const search = read("../pages/rossi/RossiSearchPage.tsx");
  const scheme = read("../../packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx");
  expect(feed).toContain("<PtiloRecommendPage embeddedFeed");
  expect(feed).toContain("BoardSettings()");
  expect(feed + search + scene + scheme).not.toMatch(/PtiloMasonryGrid|ConfiguredArtworkCard|renderComicCard|RossiComicGrid/);
  expect(scheme.match(/props.renderComics\(/g)).toHaveLength(2);
  expect(scene).toContain("renderComics=");
  const results = search.match(/<RossiFeed\b[^>]*\/>/g) ?? [];
  expect(results).toHaveLength(2);
  for (const feed of results) expect(feed).toContain("layout={layout}");
  expect(results.some(feed => feed.includes("items={o.items}"))).toBe(true);
  expect(results.some(feed => feed.includes("items={mergedItems()}"))).toBe(true);
  expect(search).toContain("showHeader={o === firstGroup()}");
});

test("only the complete legacy placeholder tuple is treated as missing list metadata", () => {
  const metadata = [{type:"author",value:[{name:"example-author"}]},
    {type:"tags",value:[{name:"example"},{name:"placeholder"}]}];
  const raw = normalizeComicSummary("p",{id:"book",metadata});
  expect([raw.author,raw.tags]).toEqual(["",[]]);
  expect(normalizeComicSummary("p",{id:"book",metadata:metadata.slice(1)}).tags)
    .toEqual(["example","placeholder"]);
});

test("bracketed artists survive metadata decoding and categories alone still need tags", () => {
  const metadata = JSON.stringify([{type:"categories",value:["Series"]}]);
  for (const author of ["[Studio]", "[123]"]) {
    const book = normalizeComicSummary("p", {id:1, author, metadata});
    expect(book.author).toBe(author);
    expect(book.tags).toEqual(["Series"]);
    expect(book.hasTags).toBe(false);
    const full = normalizeComicSummary("p", {...book.raw,tags:["Sky"]});
    expect(full.tags).toEqual(["Series","Sky"]);
    expect(full.hasTags).toBe(true);
    const card = asArtwork(book, "", {artist:"Coauthor"});
    expect(card.artistName).toBe(author);
    expect(card.artistRelation).toBe("neutral");
    expect(card.tags?.[0]).toMatchObject({name:"Coauthor",kind:"favorite"});
  }
});

test("shared artwork keeps native sizes, source IDs, favorite labels and the original tag action", async () => {
  const metadata = [
    {type:"tag:artist",value:[{name:"A",onTap:{type:"openSearch",payload:{keyword:"artist:A"}}}]},
    {type:"tag:other",name:"社團",value:["Studio"]},
    {type:"uploader",value:[{name:"Uploader"}]},
    {type:"tags",value:[{name:"word"},{name:"night",onTap:{type:"openSearch",
      payload:{pluginId:"other",keyword:"tag:night",extern:{mode:"exact"}}}}]},
  ];
  const book = normalizeComicSummary("plugin",{id:"1",title:"Example",cover:{width:300,height:409},metadata});
  expect(comicMetadata({metadata}).actions.get("A")?.keyword).toBe("artist:A");
  expect(comicMetadata({metadata:JSON.stringify(metadata)}).circles).toEqual(["Studio"]);
  setup({
    cardHighlights:async (s:string) => {
      const [entry] = JSON.parse(s).items;
      expect(entry.artists).toEqual(["A"]);
      expect(entry.circles).toEqual(["Studio"]);
      return ok([{tags:["night"],labels:{night:"Night sky"},artist:"A"}]);
    },
    callPlugin:async () => ok({data:{normal:{comicInfo:book.raw,allowComments:true,eps:[{id:"ep-1"}]}}}),
    aggregateSearch:async (s:string) => {
      const {pluginIds,extraArgs}=JSON.parse(s);
      expect(extraArgs).toEqual(pluginIds.length===1 ? {mode:"exact"} : undefined);
      return ok({outcomes:[]});
    },
  });
  const card = asArtwork(book, "file:///cover", (await rossiHighlights([book]))[0]);
  expect([card.width,card.height,card.id]).toEqual([300,409,"breeze:plugin:1"]);
  expect(card.tags?.[0]).toEqual({name:"night",label:"Night sky",kind:"favorite"});
  expect([card.artistName,card.artistRelation,card.authorFollowed]).toEqual(["A","bookmarked",false]);
  const {detail}=await fetchBreezeComicDetail(book);
  expect(detail.tags?.[1].tone).toBe("favorite");
  expect(detail.tags?.map(tag => tag.label)).toEqual(["word","night","A","Studio"]);
  expect(rossiTagSearch(detail,"A")?.keyword).toBe("artist:A");
  expect(detail.breezeComments).toBe(true);
  const action=rossiTagSearch(detail,"night")!;
  expect(action).toEqual({pluginId:"plugin",keyword:"tag:night",extern:{mode:"exact"}});
  for (const pluginIds of [["plugin"],["plugin","second"]]) {
    await aggregateSearchBreeze({keyword:action.keyword!,extraArgs:action.extern,pluginIds});
  }
});

test("card and detail share a single in-flight request, without side effects or sticky failures",async () => {
  let calls=0;
  const book=normalizeComicSummary("p",{id:10,title:"Example"});
  setup({
    callPlugin:async () => {
      if (++calls===1) throw Error("offline");
      return ok({data:{normal:{comicInfo:{creator:{name:"A"},tags:["night"]},eps:[{id:"ep-1"}]}}});
    },
    bookshelfMutate:() => { throw Error("unexpected write"); },
  });
  await expect(breezeCardInfo(book)).rejects.toThrow("offline");
  const [card,{detail}]=await Promise.all([breezeCardInfo(book),fetchBreezeComicDetail(book)]);
  expect(calls).toBe(2);
  expect(card.author).toBe(detail.artistName);
  expect(card.tags).toEqual(["night"]);
  expect(detail.breezeComments).toBe(false);
  releaseBreezeCard(book);
  await breezeCardInfo(book);
  expect(calls).toBe(3);
});

test("comment response distinguishes empty, failure and paged replies", async () => {
  const row={id:"1",author:{name:"A"},content:"body",replies:[{id:"2",author:{name:"B"},content:"reply"}]};
  setup({callPlugin:async (_id:string,fn:string,raw:string) => {
    expect(fn).toBe("getCommentFeed");
    const page=JSON.parse(raw).page;
    return ok({data:page===3 ? {} : {items:page===1 ? [row] : [],paging:{hasReachedMax:page!==1}}});
  }});
  const first=await fetchBreezeComments("p","id",1);
  expect(first.more).toBe(true);
  expect(first.comments[0].replies?.[0].text).toBe("reply");
  expect(await fetchBreezeComments("p","id",2)).toMatchObject({comments:[],more:false});
  await expect(fetchBreezeComments("p","id",3)).rejects.toThrow();
});

test("long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies", async () => {
  const books = Array.from({length:100}, (_,id) => normalizeComicSummary("p",{id,title:"Test"}));
  let calls = 0;
  setup({callPlugin:async () => {
    if (++calls===1) return ok({data:{}});
    return ok({data:{normal:{comicInfo:{tags:["sky"]},eps:[{id:"ep-1"}]}}});
  }});
  await expect(breezeCardInfo(books[0])).rejects.toThrow();
  for (const book of books) await breezeCardInfo(book);
  expect(calls).toBe(101);
  await breezeCardInfo(books[99]);
  expect(calls).toBe(101);
  await breezeCardInfo(books[0]);
  expect(calls).toBe(102);
});
