const SAMPLE_PRESETS = [
  { id: "p1", name: "狼嵜光（メダリスト）", query: "狼嵜光", providerId: "pixiv", unreadCount: 2834, categories: ["character"] },
  { id: "p2", name: "苏（终末地）", query: "终末地", providerId: "pixiv", unreadCount: 1665, categories: ["character"] },
  { id: "p3", name: "オリジナル风景", query: "オリジナル", providerId: "pixiv", unreadCount: 360, categories: ["general"] },
];

const SAMPLE_HISTORY = [
  { term: "阿慈谷日富美（蔚蓝档案）", pinned: true, categories: ["character"], updatedAtMs: Date.parse("2026-12-30T10:00:00Z") },
  { term: "魔卡少女樱", pinned: false, categories: ["anime"], updatedAtMs: Date.parse("2026-12-30T08:00:00Z") },
  { term: "蔚蓝档案", pinned: false, categories: ["game"], updatedAtMs: Date.parse("2026-12-29T18:00:00Z") },
  { term: "明日方舟：终末地", pinned: false, categories: ["game"], updatedAtMs: Date.parse("2026-12-29T15:00:00Z") },
];

export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: true, available: true });
  },
  async dispatchJson(method: string, _payloadJson: string): Promise<string> {
    if (method === "sync.widget_boards.export") {
      return JSON.stringify({ ok: true, data: { json: JSON.stringify({ version: 1, boards: {} }) } });
    }
    if (method === "sync.widget_boards.import") {
      return JSON.stringify({ ok: true, data: { widgetBoardCount: 1 } });
    }
    if (method === "search.presets.list" || method === "collection.presets.list") {
      return JSON.stringify({ ok: true, data: { items: SAMPLE_PRESETS, lastLocalRankingPresetId: "p1" } });
    }
    if (method === "search.history.list") {
      return JSON.stringify({ ok: true, data: { items: SAMPLE_HISTORY } });
    }
    if (method === "search.trending.list" || method === "search.trend_tags") {
      return JSON.stringify({
        ok: true,
        data: {
          items: [
            { tag: "オリジナル", translatedName: "原创" },
            { tag: "風景", translatedName: "风景" },
            { tag: "女の子", translatedName: "女孩" },
          ],
        },
      });
    }
    return JSON.stringify({ ok: true, data: { items: [], nextCursor: null } });
  },
  dispatchJsonSync(method: string, _payloadJson: string): string {
    if (method === "sync.widget_boards.export") {
      return JSON.stringify({ ok: true, data: { json: JSON.stringify({ version: 1, boards: {} }) } });
    }
    return JSON.stringify({ ok: true, data: { items: [] } });
  },
  cacheGet: () => JSON.stringify({ ok: false, hit: false }),
  cachePut: () => JSON.stringify({ ok: true }),
  cacheInvalidate: () => JSON.stringify({ ok: true }),
  cacheClear: () => JSON.stringify({ ok: true }),
  cacheStats: () => JSON.stringify({ ok: true, hits: 0, misses: 0 }),
};

export const PtiloArtworkFacade = {
  async fetchFeed(): Promise<string> {
    return JSON.stringify({ ok: true, data: { items: [], nextCursor: null } });
  },
  async setBookmark(): Promise<string> {
    return JSON.stringify({ ok: true });
  },
};

export const PtiloSearchFacade = {
  async parseSmartRoute(_input: string): Promise<string> {
    return JSON.stringify({ ok: true, data: { matched: false } });
  },
};

export const PtiloDownloadFacade = {
  listTasks: async () => JSON.stringify({ ok: true, data: [] }),
  enqueue: async () => JSON.stringify({ ok: true, data: null }),
  pause: async () => JSON.stringify({ ok: true, data: null }),
  resume: async () => JSON.stringify({ ok: true, data: null }),
  cancel: async () => JSON.stringify({ ok: true, data: null }),
  retry: async () => JSON.stringify({ ok: true, data: null }),
  clearCompleted: async () => JSON.stringify({ ok: true, data: null }),
};

export const PtiloTimelineFacade = {
  evaluateQuery: (_reqJson: string) => JSON.stringify({ ok: false, error: { code: "MOCK", message: "mock fallback" } }),
  mergePage: (_reqJson: string) => JSON.stringify({ ok: false, error: { code: "MOCK", message: "mock fallback" } }),
  advanceCursor: (_c: string, _a: string) => JSON.stringify({ ok: false, error: { code: "MOCK", message: "mock fallback" } }),
  buildSections: (_items: string, _cfg: string, _now: number, _tz: number) => JSON.stringify({ ok: false, error: { code: "MOCK", message: "mock fallback" } }),
  appendPageSections: () => JSON.stringify({ ok: false, error: { code: "MOCK", message: "mock fallback" } }),
  scopeCapabilities: (_scope: string) => JSON.stringify({ ok: true, data: { allowedSubGroups: ["none", "artist"] } }),
  normalizeConfig: (_scope: string, cfg: string) => JSON.stringify({ ok: true, data: JSON.parse(cfg || "{}") }),
  getConfig: async () => JSON.stringify({ ok: true, data: { enabled: true, granularity: "smartRelative" } }),
  setConfig: async () => JSON.stringify({ ok: true }),
};
