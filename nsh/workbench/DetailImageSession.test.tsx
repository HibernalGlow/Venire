import { setVenireLocale } from "../packages/venire-ui/src/i18n/nsh_i18n";
import { buildBaseDetailData } from "./src/ptiloBackendCodec";
import { expect, test } from "nsh/test";
import { createImageDetail } from "./src/ptilo/imageDetail";
import type { LivePtiloArtwork } from "./src/ptiloBackend";

setVenireLocale("zh-CN");

const MOCK_ART: LivePtiloArtwork = {
  id: "pixiv:12345",
  illustId: 12345,
  title: "温室之光",
  artistName: "TestArtist",
  artistHandle: "@test",
  artistInitial: "T",
  artistAccentHex: "#3186FF",
  sourceLabel: "Pixiv",
  pageCount: 2,
  pagePreviewUrls: [],
  previewUrl: "",
  cover: "",
  pageUrls: ["https://example.invalid/p0.jpg", "https://example.invalid/p1.jpg"],
  tags: [],
  views: 100,
  bookmarks: 20,
  publishDate: "2026-12-28",
  resolution: "1200×1600",
} as unknown as LivePtiloArtwork;

async function flush() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
  }
}

test("imageDetail session error retry, comments failure/empty & cover retry (NSH-4 R30)", async () => {
  let detailFails = true;
  let commentsFails = true;
  let imgFails = true;

  const session = createImageDetail({
    detail: async () => {
      if (detailFails) throw new Error("network down");
      return {
        data: {
          id: MOCK_ART.id,
          title: MOCK_ART.title,
          artistName: MOCK_ART.artistName,
          artistHandle: `@${MOCK_ART.authorId}`,
          artistInitial: "T",
          sourceLabel: "Pixiv",
          pageCount: 2,
          tags: [],
          views: 100,
          bookmarks: 20,
          publishDate: "2026-12-28",
          resolution: "1200×1600",
        },
        slots: ["https://example.invalid/orig0.jpg", "https://example.invalid/orig1.jpg"],
      };
    },
    comments: async () => {
      if (commentsFails) throw new Error("comments timeout");
      return [];
    },
    image: async (url) => {
      if (imgFails) throw new Error("img fail");
      return `cached:${url}`;
    },
  });

  session.open(MOCK_ART, true);
  await flush();

  expect(session.detail()).toBe("failed");
  expect(session.sessionError()).toBe("详情加载失败");
  expect(session.commentsError()).toBe("评论加载失败");
  expect(session.coverLoadError()).toBe(true);

  // Retry session + comments + cover
  detailFails = false;
  commentsFails = false;
  imgFails = false;
  session.retrySession();
  await flush();

  expect(session.detail()).toBe("ready");
  expect(session.sessionError()).toBeNull();
  expect(session.comments()).toBe("ready");
  expect(session.commentsError()).toBeNull();
  expect(session.data()?.comments).toEqual([]);
  expect(session.coverLoadError()).toBe(false);
  expect(session.image(0)).toBe("cached:https://example.invalid/orig0.jpg");

  // Retry invalid index is a safe no-op
  session.retryImage(-1);
  session.retryImage(99);
  expect(session.page()).toBe(0);

  session.close();
  expect(session.data()).toBeNull();
  expect(session.sessionError()).toBeNull();
});

test("imageDetail ignores stale async responses after close (NSH-4 R30)", async () => {
  let resolveDetail!: (v: unknown) => void;
  const session = createImageDetail({
    detail: () =>
      new Promise((resolve) => {
        resolveDetail = resolve as (v: unknown) => void;
      }) as ReturnType<typeof createImageDetail> extends never ? never : Promise<never>,
    comments: async () => [],
    image: async () => null,
  });

  session.open(MOCK_ART, true);
  session.close();
  resolveDetail({
    data: {
      title: "stale",
      artistName: "stale",
      artistHandle: "@stale",
      artistInitial: "S",
      sourceLabel: "Pixiv",
      pageCount: 1,
      tags: [],
      views: 0,
      bookmarks: 0,
      publishDate: "2026-12-28",
      resolution: "100×100",
    },
    slots: ["https://example.invalid/stale.jpg"],
  });
  await flush();

  expect(session.data()).toBeNull();
  expect(session.detail()).toBe("idle");
});

test("R36 multi-page boundary clamping, select() out-of-range & zero-page safety", async () => {
  const session = createImageDetail({
    detail: async () => ({
      data: {
        id: "mp-test",
        title: "多页测试",
        artistName: "A",
        artistHandle: "@a",
        artistInitial: "A",
        sourceLabel: "Pixiv",
        pageCount: 3,
        tags: [],
        views: 1,
        bookmarks: 1,
        publishDate: "2026-12-28",
        resolution: "800×1200",
      },
      slots: [],
    }),
    comments: async () => [],
    image: async () => null,
  });

  // Offline multi-page art
  session.open(
    {
      ...MOCK_ART,
      pageCount: 3,
      pageUrls: ["u0", "u1", "u2"],
    } as unknown as LivePtiloArtwork,
    false,
  );
  session.select(-5);
  expect(session.page()).toBe(0);
  session.select(99);
  expect(session.page()).toBe(2);
  session.select(Number.NaN);
  expect(session.page()).toBe(2);
  session.close();
  expect(session.page()).toBe(0);
});

