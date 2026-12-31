import { expect, test } from "nsh/test";
import {
  auditCredentialsViaRust,
  booruFanoutSearchViaRust,
  booruPopularViaRust,
  booruSearchViaRust,
  canonicalArtworkIdViaRust,
  canonicalBooruArtworkId,
  cleanCommentaryViaRust,
  extractCloudLinksViaRust,
  filterPostsViaRust,
  getSiteCatalogViaRust,
  getSourceCapabilitiesViaRust,
  isExternalRatingR18,
  mapBooruPost,
  mapPawchivePostViaRust,
  normalizeBooruSourceKey,
  normalizeSourceKeyViaRust,
  readCreatorsCacheViaRust,
  sortPawchiveCreatorsViaRust,
  translateQueryViaRust,
  writeCreatorsCacheViaRust,
  type PawchiveCreatorRecord,
} from "./prismaFacadeClient";

function synthUrl(hostParts: string[], path: string): string {
  return `https://${hostParts.join(".")}${path}`;
}

test("prismaFacadeClient: normalizes source keys, canonical IDs, and reports 10+3 catalog split", () => {
  const norm = normalizeSourceKeyViaRust("Konachan.net");
  expect(norm.ok).toBe(true);
  if (norm.ok) expect(norm.data.sourceKey).toBe("konachan");

  const normArena = normalizeSourceKeyViaRust("are.na");
  expect(normArena.ok).toBe(true);
  if (normArena.ok) expect(normArena.data.sourceKey).toBe("arena");

  const cid = canonicalArtworkIdViaRust("Yande.re", "777");
  expect(cid.ok).toBe(true);
  if (cid.ok) expect(cid.data.canonicalId).toBe("booru:yandere:777");

  const badCid = canonicalArtworkIdViaRust("  ", "777");
  expect(badCid.ok).toBe(false);
  if (!badCid.ok) expect(badCid.error.code).toBe("INVALID_ARGUMENT");

  const catalog = getSiteCatalogViaRust();
  expect(catalog.ok).toBe(true);
  if (catalog.ok) {
    expect(catalog.data.sites.length).toBe(13);
    const pending = catalog.data.sites
      .filter((s) => !s.rustEngineBacked)
      .map((s) => s.id)
      .sort();
    expect(pending).toEqual(["mangadex", "mangalib", "ranobelib"]);
  }
});

test("prismaFacadeClient: translates all 7 query dialects with SFW protection and credential redaction", () => {
  const cases = [
    { sourceId: "danbooru", expectedDialect: "danbooru_v2", token: "rating:general" },
    { sourceId: "gelbooru", expectedDialect: "gelbooru_v02", token: "api_key=***" },
    { sourceId: "e621", expectedDialect: "e621_json", token: "rating:s" },
    { sourceId: "yandere", expectedDialect: "moebooru_json", token: "rating:safe" },
    { sourceId: "pawchive", expectedDialect: "creator_archive_rest", token: "/api/v1/posts?o=" },
    { sourceId: "mangadex", expectedDialect: "manga_dex_v5", token: "contentRating[]=safe" },
    { sourceId: "ranobelib", expectedDialect: "lib_me_api", token: "site_id[]=3" },
  ];

  for (const c of cases) {
    const res = translateQueryViaRust({
      sourceId: c.sourceId,
      baseUrl: synthUrl(["example", "invalid"], ""),
      query: "owl",
      page: 1,
      limit: 20,
      hasCredentials: c.sourceId === "gelbooru",
      userId: c.sourceId === "gelbooru" ? "123" : undefined,
      allowNsfw: false,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.dialect).toBe(c.expectedDialect);
      const haystack = `${res.data.wireQuery} ${res.data.requestPreview}`;
      expect(haystack.includes(c.token)).toBe(true);
    }
  }
});

