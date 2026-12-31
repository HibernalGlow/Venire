/**
 * Typed NSH bridge over Crux `StateFacade` (`venire-state-nshm`) for all Rossi
 * domains (`NSH-108`..`NSH-114`):
 * 1. Discover/Feed card badges & favorite highlights (`rossi_query: project_cards`)
 * 2. Bookshelf context menu & folder actions (`rossi_query: resolve_context_menu` + `rossi_shelf`)
 * 3. Reader preferences & session epoch (`rossi_reader_session` + `rossi_download` ReaderActivityGate)
 * 4. Download center queue scheduling & ordering (`rossi_download`)
 *
 * Zero business rules are duplicated in TypeScript: every rule, matcher, menu
 * plan, preference merge, and queue schedule comes strictly from Rust Crux.
 */

import type { StateFacadePort } from "./venireStateBridge";
import type { BreezeComicSummary, RossiHighlight, RossiPreferences } from "./rossiBackend";
import { comicMetadata } from "./rossiDetail";

// ── Facade resolution (supports both NSH runtime & headless Bun test) ────────

let registeredStateFacade: StateFacadePort | null = null;
let stateFacadeOverride: StateFacadePort | null | undefined;

export function registerRossiStateFacade(facade: StateFacadePort | null): void {
  registeredStateFacade = facade;
}

export function setRossiStateFacadeForTest(facade: StateFacadePort | null | undefined): void {
  stateFacadeOverride = facade;
}

function activeFacade(): StateFacadePort | null {
  if (stateFacadeOverride !== undefined) return stateFacadeOverride;
  if (registeredStateFacade) return registeredStateFacade;
  const globalFacade = (globalThis as Record<string, unknown>).__VENIRE_STATE_FACADE__ as
    | StateFacadePort
    | undefined;
  if (globalFacade && typeof globalFacade.dispatch === "function") return globalFacade;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("venire-state-nshm") as { StateFacade?: StateFacadePort };
    if (mod?.StateFacade && typeof mod.StateFacade.dispatch === "function") {
      registeredStateFacade = mod.StateFacade;
      return mod.StateFacade;
    }
  } catch {
    // Headless Bun unit tests without native nshm binary degrade cleanly.
  }
  return null;
}