test("R40 rapid artwork switch discards stale detail/comments/image responses", async () => {
  const detailResolvers = new Map<number, (v: unknown) => void>();
  const commentsResolvers = new Map<number, (v: unknown) => void>();
  const imageResolvers = new Map<string, (v: string | null) => void>();

  const artA = { ...MOCK_ART, illustId: 1001, title: "作品 A", pageUrls: ["a0", "a1"] } as unknown as LivePtiloArtwork;
  const artB = { ...MOCK_ART, illustId: 1002, title: "作品 B", pageUrls: ["b0", "b1"] } as unknown as LivePtiloArtwork;

  const session = createImageDetail({
    detail: (work) =>
      new Promise((resolve) => {
        detailResolvers.set(work.illustId, resolve as (v: unknown) => void);
      }) as ReturnType<typeof createImageDetail> extends never ? never : Promise<never>,
    comments: (work) =>
      new Promise((resolve) => {
        commentsResolvers.set(work.illustId, resolve as (v: unknown) => void);
      }) as ReturnType<typeof createImageDetail> extends never ? never : Promise<never>,
    image: (url) =>
      new Promise((resolve) => {
        imageResolvers.set(url, resolve);
      }),
  });

  // Open A, then rapidly switch to B before A resolves.
  session.open(artA, true);
  session.open(artB, true);

  // Resolve A's detail & comments late -> must be ignored.
  detailResolvers.get(1001)?.({
    data: {
      id: "1001",
      title: "STALE_A",
      artistName: "A",
      artistHandle: "@a",
      artistInitial: "A",
      sourceLabel: "Pixiv",
      pageCount: 2,
      tags: [],
      views: 1,
      bookmarks: 1,
      publishDate: "2026-12-28",
      resolution: "100×100",
    },
    slots: ["https://example.invalid/a0.jpg", "https://example.invalid/a1.jpg"],
  });
  commentsResolvers.get(1001)?.([{ id: "c-stale", author: "Stale", body: "old" }]);
  await flush();

  expect(session.art()?.illustId).toBe(1002);
  expect(session.data()?.title).not.toBe("STALE_A");
  expect(session.data()?.comments).toBeUndefined();

  // Resolve B normally.
  detailResolvers.get(1002)?.({
    data: {
      id: "1002",
      title: "FRESH_B",
      artistName: "B",
      artistHandle: "@b",
      artistInitial: "B",
      sourceLabel: "Pixiv",
      pageCount: 2,
      tags: [],
      views: 99,
      bookmarks: 12,
      publishDate: "2026-12-28",
      resolution: "1200×1600",
    },
    slots: ["https://example.invalid/b0.jpg", "https://example.invalid/b1.jpg"],
  });
  commentsResolvers.get(1002)?.([{ id: "c-b", author: "B", body: "fresh" }]);
  await flush();

  expect(session.detail()).toBe("ready");
  expect(session.data()?.title).toBe("FRESH_B");
  expect(session.data()?.comments?.length).toBe(1);

  // Rapid page switches within B resolve cleanly without corrupting active page.
  session.select(1);
  session.select(0);
  session.select(1);
  imageResolvers.get("https://example.invalid/b0.jpg")?.("cached:b0");
  imageResolvers.get("https://example.invalid/b1.jpg")?.("cached:b1");
  await flush();

  expect(session.page()).toBe(1);
  expect(session.image(0)).toBe("cached:b0");
  expect(session.image(1)).toBe("cached:b1");
  session.close();
});

