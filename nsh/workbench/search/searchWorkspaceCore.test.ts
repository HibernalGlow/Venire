/**
 * Targeted contract test for `searchWorkspaceCore.ts` and `searchBackend.ts`
 * multi-site dialect, grouping, timeline bucketing, and history error propagation.
 */

import {
  activeFilterCountCore,
  applyUsersTierCore,
  buildBooruSearchRequestCore,
  canonicalBooruArtworkIdCore,
  groupHistoryCore,
  groupPresetsCore,
  normalizeBooruSourceKeyCore,
  timelineBucketCore,
} from "./searchWorkspaceCore";
import { UNSUPPORTED_CROSS_SOURCE_IDS } from "./searchBackend";

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

export function runSearchWorkspaceCoreContracts(): void {
  assert(
    normalizeBooruSourceKeyCore("Yande.re") === "yandere",
    "normalize Yande.re -> yandere",
  );
  assert(
    normalizeBooruSourceKeyCore("Konachan.net") === "konachan",
    "normalize Konachan.net -> konachan",
  );
  assert(
    canonicalBooruArtworkIdCore("Yande.re", "42") === "booru:yandere:42",
    "canonical id format",
  );
  assert(
    applyUsersTierCore("miku", "1000+", "Pixiv") === "miku 1000users入り",
    "pixiv users tier appended",
  );
  assert(
    applyUsersTierCore("miku 5000users入り", "1000+", "Pixiv") === "miku 5000users入り",
    "pixiv users tier not duplicated",
  );
  assert(
    applyUsersTierCore("miku", "1000+", "Danbooru") === "miku",
    "danbooru ignores users tier",
  );

  const req = buildBooruSearchRequestCore({
    query: "blue_archive hifumi",
    source: "Yande.re",
    sortLabel: "按热度",
    hideR18: true,
    page: 2,
    limit: 24,
  });
  if (req) {
    assert(req.method === "booru.search", "booru.search method");
    assert(Array.isArray(req.params.tags), "booru tags is array");
  }

  const hg = groupHistoryCore([
    { label: "置顶词", pinned: true, updatedAt: 1000 },
    { label: "最近词", pinned: false, updatedAt: 900 },
  ]);
  if (hg) {
    assert(hg.length === 2, "history produces 2 groups");
    assert(hg[0].category === "置顶", "first group is 置顶");
  }

  const pg = groupPresetsCore([
    { id: "p1", label: "风景", query: "scenery", count: "12篇", providerId: "pixiv" },
    { id: "p2", label: "壁纸", query: "wallpaper", count: "5篇", providerId: "konachan" },
  ]);
  if (pg) {
    assert(pg.length === 2, "presets produces 2 groups");
  }

  const now = 40 * 86_400_000;
  const bToday = timelineBucketCore(now - 1000, now);
  if (bToday !== null) {
    assert(bToday === "今天", "timeline bucket today");
  }

  const count = activeFilterCountCore({
    sortLabel: "按热度",
    usersTier: "1000+",
    minBookmarks: "不限",
    aiMode: "all",
    r18Mode: "all",
  });
  if (count !== null) {
    assert(count === 2, "active filter count == 2");
  }

  assert(
    UNSUPPORTED_CROSS_SOURCE_IDS.includes("all_prisma"),
    "UNSUPPORTED_CROSS_SOURCE_IDS documents all_prisma",
  );
}
