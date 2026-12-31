/**
 * Pure view-model mapping & action-dispatch adapter for `PtiloDownloadStoragePanel` (`NSH-48`).
 *
 * Implements the contract specified in `nsh/migration/handoffs/20261229-r85_hel-nsh48-wire-spec.md`:
 * - Zero runtime side effects, zero `node:*` / DOM / filesystem imports
 * - Zero direct `venire-ptilo-native` calls (returns typed `StorageRpcRequest` descriptors)
 * - Enforces the 5-state machine (`idle` | `loading` | `ready` | `mutating` | `error`) and
 *   guards against busy re-entrancy and locked `.nomedia` entries
 */

import type {
  FreyaDownloadDeliveryMode,
  FreyaDownloadRootsSnapshot,
  PtiloDownloadStoragePanelProps,
} from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import type {
  FreyaDownloadRootEntry,
  FreyaDownloadRootKind,
  FreyaNomediaEntry,
} from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles";

export type StoragePanelPhase = "idle" | "loading" | "ready" | "mutating" | "error";

export interface StoragePanelState {
  readonly phase: StoragePanelPhase;
  readonly snapshot: FreyaDownloadRootsSnapshot | null;
  readonly nomediaEntries: readonly FreyaNomediaEntry[];
  readonly isAndroid: boolean;
  readonly isNarrow: boolean;
  readonly error: string | null;
  readonly statusNotice: string | null;
}

export type StoragePanelAction =
  | { readonly type: "refresh" }
  | { readonly type: "changeDeliveryMode"; readonly mode: FreyaDownloadDeliveryMode }
  | { readonly type: "changeAndroidUnified"; readonly unified: boolean }
  | { readonly type: "createUnifiedDirectory" }
  | { readonly type: "activateRoot"; readonly root: FreyaDownloadRootEntry }
  | { readonly type: "verifySaf"; readonly root: FreyaDownloadRootEntry }
  | { readonly type: "pickDesktopRoot" }
  | { readonly type: "pickSafRoot" }
  | { readonly type: "openMigrationWizard" }
  | { readonly type: "toggleNomedia"; readonly entry: FreyaNomediaEntry; readonly hidden: boolean };

export type StorageRpcRequest =
  | { readonly method: "download.roots.get"; readonly params: Readonly<Record<string, never>> }
  | { readonly method: "download.nomedia.list"; readonly params: Readonly<Record<string, never>> }
  | {
      readonly method: "download.roots.set_delivery_mode";
      readonly params: { readonly mode: FreyaDownloadDeliveryMode };
    }
  | {
      readonly method: "download.roots.set_android_unified";
      readonly params: { readonly unified: boolean };
    }
  | {
      readonly method: "download.roots.set_active";
      readonly params: { readonly rootId: string };
    }
  | {
      readonly method: "download.roots.update_health";
      readonly params: { readonly rootId: string; readonly permissionOk: boolean };
    }
  | {
      readonly method: "download.roots.register";
      readonly params: {
        readonly rootId: string;
        readonly location: string;
        readonly kind: FreyaDownloadRootKind;
        readonly permissionOk: boolean;
        readonly setActive: boolean;
      };
    }
  | {
      readonly method: "download.nomedia.set";
      readonly params: { readonly path: string; readonly hidden: boolean; readonly force: boolean };
    };

export type StorageNoopReason =
  | "busy"
  | "locked_nomedia"
  | "already_active"
  | "invalid_root_id"
  | "invalid_path";

export type StorageDispatchResult =
  | {
      readonly kind: "rpc";
      readonly requests: readonly StorageRpcRequest[];
      readonly notice?: string;
    }
  | { readonly kind: "host_picker"; readonly picker: "desktop_root" | "saf_root" }
  | { readonly kind: "open_migration_wizard" }
  | { readonly kind: "noop"; readonly reason: StorageNoopReason };

