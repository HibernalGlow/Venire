export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: false, available: false, error: "harness-offline" });
  },
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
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

export const PtiloDownloadFacade = {
  async listDownloads(): Promise<string> {
    return JSON.stringify({ ok: true, data: { tasks: [] } });
  },
  async enqueue(): Promise<string> {
    return JSON.stringify({ ok: true });
  },
};
