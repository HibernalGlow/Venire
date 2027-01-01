export const StateFacade = {
  imageDetail(_req: string): string {
    return JSON.stringify({ ok: true, tags: [], actions: [] });
  },
  widgetBoard(_req: string): string {
    return JSON.stringify({ ok: true, items: [], categories: [], enabled: true });
  },
  readerProgress(_req: string): string {
    return JSON.stringify({ ok: true });
  },
  loadReaderProgress(_req: string): string {
    return JSON.stringify({ ok: true, page: 0 });
  },
  saveReaderProgress(_req: string): string {
    return JSON.stringify({ ok: true });
  },
};
