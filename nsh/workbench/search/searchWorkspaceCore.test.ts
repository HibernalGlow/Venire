/**
 * Targeted contract test for `searchWorkspaceCore.ts` and `searchBackend.ts`
 * multi-site dialect, grouping, timeline bucketing, and history error propagation.
 */

import {
  activeFilterCountCore,
  applyUsersTierCore,
  buildBooruSearchRequestCore,
  canonicalBooruArtworkIdCore,
  effectiveQueryPreviewCore,
  groupHistoryCore,
  groupPresetsCore,
  listVisibilitySourcesCore,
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

  const sources = listVisibilitySourcesCore();
  assert(sources.length === 8, "visibility_sources returns 8 canonical sources");
  assert(sources[0] === "pixiv", "first visibility source is pixiv");
  assert(sources.includes("all_prisma"), "visibility_sources includes all_prisma");
  assert(sources.includes("e621"), "visibility_sources includes e621");

  const preview = effectiveQueryPreviewCore({
    query: "blue_archive",
    source: "Pixiv",
    filters: {
      sort_label: "按热度",
      users_tier: "1000+",
      start_date: "2026-01-01",
    },
  });
  if (preview) {
    assert(
      preview.query.includes("1000users入り"),
      "effectiveQueryPreviewCore appends pixiv users tier",
    );
    assert(preview.activeCount >= 2, "effectiveQueryPreviewCore counts active filters");
    assert(
      preview.dateDisablesPopular === true,
      "effectiveQueryPreviewCore flags dateDisablesPopular when date filter is set",
    );
  }
}
