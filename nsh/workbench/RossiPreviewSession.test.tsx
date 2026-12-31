import { expect, test } from "nsh/test";
import { createImageDetail } from "./src/ptilo/imageDetail";
import { asArtwork } from "./src/rossiArtwork";
import { VenireBreezePictureUrl } from "./src/flutter_parity/venire_source_contracts/breeze_plugin_bridge";
import {
  breezeCardInfo, fetchBreezeComicDetail, normalizeComicSummary, setBreezeFacadeForRuntime,
} from "./src/rossiBackend";

const ok = (data: unknown) => JSON.stringify({ok:true, data});
const book = () => normalizeComicSummary("demo", {
  id:"7", cover:"/cover", extern:{entry:1, mode:"list"},
});
async function flush() {
  for (let i = 0; i < 18; i++) await Promise.resolve();
}

function setup(call: (fn: string, args: Record<string, unknown>) => Promise<string>,
               resolve: (path: string) => Promise<string>) {
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    bookshelfQuery: () => ok([]),
    callPlugin: (_: string, fn: string, args: string) => call(fn, JSON.parse(args)),
    resolvePictureFile: (url: string) => {
      const pic = VenireBreezePictureUrl.tryDecode(url)!;
      if (pic.chapterId !== "preview" || pic.pictureType !== "comic" || pic.cartoonId !== "7") {
        throw Error("Wrong preview reference");
      }
      return resolve(pic.path);
    },
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
}

test("Rossi opens cover first, preloads the preview window, appends once and retains comments", async () => {
  const requests: Record<string, unknown>[] = [];
  const files: string[] = [];
  let fail = true;
  setup(async (fn, args) => {
    if (fn === "getComicDetail") return ok({data:{normal:{
      comicInfo:{id:"7"}, eps:[{id:"ch"}], allowComments:true, preview:{enabled:true,extern:{mode:"thumb"}},
    }}});
    if (fn === "getCommentFeed") return ok({data:{items:[{id:"comment",content:"text"}]}});
    if (fn !== "getPreview") throw Error(fn);
    requests.push(args);
    const ids = args.page === 1 ? [1,2,3,4,5,6] : [6,7];
    return ok({extern:{cursor:"more"}, data:{preview:{
      items:ids.map(id => ({id, thumbnail:{path:String(id)}})),
      paging:{page:args.page, pages:2},
    }}});
  }, async path => {
    files.push(path);
    if (path === "2" && fail) throw Error("offline");
    return ok({path:"/" + path});
  });
  const session = createImageDetail();
  try {
    const entry = book();
    await breezeCardInfo(entry);
    const {comic, detail} = await fetchBreezeComicDetail(entry);
    expect(requests.length).toBe(0);
    session.open(asArtwork(comic), false, detail);
    expect(session.image(0)).toBe("/cover");
    expect(requests).toEqual([{comicId:"7", page:1, extern:{entry:1,mode:"thumb"}}]);
    await flush();
    expect(files).toEqual(["1","2","3"]);
    expect(session.data()?.pageCount).toBe(7);
    expect(session.failed(2)).toBe(true);
    fail = false;
    session.retryImage(2);
    session.preloadThumbnails([3,4,4,5]);
    await flush();
    expect(files).toEqual(["1","2","3","2","4","5"]);
    expect(session.image(2)).toBe("file:///2");
    session.select(6);
    session.select(5);
    session.select(6);
    await flush();
    expect(requests.length).toBe(2);
    expect(requests[1]).toEqual({comicId:"7", page:2, extern:{cursor:"more"}});
    expect(session.data()?.pageCount).toBe(8);
    expect(session.data()?.comments?.[0].id).toBe("comment");
    expect(session.page()).toBe(6);
    expect(session.image(7)).toBe("file:///7");
    expect(session.image(0)).toBe("/cover");
  } finally {
    session.close();
    setBreezeFacadeForRuntime(null);
  }
});

test("Rossi preview retries the same page, ignores stale responses and respects explicit opt-out", async () => {
  let release!: (s: string) => void;
  let calls = 0;
  let disabled = false;
  setup(async fn => {
    if (fn === "getComicDetail") return ok({data:{normal:{
      comicInfo:{id:"7",extern:{preview:{enabled:true}}},
      preview:disabled ? {enabled:false} : {},
    }}});
    calls++;
    if (calls === 1) return new Promise(resolve => { release = resolve; });
    if (calls === 2) throw Error("timeout");
    return ok({items:[{image:{path:"new"}}]});
  }, async path => ok({path:"/" + path}));
  const session = createImageDetail();
  try {
    const {comic, detail} = await fetchBreezeComicDetail(book());
    session.open(asArtwork(comic), false, detail);
    session.close();
    session.open(asArtwork(comic), false, detail);
    await flush();
    expect(session.detail()).toBe("failed");
    expect(session.image(0)).toBe("/cover");
    session.retrySession();
    await flush();
    release(ok({items:[{path:"old"}]}));
    await flush();
    expect(session.data()?.pageCount).toBe(2);
    expect(session.image(1)).toBe("file:///new");
    disabled = true;
    const off = await fetchBreezeComicDetail(book());
    session.open(asArtwork(off.comic), false, off.detail);
    await flush();
    expect(calls).toBe(3);
    expect(session.data()?.pageCount).toBe(1);
  } finally {
    session.close();
    setBreezeFacadeForRuntime(null);
  }
});

test("Rossi without a cover uses the first preview as slot zero and discards a late image", async () => {
  let release!: (s: string) => void;
  let calls = 0;
  setup(async fn => {
    if (fn === "getComicDetail") return ok({data:{normal:{
      comicInfo:{id:"7"}, extern:{preview:{enabled:true}},
    }}});
    calls++;
    return ok({data:{items:[{path:"first"}, {path:"late"}], paging:{pages:1}}});
  }, path => path === "first" ? Promise.resolve(ok({path:"/first"})) :
    new Promise(resolve => { release = resolve; }));
  const session = createImageDetail();
  try {
    const {comic, detail} = await fetchBreezeComicDetail(normalizeComicSummary("demo", {id:"7"}));
    session.open(asArtwork(comic), false, detail);
    await flush();
    expect(session.image(0)).toBe("file:///first");
    expect(session.data()?.pageCount).toBe(2);
    session.open(asArtwork(comic), false, {...detail, breezePreviewExtern:undefined, pageImages:["/other"]});
    release(ok({path:"/late"}));
    await flush();
    expect(calls).toBe(1);
    expect(session.image(0)).toBe("/other");
    expect(session.image(1)).toBeUndefined();
  } finally {
    session.close();
    setBreezeFacadeForRuntime(null);
  }
});