export type StorageStateEvent =
  | { readonly type: "refresh_start" }
  | {
      readonly type: "refresh_success";
      readonly snapshot: FreyaDownloadRootsSnapshot | null;
      readonly nomediaEntries: readonly FreyaNomediaEntry[];
    }
  | { readonly type: "refresh_error"; readonly error: string }
  | { readonly type: "mutation_start" }
  | {
      readonly type: "mutation_success";
      readonly notice: string | null;
      readonly snapshot?: FreyaDownloadRootsSnapshot | null;
      readonly nomediaEntries?: readonly FreyaNomediaEntry[];
    }
  | { readonly type: "mutation_error"; readonly error: string }
  | { readonly type: "picker_cancel" };

export interface ResolveStorageActionOptions {
  readonly safPermissionOk?: boolean;
}

export interface MapStoragePropsOverrides {
  readonly isAndroid?: boolean;
  readonly isNarrow?: boolean;
}

export function createInitialStoragePanelState(
  options: MapStoragePropsOverrides = {},
): StoragePanelState {
  return {
    phase: "idle",
    snapshot: null,
    nomediaEntries: [],
    isAndroid: Boolean(options.isAndroid),
    isNarrow: Boolean(options.isNarrow),
    error: null,
    statusNotice: null,
  };
}

export function isStoragePanelBusy(phase: StoragePanelPhase): boolean {
  return phase === "loading" || phase === "mutating";
}

function extractEnvelopeError(err: unknown): string {
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim().length > 0) {
      return record.message.trim();
    }
  }
  return "下载存储请求失败";
}

/**
 * Unwraps a raw JSON string or already-parsed RPC response envelope.
 * Supports `{ ok: true, data }`, `{ ok: true, result }`, `{ ok: false, error }`, and bare payloads.
 */
export function unwrapStorageEnvelope(raw: unknown): unknown {
  const parsed = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if ("ok" in obj && obj.ok === false) {
      throw new Error(extractEnvelopeError(obj.error));
    }
    if ("data" in obj && obj.data !== undefined) {
      return obj.data;
    }
    if ("result" in obj && obj.result !== undefined) {
      return obj.result;
    }
  }
  return parsed;
}

export function normalizeDeliveryMode(value: unknown): FreyaDownloadDeliveryMode {
  return value === "private_with_one_way_publish"
    ? "private_with_one_way_publish"
    : "direct_visible";
}

export function normalizeRootKind(value: unknown): FreyaDownloadRootKind {
  if (value === "android_saf_tree") return "androidSafTree";
  if (value === "android_media_store") return "androidMediaStore";
  if (value === "androidMediaStore" || value === "androidSafTree") {
    return value;
  }
  return "fsPath";
}

export function normalizeDownloadRootEntry(value: unknown): FreyaDownloadRootEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const obj = value as Record<string, unknown>;
  const rootId = typeof obj.rootId === "string" ? obj.rootId.trim() : "";
  const location = typeof obj.location === "string" ? obj.location : "";
  if (!rootId) {
    return null;
  }
  const label =
    typeof obj.label === "string" && obj.label.trim().length > 0 ? obj.label.trim() : rootId;
  return {
    rootId,
    label,
    kind: normalizeRootKind(obj.kind),
    location,
    isActive: Boolean(obj.isActive),
    permissionOk: obj.permissionOk !== false,
  };
}

function normalizeMediaStoreTargets(value: unknown): Readonly<Record<string, string>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string") {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Normalizes a `download.roots.get` response (raw JSON or parsed object) into `FreyaDownloadRootsSnapshot`.
 */
export function normalizeDownloadRootsSnapshot(raw: unknown): FreyaDownloadRootsSnapshot | null {
  const payload = unwrapStorageEnvelope(raw);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }
  const obj = payload as Record<string, unknown>;
  const registry = obj.registry && typeof obj.registry === "object" ? obj.registry as Record<string,unknown> : obj;
  const rawRoots = Array.isArray(registry.roots) ? registry.roots : [];
  const roots: FreyaDownloadRootEntry[] = [];
  for (const item of rawRoots) {
    const normalized = normalizeDownloadRootEntry(item);
    if (normalized) {
      roots.push(normalized);
    }
  }
  return {
    deliveryMode: normalizeDeliveryMode(registry.deliveryMode),
    androidUnifiedDownloads: Boolean(registry.androidUnifiedDownloads),
    androidMediaStoreTargets: normalizeMediaStoreTargets(obj.androidMediaStoreTargets),
    roots,
  };
}

