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

declare function require(id: "venire-state-nshm"): unknown;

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
    const snap = parseJson<{ data?: Record<string, unknown> }>(facade.getDomain?.(key) ?? facade.getViewModel());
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

import type * as StateInputs from "./stateContracts/inputs";
import type * as StateOutputs from "./stateContracts/outputs";

export type RossiGlobalReadPreference = StateInputs.GlobalReadPreference;
export type RossiPageProcessingStatus = StateOutputs.PageProcessingStatus;
export type RossiVideoPageSessionState = StateInputs.VideoPageSessionState;
export type RossiComicReadPreferenceOverride = StateInputs.ComicReadPreferenceOverride;

export interface RossiSuperResolutionConditionInput {
  readonly source_width: number;
  readonly source_height: number;
  readonly viewport_width: number;
  readonly viewport_height: number;
  readonly scale_factor: number;
  readonly force_upscale: boolean;
  readonly is_animated: boolean;
}

export type RossiSuperResolutionDecision =
  | "run"
  | "skip_animated"
  | "skip_gain_too_small"
  | "skip_exceeds_output_budget"
  | "skip_disabled";

export interface RossiQuickReadDecision {
  readonly chapter_id: string;
  readonly page_index: number;
  readonly use_offline: boolean;
}

// Older hosts omitted these fields from their snapshots.
type LegacyOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RossiReaderSessionView = LegacyOptional<StateOutputs.RossiReaderSessionView,
  "current_page_ocr_status" | "current_page_enhancement_status" | "video">;

export function buildGlobalReadPreference(prefs: RossiPreferences): RossiGlobalReadPreference {
  const extra = prefs as unknown as Record<string, unknown>;
  return {
    read_mode: typeof prefs.readMode === "number" ? prefs.readMode : 0,
    double_page_mode: Boolean(prefs.doublePageMode),
    double_page_offset: Boolean(prefs.doublePageLeadingBlank ?? extra.doublePageOffset),
    auto_trim_enabled: Boolean(prefs.autoTrimPageMargins ?? extra.autoTrimEnabled),
    trim_threshold: typeof extra.trimThreshold === "number" ? extra.trimThreshold : 16,
    sr_enabled: Boolean(prefs.upscaleAutoEnabled ?? extra.srEnabled),
    sr_model: typeof extra.srModel === "string" && extra.srModel.trim() ? extra.srModel : "real_cugan",
    colorize_enabled: Boolean(extra.colorizeEnabled),
    ocr_enabled: Boolean(prefs.translateAutoPage ?? extra.ocrEnabled),
    ocr_display_mode:
      typeof extra.ocrDisplayMode === "string" && extra.ocrDisplayMode.trim()
        ? extra.ocrDisplayMode
        : "overlay",
  };
}

export function toBookPreferenceOverride(
  patch: Partial<RossiPreferences>,
): RossiComicReadPreferenceOverride {
  const extra = patch as unknown as Record<string, unknown>;
  const ov: Record<string, unknown> = {};
  if (typeof patch.readMode === "number") ov.read_mode = patch.readMode;
  if (typeof patch.doublePageMode === "boolean") ov.double_page_mode = patch.doublePageMode;
  if (typeof patch.doublePageLeadingBlank === "boolean") {
    ov.double_page_offset = patch.doublePageLeadingBlank;
  } else if (typeof extra.doublePageOffset === "boolean") {
    ov.double_page_offset = extra.doublePageOffset;
  }
  if (typeof patch.autoTrimPageMargins === "boolean") {
    ov.auto_trim_enabled = patch.autoTrimPageMargins;
  } else if (typeof extra.autoTrimEnabled === "boolean") {
    ov.auto_trim_enabled = extra.autoTrimEnabled;
  }
  if (typeof extra.trimThreshold === "number") ov.trim_threshold = extra.trimThreshold;
  if (typeof patch.upscaleAutoEnabled === "boolean") {
    ov.sr_enabled = patch.upscaleAutoEnabled;
  } else if (typeof extra.srEnabled === "boolean") {
    ov.sr_enabled = extra.srEnabled;
  }
  if (typeof extra.srModel === "string") ov.sr_model = extra.srModel;
  if (typeof extra.colorizeEnabled === "boolean") ov.colorize_enabled = extra.colorizeEnabled;
  if (typeof patch.translateAutoPage === "boolean") {
    ov.ocr_enabled = patch.translateAutoPage;
  } else if (typeof extra.ocrEnabled === "boolean") {
    ov.ocr_enabled = extra.ocrEnabled;
  }
  if (typeof extra.ocrDisplayMode === "string") ov.ocr_display_mode = extra.ocrDisplayMode;
  return ov as RossiComicReadPreferenceOverride;
}

