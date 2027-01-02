export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: false, available: false, error: "harness-offline" });
  },
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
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
