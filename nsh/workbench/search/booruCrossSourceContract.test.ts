import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dir, "../../..");

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(REPO_ROOT, relPath), "utf8");
}

function extractStructBlock(source: string, structName: string): string {
  const marker = `pub struct ${structName}`;
  const start = source.indexOf(marker);
  if (start === -1) {
    throw new Error(`Struct not found: ${structName}`);
  }
  const end = source.indexOf("}", start);
  if (end === -1) {
    throw new Error(`Closing brace not found for struct: ${structName}`);
  }
  return source.slice(start, end + 1);
}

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

describe("V28-R63-NSH47 Booru cross-source field contract", () => {
  const sourceDriverRs = readRepoFile("core/venire_source_core/src/source_driver.rs");
  const virtualBookRs = readRepoFile("core/venire_source_core/src/virtual_book.rs");
  const externalSitesModRs = readRepoFile(
    "vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs",
  );
  const searchTokensTs = readRepoFile(
    "nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts",
  );
  const searchBackendTs = readRepoFile("nsh/workbench/search/searchBackend.ts");
  const ptiloBackendTs = readRepoFile("nsh/workbench/src/ptiloBackend.ts");
  const bridgeClientTs = readRepoFile("nsh/packages/site-shell/src/ptilo_bridge_client.ts");
  const catalogGenTs = readRepoFile("nsh/workbench/src/ptilo/catalog.gen.ts");

  test("core/venire_source_core structs preserve camelCase serde contract fields", () => {
    const queryBlock = extractStructBlock(sourceDriverRs, "SourceQuery");
    expect(queryBlock).toContain("pub keyword: String");
    expect(queryBlock).toContain("pub page: u32");
    expect(queryBlock).toContain("pub page_size: usize");
    expect(queryBlock).toContain("pub kind_hint: Option<VirtualBookKind>");

    const feedBlock = extractStructBlock(sourceDriverRs, "SourceFeedPage");
    expect(feedBlock).toContain("pub source_id: String");
    expect(feedBlock).toContain("pub query: String");
    expect(feedBlock).toContain("pub page: u32");
    expect(feedBlock).toContain("pub has_more: bool");
    expect(feedBlock).toContain("pub items: Vec<VirtualBookDescriptor>");
    expect(feedBlock).toContain("pub session_book: Option<VirtualBookDescriptor>");

    const bookBlock = extractStructBlock(virtualBookRs, "VirtualBookDescriptor");
    expect(bookBlock).toContain("pub source_id: String");
    expect(bookBlock).toContain("pub comic_id: String");
    expect(bookBlock).toContain("pub artist_id: Option<String>");
    expect(bookBlock).toContain("pub artist_name: Option<String>");
    expect(bookBlock).toContain("pub cover_url: Option<String>");
    expect(bookBlock).toContain("pub tags: Vec<String>");
    expect(bookBlock).toContain("pub chapters: Vec<SourceChapter>");
    // VirtualBookDescriptor intentionally does not carry Booru-specific ranking/rating fields
    expect(bookBlock).not.toContain("pub score:");
    expect(bookBlock).not.toContain("pub rating:");
    expect(bookBlock).not.toContain("pub md5:");
  });

  test("ptilo-engine ExternalPostItem::to_summary_json emits canonical external metadata keys", () => {
    const requiredJsonKeys = [
      '"id"',
      '"nativeId"',
      '"sourceId"',
      '"authorId"',
      '"authorNativeId"',
      '"authorName"',
      '"originalUrl"',
      '"previewUrl"',
      '"sampleUrl"',
      '"score"',
      '"totalBookmarks"',
      '"isR18"',
      '"rating"',
      '"md5"',
      '"mediaHeaders"',
      '"primaryFileType"',
      '"publishedAt"',
    ];
    for (const key of requiredJsonKeys) {
      expect(externalSitesModRs).toContain(`${key}:`);
    }
  });

  test("canonical helper normalization handles Yande.re, Konachan, and R18 aliases", () => {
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

  test("records known NSH source enum drift between search_tokens.ts and searchBackend.ts", () => {
    // search_tokens.ts has all_prisma but currently lacks konachan
    expect(searchTokensTs).toContain('"all_prisma"');
    expect(searchTokensTs).not.toContain('"konachan"');

    // searchBackend.ts has Konachan/konachan but currently lacks all_prisma
    expect(searchBackendTs).toContain('"Konachan"');
    expect(searchBackendTs).toContain('providerId: "konachan"');
    expect(searchBackendTs).not.toContain('"all_prisma"');
  });

  test("records known RPC parameter drift between ptilo_bridge_client.ts, ptiloBackend.ts, and catalog.gen.ts", () => {
    // catalog.gen.ts authoritative RPC shapes
    expect(catalogGenTs).toContain('"booru.fanout_search": { "sources": RpcValue');
    expect(catalogGenTs).toContain('"booru.popular": { "engine": string, "range": string');
    expect(catalogGenTs).toContain('"search.unified_merge": { "batches": RpcValue }');

    // ptilo_bridge_client.ts diverges on siteIds vs sources and query/siteIds vs batches
    expect(bridgeClientTs).toContain("siteIds: readonly string[]");
    expect(bridgeClientTs).toContain("this.transport.invoke('booru.fanout_search', params)");
    expect(bridgeClientTs).toContain("this.transport.invoke('search.unified_merge', params)");

    // searchBackend.ts sends range: "day" for booru.popular, ptiloBackend.ts omits range
    expect(searchBackendTs).toContain('range: "day"');
    const popularBlockStart = ptiloBackendTs.indexOf('const method = query.length > 0 ? "booru.search" : "booru.popular";');
    const popularBlock = ptiloBackendTs.slice(popularBlockStart, popularBlockStart + 320);
    expect(popularBlock).not.toContain("range:");
  });

  test("records known mapBooruPost field loss in searchBackend.ts and ptiloBackend.ts", () => {
    const sbMapStart = searchBackendTs.indexOf("function mapBooruPost(");
    const sbMapBlock = searchBackendTs.slice(sbMapStart, sbMapStart + 650);
    expect(sbMapBlock).toContain("raw.artist || raw.author || source");
    expect(sbMapBlock).not.toContain("raw.authorName");
    expect(sbMapBlock).not.toContain("raw.originalUrl");
    expect(sbMapBlock).not.toContain("raw.nativeId");
    expect(sbMapBlock).not.toContain("raw.totalBookmarks");
    expect(sbMapBlock).toContain("booru:${source.toLowerCase()}:${rawId}");

    const pbMapStart = ptiloBackendTs.indexOf("function mapBooruPost(");
    const pbMapBlock = ptiloBackendTs.slice(pbMapStart, pbMapStart + 1300);
    expect(pbMapBlock).toContain("Math.random()");
    expect(pbMapBlock).toContain("raw.artist || raw.author || sourceLabel");
    expect(pbMapBlock).not.toContain("raw.authorName");
    expect(pbMapBlock).not.toContain("raw.originalUrl");
    expect(pbMapBlock).not.toContain("raw.nativeId");
    expect(pbMapBlock).not.toContain("raw.totalBookmarks");
    expect(pbMapBlock).toContain("totalViews: Number(raw.score ?? 0)");
  });
});
