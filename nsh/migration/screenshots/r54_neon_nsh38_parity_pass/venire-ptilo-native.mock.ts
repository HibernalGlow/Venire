export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: false, available: false, error: "r54-harness-offline" });
  },
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return JSON.stringify({ ok: true, data: { items: [], nextCursor: null } });
  },
};
