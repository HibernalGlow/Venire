/**
 * Thin TypeScript adapter for the Rust Crux `rossi_ocr` session bridge (`NSH-98`).
 *
 * Delegates OCR config, LRU page cache, `session_epoch` cancellation, fallback
 * state, and bilingual selection to `StateFacade.rossiOcr` (backed by
 * `core/venire_state_core::domain::rossi_ocr` via `SessionRegistry<RossiOcrState>`).
 * Keeps zero parallel business state in TSX.
 */

import type { ReaderTranslateState, ReaderTranslatedBlock } from "./rossi_native_session";
import type { OcrFallbackReason, OcrPageStatus } from "./rossi_ocr_controller";

export interface RossiOcrFacadePort {
  rossiOcr?(requestJson: string): string;
}

export interface RossiOcrBridgeConfig {
  readonly source_lang: string;
  readonly target_lang: string;
  readonly glossary: string;
  readonly engine: "apple_on_device" | "ml_kit_on_device" | "endpoint" | "hy_mt2_local" | "index_local";
  readonly ep: "auto" | "cpu" | "coreml" | "directml";
  readonly recognizer_profile: "ctc_light" | "manga_ocr_legacy";
  readonly preprocess_stage: "ocr" | "inpaint" | "translate";
  readonly display_mode: "overlay" | "baked";
  readonly auto_translate_page: boolean;
  readonly skip_inpaint: boolean;
  readonly clean_base_translation_sr: boolean;
  readonly compact_local_translation: boolean;
  readonly vlm_refine_enabled: boolean;
  readonly base_url: string;
  readonly model: string;
}

export interface RossiOcrBridgeView {
  readonly revision: number;
  readonly session_epoch: number;
  readonly active_book_key?: string;
  readonly active_chapter_id?: string;
  readonly current_page_index: number;
  readonly total_pages: number;
  readonly page_enabled: boolean;
  readonly original_preview: boolean;
  readonly bilingual_open: boolean;
  readonly selected_block_id?: number;
  readonly config: RossiOcrBridgeConfig;
  readonly config_ready: boolean;
  readonly chapter_phase: "idle" | "running" | "paused" | "completed" | "failed";
  readonly chapter_done: number;
  readonly chapter_total: number;
  readonly page_status: OcrPageStatus;
  readonly overlay_visible: boolean;
  readonly blocked_by_original_preview: boolean;
  readonly cache_hit: boolean;
  readonly cache_entries: number;
  readonly fallback_reason?: OcrFallbackReason;
  readonly error?: string;
  readonly blocks: readonly ReaderTranslatedBlock[];
}

export interface RossiOcrBridgeEnvelope {
  readonly ok: boolean;
  readonly changed?: boolean;
  readonly closed?: boolean;
  readonly sessionId?: number;
  readonly view?: RossiOcrBridgeView;
  readonly error?: string;
}

export function toReaderTranslateStateFromOcrView(
  view: RossiOcrBridgeView,
): {
  readonly translate: ReaderTranslateState;
  readonly cacheHit: boolean;
  readonly fallbackReason: OcrFallbackReason | null;
  readonly selectedBlockId: number | null;
} {
  let phase: ReaderTranslateState["phase"] = "idle";
  if (view.page_enabled) {
    if (view.blocked_by_original_preview) {
      phase = "blocked_by_original_preview";
    } else if (view.page_status === "running" || view.page_status === "queued") {
      phase = "building";
    } else if (view.page_status === "failed" || view.page_status === "fallback_original") {
      phase = "failed";
    } else if (view.page_status === "ready") {
      phase = "showing";
    }
  }
  return {
    translate: {
      pageEnabled: view.page_enabled,
      phase,
      displayMode: view.config.display_mode,
      bilingualOpen: view.bilingual_open,
      targetLang: view.config.target_lang,
      preprocessStage: view.config.preprocess_stage,
      autoTranslatePage: view.config.auto_translate_page,
      skipInpaint: view.config.skip_inpaint,
      chapterPhase: view.chapter_phase,
      chapterDone: view.chapter_done,
      chapterTotal: view.chapter_total,
      blocks: view.blocks,
      notice: view.cache_hit ? "cache_hit" : undefined,
      error: view.error ?? view.fallback_reason,
    },
    cacheHit: view.cache_hit,
    fallbackReason: view.fallback_reason ?? null,
    selectedBlockId: view.selected_block_id ?? null,
  };
}

