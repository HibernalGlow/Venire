const DEFAULT_SEARCH_BOARD_ITEMS = [
  { id: "search_bar", cols: 4, rows: 2, visible: true, surfaceStyle: "tinted", chromeMode: "ambient" },
  { id: "search_preset_bar", cols: 2, rows: 1, visible: true, surfaceStyle: "transparent", chromeMode: "ambient" },
  { id: "search_history_pinned", cols: 2, rows: 1, visible: true, surfaceStyle: "tinted", chromeMode: "minimal" },
  { id: "search_favorite_tags", cols: 4, rows: 1, visible: true, surfaceStyle: "borderless", chromeMode: "minimal" },
  { id: "search_trending_tags", cols: 4, rows: 2, visible: true, surfaceStyle: "borderless", chromeMode: "minimal" },
];

export const StateFacade: Record<string, (input?: string) => string> = new Proxy(
  {
    widgetBoard(input?: string): string {
      let key = "search";
      try {
        const parsed = input ? JSON.parse(input) : {};
        if (parsed?.key) key = String(parsed.key);
      } catch {
        // ignore
      }
      const items = key === "search" ? DEFAULT_SEARCH_BOARD_ITEMS : [];
      return JSON.stringify({
        board: { key, items },
        narrow: [],
        wide: [],
        changed: false,
      });
    },
  },
  {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return () => JSON.stringify({ ok: true, value: null });
    },
  },
);