export function hydrateRossiReaderGlobalPreference(prefs: RossiPreferences) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "set_global_preference",
    preference: buildGlobalReadPreference(prefs),
  });
}

export function setRossiBookPreferenceOverride(
  uniqueKey: string,
  overrides: RossiComicReadPreferenceOverride,
) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "set_book_preference_override",
    unique_key: uniqueKey,
    overrides,
  });
}

export function setRossiOcrPageStatus(
  epoch: number,
  pageIndex: number,
  status: RossiPageProcessingStatus,
) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "set_ocr_page_status",
    epoch,
    page_index: Math.max(0, Math.floor(pageIndex)),
    status,
  });
}

export function setRossiEnhancementPageStatus(
  epoch: number,
  pageIndex: number,
  status: RossiPageProcessingStatus,
) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "set_enhancement_page_status",
    epoch,
    page_index: Math.max(0, Math.floor(pageIndex)),
    status,
  });
}

export function toggleRossiOriginalCompare(enabled: boolean) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "toggle_original_compare",
    enabled,
  });
}

export function updateRossiVideoState(video: RossiVideoPageSessionState) {
  return dispatchRossiDomainEvent("rossi_reader_session", {
    op: "update_video_state",
    video,
  });
}

export function evalRossiSuperResolutionCondition(
  enabled: boolean,
  input: RossiSuperResolutionConditionInput,
): RossiSuperResolutionDecision | null {
  return runRossiQuery<RossiSuperResolutionDecision>({
    op: "eval_sr_condition",
    enabled,
    input,
  });
}

export function resolveRossiQuickRead(params: {
  lastReadChapterId?: string | null;
  lastReadPageIndex: number;
  orderedChapterIds: readonly string[];
  readChapterIds: readonly string[];
  downloadedChapterIds: readonly string[];
}): RossiQuickReadDecision | null {
  return runRossiQuery<RossiQuickReadDecision>({
    op: "resolve_quick_read",
    last_read_chapter_id: params.lastReadChapterId ?? null,
    last_read_page_index: Math.max(0, Math.floor(params.lastReadPageIndex)),
    ordered_chapter_ids: [...params.orderedChapterIds],
    read_chapter_ids: [...params.readChapterIds],
    downloaded_chapter_ids: [...params.downloadedChapterIds],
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
  const eff = view.effective_preference;
  return {
    ...base,
    readMode: eff.read_mode,
    doublePageMode: eff.double_page_mode,
    doublePageLeadingBlank: eff.double_page_offset,
    autoTrimPageMargins: eff.auto_trim_enabled,
    upscaleAutoEnabled: eff.sr_enabled,
    translateAutoPage: eff.ocr_enabled,
  };
}

// ── 4. Download Center Queue & ReaderActivityGate (`rossi_download`) ─────────

export type RossiDownloadStorageSummary = StateOutputs.DownloadStorageSummary;
export type RossiDownloadQueueView = LegacyOptional<StateOutputs.RossiDownloadView,
  "yielded_count" | "cancelled_count" | "storage_summary">;

export interface RossiDownloadChapterRef {
  readonly id: string;
  readonly request_id: string;
  readonly order: number;
}

export function findDownloadChapterViaCrux(
  chapters: readonly RossiDownloadChapterRef[],
  target: string,
  fallbackToFirst = false,
): RossiDownloadChapterRef | null {
  const res = runRossiQuery<{ chapter: RossiDownloadChapterRef | null }>({
    op: "find_download_chapter",
    chapters,
    target,
    fallback_to_first: fallbackToFirst,
  });
  return res ? (res.chapter ?? null) : null;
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

// ── 5. Plugins, Cloud Updates, Bytecode Cache, Subscriptions & Web Login ────

export type RossiPluginRegistryEntryInput = LegacyOptional<StateInputs.PluginRegistryEntry, "declared_restricted">;
export type RossiCloudPluginCatalogItem = StateInputs.CloudPluginCatalogItem;

export interface RossiSearchSubscriptionInput {
  readonly unique_key: string;
  readonly plugin_id: string;
  readonly keyword: string;
  readonly last_first_comic_id?: string;
  readonly last_first_comic_title?: string;
  readonly last_first_chapter_count?: number;
  readonly detected_first_comic_id?: string;
  readonly detected_first_comic_title?: string;
  readonly detected_first_chapter_count?: number;
  readonly has_update?: boolean;
  readonly last_check_failed?: boolean;
  readonly deleted?: boolean;
  readonly update_time_ms?: number;
  readonly updated_at_ms?: number;
}

export type RossiPluginsView = Omit<StateOutputs.RossiPluginsView, "plugins"> & {
  readonly plugins: readonly RossiPluginRegistryEntryInput[];
};

export function compareRossiPluginVersions(left: string, right: string): -1 | 0 | 1 | null {
  const res = runRossiQuery<{ ordering?: number }>({
    op: "compare_version",
    left,
    right,
  });
  if (res && (res.ordering === -1 || res.ordering === 0 || res.ordering === 1)) {
    return res.ordering;
  }
  return null;
}

export function hydrateRossiPluginRegistry(plugins: readonly RossiPluginRegistryEntryInput[]) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "hydrate_registry",
    plugins: plugins.map((p) => ({
      uuid: p.uuid,
      name: p.name,
      version: p.version,
      enabled: p.enabled,
      sort_order: p.sort_order,
      declared_restricted: Boolean(p.declared_restricted),
      repo: p.repo ?? "",
      bytecode_hash: p.bytecode_hash ?? null,
      available_update_version: p.available_update_version ?? null,
    })),
  });
}

