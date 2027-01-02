import { describe, expect, test } from "bun:test";
import type { ReaderTranslatedBlock } from "./rossi_native_session";
import {
  createRossiOcrBridge,
  toReaderTranslateStateFromOcrView,
  type RossiOcrBridgeConfig,
  type RossiOcrBridgeView,
} from "./rossi_ocr_bridge";

const DEFAULT_CONFIG: RossiOcrBridgeConfig = {
  source_lang: "ja",
  target_lang: "zh-Hans",
  glossary: "",
  engine: "apple_on_device",
  ep: "auto",
  recognizer_profile: "manga_ocr_legacy",
  preprocess_stage: "translate",
  display_mode: "overlay",
  auto_translate_page: false,
  skip_inpaint: false,
  clean_base_translation_sr: true,
  compact_local_translation: false,
  vlm_refine_enabled: false,
  base_url: "",
  model: "",
};

const SAMPLE_BLOCK: ReaderTranslatedBlock = {
  id: 0,
  x: 0.1,
  y: 0.12,
  width: 0.25,
  height: 0.14,
  sourceText: "待て！",
  translatedText: "等等！",
  vertical: true,
};

function makeMockRustFacade() {
  let nextId = 1;
  const sessions = new Map<
    number,
    {
      revision: number;
      epoch: number;
      book?: string;
      chapter?: string;
      page: number;
      total: number;
      enabled: boolean;
      originalPreview: boolean;
      bilingualOpen: boolean;
      selectedBlockId?: number;
      config: RossiOcrBridgeConfig;
      cache: Map<string, readonly ReaderTranslatedBlock[]>;
      status: Map<number, "idle" | "running" | "ready" | "fallback_original">;
      cacheHit: Map<number, boolean>;
      fallback: Map<number, "offline" | "model_unavailable" | "error">;
      error: Map<number, string>;
    }
  >();

  const cacheKey = (book: string, chapter: string, page: number, cfg: RossiOcrBridgeConfig) =>
    `${book}::${chapter}::${page}::${cfg.target_lang}::${cfg.preprocess_stage}`;

  const project = (s: NonNullable<ReturnType<typeof sessions.get>>): RossiOcrBridgeView => {
    const key = s.book && s.chapter ? cacheKey(s.book, s.chapter, s.page, s.config) : "";
    const blocks = key ? (s.cache.get(key) ?? []) : [];
    const page_status = s.status.get(s.page) ?? (blocks.length ? "ready" : "idle");
    const blocked = s.enabled && s.originalPreview;
    return {
      revision: s.revision,
      session_epoch: s.epoch,
      active_book_key: s.book,
      active_chapter_id: s.chapter,
      current_page_index: s.page,
      total_pages: s.total,
      page_enabled: s.enabled,
      original_preview: s.originalPreview,
      bilingual_open: s.bilingualOpen,
      selected_block_id: s.selectedBlockId,
      config: s.config,
      config_ready: true,
      chapter_phase: "idle",
      chapter_done: 0,
      chapter_total: s.total,
      page_status,
      overlay_visible: s.enabled && !s.originalPreview && page_status === "ready" && blocks.length > 0,
      blocked_by_original_preview: blocked,
      cache_hit: s.cacheHit.get(s.page) ?? false,
      cache_entries: s.cache.size,
      fallback_reason: s.fallback.get(s.page),
      error: s.error.get(s.page),
      blocks,
    };
  };

  return {
    rossiOcr(raw: string): string {
      const req = JSON.parse(raw) as Record<string, unknown>;
      const op = req.op as string;
      if (op === "create_session") {
        const sid = nextId++;
        const st = {
          revision: 0,
          epoch: 0,
          page: 0,
          total: 0,
          enabled: false,
          originalPreview: false,
          bilingualOpen: false,
          config: (req.config as RossiOcrBridgeConfig | undefined) ?? { ...DEFAULT_CONFIG },
          cache: new Map(),
          status: new Map(),
          cacheHit: new Map(),
          fallback: new Map(),
          error: new Map(),
        };
        sessions.set(sid, st);
        return JSON.stringify({ ok: true, changed: false, sessionId: sid, view: project(st) });
      }
      const sid = req.sessionId as number;
      if (op === "close") {
        const closed = sessions.delete(sid);
        return JSON.stringify({ ok: true, closed, sessionId: sid });
      }
      const st = sessions.get(sid);
      if (!st) return JSON.stringify({ ok: false, error: `unknown rossi_ocr sessionId: ${sid}` });
      let changed = true;
      switch (op) {
        case "snapshot":
          changed = false;
          break;
        case "open_book":
          st.epoch += 1;
          st.book = req.book_key as string;
          st.chapter = req.chapter_id as string;
          st.page = req.page_index as number;
          st.total = req.total_pages as number;
          st.status.clear();
          st.cacheHit.clear();
          st.fallback.clear();
          st.error.clear();
          st.originalPreview = false;
          st.selectedBlockId = undefined;
          break;
        case "turn_page": {
          st.page = req.page_index as number;
          st.selectedBlockId = undefined;
          const k = st.book && st.chapter ? cacheKey(st.book, st.chapter, st.page, st.config) : "";
          if (k && st.cache.has(k)) {
            st.status.set(st.page, "ready");
            st.cacheHit.set(st.page, true);
          }
          break;
        }
        case "set_page_enabled":
          st.enabled = Boolean(req.enabled);
          break;
        case "set_original_preview":
          st.originalPreview = Boolean(req.enabled);
          break;
        case "set_bilingual_open":
          st.bilingualOpen = Boolean(req.open);
          break;
        case "select_block":
          st.selectedBlockId = (req.block_id as number | null) ?? undefined;
          break;
        case "complete_page": {
          if (req.epoch !== st.epoch) {
            changed = false;
            break;
          }
          const page = req.page_index as number;
          if (st.book && st.chapter) {
            st.cache.set(
              cacheKey(st.book, st.chapter, page, st.config),
              req.blocks as readonly ReaderTranslatedBlock[],
            );
          }
          st.status.set(page, "ready");
          st.cacheHit.set(page, false);
          st.fallback.delete(page);
          st.error.delete(page);
          break;
        }
        case "fallback_page": {
          if (req.epoch !== st.epoch) {
            changed = false;
            break;
          }
          const page = req.page_index as number;
          st.status.set(page, "fallback_original");
          st.fallback.set(page, req.reason as "offline" | "model_unavailable" | "error");
          if (typeof req.error === "string") st.error.set(page, req.error);
          break;
        }
      }
      if (changed) st.revision += 1;
      return JSON.stringify({ ok: true, changed, sessionId: sid, view: project(st) });
    },
  };
}

