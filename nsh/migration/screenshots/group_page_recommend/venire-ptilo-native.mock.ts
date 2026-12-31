export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: false, available: false, error: "harness-offline" });
  },
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return JSON.stringify({ ok: true, data: { items: [], nextCursor: null } });
  },
};

export const PtiloArtworkFacade = {
  async mediaFetchImage(_url: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async illustrationDetail(_illustId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async illustrationComments(_illustId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: [] });
  },
  async bookmarkAdd(_illustId: number, _restrict?: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async bookmarkRemove(_illustId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async keepToggle(_accountId: number, _sourceId: string, _artworkId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: { kept: false } });
  },
  async userFollow(_userId: number, _restrict?: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  async userUnfollow(_userId: number): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
};
