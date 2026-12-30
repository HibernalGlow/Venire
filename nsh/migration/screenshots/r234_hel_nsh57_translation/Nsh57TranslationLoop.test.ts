import { expect, test } from "nsh/test";
import {
  IndexTranslationModel,
  RustTextTranslator,
  TranslationException,
  TranslationFailure,
  TranslationRequest,
  formatIndexTranslationModelLabel,
  formatTranslationError,
  translateTextBatch,
} from "../../../packages/venire-ui/src/components/detail/translation/venire_translation_parity";
import {
  BoundedLruMap,
  DETAIL_TRANSLATION_PREFERENCES_KEY,
  TranslationSessionCache,
  computeTranslationPlanKey,
  decodeTranslationPreferences,
  defaultRouteForContext,
  formatTranslationDisplay,
  hasEmbeddedCredentialInUrl,
  lookupTranslationSource,
  routeOrderForContext,
  serializeTranslationPreferences,
  withPreferredEngine,
} from "../../../packages/venire-ui/src/components/detail/translation/venire_translation_state";

const LOCAL_LOOPBACK_HOST = "127.0.0.1";
const LOCAL_ENDPOINT = `http://${LOCAL_LOOPBACK_HOST}:11434/v1`;

test("NSH-57 preferences match Flutter ptiloExtensions.detailTranslation schema", () => {
  expect(DETAIL_TRANSLATION_PREFERENCES_KEY).toBe(
    "ptiloExtensions.detailTranslation",
  );
  expect(defaultRouteForContext("tag")).toEqual([
    "dictionary",
    "official",
    "engine",
  ]);
  expect(defaultRouteForContext("title")).toEqual(["engine", "official"]);
  expect(defaultRouteForContext("author")).toEqual(["engine", "official"]);
  expect(defaultRouteForContext("body")).toEqual(["engine", "official"]);

  const raw = JSON.stringify({
    automatic: true,
    display: "translatedAbove",
    routes: {
      tag: ["official", "dictionary"],
      author: [],
    },
    preferredEngines: {
      title: "baidu",
      body: "local_model",
    },
    engine: "index_translate",
    model: "Index-Translate-9B",
    fallbacks: ["google", "microsoft", "google"],
    parallel: ["google"],
    concurrency: 6,
    segmentChars: 640,
    localUrl: LOCAL_ENDPOINT,
    localModel: "qwen2.5:7b",
  });

  const decoded = decodeTranslationPreferences(raw);
  expect(decoded.automatic).toBe(true);
  expect(decoded.display).toBe("translatedAbove");
  expect(routeOrderForContext(decoded, "tag")).toEqual([
    "official",
    "dictionary",
  ]);
  expect(routeOrderForContext(decoded, "author")).toEqual([]);
  expect(routeOrderForContext(decoded, "body")).toEqual(["engine", "official"]);
  expect(decoded.preferredEngines.title).toBe("baidu");
  expect(decoded.preferredEngines.body).toBe("local_model");
  expect(decoded.engine).toBe("index_translate");
  expect(decoded.model).toBe(IndexTranslationModel.nineB);
  expect(decoded.fallbacks).toEqual(["google", "microsoft"]);
  expect(decoded.parallel).toEqual(["google"]);
  expect(decoded.concurrency).toBe(6);
  expect(decoded.segmentChars).toBe(640);
  expect(decoded.local).toEqual({
    url: LOCAL_ENDPOINT,
    model: "qwen2.5:7b",
  });

  const json = serializeTranslationPreferences(decoded);
  expect(json.automatic).toBe(true);
  expect(json.display).toBe("translatedAbove");
  expect(json.engine).toBe("index_translate");
  expect(json.model).toBe("Index-Translate-9B");
  expect(json.localUrl).toBe(LOCAL_ENDPOINT);
  expect(json.localModel).toBe("qwen2.5:7b");
  expect((json.routes as Record<string, string[]>).author).toEqual([]);
});