export function normalizeNomediaEntry(value: unknown): FreyaNomediaEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const obj = value as Record<string, unknown>;
  const path = typeof obj.path === "string" ? obj.path : "";
  if (!path.trim()) {
    return null;
  }
  const role =
    typeof obj.role === "string" && obj.role.trim().length > 0 ? obj.role.trim() : "downloads";
  return {
    role,
    path,
    hasNomedia: Boolean(obj.hasNomedia),
    locked: Boolean(obj.locked),
  };
}

/**
 * Normalizes a `download.nomedia.list` response (array, `{ entries: [...] }`, or `{ items: [...] }`).
 */
export function normalizeNomediaEntries(raw: unknown): readonly FreyaNomediaEntry[] {
  const payload = unwrapStorageEnvelope(raw);
  let rawList: readonly unknown[] = [];
  if (Array.isArray(payload)) {
    rawList = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.entries)) {
      rawList = obj.entries;
    } else if (Array.isArray(obj.items)) {
      rawList = obj.items;
    }
  }
  const entries: FreyaNomediaEntry[] = [];
  for (const item of rawList) {
    const normalized = normalizeNomediaEntry(item);
    if (normalized) {
      entries.push(normalized);
    }
  }
  return entries;
}

/**
 * Projects `StoragePanelState` into `PtiloDownloadStoragePanelProps` with pure callback dispatchers.
 */
export function mapStorageStateToPanelProps(
  state: StoragePanelState,
  dispatch?: (action: StoragePanelAction) => void,
  overrides: MapStoragePropsOverrides = {},
): PtiloDownloadStoragePanelProps {
  const isAndroid = overrides.isAndroid ?? state.isAndroid;
  const isNarrow = overrides.isNarrow ?? state.isNarrow;

  const base: PtiloDownloadStoragePanelProps = {
    snapshot: state.snapshot,
    nomediaEntries: state.nomediaEntries,
    loading: state.phase === "loading",
    mutating: state.phase === "mutating",
    isAndroid,
    isNarrow,
    error: state.error,
    statusNotice: state.statusNotice,
  };

  if (!dispatch) {
    return base;
  }

  return {
    ...base,
    onRefresh: () => dispatch({ type: "refresh" }),
    onChangeDeliveryMode: (mode) => dispatch({ type: "changeDeliveryMode", mode }),
    onChangeAndroidUnified: (unified) => dispatch({ type: "changeAndroidUnified", unified }),
    onCreateUnifiedDirectory: () => dispatch({ type: "createUnifiedDirectory" }),
    onActivateRoot: (root) => dispatch({ type: "activateRoot", root }),
    onVerifySaf: (root) => dispatch({ type: "verifySaf", root }),
    onPickDesktopRoot: () => dispatch({ type: "pickDesktopRoot" }),
    onPickSafRoot: () => dispatch({ type: "pickSafRoot" }),
    onOpenMigrationWizard: () => dispatch({ type: "openMigrationWizard" }),
    onToggleNomedia: (entry, hidden) => dispatch({ type: "toggleNomedia", entry, hidden }),
  };
}

/**
 * Resolves a UI action against current state into concrete RPC requests, host pickers, or a safe noop.
 */
