export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({
      ok: true,
      available: true,
      libPath: "harness://mock-ptilo-uniffi",
    });
  },
  async dispatchJson(method: string, _payloadJson: string): Promise<string> {
    if (method === "search.presets.list") {
      return JSON.stringify({
        ok: true,
        data: {
          lastLocalRankingPresetId: "preset-scenery",
          items: [
            {
              id: "preset-scenery",
              name: "风景精选",
              query: "風景 10000users入り",
              collectedCount: 128,
              providerId: "pixiv",
            },
            {
              id: "preset-portrait",
              name: "角色插画",
              query: "オリジナル 5000users入り",
              collectedCount: 64,
              providerId: "pixiv",
            },
          ],
        },
      });
    }
    if (method === "search.history.list") {
      return JSON.stringify({
        ok: true,
        data: {
          pinned: ["初音未来"],
          history: ["赛博朋克", "夜景"],
        },
      });
    }
    if (
      method === "search.illustrations" ||
      method === "search.users" ||
      method === "search.novels" ||
      method === "booru.search" ||
      method === "booru.popular" ||
      method === "local_ranking.list"
    ) {
      return JSON.stringify({
        ok: true,
        data: {
          items: [],
          totalCount: 0,
          nextCursor: null,
        },
      });
    }
    if (method === "sync.widget_boards.export") {
      return JSON.stringify({
        ok: true,
        data: { json: JSON.stringify({ widgetBoards: {} }) },
      });
    }
    if (method === "sync.widget_boards.import") {
      return JSON.stringify({
        ok: true,
        data: { widgetBoardCount: 1 },
      });
    }
    if (method === "tags.favorites.list") {
      return JSON.stringify({
        ok: true,
        data: { tags: [] },
      });
    }
    return JSON.stringify({ ok: true, data: {} });
  },
};

export const PtiloSearchFacade = {
  async parseSmartRoute(input: string): Promise<string> {
    const trimmed = input.trim();
    if (/^\d{4,12}$/.test(trimmed)) {
      return JSON.stringify({
        ok: true,
        data: { matched: true, kind: "artwork", id: trimmed },
      });
    }
    return JSON.stringify({ ok: true, data: { matched: false } });
  },
};

export const PtiloArtworkFacade = {
  async mediaFetchImage(_url: string): Promise<string> {
    return JSON.stringify({ ok: false, error: "harness-offline" });
  },
  async illustrationDetail(_id: number): Promise<string> {
    return JSON.stringify({ ok: false, error: "harness-offline" });
  },
  async illustrationComments(_id: number): Promise<string> {
    return JSON.stringify({ ok: true, data: [] });
  },
  async bookmarkAdd(_id: number, _restrict: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async bookmarkRemove(_id: number): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async keepToggle(_accountId: number, _source: string, _artworkId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: { kept: false } });
  },
  async userFollow(_userId: number, _restrict: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async userUnfollow(_userId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
};

export const PtiloDownloadFacade = {
  async listTasks(): Promise<string> {
    return JSON.stringify({ ok: true, data: [] });
  },
};
