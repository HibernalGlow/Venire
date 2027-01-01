import { describe, expect, test } from "bun:test";
import {
  applyWnacgCommentError,
  applyWnacgCommentSuccess,
  beginWnacgCommentLoad,
  buildWnacgAggregateSearchRequest,
  buildWnacgTagSearchRequest,
  createInitialWnacgCommentState,
  parseWnacgCommentFeed,
  parseWnacgMetadata,
  WNACG_SITE_ID,
} from "./wnacg_contract";

describe("WNACG site adapter contract (NSH-107)", () => {
  test("parses authors, circles, tags and keeps literal bracketed names", () => {
    const parsed = parseWnacgMetadata(
      {
        author: "[Studio Alpha]",
        metadata: JSON.stringify([
          {
            type: "tag:artist",
            value: [
              {
                name: "Kuro",
                onTap: {
                  type: "openSearch",
                  payload: { keyword: "artist:Kuro", extern: { mode: "exact" } },
                },
              },
            ],
          },
          { type: "tag:other", name: "社團", value: ["Night Circle"] },
          { type: "tags", value: [{ name: "全彩" }, { name: "汉化" }] },
        ]),
      },
      new Set(["汉化"]),
    );

    expect(parsed.authors).toContain("Kuro");
    expect(parsed.authors).toContain("[Studio Alpha]");
    expect(parsed.circles).toEqual(["Night Circle"]);
    expect(parsed.hasTags).toBe(true);
    expect(parsed.tags.find((t) => t.label === "汉化")?.isFavorite).toBe(true);
    expect(parsed.tags.find((t) => t.label === "Kuro")?.keyword).toBe("artist:Kuro");
    expect(parsed.tags.find((t) => t.label === "Kuro")?.extern).toEqual({ mode: "exact" });
  });

  test("drops only the exact legacy SDK placeholder tuple", () => {
    const dropped = parseWnacgMetadata({
      metadata: [
        { type: "author", value: [{ name: "example-author" }] },
        { type: "tags", value: [{ name: "example" }, { name: "placeholder" }] },
      ],
    });
    expect(dropped.authors).toEqual([]);
    expect(dropped.tags).toEqual([]);
    expect(dropped.hasTags).toBe(false);

    const kept = parseWnacgMetadata({
      metadata: [
        { type: "tags", value: [{ name: "example" }, { name: "placeholder" }] },
      ],
    });
    expect(kept.tags.map((t) => t.label)).toEqual(["example", "placeholder"]);
    expect(kept.hasTags).toBe(true);
  });

  test("gates comment requests when plugin lacks comment capability", () => {
    const disabled = createInitialWnacgCommentState(false);
    expect(disabled.status).toBe("disabled");
    expect(beginWnacgCommentLoad(disabled).status).toBe("disabled");
    expect(
      applyWnacgCommentSuccess(disabled, { items: [], hasMore: false }, 1).status,
    ).toBe("disabled");
    expect(applyWnacgCommentError(disabled, new Error("boom")).status).toBe("disabled");
  });

  test("transitions comment state through loading, ready with replies, dedup, empty, and error", () => {
    let state = createInitialWnacgCommentState(true);
    expect(state.status).toBe("idle");

    state = beginWnacgCommentLoad(state);
    expect(state.status).toBe("loading");

    const parsed = parseWnacgCommentFeed({
      topItems: [{ id: "pin-1", author: { name: "Mod" }, content: "置顶说明", createdAt: "2026-12-30" }],
      items: [
        {
          id: "c-1",
          author: { name: "ReaderA" },
          content: "画风很稳",
          createdAt: "2026-12-31",
          replies: [
            { id: "r-1", author: { name: "ReaderB" }, content: "同意", createdAt: "2026-12-31" },
          ],
        },
      ],
      paging: { hasReachedMax: false },
    });
    state = applyWnacgCommentSuccess(state, parsed, 1);
    expect(state.status).toBe("ready");
    expect(state.hasMore).toBe(true);
    expect(state.items.map((i) => i.id)).toEqual(["pin-1", "c-1"]);
    expect(state.items[0].isPinned).toBe(true);
    expect(state.items[1].replies[0].text).toBe("同意");

    // Duplicate page stops pagination.
    state = applyWnacgCommentSuccess(state, parsed, 2);
    expect(state.items).toHaveLength(2);
    expect(state.hasMore).toBe(false);

    // Empty comment feed is distinct from error.
    const empty = applyWnacgCommentSuccess(
      createInitialWnacgCommentState(true),
      parseWnacgCommentFeed({ items: [], paging: { hasReachedMax: true } }),
      1,
    );
    expect(empty.status).toBe("empty");
    expect(empty.errorMessage).toBeNull();

    // Error state preserves message and allows retry.
    const failed = applyWnacgCommentError(state, new Error("network timeout"));
    expect(failed.status).toBe("error");
    expect(failed.errorMessage).toBe("network timeout");
    expect(() => parseWnacgCommentFeed({})).toThrow();
  });

  test("routes tag search strictly to current source and keeps aggregate search separate", () => {
    const tag = {
      label: "汉化",
      kind: "tag" as const,
      keyword: "tag:汉化",
      extern: { cat: 1 },
    };
    const single = buildWnacgTagSearchRequest(WNACG_SITE_ID, tag);
    expect(single).toEqual({
      scope: "single-source",
      pluginId: WNACG_SITE_ID,
      keyword: "tag:汉化",
      extern: { cat: 1 },
      page: 1,
    });

    const aggregate = buildWnacgAggregateSearchRequest("汉化", 2);
    expect(aggregate).toEqual({
      scope: "aggregate",
      keyword: "汉化",
      extern: {},
      page: 2,
    });
  });
});
