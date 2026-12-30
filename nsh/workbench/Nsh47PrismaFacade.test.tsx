import { expect, test } from "nsh/test";
import { PtiloPrismaFacade } from "venire-ptilo-native";
import {
  canonicalBooruArtworkId,
  mapBooruPost,
  normalizeBooruSourceKey,
} from "./src/ptiloBackendCodec";
import { PtiloBridgeClient } from "../packages/site-shell/src/ptilo_bridge_client";

interface RpcEnvelope<T = Record<string, unknown>> {
  ok?: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

function parseEnvelope<T = Record<string, unknown>>(raw: string): RpcEnvelope<T> {
  return JSON.parse(raw) as RpcEnvelope<T>;
}

function synthUrl(hostParts: string[], path: string): string {
  return `https://${hostParts.join(".")}${path}`;
}

test("NSH-47: PtiloPrismaFacade exposes 13-site catalog and canonical ID normalization via nshm", () => {
  const normYandere = parseEnvelope<{ sourceKey?: string }>(
    PtiloPrismaFacade.normalizeSourceKey("Yande.re"),
  );
  expect(normYandere.ok).toBe(true);
  expect(normYandere.data?.sourceKey).toBe("yandere");

  const normDanbooru = parseEnvelope<{ sourceKey?: string }>(
    PtiloPrismaFacade.normalizeSourceKey("booru.danbooru"),
  );
  expect(normDanbooru.ok).toBe(true);
  expect(normDanbooru.data?.sourceKey).toBe("danbooru");

  const canonId = parseEnvelope<{ sourceKey?: string; canonicalId?: string }>(
    PtiloPrismaFacade.canonicalArtworkId("Yande.re", "99881"),
  );
  expect(canonId.ok).toBe(true);
  expect(canonId.data?.canonicalId).toBe("booru:yandere:99881");

  const catalogRes = parseEnvelope<{
    sites?: Array<{ siteKey: string; rustEngineBacked: boolean }>;
  }>(PtiloPrismaFacade.siteCatalog());
  expect(catalogRes.ok).toBe(true);
  expect(Array.isArray(catalogRes.data?.sites)).toBe(true);
  expect(catalogRes.data?.sites?.length).toBe(13);

  const rustOwned = catalogRes.data?.sites?.filter((s) => s.rustEngineBacked) ?? [];
  const pendingRouting = catalogRes.data?.sites?.filter((s) => !s.rustEngineBacked) ?? [];
  expect(rustOwned.length).toBe(10);
  expect(pendingRouting.length).toBe(3);
});

test("NSH-47: PtiloPrismaFacade translates dialect queries and filters posts in pure Rust", () => {
  const translated = parseEnvelope<{
    dialect?: string;
    wireQuery?: string;
    requestPreview?: string;
  }>(
    PtiloPrismaFacade.translateQuery(
      JSON.stringify({
        sourceId: "danbooru",
        baseUrl: synthUrl(["example", "invalid"], ""),
        query: "arknights",
        page: 2,
        limit: 20,
        sort: "popular_desc",
        minScore: 50,
        hideAi: true,
        allowNsfw: false,
      }),
    ),
  );
  expect(translated.ok).toBe(true);
  expect(translated.data?.wireQuery?.includes("rating:general")).toBe(true);
  expect(translated.data?.wireQuery?.includes("score:>=50")).toBe(true);
  expect(translated.data?.wireQuery?.includes("-ai-generated")).toBe(true);
  expect(translated.data?.wireQuery?.includes("order:score")).toBe(true);

  const gelbooru = parseEnvelope<{
    wireQuery?: string;
    requestPreview?: string;
  }>(
    PtiloPrismaFacade.translateQuery(
      JSON.stringify({
        sourceId: "gelbooru",
        baseUrl: synthUrl(["example", "invalid"], ""),
        query: "ptilopsis",
        page: 1,
        limit: 24,
        hideAi: true,
        hasCredentials: true,
        userId: "999",
      }),
    ),
  );
  expect(gelbooru.ok).toBe(true);
  expect(gelbooru.data?.requestPreview?.includes("api_key=***&user_id=999")).toBe(true);

  const filtered = parseEnvelope<{
    count?: number;
    items?: Array<{ id: string; score: number }>;
  }>(
    PtiloPrismaFacade.filterPosts(
      JSON.stringify([
        {
          id: "101",
          nativeId: "101",
          sourceId: "Yande.re",
          title: "Safe high",
          tags: ["landscape"],
          score: 120,
          rating: "s",
          isAi: false,
        },
        {
          id: "101",
          nativeId: "101",
          sourceId: "booru.yandere",
          title: "Duplicate",
          tags: ["landscape"],
          score: 120,
          rating: "s",
          isAi: false,
        },
        {
          id: "102",
          nativeId: "102",
          sourceId: "yandere",
          title: "NSFW post",
          tags: ["nsfw"],
          score: 500,
          rating: "e",
          isAi: false,
        },
        {
          id: "103",
          nativeId: "103",
          sourceId: "yandere",
          title: "Low score",
          tags: ["landscape"],
          score: 10,
          rating: "s",
          isAi: false,
        },
      ]),
      JSON.stringify({
        allowNsfw: false,
        hideAi: true,
        minScore: 50,
        sort: "popular_desc",
        deduplicate: true,
      }),
    ),
  );
  expect(filtered.ok).toBe(true);
  expect(filtered.data?.count).toBe(1);
  expect(filtered.data?.items?.[0]?.id).toBe("booru:yandere:101");
});

test("NSH-47: PtiloPrismaFacade extracts bunkr & <a href> cloud links and maps Pawchive posts", () => {
  const bunkrUrl = synthUrl(["bunkr", "test"], "/a/abc123");
  const gdriveUrl = synthUrl(["drive", "google", "com"], "/file/d/FILE_ID_99/view?usp=sharing");
  const html = `<p>Download: <a href="${bunkrUrl}">Bonus Album</a></p><p>Mirror: ${gdriveUrl}</p><p>Password: secret42</p>`;

  const linksRes = parseEnvelope<{
    detectedPassword?: string;
    links?: Array<{
      service: string;
      url: string;
      title: string;
      isFolder: boolean;
      isStreamable: boolean;
      directStreamUrl?: string;
    }>;
  }>(PtiloPrismaFacade.extractCloudLinks(JSON.stringify({ content: html })));
  expect(linksRes.ok).toBe(true);
  expect(linksRes.data?.detectedPassword).toBe("secret42");
  expect(linksRes.data?.links?.length).toBe(2);
  expect(linksRes.data?.links?.[0]?.title).toBe("Bonus Album");
  expect(linksRes.data?.links?.[0]?.isFolder).toBe(true);
  expect(linksRes.data?.links?.[1]?.isStreamable).toBe(true);

  const cleanedRes = parseEnvelope<{ text?: string }>(
    PtiloPrismaFacade.cleanCommentary(html),
  );
  expect(cleanedRes.ok).toBe(true);
  expect(cleanedRes.data?.text?.includes("<p>")).toBe(false);
  expect(cleanedRes.data?.text?.includes("Bonus Album")).toBe(true);

  const mapped = parseEnvelope<{
    id?: string;
    artistName?: string;
    primaryFileType?: string;
    attachmentCount?: number;
    cloudLinks?: Array<{ title: string }>;
  }>(
    PtiloPrismaFacade.mapPawchivePost(
      JSON.stringify({
        id: "555",
        service: "patreon",
        user: "42",
        title: "Monthly Pack",
        content: `<p>Archive <a href="${bunkrUrl}">Pack Link</a></p>`,
        file: { path: "/xy/zw/xyzw001.png", name: "cover.png" },
        attachments: [{ path: "/aa/bb/aabb002.zip", name: "bonus.zip" }],
        published: 1_700_000_000,
      }),
      JSON.stringify([
        {
          id: "42",
          src: "pawchive",
          svc: "patreon",
          n: "alpha",
          dn: "Alpha Artist",
          u: "",
          a: "",
          b: "",
          up: 1_700_000_000_000,
          pc: 15,
        },
      ]),
      synthUrl(["example", "invalid"], ""),
    ),
  );
  expect(mapped.ok).toBe(true);
  expect(mapped.data?.id).toBe("booru:pawchive:555");
  expect(mapped.data?.artistName).toBe("Alpha Artist");
  expect(mapped.data?.primaryFileType).toBe("photo");
  expect(mapped.data?.attachmentCount).toBe(2);
  expect(mapped.data?.cloudLinks?.[0]?.title).toBe("Pack Link");
});

test("NSH-47: PtiloPrismaFacade persists creators disk cache atomically and audits AC #3 credentials", () => {
  const cachePath = `/tmp/nsh47_creators_cache_${Date.now()}.json`;
  const creators = [
    {
      id: "42",
      src: "pawchive",
      svc: "patreon",
      n: "alpha",
      dn: "Alpha Artist",
      u: "",
      a: "",
      b: "",
      up: 1_700_000_000_000,
      pc: 15,
    },
    {
      id: "99",
      src: "pawchive",
      svc: "fanbox",
      n: "beta",
      dn: "Beta Artist",
      u: "",
      a: "",
      b: "",
      up: 1_710_000_000_000,
      pc: 120,
    },
  ];

  const writeRes = parseEnvelope<{ ok?: boolean; count?: number }>(
    PtiloPrismaFacade.creatorsCacheWrite(cachePath, JSON.stringify(creators)),
  );
  expect(writeRes.ok).toBe(true);
  expect(writeRes.data?.count).toBe(2);

  const readRes = parseEnvelope<{
    hit?: boolean;
    expired?: boolean;
    creators?: Array<{ id: string }>;
  }>(PtiloPrismaFacade.creatorsCacheRead(cachePath, 3600));
  expect(readRes.ok).toBe(true);
  expect(readRes.data?.hit).toBe(true);
  expect(readRes.data?.expired).toBe(false);
  expect(readRes.data?.creators?.length).toBe(2);

  const sortedRes = parseEnvelope<{
    count?: number;
    creators?: Array<{ id: string }>;
  }>(PtiloPrismaFacade.sortPawchiveCreators(JSON.stringify(creators), "posts_desc"));
  expect(sortedRes.ok).toBe(true);
  expect(sortedRes.data?.creators?.[0]?.id).toBe("99");

  const auditFail = parseEnvelope<{
    compliant?: boolean;
    violations?: string[];
    redactedPreview?: Record<string, unknown>;
  }>(
    PtiloPrismaFacade.auditCredentials(
      JSON.stringify({
        username: "alice",
        password: "my-secret-password",
        "__booru_session__:pawchive": "session=abc",
      }),
      "settings",
    ),
  );
  expect(auditFail.ok).toBe(true);
  expect(auditFail.data?.compliant).toBe(false);
  expect(auditFail.data?.violations?.length).toBe(2);
  expect(auditFail.data?.redactedPreview?.password).toBe("[REDACTED_PASSWORD]");

  const auditRpc = parseEnvelope<{ compliant?: boolean }>(
    PtiloPrismaFacade.auditCredentials(
      JSON.stringify({ username: "alice", password: "transient-login-pw" }),
      "rpc_one_shot",
    ),
  );
  expect(auditRpc.ok).toBe(true);
  expect(auditRpc.data?.compliant).toBe(true);
});

test("NSH-47: PtiloPrismaFacade validates async RPC args and dispatches live source.capabilities", async () => {
  const caps = parseEnvelope(await PtiloPrismaFacade.sourceCapabilities());
  expect(caps.ok).toBe(true);

  const badSearch = parseEnvelope(
    await PtiloPrismaFacade.booruSearch(JSON.stringify({ sourceId: "   ", query: "cat" })),
  );
  expect(badSearch.ok).toBe(false);
  expect(badSearch.error?.code).toBe("INVALID_ARGUMENT");

  const badPopular = parseEnvelope(
    await PtiloPrismaFacade.booruPopular(JSON.stringify({ sourceId: "" })),
  );
  expect(badPopular.ok).toBe(false);
  expect(badPopular.error?.code).toBe("INVALID_ARGUMENT");

  const badFanout = parseEnvelope(
    await PtiloPrismaFacade.booruFanoutSearch(JSON.stringify({ sources: [], query: "cat" })),
  );
  expect(badFanout.ok).toBe(false);
  expect(badFanout.error?.code).toBe("INVALID_ARGUMENT");
});

test("NSH-47: mapBooruPost and PtiloBridgeClient enforce canonical cross-source contract", async () => {
  expect(normalizeBooruSourceKey("Yande.re")).toBe("yandere");
  expect(canonicalBooruArtworkId("Yande.re", "4242")).toBe("booru:yandere:4242");

  const mapped = mapBooruPost(
    {
      nativeId: "778899",
      sourceId: "Yande.re",
      authorName: "Kuro",
      originalUrl: synthUrl(["files", "example", "test"], "/orig.png"),
      previewUrl: synthUrl(["files", "example", "test"], "/prev.jpg"),
      totalBookmarks: 321,
      score: 12,
      isR18: true,
      tags: ["original", "scenery"],
      publishedAt: "2026-12-30",
    },
    "Yande.re",
    "",
  );
  expect(mapped.id).toBe("booru:yandere:778899");
  expect(mapped.artistName).toBe("Kuro");
  expect(mapped.bookmarkCount).toBe(321);
  expect(mapped.totalViews).toBe(0);
  expect(mapped.isR18).toBe(true);
  expect(mapped.originalFileUrls?.[0]).toBe(synthUrl(["files", "example", "test"], "/orig.png"));

  let capturedMethod = "";
  let capturedParams: Record<string, unknown> | undefined;
  const bridge = new PtiloBridgeClient({
    async invoke<T>(method: string, params?: Record<string, unknown>): Promise<T> {
      capturedMethod = method;
      capturedParams = params;
      return {} as T;
    },
  });
  await bridge.runBooruFanoutSearch({
    query: "blue_sky clouds",
    siteIds: ["danbooru", "yandere"],
    page: 2,
  });
  expect(capturedMethod).toBe("booru.fanout_search");
  expect(capturedParams?.sources).toEqual(["danbooru", "yandere"]);
  expect(capturedParams?.tags).toEqual(["blue_sky", "clouds"]);
});
