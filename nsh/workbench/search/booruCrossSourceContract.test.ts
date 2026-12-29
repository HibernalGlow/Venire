import { expect, test } from "nsh/test";

/**
 * Target canonical Booru source-key normalizer matching `external_sites/mod.rs`
 * and preventing `Yande.re` -> `"booru:yande.re:<id>"` drift.
 */
function normalizeBooruSourceKey(raw: string): string {
  const lowered = raw.trim().toLowerCase();
  if (lowered === "yande.re") return "yandere";
  if (lowered === "konachan.net") return "konachan";
  if (lowered === "konachan.com") return "konachan_com";
  return lowered.replace(/^booru\./, "");
}

/**
 * Target canonical artwork id aligned with `core/venire_source_core` (`illust:<id>`)
 * and normalized Booru IDs (`booru:<canonical_source>:<native_id>`).
 */
function canonicalBooruArtworkId(sourceIdOrLabel: string, nativeId: string | number): string {
  return `booru:${normalizeBooruSourceKey(sourceIdOrLabel)}:${String(nativeId).trim()}`;
}

/**
 * Target R18 predicate aligned 1:1 with `ExternalPostItem::to_summary_json()`
 * (`vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs`).
 */
function isExternalRatingR18(raw: { rating?: string; isR18?: boolean }): boolean {
  if (typeof raw.isR18 === "boolean") return raw.isR18;
  const normalized = (raw.rating ?? "").trim().toLowerCase();
  return (
    normalized === "e" ||
    normalized === "explicit" ||
    normalized === "nsfw" ||
    normalized === "r18"
  );
}

test("V28-R63-NSH47 canonical helper normalization handles Yande.re, Konachan, and R18 aliases", () => {
  expect(normalizeBooruSourceKey("Yande.re")).toBe("yandere");
  expect(normalizeBooruSourceKey("booru.danbooru")).toBe("danbooru");
  expect(normalizeBooruSourceKey("Konachan.net")).toBe("konachan");
  expect(normalizeBooruSourceKey("Konachan.com")).toBe("konachan_com");
  expect(canonicalBooruArtworkId("Yande.re", "987654")).toBe("booru:yandere:987654");
  expect(canonicalBooruArtworkId("booru.gelbooru", 42)).toBe("booru:gelbooru:42");

  expect(isExternalRatingR18({ rating: "e" })).toBe(true);
  expect(isExternalRatingR18({ rating: "E" })).toBe(true);
  expect(isExternalRatingR18({ rating: "explicit" })).toBe(true);
  expect(isExternalRatingR18({ rating: "nsfw" })).toBe(true);
  expect(isExternalRatingR18({ rating: "r18" })).toBe(true);
  expect(isExternalRatingR18({ rating: "safe", isR18: true })).toBe(true);
  expect(isExternalRatingR18({ rating: "g" })).toBe(false);
  expect(isExternalRatingR18({ rating: "s" })).toBe(false);
});

/*
 * [CI 静态检查移交 — R107]
 * 以下 5 项纯源码文本正则/子串扫描原依赖文件系统读取与路径拼接（跨仓读取 8 个文件），
 * 为保持 nsh/test 纯运行时环境兼容已移除文件读取逻辑，建议迁至 CI / 独立静态检查脚本执行：
 *
 * 1. `core/venire_source_core structs preserve camelCase serde contract fields`
 *    - 目标：`core/venire_source_core/src/source_driver.rs` (`SourceQuery`, `SourceFeedPage`)
 *            `core/venire_source_core/src/virtual_book.rs` (`VirtualBookDescriptor`)
 *    - 检查：SourceQuery 含 keyword/page/page_size/kind_hint；SourceFeedPage 含 source_id/query/page/has_more/items/session_book；
 *            VirtualBookDescriptor 含 source_id/comic_id/artist_id/artist_name/cover_url/tags/chapters，且不含 pub score:/rating:/md5:。
 *
 * 2. `ptilo-engine ExternalPostItem::to_summary_json emits canonical external metadata keys`
 *    - 目标：`vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs`
 *    - 检查：包含 "id", "nativeId", "sourceId", "authorId", "authorNativeId", "authorName", "originalUrl",
 *            "previewUrl", "sampleUrl", "score", "totalBookmarks", "isR18", "rating", "md5",
 *            "mediaHeaders", "primaryFileType", "publishedAt"。
 *
 * 3. `records known NSH source enum drift between search_tokens.ts and searchBackend.ts`
 *    - 目标：`nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`
 *            `nsh/workbench/search/searchBackend.ts`
 *    - 检查：search_tokens.ts 含 "all_prisma" 不含 "konachan"；searchBackend.ts 含 "Konachan" / providerId: "konachan" 不含 "all_prisma"。
 *
 * 4. `records known RPC parameter drift between ptilo_bridge_client.ts, ptiloBackend.ts, and catalog.gen.ts`
 *    - 目标：`nsh/workbench/src/ptilo/catalog.gen.ts`
 *            `nsh/packages/site-shell/src/ptilo_bridge_client.ts`
 *            `nsh/workbench/search/searchBackend.ts`
 *            `nsh/workbench/src/ptiloBackend.ts`
 *    - 检查：catalog.gen.ts 中 booru.fanout_search / booru.popular / search.unified_merge 签名；
 *            ptilo_bridge_client.ts 中 siteIds 与 transport.invoke；
 *            searchBackend.ts 传 range: "day"，ptiloBackend.ts 省略 range:。
 *
 * 5. `records known mapBooruPost field loss in searchBackend.ts and ptiloBackend.ts`
 *    - 目标：`nsh/workbench/search/searchBackend.ts`
 *            `nsh/workbench/src/ptiloBackend.ts`
 *    - 检查：mapBooruPost 中缺失 raw.authorName/originalUrl/nativeId/totalBookmarks，以及
 *            ptiloBackend.ts 中 Math.random() 与 totalViews: Number(raw.score ?? 0) 漂移项。
 */
