export const StateFacade = {
  get(_key: string): string {
    return JSON.stringify({ ok: true, data: null });
  },
  set(_key: string, _value: string): string {
    return JSON.stringify({ ok: true });
  },
  async getAsync(_key: string): Promise<string> {
    return JSON.stringify({ ok: true, data: null });
  },
  async setAsync(_key: string, _value: string): Promise<string> {
    return JSON.stringify({ ok: true });
  },
  dispatch(_cmd: string, _payload?: string): string {
    return JSON.stringify({ ok: true, data: {} });
  },
  async dispatchJson(_cmd: string, _payload?: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
};