export function resolveStorageAction(
  state: StoragePanelState,
  action: StoragePanelAction,
  options: ResolveStorageActionOptions = {},
): StorageDispatchResult {
  if (isStoragePanelBusy(state.phase)) {
    return { kind: "noop", reason: "busy" };
  }

  switch (action.type) {
    case "refresh":
      return {
        kind: "rpc",
        requests: [
          { method: "download.roots.get", params: {} },
          { method: "download.nomedia.list", params: {} },
        ],
      };

    case "changeDeliveryMode":
      return {
        kind: "rpc",
        requests: [
          { method: "download.roots.set_delivery_mode", params: { mode: action.mode } },
        ],
        notice:
          action.mode === "direct_visible"
            ? "已切换为直落可见目录"
            : "已切换为私有保存 + 单向发布",
      };

    case "changeAndroidUnified":
      return {
        kind: "rpc",
        requests: [
          {
            method: "download.roots.set_android_unified",
            params: { unified: action.unified },
          },
        ],
        notice: action.unified
          ? "已启用统一落盘 (Download/Freya)"
          : "已切换为按类型分桶保存",
      };

    case "createUnifiedDirectory":
      // Reuses `download.roots.set_android_unified({ unified: true })` per R85 §3.
      return {
        kind: "rpc",
        requests: [
          { method: "download.roots.set_android_unified", params: { unified: true } },
        ],
        notice: "已检查并启用统一下载目录",
      };

    case "activateRoot": {
      const rootId = action.root.rootId.trim();
      if (!rootId) {
        return { kind: "noop", reason: "invalid_root_id" };
      }
      if (action.root.isActive) {
        return { kind: "noop", reason: "already_active" };
      }
      return {
        kind: "rpc",
        requests: [{ method: "download.roots.set_active", params: { rootId } }],
        notice: `已切换下载根目录：${action.root.label}`,
      };
    }

    case "verifySaf": {
      const rootId = action.root.rootId.trim();
      if (!rootId) {
        return { kind: "noop", reason: "invalid_root_id" };
      }
      const permissionOk = options.safPermissionOk ?? action.root.permissionOk;
      return {
        kind: "rpc",
        requests: [
          {
            method: "download.roots.update_health",
            params: { rootId, permissionOk },
          },
        ],
        notice: permissionOk ? "SAF 目录授权有效" : "SAF 目录授权已失效，请重新授权",
      };
    }

    case "pickDesktopRoot":
      return { kind: "host_picker", picker: "desktop_root" };

    case "pickSafRoot":
      return { kind: "host_picker", picker: "saf_root" };

    case "openMigrationWizard":
      return { kind: "open_migration_wizard" };

    case "toggleNomedia": {
      if (action.entry.locked) {
        return { kind: "noop", reason: "locked_nomedia" };
      }
      const path = action.entry.path;
      if (!path.trim()) {
        return { kind: "noop", reason: "invalid_path" };
      }
      return {
        kind: "rpc",
        requests: [
          {
            method: "download.nomedia.set",
            params: { path, hidden: action.hidden, force: false },
          },
        ],
        notice: action.hidden ? "已从系统相册隐藏" : "已恢复系统相册可见",
      };
    }
  }
}

/**
 * Pure 5-state reducer matching `20261229-r85_hel-nsh48-wire-spec.md` §4.
 */
export function reduceStoragePanelState(
  state: StoragePanelState,
  event: StorageStateEvent,
): StoragePanelState {
  switch (event.type) {
    case "refresh_start":
      if (isStoragePanelBusy(state.phase)) {
        return state;
      }
      return {
        ...state,
        phase: "loading",
        error: null,
        statusNotice: null,
      };

    case "refresh_success":
      return {
        ...state,
        phase: "ready",
        snapshot: event.snapshot,
        nomediaEntries: event.nomediaEntries,
        error: null,
      };

    case "refresh_error":
      return {
        ...state,
        phase: "error",
        error: event.error,
      };

    case "mutation_start":
      if (isStoragePanelBusy(state.phase)) {
        return state;
      }
      return {
        ...state,
        phase: "mutating",
        error: null,
        statusNotice: null,
      };

    case "mutation_success":
      return {
        ...state,
        phase: "ready",
        snapshot: event.snapshot !== undefined ? event.snapshot : state.snapshot,
        nomediaEntries:
          event.nomediaEntries !== undefined ? event.nomediaEntries : state.nomediaEntries,
        error: null,
        statusNotice: event.notice,
      };

    case "mutation_error":
      return {
        ...state,
        phase: "error",
        error: event.error,
      };

    case "picker_cancel":
      if (state.phase !== "mutating") {
        return state;
      }
      return {
        ...state,
        phase: "ready",
        error: null,
      };
  }
}