test("R40 comments refresh preserves existing list on pending & failure, and error banner dismiss", async () => {
  let commentsMode: "ok1" | "pending-fail" | "ok2" = "ok1";
  let rejectPending!: (err: unknown) => void;
  const oldRows = [
    { id: "c1", author: "Alice", text: "第一条评论", timestamp: "1m" },
  ];
  const newRows = [
    { id: "c1", author: "Alice", text: "第一条评论", timestamp: "1m" },
    { id: "c2", author: "Bob", text: "新评论", timestamp: "刚刚" },
  ];

  const session = createImageDetail({
    detail: async () => ({
      data: {
        id: "12345",
        title: "评论刷新测试",
        artistName: "A",
        artistHandle: "@a",
        artistInitial: "A",
        sourceLabel: "Pixiv",
        pageCount: 1,
        tags: [],
        views: 10,
        bookmarks: 2,
        publishDate: "2026-12-28",
        resolution: "800×800",
      },
      slots: ["https://example.invalid/p0.jpg"],
    }),
    comments: () => {
      if (commentsMode === "ok1") return Promise.resolve(oldRows);
      if (commentsMode === "pending-fail") {
        return new Promise((_resolve, reject) => {
          rejectPending = reject;
        });
      }
      return Promise.resolve(newRows);
    },
    image: async (url) => `cached:${url}`,
  });

  session.open(MOCK_ART, true);
  await flush();
  expect(session.comments()).toBe("ready");
  expect(session.data()?.comments?.length).toBe(1);

  // Trigger refresh that stays pending, then fails -> old list MUST remain intact.
  commentsMode = "pending-fail";
  session.retryComments();
  expect(session.isCommentsLoading()).toBe(true);
  expect(session.data()?.comments?.length).toBe(1);

  rejectPending(new Error("timeout"));
  await flush();
  expect(session.comments()).toBe("failed");
  expect(session.commentsError()).toBe("评论加载失败");
  expect(session.data()?.comments?.length).toBe(1);

  // Retry succeeds -> updates cleanly to 2 rows.
  commentsMode = "ok2";
  session.retryComments();
  await flush();
  expect(session.comments()).toBe("ready");
  expect(session.commentsError()).toBeNull();
  expect(session.data()?.comments?.length).toBe(2);

  // Dismissible action error banner semantics.
  session.actionError.set("网络波动，请稍后重试");
  expect(session.sessionError()).toBe("网络波动，请稍后重试");
  session.actionError.set("");
  expect(session.sessionError()).toBeNull();
  expect(session.data()?.comments?.length).toBe(2);
  session.close();
});

test("inspector keeps page holes, enriches both shelves and retries downloads without stale state", async () => {
  const work = {...MOCK_ART, authorId: 8, pageCount: 3};
  let failed = true;
  let downloads = 0;
  const session = createImageDetail({
    detail: async () => ({data: buildBaseDetailData(work), slots: ["p0", "", "p2"]}),
    comments: async () => [],
    image: async url => "cached:" + url,
    shelf: async (_, kind) => [{...work, id: kind, previewUrl: kind}],
    download: async () => {
      downloads++;
      if (failed) throw new Error("offline");
    },
  });
  session.open(work, true);
  await flush();
  session.select(1);
  expect(session.failed(1)).toBe(true);
  expect(session.image(2)).toBe("cached:p2");
  expect(session.data()?.artistWorks?.[0].coverUrl).toBe("cached:artistWorks");
  expect(session.linkedArtwork("relatedWorks")?.id).toBe("relatedWorks");
  session.toggleTag("sky");
  expect(session.tags()).toEqual(["sky"]);
  await session.downloadOriginal();
  expect(session.download()).toBe("failed");
  failed = false;
  await Promise.all([session.downloadOriginal(), session.downloadOriginal()]);
  expect(session.download()).toBe("ready");
  expect(downloads).toBe(2);
  session.close();
  expect(session.tags()).toEqual([]);
  expect(session.linkedArtwork("relatedWorks")).toBeUndefined();
  expect(session.download()).toBe("idle");
});

test("Opening a feed preview keeps its selected page when the detail response arrives", async () => {
  const session = createImageDetail({
    detail: async art => ({ data: buildBaseDetailData(art), slots: [...art.pageUrls] }),
    comments: async () => [],
    image: async url => "cached:" + url,
  });
  session.open(MOCK_ART, true, undefined, 1);
  expect(session.page()).toBe(1);
  await flush();
  expect(session.page()).toBe(1);
  expect(session.image(1)).toBe("cached:" + MOCK_ART.pageUrls[1]);
  session.close();
});

test("Pixiv comments retain source order and retry overlapping pages at the same server offset",async()=>{
  const offsets:number[]=[];
  const row=(id:string,text:string)=>({id,text,author:"a",timestamp:""});
  let fail=true;
  const session=createImageDetail({
    detail:async art=>({data:buildBaseDetailData(art),slots:[...art.pageUrls]}),
    comments:async (_art,offset=0)=>{
      offsets.push(offset);
      if(!offset) return [row("1"," "),row("2","猫")];
      if(fail){fail=false;throw Error("offline");}
      if(offset===2) return [row("2","猫"),row("3","dog")];
      return [row("3","dog")];
    },
    image:async url=>"cached:"+url,
  });
  session.open(MOCK_ART,true);
  await flush();
  expect(session.data()?.commentPreviewOrder).toEqual([1,0]);
  session.loadMoreComments();
  session.loadMoreComments();
  await flush();
  expect(session.comments()).toBe("failed");
  expect(session.data()?.comments?.length).toBe(2);
  session.retryComments();
  await flush();
  expect(session.data()?.comments?.map(row=>row.id)).toEqual(["1","2","3"]);
  expect(session.data()?.commentPreviewOrder).toEqual([1,2,0]);
  session.loadMoreComments();
  await flush();
  expect(session.moreComments()).toBe(false);
  expect(offsets).toEqual([0,2,2,4]);
  session.close();
});
