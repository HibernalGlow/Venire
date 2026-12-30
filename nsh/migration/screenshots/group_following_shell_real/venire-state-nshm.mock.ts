export const StateFacade = {
  widgetBoard(_raw: string): string {
    return JSON.stringify({ ok: false, items: [], catalog: [], rects: [] });
  },
};
