const ASSET_DIR =
  "file:///Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_local_ranking_real/assets";

export const recordedRpcCalls: Array<{
  method: string;
  payload: Record<string, unknown>;
}> = [];

const collectedPresets = new Set<string>();
const runStatusByPreset = new Map<string, Record<string, unknown>>();

export function resetMockRpcState() {
  recordedRpcCalls.length = 0;
  collectedPresets.clear();
  runStatusByPreset.clear();
}

export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({
      ok: true,
      available: true,
      libPath: "harness://mock-ptilo-uniffi",
    });
  },
  async dispatchJson(method: string, payloadJson: string): Promise<string> {
    let payload: Record<string, unknown> = {};
    try {
      payload = payloadJson ? (JSON.parse(payloadJson) as Record<string, unknown>) : {};
    } catch {
      payload = {};
    }
    recordedRpcCalls.push({ method, payload });

    if (method === "search.presets.list") {
      return JSON.stringify({
        ok: true,
        data: {
          lastLocalRankingPresetId: "preset_hifumi_racing",
          items: [
            {
              id: "preset_hifumi_racing",
              name: "阿慈谷ヒフミ(レーシング)",
              query: "阿慈谷ヒフミ(レーシング)",
              collectedCount: 930,
              providerId: "pixiv",
            },
            {
              id: "preset_afu_empty",
              name: "阿芙",
              query: "阿芙",
              collectedCount: collectedPresets.has("preset_afu_empty") ? 1 : 0,
              providerId: "pixiv",
            },
            {
              id: "preset_scenery",
              name: "风景精选",
              query: "風景 10000users入り",
              collectedCount: 128,
              providerId: "pixiv",
            },
          ],
        },
      });
    }
    if (method === "search.history.list") {
      return JSON.stringify({
        ok: true,
        data: { pinned: [], history: [] },
      });
    }
    if (method === "local_ranking.collect") {
      const presetId = typeof payload.presetId === "string" ? payload.presetId.trim() : "";
      if (!presetId) {
        return JSON.stringify({
          ok: false,
          error: "missing required presetId in local_ranking.collect",
        });
      }
      collectedPresets.add(presetId);
      const status = {
        status: "COMPLETED",
        pages: 1,
        newWorks: 1,
        updatedWorks: 0,
      };
      runStatusByPreset.set(presetId, status);
      return JSON.stringify({
        ok: true,
        data: status,
      });
    }
    if (method === "local_ranking.run.control") {
      const presetId = typeof payload.presetId === "string" ? payload.presetId.trim() : "";
      const action = String(payload.action ?? "");
      const status = {
        status: action === "pause" ? "PAUSED" : action === "cancel" ? "CANCELLED" : "DISCOVERING",
        pages: 1,
        newWorks: 0,
        updatedWorks: 0,
      };
      if (presetId) runStatusByPreset.set(presetId, status);
      return JSON.stringify({ ok: true, data: status });
    }
    if (method === "local_ranking.list") {
      const presetId = String(payload.presetId ?? "");
      if (presetId === "preset_afu_empty") {
        if (!collectedPresets.has("preset_afu_empty")) {
          return JSON.stringify({
            ok: true,
            data: { totalCount: 0, hasMore: false, items: [] },
          });
        }
        return JSON.stringify({
          ok: true,
          data: {
            totalCount: 1,
            hasMore: false,
            items: [
              {
                id: 99000001,
                title: "阿芙采集测试作品",
                authorId: 2001,
                authorName: "AfuArtist",
                previewUrl: `${ASSET_DIR}/hero_cover.png`,
                largeUrl: `${ASSET_DIR}/hero_cover.png`,
                pageCount: 1,
                totalBookmarks: 1234,
                totalViews: 5678,
                isR18: false,
                createDate: "2026-06-15T10:00:00+09:00",
                tags: ["阿芙"],
              },
            ],
          },
        });
      }
      return JSON.stringify({
        ok: true,
        data: {
          totalCount: 930,
          hasMore: true,
          items: [
            {
              id: 12300001,
              title: "ヒフアズレーシング",
              authorId: 1001,
              authorName: "Afe.",
              previewUrl: `${ASSET_DIR}/hero_cover.png`,
              largeUrl: `${ASSET_DIR}/hero_cover.png`,
              pageCount: 1,
              totalBookmarks: 22100,
              totalViews: 142300,
              isR18: true,
              createDate: "2026-06-12T10:00:00+09:00",
              tags: ["R-18", "ブルーアーカイブ"],
            },
            {
              id: 12300002,
              title: "おちんぽさん好き好き 淫乱メスヒフミ",
              authorId: 1002,
              authorName: "sunhyun そんひょん",
              previewUrl: `${ASSET_DIR}/card2_cover.png`,
              largeUrl: `${ASSET_DIR}/card2_cover.png`,
              pageCount: 1,
              totalBookmarks: 16200,
              totalViews: 98400,
              isR18: true,
              createDate: "2026-06-10T10:00:00+09:00",
              tags: ["R-18"],
            },
            {
              id: 12300003,
              title: "レーシングヒフミと一心不乱にべろちゅーしたい",
              authorId: 1003,
              authorName: "くぬぎみやこ/ミャコリテ",
              previewUrl: `${ASSET_DIR}/card3_cover.png`,
              largeUrl: `${ASSET_DIR}/card3_cover.png`,
              pageCount: 2,
              totalBookmarks: 15100,
              totalViews: 87600,
              isR18: true,
              createDate: "2026-06-08T10:00:00+09:00",
              tags: ["R-18"],
            },
          ],
        },
      });
    }
    if (method === "local_ranking.run.status") {
      const presetId = String(payload.presetId ?? "");
      const status = runStatusByPreset.get(presetId) ?? {
        status: "IDLE",
        pages: 0,
        newWorks: 0,
        updatedWorks: 0,
      };
      return JSON.stringify({
        ok: true,
        data: status,
      });
    }
    if (method === "local_ranking.revisions.list") {
      return JSON.stringify({ ok: true, data: { items: [] } });
    }
    return JSON.stringify({ ok: true, data: {} });
  },
};

export const PtiloSearchFacade = {
  async parseSmartRoute(_input: string): Promise<string> {
    return JSON.stringify({ ok: true, data: { matched: false } });
  },
};

export const PtiloArtworkFacade = {
  async mediaFetchImage(url: string): Promise<string> {
    return JSON.stringify({ ok: true, data: { path: url } });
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
  async bookmarkRemove(_id: number, _restrict: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async keepToggle(_accountId: number, _source: string, _artworkId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: { kept: false } });
  },
  async userFollow(_userId: number, _restrict: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async userUnfollow(_userId: number, _restrict: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
};

export const PtiloDownloadFacade = {
  async listTasks(): Promise<string> {
    return JSON.stringify({ ok: true, data: [] });
  },
};
