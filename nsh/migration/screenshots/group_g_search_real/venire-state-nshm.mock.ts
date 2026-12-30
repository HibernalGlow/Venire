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
      return JSON.stringify({
        board: { key, items: [] },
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