export function applyRossiCloudCatalog(items: readonly RossiCloudPluginCatalogItem[]) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "apply_cloud_catalog",
    items,
  });
}

export function setRossiPluginEnabledCrux(uuid: string, enabled: boolean) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "set_plugin_enabled",
    uuid,
    enabled,
  });
}

export function reorderRossiPluginsCrux(uuids: readonly string[]) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "reorder_plugins",
    uuids: [...uuids],
  });
}

export function invalidateRossiPluginBytecodeCrux(uuid: string) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "invalidate_bytecode_cache",
    uuid,
  });
}

export function hydrateRossiSubscriptions(subscriptions: readonly RossiSearchSubscriptionInput[]) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "hydrate_subscriptions",
    subscriptions: subscriptions.map((s) => ({
      unique_key: s.unique_key,
      plugin_id: s.plugin_id,
      keyword: s.keyword,
      last_first_comic_id: s.last_first_comic_id ?? "",
      last_first_comic_title: s.last_first_comic_title ?? "",
      last_first_chapter_count: s.last_first_chapter_count ?? 0,
      detected_first_comic_id: s.detected_first_comic_id ?? "",
      detected_first_comic_title: s.detected_first_comic_title ?? "",
      detected_first_chapter_count: s.detected_first_chapter_count ?? 0,
      has_update: Boolean(s.has_update),
      last_check_failed: Boolean(s.last_check_failed),
      deleted: Boolean(s.deleted),
      update_time_ms: s.update_time_ms ?? 0,
      updated_at_ms: s.updated_at_ms ?? 0,
    })),
  });
}

export function markRossiSubscriptionReadCrux(uniqueKey: string, nowMs = Date.now()) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "mark_subscription_read",
    unique_key: uniqueKey,
    now_ms: Math.floor(nowMs),
  });
}

export function requestRossiWebLoginCrux(pluginId: string, loginUrl: string) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "request_web_login",
    plugin_id: pluginId,
    login_url: loginUrl,
  });
}

export function completeRossiWebLoginCrux(pluginId: string, cookiesJson: string) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "complete_web_login",
    plugin_id: pluginId,
    cookies_json: cookiesJson,
  });
}

export function failRossiWebLoginCrux(pluginId: string, message: string) {
  return dispatchRossiDomainEvent("rossi_plugins", {
    op: "fail_web_login",
    plugin_id: pluginId,
    message,
  });
}

export function getRossiPluginsView(): RossiPluginsView | null {
  return readViewModelSection<RossiPluginsView>("rossi_plugins");
}
