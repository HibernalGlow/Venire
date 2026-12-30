export const StateFacade = {
  widgetBoard(raw: string): string {
    try {
      const cmd = JSON.parse(raw);
      if (cmd?.op === "settings_catalog") return "[]";
      if (cmd?.op === "open") {
        const items = Array.isArray(cmd.defaults) ? cmd.defaults : [];
        return JSON.stringify({
          board: { items },
          narrow: items,
          wide: items,
          changed: false,
        });
      }
      if (cmd?.op === "merge") {
        return JSON.stringify(cmd.document ?? {});
      }
      return JSON.stringify({
        board: { items: [] },
        narrow: [],
        wide: [],
        changed: false,
      });
    } catch {
      return JSON.stringify({ error: "mock parse error" });
    }
  },
};
