export const PtiloBackend = {
  backendStatus(): string {
    return JSON.stringify({ ok: false, available: false, error: "standalone-harness-stub" });
  },
  async dispatchJson(_method: string, _payload: string): Promise<string> {
    return JSON.stringify({ ok: false, error: { message: "standalone-harness-stub" } });
  },
};
