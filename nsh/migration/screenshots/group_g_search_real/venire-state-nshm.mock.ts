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
      const narrow =
        key === "search"
          ? [
              { members: [0], col: 0, row: 0, colSpan: 2, rowSpan: 2 },
              { members: [1], col: 0, row: 2, colSpan: 2, rowSpan: 1 },
              { members: [2], col: 0, row: 3, colSpan: 2, rowSpan: 1 },
              { members: [3], col: 0, row: 4, colSpan: 2, rowSpan: 1 },
              { members: [4], col: 0, row: 5, colSpan: 2, rowSpan: 2 },
            ]
          : [];
      const wide =
        key === "search"
          ? [
              { members: [0], col: 0, row: 0, colSpan: 4, rowSpan: 2 },
              { members: [1], col: 0, row: 2, colSpan: 2, rowSpan: 1 },
              { members: [2], col: 2, row: 2, colSpan: 2, rowSpan: 1 },
              { members: [3], col: 0, row: 3, colSpan: 4, rowSpan: 1 },
              { members: [4], col: 0, row: 4, colSpan: 4, rowSpan: 2 },
            ]
          : [];
      const payload = {
        board: { key, items, undo: 0, redo: 0 },
        narrow,
        wide,
        changed: false,
      };
      return JSON.stringify({
        ...payload,
        json: JSON.stringify(payload.board),
      });
    },
    searchWorkspace(input?: string): string {
      try {
        const payload = input ? JSON.parse(input) : {};
        const op = String(payload?.op ?? "");
        if (op === "normalize_source") {
          const raw = String(payload?.raw ?? "").trim().toLowerCase();
          const key =
            raw === "yande.re"
              ? "yandere"
              : raw === "konachan.net"
                ? "konachan"
                : raw === "konachan.com"
                  ? "konachan_com"
                  : raw.replace(/^booru\./, "");
          return JSON.stringify({ key });
        }
        if (op === "canonical_id") {
          const src = String(payload?.source ?? "").trim().toLowerCase().replace(/^booru\./, "");
          const norm = src === "yande.re" ? "yandere" : src === "konachan.net" ? "konachan" : src;
          return JSON.stringify({ id: `booru:${norm}:${String(payload?.nativeId ?? "").trim()}` });
        }
        if (op === "timeline_bucket") {
          const ts = Number(payload?.updatedAt ?? 0);
          const now = Number(payload?.nowMs ?? Date.now());
          if (!ts || ts <= 0) return JSON.stringify({ bucket: "未记录时间" });
          const diff = Math.max(0, now - ts);
          const day = 86_400_000;
          const bucket =
            diff < day
              ? "今天"
              : diff < day * 2
                ? "昨天"
                : diff < day * 7
                  ? "近 7 天"
                  : diff < day * 30
                    ? "本月"
                    : "更早";
          return JSON.stringify({ bucket });
        }
        if (op === "group_history") {
          const entries = Array.isArray(payload?.entries) ? payload.entries : [];
          const pinned = entries.filter((e: { label?: string; pinned?: boolean }) => e?.pinned && e?.label?.trim());
          const recent = entries.filter((e: { label?: string; pinned?: boolean }) => !e?.pinned && e?.label?.trim());
          const groups = [];
          if (pinned.length > 0) groups.push({ category: "置顶", icon: "role", items: pinned });
          if (recent.length > 0) groups.push({ category: "最近搜索", icon: "tag", items: recent });
          return JSON.stringify({ groups });
        }
        if (op === "group_presets") {
          const entries = Array.isArray(payload?.entries) ? payload.entries : [];
          const labels: Record<string, string> = {
            pixiv: "Pixiv 预设",
            danbooru: "Danbooru 预设",
            gelbooru: "Gelbooru 预设",
            yandere: "Yande.re 预设",
            konachan: "Konachan 预设",
          };
          const map = new Map<string, unknown[]>();
          for (const entry of entries) {
            if (!entry?.label?.trim() && !entry?.query?.trim()) continue;
            const pid = String(entry?.providerId ?? "").trim().toLowerCase();
            const cat = labels[pid] ?? "已保存预设";
            const bucket = map.get(cat);
            if (bucket) bucket.push(entry);
            else map.set(cat, [entry]);
          }
          const groups = Array.from(map.entries()).map(([category, items]) => ({
            category,
            icon: "hash",
            items,
          }));
          return JSON.stringify({ groups });
        }
        if (op === "filter_count") {
          const filters = (payload?.filters ?? {}) as Record<string, unknown>;
          let count = 0;
          if (filters.sort_label && filters.sort_label !== "默认") count += 1;
          if (filters.users_tier && filters.users_tier !== "不限") count += 1;
          if (filters.min_bookmarks && filters.min_bookmarks !== "不限") count += 1;
          if (filters.ai_mode && filters.ai_mode !== "all") count += 1;
          if (filters.r18_mode && filters.r18_mode !== "all") count += 1;
          return JSON.stringify({ count });
        }
        if (op === "visibility_sources") {
          return JSON.stringify({
            sources: [
              "pixiv",
              "all_prisma",
              "pawchive",
              "kemono",
              "coomer",
              "danbooru",
              "gelbooru",
              "e621",
            ],
          });
        }
        if (op === "effective_query_preview") {
          const rawQuery = String(payload?.query ?? "").trim();
          const source = String(payload?.source ?? "Pixiv");
          const filters = (payload?.filters ?? {}) as Record<string, unknown>;
          let activeCount = 0;
          if (filters.sort_label && filters.sort_label !== "默认") activeCount += 1;
          if (filters.users_tier && filters.users_tier !== "不限") activeCount += 1;
          if (filters.min_bookmarks && filters.min_bookmarks !== "不限") activeCount += 1;
          if (filters.ai_mode && filters.ai_mode !== "all") activeCount += 1;
          if (filters.r18_mode && filters.r18_mode !== "all") activeCount += 1;
          const dateDisablesPopular = Boolean(filters.start_date || filters.end_date);
          const tier = String(filters.users_tier ?? "");
          const query =
            source === "Pixiv" && tier && tier !== "不限" && !/\d+users入り/.test(rawQuery)
              ? `${rawQuery}${rawQuery ? " " : ""}${tier.replace("+", "")}users入り`
              : rawQuery;
          return JSON.stringify({ query, activeCount, dateDisablesPopular });
        }
      } catch {
        // ignore
      }
      return JSON.stringify({ ok: false, error: "mock_unhandled_op" });
    },
  },
  {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return () => JSON.stringify({ ok: true, value: null });
    },
  },
);