test("prismaFacadeClient: filters posts, extracts cloud links, and sorts/caches creators atomically", () => {
  const filtered = filterPostsViaRust(
    [
      {
        id: "1",
        nativeId: "1",
        sourceId: "Yande.re",
        title: "Keep low",
        authorName: "Alice",
        rating: "s",
        isAi: false,
        score: 80,
        tags: ["sky"],
      },
      {
        id: "2",
        nativeId: "2",
        sourceId: "yandere",
        title: "Keep high",
        authorName: "Bob",
        rating: "s",
        isAi: false,
        score: 250,
        tags: ["sky"],
      },
      {
        id: "3",
        nativeId: "3",
        sourceId: "yandere",
        title: "Drop AI",
        authorName: "Bot",
        rating: "s",
        isAi: true,
        score: 999,
        tags: ["sky"],
      },
    ],
    { allowNsfw: false, hideAi: true, minScore: 50, sort: "popular_desc" },
  );
  expect(filtered.ok).toBe(true);
  if (filtered.ok) {
    expect(filtered.data.count).toBe(2);
    expect(filtered.data.items[0]?.id).toBe("booru:yandere:2");
    expect(filtered.data.items[1]?.id).toBe("booru:yandere:1");
  }

  const bunkr = synthUrl(["bunkr", "test"], "/a/demo");
  const cloud = extractCloudLinksViaRust({
    content: `<p><a href="${bunkr}">Full Set</a></p><p>pw: pass789</p>`,
  });
  expect(cloud.ok).toBe(true);
  if (cloud.ok) {
    expect(cloud.data.detectedPassword).toBe("pass789");
    expect(cloud.data.links[0]?.title).toBe("Full Set");
  }

  const cleaned = cleanCommentaryViaRust("<p>Hello <b>World</b></p>");
  expect(cleaned.ok).toBe(true);
  if (cleaned.ok) expect(cleaned.data.text).toBe("Hello World");

  const creators: PawchiveCreatorRecord[] = [
    { id: "10", src: "pawchive", svc: "patreon", n: "zeta", dn: "Zeta", up: 100, pc: 12 },
    { id: "20", src: "pawchive", svc: "fanbox", n: "alpha", dn: "Alpha", up: 200, pc: 5 },
    { id: "30", src: "pawchive", svc: "patreon", n: "mid", dn: "Mid", up: 150, pc: 40 },
  ];

  const byName = sortPawchiveCreatorsViaRust(creators, "name_asc");
  expect(byName.ok).toBe(true);
  if (byName.ok) expect(byName.data.creators[0]?.id).toBe("20");

  const byPostsAsc = sortPawchiveCreatorsViaRust(creators, "posts_asc");
  expect(byPostsAsc.ok).toBe(true);
  if (byPostsAsc.ok) expect(byPostsAsc.data.creators[0]?.id).toBe("20");

  const byRecent = sortPawchiveCreatorsViaRust(creators, "recent_posts");
  expect(byRecent.ok).toBe(true);
  if (byRecent.ok) expect(byRecent.data.creators[0]?.id).toBe("20");

  const byOldest = sortPawchiveCreatorsViaRust(creators, "oldest_posts");
  expect(byOldest.ok).toBe(true);
  if (byOldest.ok) expect(byOldest.data.creators[0]?.id).toBe("10");

  const cachePath = `/tmp/nsh47_r237u_creators_${Date.now()}.json`;
  const written = writeCreatorsCacheViaRust(cachePath, creators);
  expect(written.ok).toBe(true);
  if (written.ok) expect(written.data.count).toBe(3);

  const read = readCreatorsCacheViaRust(cachePath, 3600);
  expect(read.ok).toBe(true);
  if (read.ok) {
    expect(read.data.hit).toBe(true);
    expect(read.data.expired).toBe(false);
    expect(read.data.creators.length).toBe(3);
  }

  const mapped = mapPawchivePostViaRust(
    {
      id: "808",
      service: "patreon",
      user: "30",
      title: "Bonus Drop",
      file: { path: "/aa/bb/aabb.png", name: "img.png" },
      published: 1_700_000_000,
    },
    creators,
    synthUrl(["example", "invalid"], ""),
  );
  expect(mapped.ok).toBe(true);
  if (mapped.ok) {
    expect(mapped.data.id).toBe("booru:pawchive:808");
    expect(mapped.data.artistName).toBe("Mid");
  }
});

test("prismaFacadeClient: enforces AC #3 security audit, validates async RPCs, and preserves mapBooruPost parity", async () => {
  const blocked = auditCredentialsViaRust(
    { password: "secret", "__booru_session__:danbooru": "tok=1" },
    "kv",
  );
  expect(blocked.ok).toBe(true);
  if (blocked.ok) {
    expect(blocked.data.compliant).toBe(false);
    expect(blocked.data.violations.length).toBe(2);
    expect(blocked.data.redactedPreview.password).toBe("[REDACTED_PASSWORD]");
  }

  const allowed = auditCredentialsViaRust(
    { username: "alice", password: "one-shot-login-secret" },
    "rpc_one_shot",
  );
  expect(allowed.ok).toBe(true);
  if (allowed.ok) expect(allowed.data.compliant).toBe(true);

  const caps = await getSourceCapabilitiesViaRust();
  expect(caps.ok).toBe(true);

  expect((await booruSearchViaRust({ sourceId: "" })).ok).toBe(false);
  expect((await booruPopularViaRust({ sourceId: " " })).ok).toBe(false);
  expect((await booruFanoutSearchViaRust({ sources: [] })).ok).toBe(false);

  expect(normalizeBooruSourceKey("Yande.re")).toBe("yandere");
  expect(canonicalBooruArtworkId("Yande.re", "10")).toBe("booru:yandere:10");
  expect(isExternalRatingR18({ rating: "explicit" })).toBe(true);
  expect(isExternalRatingR18({ rating: "s" })).toBe(false);

  const mapped = mapBooruPost(
    {
      nativeId: "1234",
      sourceId: "Yande.re",
      authorName: "ArtistX",
      originalUrl: synthUrl(["files", "example", "test"], "/1234.png"),
      totalBookmarks: 55,
      score: 99,
      isR18: false,
      rating: "s",
    },
    "Yande.re",
    "",
  );
  expect(mapped.id).toBe("booru:yandere:1234");
  expect(mapped.artistName).toBe("ArtistX");
  expect(mapped.bookmarkCount).toBe(55);
  expect(mapped.totalViews).toBe(0);
});
