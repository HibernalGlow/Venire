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
    if (method === "search.presets.list" || method === "collection.presets.list") {
      return JSON.stringify({ ok: true, data: { items: SAMPLE_PRESETS, lastLocalRankingPresetId: "p1" } });
    }
    if (method === "search.history.list") {
      return JSON.stringify({ ok: true, data: { items: SAMPLE_HISTORY } });
    }
    return JSON.stringify({ ok: true, data: { items: [], nextCursor: null } });
  },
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