function parseJson<T>(raw: string | undefined): T | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function dispatchRossiDomainEvent(
  domain:
    | "rossi_policy"
    | "rossi_shelf"
    | "rossi_plugins"
    | "rossi_download"
    | "rossi_reader_session"
    | "rossi_sync_config",
  payload: Record<string, unknown>,
): { ok: boolean; changed: boolean; revision: number; error?: string } {
  const facade = activeFacade();
  if (!facade) return { ok: false, changed: false, revision: 0, error: "state_facade_unavailable" };
  try {
    const res = parseJson<{ ok?: boolean; changed?: boolean; revision?: number; error?: string }>(
      facade.dispatch(JSON.stringify({ domain, payload })),
    );
    if (!res) return { ok: false, changed: false, revision: 0, error: "invalid_dispatch_json" };
    return {
      ok: Boolean(res.ok),
      changed: Boolean(res.changed),
      revision: typeof res.revision === "number" ? res.revision : 0,
      error: res.error,
    };
  } catch (err) {
    return {
      ok: false,
      changed: false,
      revision: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function runRossiQuery<T>(request: Record<string, unknown>): T | null {
  const facade = activeFacade();
  if (!facade?.rossiQuery) return null;
  try {
    const parsed = parseJson<T & { error?: string }>(facade.rossiQuery(JSON.stringify(request)));
    if (!parsed || (typeof parsed === "object" && "error" in parsed && typeof parsed.error === "string")) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

function readViewModelSection<T>(key: string): T | null {
  const facade = activeFacade();
  if (!facade?.getViewModel) return null;
  try {
    const snap = parseJson<{ data?: Record<string, unknown> }>(facade.getViewModel());
    const section = snap?.data?.[key];
    return section && typeof section === "object" ? (section as T) : null;
  } catch {
    return null;
  }
}

// ── 1. Discover / Feed Card Badges (`project_cards`) ─────────────────────────

export type RossiTranslationKind = "none" | "translated" | "chinese" | "raw";

export interface RossiTranslationMatch {
  readonly kind: RossiTranslationKind;
  readonly matched_text?: string | null;
  readonly matched_in_title: boolean;
}

export interface RossiCardBadgeProjection {
  readonly showDownload: boolean;
  readonly showRead: boolean;
  readonly showUnread: boolean;
  readonly translation: RossiTranslationMatch;
  readonly highlights: RossiHighlight;
}

export interface RossiCardBadgePolicyInput {
  readonly download_badge_enabled?: boolean;
  readonly translation_badge_enabled?: boolean;
  readonly read_button_enabled?: boolean;
  readonly favorite_tag_badge_enabled?: boolean;
  readonly unread_indicator_enabled?: boolean;
}

export function projectRossiCardBadges(
  items: readonly BreezeComicSummary[],
  opts?: {
    settings?: Record<string, unknown>;
    policy?: RossiCardBadgePolicyInput;
    extraTranslatedKeywords?: readonly string[];
    cardEnabled?: boolean;
    selectionMode?: boolean;
  },
): readonly RossiCardBadgeProjection[] | null {
  if (!items.length) return [];
  const payloadItems = items.map((book) => {
    const { artists, circles } = comicMetadata(book.raw);
    return {
      pluginId: book.pluginId,
      comicId: book.comicId,
      title: book.title,
      author: book.author,
      tags: book.tags,
      artists,
      circles,
      unread: Boolean(book.raw.unread ?? book.raw.hasUpdate),
    };
  });
  const res = runRossiQuery<RossiCardBadgeProjection[]>({
    op: "project_cards",
    settings: opts?.settings ?? {},
    ...(opts?.policy ? { policy: opts.policy } : {}),
    ...(opts?.extraTranslatedKeywords ? { extra_translated_keywords: opts.extraTranslatedKeywords } : {}),
    items: payloadItems,
    card_enabled: opts?.cardEnabled ?? true,
    selection_mode: opts?.selectionMode ?? false,
  });
  return Array.isArray(res) ? res : null;
}

// ── 2. Bookshelf Context Menu (`resolve_context_menu` + `rossi_shelf`) ───────

export interface RossiContextMenuEntryDef {
  readonly id: string;
  readonly available: boolean;
  readonly persistent: boolean;
  readonly capabilities?: {
    readonly can_hide?: boolean;
    readonly can_collapse?: boolean;
    readonly can_pin?: boolean;
    readonly can_icon_only?: boolean;
  };
}

export interface RossiContextMenuPlannedEntry {
  readonly id: string;
  readonly visibility: "normal" | "collapsed" | "hidden";
  readonly pin: "none" | "top" | "bottom";
  readonly icon_only: boolean;
}

export interface RossiContextMenuPlan {
  readonly top_strip: readonly RossiContextMenuPlannedEntry[];
  readonly top_rows: readonly RossiContextMenuPlannedEntry[];
  readonly list: readonly RossiContextMenuPlannedEntry[];
  readonly collapsed: readonly RossiContextMenuPlannedEntry[];
  readonly bottom_rows: readonly RossiContextMenuPlannedEntry[];
  readonly bottom_strip: readonly RossiContextMenuPlannedEntry[];
  readonly ephemeral: readonly RossiContextMenuPlannedEntry[];
}

export function resolveRossiShelfContextMenu(params: {
  scope: string;
  supportsIconStrip?: boolean;
  entries: readonly RossiContextMenuEntryDef[];
  layout?: { order?: readonly string[]; overrides?: Record<string, unknown> } | null;
  maxStripItems?: number;
}): RossiContextMenuPlan {
  const fromCrux = runRossiQuery<RossiContextMenuPlan>({
    op: "resolve_context_menu",
    definition: {
      scope: params.scope,
      supports_icon_strip: params.supportsIconStrip ?? true,
      entries: params.entries.map((entry) => ({
        id: entry.id,
        available: entry.available,
        persistent: entry.persistent,
        capabilities: {
          can_hide: entry.capabilities?.can_hide ?? true,
          can_collapse: entry.capabilities?.can_collapse ?? true,
          can_pin: entry.capabilities?.can_pin ?? true,
          can_icon_only: entry.capabilities?.can_icon_only ?? true,
        },
      })),
    },
    ...(params.layout ? { layout: params.layout } : {}),
    ...(typeof params.maxStripItems === "number" ? { max_strip_items: params.maxStripItems } : {}),
  });
  if (fromCrux && Array.isArray(fromCrux.list)) return fromCrux;

  // Minimal pass-through fallback only when native StateFacade is absent.
  const list: RossiContextMenuPlannedEntry[] = [];
  const ephemeral: RossiContextMenuPlannedEntry[] = [];
  for (const e of params.entries) {
    if (!e.available) continue;
    const item: RossiContextMenuPlannedEntry = {
      id: e.id,
      visibility: "normal",
      pin: "none",
      icon_only: false,
    };
    if (e.persistent) list.push(item);
    else ephemeral.push(item);
  }
  return {
    top_strip: [],
    top_rows: [],
    list,
    collapsed: [],
    bottom_rows: [],
    bottom_strip: [],
    ephemeral,
  };
}

export function hydrateRossiShelfFolders(
  folders: readonly {
    sync_id: string;
    name: string;
    folder_type: string;
    sort_order?: number;
    item_count?: number;
  }[],
) {
  return dispatchRossiDomainEvent("rossi_shelf", {
    op: "hydrate_folders",
    folders: folders.map((f, idx) => ({
      sync_id: f.sync_id,
      name: f.name,
      folder_type: f.folder_type,
      sort_order: f.sort_order ?? idx,
      item_count: f.item_count ?? 0,
    })),
  });
}

// ── 3. Reader Preferences & Session (`rossi_reader_session`) ─────────────────

export interface RossiGlobalReadPreference {
  readonly read_mode: number;
  readonly double_page_mode: boolean;
  readonly double_page_offset: boolean;
  readonly auto_trim_enabled: boolean;
  readonly trim_threshold: number;
  readonly sr_enabled: boolean;
  readonly sr_model: string;
  readonly colorize_enabled: boolean;
  readonly ocr_enabled: boolean;
  readonly ocr_display_mode: string;
}

export interface RossiReaderSessionView {
  readonly session_epoch: number;
  readonly active_book_key?: string | null;
  readonly active_chapter_id?: string | null;
  readonly current_page_index: number;
  readonly prev_book_key?: string | null;
  readonly next_book_key?: string | null;
  readonly effective_preference: RossiGlobalReadPreference;
  readonly original_compare: boolean;
}

export function hydrateRossiReaderGlobalPreference(prefs: RossiPreferences) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "set_global_preference",
    preference: {
      read_mode: typeof prefs.readMode === "number" ? prefs.readMode : 0,
      double_page_mode: Boolean(prefs.doublePageMode),
      double_page_offset: false,
      auto_trim_enabled: false,
      trim_threshold: 16,
      sr_enabled: false,
      sr_model: "real_cugan",
      colorize_enabled: false,
      ocr_enabled: false,
      ocr_display_mode: "overlay",
    },
  });
}

export function openRossiReaderSession(params: {
  uniqueKey: string;
  chapterId: string;
  pageIndex: number;
  shelfContextKeys?: readonly string[];
}) {
  setRossiDownloadReaderActive(true);
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "open_book",
    unique_key: params.uniqueKey,
    chapter_id: params.chapterId,
    page_index: Math.max(0, Math.floor(params.pageIndex)),
    shelf_context_keys: [...(params.shelfContextKeys ?? [])],
  });
}

