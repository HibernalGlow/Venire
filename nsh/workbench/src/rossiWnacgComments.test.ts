import { afterEach, expect, test } from "bun:test";
import {
  fetchBreezeCommentReplies,
  fetchBreezeComments,
  setBreezeFacadeForRuntime,
} from "./rossiBackend";
import { setRossiStateFacadeForTest } from "./rossiCruxBridge";
import { comicMetadata, commentFeed, rossiTagSearch } from "./rossiDetail";
import type { PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";

const ok = (data: unknown) => JSON.stringify({ ok: true, data });

function setupBreeze(callPlugin: (pluginId: string, fn: string, args: string) => Promise<string>) {
  setBreezeFacadeForRuntime({
    initStorage: () => ok({}),
    bookshelfQuery: () => ok([]),
    callPlugin,
  } as unknown as Parameters<typeof setBreezeFacadeForRuntime>[0]);
}

afterEach(() => {
  setBreezeFacadeForRuntime(null);
  setRossiStateFacadeForTest(undefined);
});

test("commentFeed deduplicates pinned/regular items and extracts replyMode + canComment + meta", () => {
  const result = commentFeed({
    replyMode: "embedded",
    canComment: { comic: true, reply: false },
    topItems: [
      {
        id: "c-1",
        author: { name: "Mod" },
        createdAt: "2026-12-30",
        content: "Pinned note",
        replyCount: 3,
        extern: { threadToken: "tok-1" },
        replies: [{ id: "r-1", author: "Helper", content: "Reply 1" }],
      },
    ],
    items: [
      { id: "c-1", author: "Mod", content: "Duplicate regular copy" },
      { id: "c-2", author: "Reader", content: "Nice comic" },
    ],
    paging: { hasReachedMax: false },
  });

  expect(result.comments.map((c) => c.id)).toEqual(["c-1", "c-2"]);
  expect(result.comments[0].text).toBe("Pinned note");
  expect(result.comments[0].replies?.[0].text).toBe("Reply 1");
  expect(result.replyMode).toBe("embedded");
  expect(result.canCommentComic).toBe(true);
  expect(result.canCommentReply).toBe(false);
  expect(result.more).toBe(true);
  expect(result.meta["c-1"]).toEqual({
    isPinned: true,
    replyCount: 3,
    extern: { threadToken: "tok-1" },
  });
  expect(result.meta["c-2"]).toEqual({
    isPinned: false,
    replyCount: 0,
    extern: {},
  });
});

test("fetchBreezeComments filters masked keywords via Rust rossiQuery(filter_comments)", async () => {
  const seenQueries: Record<string, unknown>[] = [];
  setRossiStateFacadeForTest({
    dispatch: () => JSON.stringify({ ok: true, changed: false, revision: 1 }),
    rossiQuery(raw: string) {
      const req = JSON.parse(raw) as {
        op: string;
        comments: { id: string; content: string; replies: { id: string; content: string }[] }[];
        masked_keywords: string[];
      };
      seenQueries.push(req);
      expect(req.op).toBe("filter_comments");
      expect(req.masked_keywords).toEqual(["spam"]);
      return JSON.stringify({
        ok: true,
        op: "filter_comments",
        data: req.comments
          .filter((c) => !c.content.toLowerCase().includes("spam"))
          .map((c) => ({
            ...c,
            replies: c.replies.filter((r) => !r.content.toLowerCase().includes("spam")),
          })),
      });
    },
  });

  setupBreeze(async (_pluginId, fn) => {
    expect(fn).toBe("getCommentFeed");
    return ok({
      data: {
        items: [
          {
            id: "1",
            author: { name: "Alice" },
            content: "Great chapter",
            replies: [
              { id: "1a", author: "Bot", content: "buy spam here" },
              { id: "1b", author: "Bob", content: "Agree!" },
            ],
          },
          { id: "2", author: "Spammer", content: "SPAM link" },
        ],
        paging: { hasReachedMax: true },
      },
    });
  });

  const feed = await fetchBreezeComments("breeze.shenshi", "wn-1", 1, ["spam"]);
  expect(seenQueries).toHaveLength(1);
  expect(feed.comments.map((c) => c.id)).toEqual(["1"]);
  expect(feed.comments[0].replies?.map((r) => r.id)).toEqual(["1b"]);
  expect(feed.more).toBe(false);
});

test("fetchBreezeCommentReplies passes commentId, page, extern to loadCommentReplies", async () => {
  let capturedArgs: Record<string, unknown> = {};
  setupBreeze(async (_pluginId, fn, argsJson) => {
    expect(fn).toBe("loadCommentReplies");
    capturedArgs = JSON.parse(argsJson) as Record<string, unknown>;
    return ok({
      data: {
        items: [{ id: "r-10", author: "UserX", content: "Lazy reply page 2" }],
        paging: { hasReachedMax: false },
      },
    });
  });

  const replies = await fetchBreezeCommentReplies(
    "breeze.shenshi",
    "wn-42",
    "c-7",
    2,
    { cursor: "abc" },
    [],
  );
  expect(capturedArgs).toEqual({
    comicId: "wn-42",
    commentId: "c-7",
    page: 2,
    extern: { cursor: "abc" },
  });
  expect(replies.comments).toHaveLength(1);
  expect(replies.comments[0].text).toBe("Lazy reply page 2");
  expect(replies.more).toBe(true);
});

test("rossiTagSearch keeps current source pluginId and comicMetadata drops only exact demo tuple", () => {
  const demo = comicMetadata({
    metadata: [
      { type: "author", value: [{ name: "example-author" }] },
      { type: "tags", value: [{ name: "example" }, { name: "placeholder" }] },
    ],
  });
  expect(demo.author).toBe("");
  expect(demo.hasTags).toBe(false);
  expect(demo.tags.size).toBe(0);

  const detail = {
    id: "breeze:breeze.shenshi:wn-1",
    breezePluginId: "breeze.shenshi",
    breezeMetadata: {
      metadata: [
        {
          type: "tags",
          value: [
            {
              name: "全彩",
              onTap: {
                type: "openSearch",
                payload: { pluginId: "foreign.source", keyword: "tag:全彩", extern: { c: 1 } },
              },
            },
          ],
        },
      ],
    },
    tags: [{ label: "全彩" }],
  } as unknown as PtiloArtworkDetailData;

  expect(rossiTagSearch(detail, "全彩")).toEqual({
    pluginId: "breeze.shenshi",
    keyword: "tag:全彩",
    extern: { c: 1 },
  });
});