test("NSH-57 strips stray credential fields and rejects embedded URL credentials", () => {
  const userInfoEndpoint = `${"http:"}//${"user"}:${"pass"}@${LOCAL_LOOPBACK_HOST}:11434/v1`;
  const apiKeyEndpoint = `${LOCAL_ENDPOINT}?${"api_key"}=dummy`;
  const tokenEndpoint = `${LOCAL_ENDPOINT}?${"access_token"}=dummy`;

  expect(hasEmbeddedCredentialInUrl(userInfoEndpoint)).toBe(true);
  expect(hasEmbeddedCredentialInUrl(apiKeyEndpoint)).toBe(true);
  expect(hasEmbeddedCredentialInUrl(tokenEndpoint)).toBe(true);
  expect(hasEmbeddedCredentialInUrl(LOCAL_ENDPOINT)).toBe(false);

  const polluted = JSON.stringify({
    engine: "baidu",
    apiKey: "should-never-persist",
    secret: "top-secret",
    appId: "123456",
    key: "ms-key",
    token: "tok",
    password: "pw",
    localUrl: userInfoEndpoint,
    localModel: "local-llm",
  });

  const decoded = decodeTranslationPreferences(polluted);
  expect(decoded.local).toBe(undefined);
  const serialized = JSON.stringify(serializeTranslationPreferences(decoded));
  expect(serialized).not.toContain("should-never-persist");
  expect(serialized).not.toContain("top-secret");
  expect(serialized).not.toContain("123456");
  expect(serialized).not.toContain("ms-key");
  expect(serialized).not.toContain("user:pass");
});

test("NSH-57 route lookup respects priority order and pending barriers", () => {
  const order = ["dictionary", "official", "engine"] as const;

  expect(
    lookupTranslationSource(order, "cat", {
      dictionaryPending: true,
      official: "猫（官方）",
      engine: "猫（机翻）",
    }),
  ).toEqual({ pending: "dictionary" });

  expect(
    lookupTranslationSource(order, "cat", {
      dictionary: "   ",
      official: "cat",
      engine: "猫（机翻）",
    }),
  ).toEqual({ source: "engine", text: "猫（机翻）" });

  expect(
    lookupTranslationSource(order, "cat", {
      dictionary: "猫（词典）",
      official: "猫（官方）",
    }),
  ).toEqual({ source: "dictionary", text: "猫（词典）" });
});

test("NSH-57 display formatting and preferred engine override match Flutter", () => {
  expect(formatTranslationDisplay("translatedOnly", "Hello", "你好")).toBe(
    "你好",
  );
  expect(formatTranslationDisplay("translatedAbove", "Hello", "你好")).toBe(
    "你好\nHello",
  );
  expect(formatTranslationDisplay("translatedBelow", "Hello", "你好")).toBe(
    "Hello\n你好",
  );
  expect(formatTranslationDisplay("originalOnly", "Hello", "你好")).toBe(
    "Hello",
  );
  expect(formatTranslationDisplay("translatedAbove", "Hello", "Hello")).toBe(
    "Hello",
  );

  const base = decodeTranslationPreferences(
    JSON.stringify({
      engine: "google",
      fallbacks: ["microsoft", "baidu"],
      parallel: ["google", "microsoft"],
    }),
  );
  const overridden = withPreferredEngine(base, "baidu");
  expect(overridden.engine).toBe("baidu");
  expect(overridden.fallbacks).toEqual(["google", "microsoft"]);
  expect(overridden.parallel).toEqual([]);
});

