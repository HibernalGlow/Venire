export const Reader = {
  async open(_opts: any): Promise<any> {
    return { ok: true };
  },
  async prefetch(_urls: any): Promise<any> {
    return { ok: true };
  },
  async cacheImage(_url: string): Promise<any> {
    return { ok: false };
  },
};