export function createRossiOcrBridge(facade: RossiOcrFacadePort | null) {
  let sessionId: number | null = null;
  let lastView: RossiOcrBridgeView | null = null;

  function call(payload: Record<string, unknown>): RossiOcrBridgeEnvelope | null {
    if (!facade?.rossiOcr) return null;
    try {
      const parsed = JSON.parse(facade.rossiOcr(JSON.stringify(payload))) as RossiOcrBridgeEnvelope;
      if (!parsed || typeof parsed !== "object") return null;
      if (parsed.ok && parsed.view) lastView = parsed.view;
      return parsed;
    } catch {
      return null;
    }
  }

  function ensureSession(config?: RossiOcrBridgeConfig): number | null {
    if (sessionId !== null) return sessionId;
    const res = call(config ? { op: "create_session", config } : { op: "create_session" });
    if (res?.ok && typeof res.sessionId === "number") {
      sessionId = res.sessionId;
      return sessionId;
    }
    return null;
  }

  function send(payload: Record<string, unknown>): RossiOcrBridgeView | null {
    const sid = ensureSession();
    if (sid === null) return null;
    const res = call({ ...payload, sessionId: sid });
    return res?.ok && res.view ? res.view : null;
  }

  return {
    get available() {
      return typeof facade?.rossiOcr === "function";
    },
    get sessionId() {
      return sessionId;
    },
    get view() {
      return lastView;
    },
    open(config?: RossiOcrBridgeConfig) {
      return ensureSession(config);
    },
    openBook(bookKey: string, chapterId: string, pageIndex: number, totalPages: number) {
      return send({
        op: "open_book",
        book_key: bookKey,
        chapter_id: chapterId,
        page_index: Math.max(0, pageIndex),
        total_pages: Math.max(0, totalPages),
      });
    },
    closeBook() {
      return send({ op: "close_book" });
    },
    turnPage(pageIndex: number) {
      return send({ op: "turn_page", page_index: Math.max(0, pageIndex) });
    },
    setPageEnabled(enabled: boolean) {
      return send({ op: "set_page_enabled", enabled });
    },
    setOriginalPreview(enabled: boolean) {
      return send({ op: "set_original_preview", enabled });
    },
    setBilingualOpen(open: boolean) {
      return send({ op: "set_bilingual_open", open });
    },
    selectBlock(blockId: number | null) {
      return send({ op: "select_block", block_id: blockId });
    },
    setConfig(config: RossiOcrBridgeConfig) {
      return send({ op: "set_config", config });
    },
    completePage(
      epoch: number,
      pageIndex: number,
      blocks: readonly ReaderTranslatedBlock[],
      skippedInpaint = false,
      updatedAtMs = Date.now(),
    ) {
      return send({
        op: "complete_page",
        epoch,
        page_index: Math.max(0, pageIndex),
        blocks,
        skipped_inpaint: skippedInpaint,
        updated_at_ms: Math.max(0, Math.trunc(updatedAtMs)),
      });
    },
    fallbackPage(
      epoch: number,
      pageIndex: number,
      reason: OcrFallbackReason,
      error?: string,
    ) {
      return send({
        op: "fallback_page",
        epoch,
        page_index: Math.max(0, pageIndex),
        reason,
        error: error ?? null,
      });
    },
    snapshot() {
      return send({ op: "snapshot" });
    },
    dispose() {
      if (sessionId === null) return false;
      const sid = sessionId;
      sessionId = null;
      lastView = null;
      const res = call({ op: "close", sessionId: sid });
      return Boolean(res?.ok && res.closed);
    },
  };
}