describe("rossi_ocr_bridge (NSH-98)", () => {
  test("drives Rust rossi_ocr session lifecycle: cache hit, original preview, epoch discard, fallback, dispose", () => {
    const bridge = createRossiOcrBridge(makeMockRustFacade());
    expect(bridge.available).toBe(true);

    const vOpen = bridge.openBook("bika:42", "ch1", 0, 5)!;
    const ep1 = vOpen.session_epoch;
    expect(vOpen.active_book_key).toBe("bika:42");
    bridge.setPageEnabled(true);

    const vDone = bridge.completePage(ep1, 0, [SAMPLE_BLOCK], false, 1000)!;
    expect(vDone.overlay_visible).toBe(true);
    expect(vDone.cache_entries).toBe(1);

    bridge.turnPage(2);
    const vBack = bridge.turnPage(0)!;
    expect(vBack.cache_hit).toBe(true);
    const mappedBack = toReaderTranslateStateFromOcrView(vBack);
    expect(mappedBack.cacheHit).toBe(true);
    expect(mappedBack.translate.phase).toBe("showing");
    expect(mappedBack.translate.notice).toBe("cache_hit");

    const vPaused = bridge.setOriginalPreview(true)!;
    expect(toReaderTranslateStateFromOcrView(vPaused).translate.phase).toBe(
      "blocked_by_original_preview",
    );

    const vSwitched = bridge.openBook("bika:99", "ch1", 0, 3)!;
    const ep2 = vSwitched.session_epoch;
    expect(ep2).toBeGreaterThan(ep1);

    // Stale completion from ep1 must be ignored.
    const vStale = bridge.completePage(ep1, 0, [SAMPLE_BLOCK], false, 2000)!;
    expect(vStale.blocks).toEqual([]);

    // Offline fallback keeps original image readable.
    const vOffline = bridge.fallbackPage(ep2, 0, "offline", "offline")!;
    const mappedOffline = toReaderTranslateStateFromOcrView(vOffline);
    expect(mappedOffline.fallbackReason).toBe("offline");
    expect(mappedOffline.translate.phase).toBe("failed");

    expect(bridge.dispose()).toBe(true);
    expect(bridge.dispose()).toBe(false);
  });

  test("degrades gracefully when native rossiOcr facade is unavailable", () => {
    const bridge = createRossiOcrBridge(null);
    expect(bridge.available).toBe(false);
    expect(bridge.openBook("bika:1", "ch1", 0, 1)).toBeNull();
    expect(bridge.dispose()).toBe(false);
  });
});