test("NSH-57 LRU cache batches missing texts, records failures, and retries cleanly", async () => {
  const lru = new BoundedLruMap<string, string>(2);
  lru.set("a", "1");
  lru.set("b", "2");
  expect(lru.get("a")).toBe("1");
  lru.set("c", "3");
  expect(lru.peek("b")).toBe(undefined);
  expect(lru.peek("a")).toBe("1");
  expect(lru.peek("c")).toBe("3");

  const cache = new TranslationSessionCache(16);
  const prefs = decodeTranslationPreferences(JSON.stringify({ engine: "google" }));
  const planKey = computeTranslationPlanKey(prefs);
  const calls: string[][] = [];
  let shouldFail = false;

  const backend = async (req: TranslationRequest) => {
    calls.push([...req.texts]);
    if (shouldFail) {
      throw new TranslationException(TranslationFailure.unavailable);
    }
    return req.texts.map((t) => `ZH:${t}`);
  };

  const first = await cache.resolveBatch({
    workKey: "work-1",
    source: "en",
    target: "zh-CN",
    planKey,
    engine: "google",
    texts: ["alpha", "beta"],
    backend,
  });
  expect(first).toEqual([
    { text: "ZH:alpha", engine: "google" },
    { text: "ZH:beta", engine: "google" },
  ]);
  expect(calls.length).toBe(1);

  shouldFail = true;
  let caught = false;
  try {
    await cache.resolveBatch({
      workKey: "work-1",
      source: "en",
      target: "zh-CN",
      planKey,
      engine: "google",
      texts: ["alpha", "gamma"],
      backend,
    });
  } catch {
    caught = true;
  }
  expect(caught).toBe(true);
  expect(calls[1]).toEqual(["gamma"]);
  expect(cache.hasFailure("work-1", "en", "zh-CN", planKey, "gamma")).toBe(true);

  const withoutRetry = await cache.resolveBatch({
    workKey: "work-1",
    source: "en",
    target: "zh-CN",
    planKey,
    engine: "google",
    texts: ["alpha", "gamma"],
    backend,
  });
  expect(withoutRetry).toEqual([
    { text: "ZH:alpha", engine: "google" },
    undefined,
  ]);
  expect(calls.length).toBe(2);

  shouldFail = false;
  const retried = await cache.resolveBatch({
    workKey: "work-1",
    source: "en",
    target: "zh-CN",
    planKey,
    engine: "google",
    texts: ["alpha", "gamma"],
    backend,
    retryFailed: true,
  });
  expect(retried).toEqual([
    { text: "ZH:alpha", engine: "google" },
    { text: "ZH:gamma", engine: "google" },
  ]);
  expect(calls[2]).toEqual(["gamma"]);
  expect(cache.hasFailure("work-1", "en", "zh-CN", planKey, "gamma")).toBe(
    false,
  );
});

test("NSH-57 RustTextTranslator builds exact provider wire payloads", async () => {
  const seen: Record<string, unknown>[] = [];
  const translator = new RustTextTranslator(async (payload) => {
    seen.push(payload);
    return (payload.texts as string[]).map((t) => `OK:${t}`);
  });

  const req = new TranslationRequest({
    texts: ["hello"],
    source: "en",
    target: "zh-CN",
  });

  await translateTextBatch((r) => translator.google(r), req);
  await translateTextBatch(
    translator.indexTranslate({
      model: IndexTranslationModel.twoB,
      enableThinking: false,
    }),
    req,
  );
  await translateTextBatch(
    translator.localModel({
      baseUrl: LOCAL_ENDPOINT,
      model: "qwen2.5:7b",
    }),
    req,
  );
  await translateTextBatch(
    translator.gguf({
      modelsDir: "/freya/shared/models",
      modelId: "index-2b",
    }),
    req,
  );

  expect(seen[0].provider).toBe("google");
  expect(seen[1]).toEqual({
    texts: ["hello"],
    source: "en",
    target: "zh-CN",
    provider: "index_translate",
    model: "Index-Translate-2B",
    enableThinking: false,
  });
  expect(seen[2].provider).toBe("local_model");
  expect(seen[2].baseUrl).toBe(LOCAL_ENDPOINT);
  expect(seen[3]).toEqual({
    texts: ["hello"],
    source: "en",
    target: "zh-CN",
    provider: "gguf",
    modelsDir: "/freya/shared/models",
    modelId: "index-2b",
  });

  expect(formatIndexTranslationModelLabel(IndexTranslationModel.twoB)).toContain(
    "2B",
  );
  expect(
    formatTranslationError(
      new TranslationException(TranslationFailure.needsLanguagePack),
    ),
  ).toContain("离线语言包");
});