export function turnRossiReaderPage(pageIndex: number) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "turn_page",
    page_index: Math.max(0, Math.floor(pageIndex)),
  });
}

export function closeRossiReaderSession() {
  setRossiDownloadReaderActive(false);
  return dispatchRossiDomainEvent("rossi_reader_session", { op: "close_book" });
}

export function getRossiReaderSessionView(): RossiReaderSessionView | null {
  return readViewModelSection<RossiReaderSessionView>("rossi_reader_session");
}

export function mergeRossiReaderPreferences(
  base: RossiPreferences,
  view: RossiReaderSessionView | null,
): RossiPreferences {
  if (!view?.effective_preference) return base;
  return {
    ...base,
    readMode: view.effective_preference.read_mode,
    doublePageMode: view.effective_preference.double_page_mode,
  };
}

// ── 4. Download Center Queue & ReaderActivityGate (`rossi_download`) ─────────

export interface RossiDownloadQueueView {
  readonly active_count: number;
  readonly queued_count: number;
  readonly paused_count: number;
  readonly completed_count: number;
  readonly failed_count: number;
  readonly effective_concurrency: number;
  readonly reader_active: boolean;
  readonly bytes_per_sec: number;
  readonly ordered_task_ids: readonly string[];
}

export function setRossiDownloadReaderActive(active: boolean) {
  return dispatchRossiDomainEvent("rossi_download", {
    op: "set_reader_active",
    active,
  });
}

export function getRossiDownloadQueueView(): RossiDownloadQueueView | null {
  return readViewModelSection<RossiDownloadQueueView>("rossi_download");
}

export function sortByCruxTaskOrder<T extends { readonly taskId: string }>(
  tasks: readonly T[],
  orderedTaskIds: readonly string[] | undefined,
): T[] {
  if (!orderedTaskIds?.length) return [...tasks];
  const rank = new Map<string, number>();
  orderedTaskIds.forEach((id, idx) => {
    rank.set(id, idx);
    rank.set(id.startsWith("rossi:") ? id.slice(6) : "rossi:" + id, idx);
  });
  return [...tasks].sort((a, b) => {
    const ra = rank.get(a.taskId) ?? Number.MAX_SAFE_INTEGER;
    const rb = rank.get(b.taskId) ?? Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });
}
