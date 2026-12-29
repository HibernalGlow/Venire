/**
 * Pure unit tests for `src/downloadStorageAdapter.ts` (`NSH-48` / R88).
 *
 * Uses only `nsh/test` (`expect`, `test`) and relative imports; zero side effects.
 */

import { expect, test } from "nsh/test";

import {
  createInitialStoragePanelState,
  isStoragePanelBusy,
  mapStorageStateToPanelProps,
  normalizeDeliveryMode,
  normalizeDownloadRootEntry,
  normalizeDownloadRootsSnapshot,
  normalizeNomediaEntries,
  normalizeNomediaEntry,
  normalizeRootKind,
  reduceStoragePanelState,
  resolveStorageAction,
  unwrapStorageEnvelope,
  type StoragePanelAction,
  type StoragePanelState,
} from "./src/downloadStorageAdapter";

const SAMPLE_ROOT_FS = {
  rootId: "fs-main",
  label: "主下载目录",
  kind: "fsPath" as const,
  location: "/Users/test/Downloads/Freya",
  isActive: true,
  permissionOk: true,
};

const SAMPLE_ROOT_SAF = {
  rootId: "saf-sd",
  label: "SD 卡目录",
  kind: "androidSafTree" as const,
  location: "content://com.android.externalstorage.documents/tree/primary%3AFreya",
  isActive: false,
  permissionOk: false,
};

const SAMPLE_SNAPSHOT = {
  deliveryMode: "direct_visible" as const,
  androidUnifiedDownloads: true,
  androidMediaStoreTargets: {
    images: "Pictures/Freya",
    downloads: "Download/Freya",
  },
  roots: [SAMPLE_ROOT_FS, SAMPLE_ROOT_SAF],
};

const SAMPLE_NOMEDIA_UNLOCKED = {
  role: "downloads",
  path: "/storage/emulated/0/Download/Freya",
  hasNomedia: false,
  locked: false,
};

const SAMPLE_NOMEDIA_LOCKED = {
  role: "private_cache",
  path: "/data/user/0/app/files/cache",
  hasNomedia: true,
  locked: true,
};

function readyState(overrides: Partial<StoragePanelState> = {}): StoragePanelState {
  return {
    ...createInitialStoragePanelState(),
    phase: "ready",
    snapshot: SAMPLE_SNAPSHOT,
    nomediaEntries: [SAMPLE_NOMEDIA_UNLOCKED, SAMPLE_NOMEDIA_LOCKED],
    ...overrides,
  };
}

test("createInitialStoragePanelState and isStoragePanelBusy defaults", () => {
  const initial = createInitialStoragePanelState();
  expect(initial).toEqual({
    phase: "idle",
    snapshot: null,
    nomediaEntries: [],
    isAndroid: false,
    isNarrow: false,
    error: null,
    statusNotice: null,
  });

  const mobile = createInitialStoragePanelState({ isAndroid: true, isNarrow: true });
  expect(mobile.isAndroid).toBe(true);
  expect(mobile.isNarrow).toBe(true);

  expect(isStoragePanelBusy("idle")).toBe(false);
  expect(isStoragePanelBusy("ready")).toBe(false);
  expect(isStoragePanelBusy("error")).toBe(false);
  expect(isStoragePanelBusy("loading")).toBe(true);
  expect(isStoragePanelBusy("mutating")).toBe(true);
});

test("unwrapStorageEnvelope handles data, result, bare payloads, and errors", () => {
  expect(unwrapStorageEnvelope('{"ok":true,"data":{"a":1}}')).toEqual({ a: 1 });
  expect(unwrapStorageEnvelope({ ok: true, data: null })).toBeNull();
  expect(unwrapStorageEnvelope({ ok: true, result: [1, 2] })).toEqual([1, 2]);
  expect(unwrapStorageEnvelope({ ok: true, data: undefined, result: "fallback" })).toBe("fallback");
  expect(unwrapStorageEnvelope({ plain: true })).toEqual({ plain: true });
  expect(unwrapStorageEnvelope(["x"])).toEqual(["x"]);

  expect(() => unwrapStorageEnvelope('{"ok":false,"error":"  permission denied  "}')).toThrow(
    "permission denied",
  );
  expect(() =>
    unwrapStorageEnvelope({ ok: false, error: { message: "  nested failure  " } }),
  ).toThrow("nested failure");
  expect(() => unwrapStorageEnvelope({ ok: false, error: "   " })).toThrow("下载存储请求失败");
  expect(() => unwrapStorageEnvelope({ ok: false, error: {} })).toThrow("下载存储请求失败");
  expect(() => unwrapStorageEnvelope({ ok: false })).toThrow("下载存储请求失败");
  expect(() => unwrapStorageEnvelope("{not-json")).toThrow();
});

test("normalizeDeliveryMode and normalizeRootKind clamp invalid values", () => {
  expect(normalizeDeliveryMode("private_with_one_way_publish")).toBe(
    "private_with_one_way_publish",
  );
  expect(normalizeDeliveryMode("direct_visible")).toBe("direct_visible");
  expect(normalizeDeliveryMode("unknown")).toBe("direct_visible");
  expect(normalizeDeliveryMode(null)).toBe("direct_visible");

  expect(normalizeRootKind("androidMediaStore")).toBe("androidMediaStore");
  expect(normalizeRootKind("androidSafTree")).toBe("androidSafTree");
  expect(normalizeRootKind("fsPath")).toBe("fsPath");
  expect(normalizeRootKind("cloudDrive")).toBe("fsPath");
  expect(normalizeRootKind(undefined)).toBe("fsPath");
});

test("normalizeDownloadRootEntry trims fields and enforces rootId", () => {
  expect(normalizeDownloadRootEntry(null)).toBeNull();
  expect(normalizeDownloadRootEntry("bad")).toBeNull();
  expect(normalizeDownloadRootEntry({})).toBeNull();
  expect(normalizeDownloadRootEntry({ rootId: "   " })).toBeNull();

  expect(normalizeDownloadRootEntry({ rootId: "  r1  ", label: "   " })).toEqual({
    rootId: "r1",
    label: "r1",
    kind: "fsPath",
    location: "",
    isActive: false,
    permissionOk: true,
  });

  expect(
    normalizeDownloadRootEntry({
      rootId: " saf-1 ",
      label: " 外置卡 ",
      kind: "androidSafTree",
      location: 123,
      isActive: 1,
      permissionOk: false,
    }),
  ).toEqual({
    rootId: "saf-1",
    label: "外置卡",
    kind: "androidSafTree",
    location: "",
    isActive: true,
    permissionOk: false,
  });
});

test("normalizeDownloadRootsSnapshot cleans roots and media store targets", () => {
  expect(normalizeDownloadRootsSnapshot("null")).toBeNull();
  expect(normalizeDownloadRootsSnapshot([])).toBeNull();
  expect(normalizeDownloadRootsSnapshot(42)).toBeNull();

  const snapshot = normalizeDownloadRootsSnapshot(
    JSON.stringify({
      ok: true,
      data: {
        deliveryMode: "private_with_one_way_publish",
        androidUnifiedDownloads: 1,
        androidMediaStoreTargets: {
          images: "Pictures/Freya",
          invalidNum: 123,
          invalidNull: null,
        },
        roots: [
          SAMPLE_ROOT_FS,
          { rootId: "   " },
          null,
          { rootId: "media-1", kind: "androidMediaStore", location: "Download/Freya" },
        ],
      },
    }),
  );

  expect(snapshot).toEqual({
    deliveryMode: "private_with_one_way_publish",
    androidUnifiedDownloads: true,
    androidMediaStoreTargets: { images: "Pictures/Freya" },
    roots: [
      SAMPLE_ROOT_FS,
      {
        rootId: "media-1",
        label: "media-1",
        kind: "androidMediaStore",
        location: "Download/Freya",
        isActive: false,
        permissionOk: true,
      },
    ],
  });

  const emptyTargets = normalizeDownloadRootsSnapshot({
    ok: true,
    result: { androidMediaStoreTargets: ["not", "a", "map"], roots: "invalid" },
  });
  expect(emptyTargets).toEqual({
    deliveryMode: "direct_visible",
    androidUnifiedDownloads: false,
    androidMediaStoreTargets: {},
    roots: [],
  });
});

test("normalizeNomediaEntry and normalizeNomediaEntries handle all list shapes", () => {
  expect(normalizeNomediaEntry(null)).toBeNull();
  expect(normalizeNomediaEntry({ path: "   " })).toBeNull();
  expect(normalizeNomediaEntry({ path: "/dl", role: "  ", hasNomedia: 1, locked: 0 })).toEqual({
    role: "downloads",
    path: "/dl",
    hasNomedia: true,
    locked: false,
  });

  expect(
    normalizeNomediaEntries([SAMPLE_NOMEDIA_UNLOCKED, { path: "" }, null]),
  ).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);

  expect(
    normalizeNomediaEntries({
      ok: true,
      data: {
        entries: [SAMPLE_NOMEDIA_LOCKED],
        items: [SAMPLE_NOMEDIA_UNLOCKED],
      },
    }),
  ).toEqual([SAMPLE_NOMEDIA_LOCKED]);

  expect(
    normalizeNomediaEntries(
      JSON.stringify({ ok: true, result: { items: [SAMPLE_NOMEDIA_UNLOCKED] } }),
    ),
  ).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);

  expect(normalizeNomediaEntries({ ok: true, data: {} })).toEqual([]);
  expect(normalizeNomediaEntries(null)).toEqual([]);
});

test("mapStorageStateToPanelProps maps flags, overrides, and all 10 callbacks", () => {
  const noDispatchProps = mapStorageStateToPanelProps(
    readyState({ phase: "loading", isAndroid: true, isNarrow: true, error: "e", statusNotice: "n" }),
    undefined,
    { isAndroid: false, isNarrow: false },
  );
  expect(noDispatchProps.loading).toBe(true);
  expect(noDispatchProps.mutating).toBe(false);
  expect(noDispatchProps.isAndroid).toBe(false);
  expect(noDispatchProps.isNarrow).toBe(false);
  expect(noDispatchProps.error).toBe("e");
  expect(noDispatchProps.statusNotice).toBe("n");
  expect(noDispatchProps.onRefresh).toBeUndefined();
  expect(noDispatchProps.onToggleNomedia).toBeUndefined();

  const dispatched: StoragePanelAction[] = [];
  const props = mapStorageStateToPanelProps(
    readyState({ phase: "mutating" }),
    (action) => dispatched.push(action),
  );
  expect(props.loading).toBe(false);
  expect(props.mutating).toBe(true);

  props.onRefresh?.();
  props.onChangeDeliveryMode?.("private_with_one_way_publish");
  props.onChangeAndroidUnified?.(false);
  props.onCreateUnifiedDirectory?.();
  props.onActivateRoot?.(SAMPLE_ROOT_SAF);
  props.onVerifySaf?.(SAMPLE_ROOT_SAF);
  props.onPickDesktopRoot?.();
  props.onPickSafRoot?.();
  props.onOpenMigrationWizard?.();
  props.onToggleNomedia?.(SAMPLE_NOMEDIA_UNLOCKED, true);

  expect(dispatched).toEqual([
    { type: "refresh" },
    { type: "changeDeliveryMode", mode: "private_with_one_way_publish" },
    { type: "changeAndroidUnified", unified: false },
    { type: "createUnifiedDirectory" },
    { type: "activateRoot", root: SAMPLE_ROOT_SAF },
    { type: "verifySaf", root: SAMPLE_ROOT_SAF },
    { type: "pickDesktopRoot" },
    { type: "pickSafRoot" },
    { type: "openMigrationWizard" },
    { type: "toggleNomedia", entry: SAMPLE_NOMEDIA_UNLOCKED, hidden: true },
  ]);
});

test("resolveStorageAction guards busy states and maps all RPC/host actions", () => {
  expect(resolveStorageAction(readyState({ phase: "loading" }), { type: "refresh" })).toEqual({
    kind: "noop",
    reason: "busy",
  });
  expect(
    resolveStorageAction(readyState({ phase: "mutating" }), {
      type: "pickDesktopRoot",
    }),
  ).toEqual({ kind: "noop", reason: "busy" });

  const state = readyState();

  expect(resolveStorageAction(state, { type: "refresh" })).toEqual({
    kind: "rpc",
    requests: [
      { method: "download.roots.get", params: {} },
      { method: "download.nomedia.list", params: {} },
    ],
  });

  expect(
    resolveStorageAction(state, {
      type: "changeDeliveryMode",
      mode: "private_with_one_way_publish",
    }),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.roots.set_delivery_mode",
        params: { mode: "private_with_one_way_publish" },
      },
    ],
    notice: "已切换为私有保存 + 单向发布",
  });

  expect(
    resolveStorageAction(state, { type: "changeDeliveryMode", mode: "direct_visible" }),
  ).toEqual({
    kind: "rpc",
    requests: [
      { method: "download.roots.set_delivery_mode", params: { mode: "direct_visible" } },
    ],
    notice: "已切换为直落可见目录",
  });

  expect(resolveStorageAction(state, { type: "changeAndroidUnified", unified: true })).toEqual({
    kind: "rpc",
    requests: [{ method: "download.roots.set_android_unified", params: { unified: true } }],
    notice: "已启用统一落盘 (Download/Freya)",
  });

  expect(resolveStorageAction(state, { type: "changeAndroidUnified", unified: false })).toEqual({
    kind: "rpc",
    requests: [{ method: "download.roots.set_android_unified", params: { unified: false } }],
    notice: "已切换为按类型分桶保存",
  });

  expect(resolveStorageAction(state, { type: "createUnifiedDirectory" })).toEqual({
    kind: "rpc",
    requests: [{ method: "download.roots.set_android_unified", params: { unified: true } }],
    notice: "已检查并启用统一下载目录",
  });

  expect(
    resolveStorageAction(state, {
      type: "activateRoot",
      root: { ...SAMPLE_ROOT_SAF, rootId: "   " },
    }),
  ).toEqual({ kind: "noop", reason: "invalid_root_id" });

  expect(resolveStorageAction(state, { type: "activateRoot", root: SAMPLE_ROOT_FS })).toEqual({
    kind: "noop",
    reason: "already_active",
  });

  expect(
    resolveStorageAction(state, {
      type: "activateRoot",
      root: { ...SAMPLE_ROOT_SAF, rootId: "  saf-sd  " },
    }),
  ).toEqual({
    kind: "rpc",
    requests: [{ method: "download.roots.set_active", params: { rootId: "saf-sd" } }],
    notice: "已切换下载根目录：SD 卡目录",
  });

  expect(
    resolveStorageAction(state, {
      type: "verifySaf",
      root: { ...SAMPLE_ROOT_SAF, rootId: "" },
    }),
  ).toEqual({ kind: "noop", reason: "invalid_root_id" });

  expect(resolveStorageAction(state, { type: "verifySaf", root: SAMPLE_ROOT_SAF })).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.roots.update_health",
        params: { rootId: "saf-sd", permissionOk: false },
      },
    ],
    notice: "SAF 目录授权已失效，请重新授权",
  });

  expect(
    resolveStorageAction(
      state,
      { type: "verifySaf", root: SAMPLE_ROOT_SAF },
      { safPermissionOk: true },
    ),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.roots.update_health",
        params: { rootId: "saf-sd", permissionOk: true },
      },
    ],
    notice: "SAF 目录授权有效",
  });

  expect(resolveStorageAction(state, { type: "pickDesktopRoot" })).toEqual({
    kind: "host_picker",
    picker: "desktop_root",
  });
  expect(resolveStorageAction(state, { type: "pickSafRoot" })).toEqual({
    kind: "host_picker",
    picker: "saf_root",
  });
  expect(resolveStorageAction(state, { type: "openMigrationWizard" })).toEqual({
    kind: "open_migration_wizard",
  });

  expect(
    resolveStorageAction(state, {
      type: "toggleNomedia",
      entry: { ...SAMPLE_NOMEDIA_LOCKED, path: "" },
      hidden: false,
    }),
  ).toEqual({ kind: "noop", reason: "locked_nomedia" });

  expect(
    resolveStorageAction(state, {
      type: "toggleNomedia",
      entry: { ...SAMPLE_NOMEDIA_UNLOCKED, path: "   " },
      hidden: true,
    }),
  ).toEqual({ kind: "noop", reason: "invalid_path" });

  expect(
    resolveStorageAction(state, {
      type: "toggleNomedia",
      entry: SAMPLE_NOMEDIA_UNLOCKED,
      hidden: true,
    }),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.nomedia.set",
        params: { path: SAMPLE_NOMEDIA_UNLOCKED.path, hidden: true, force: false },
      },
    ],
    notice: "已从系统相册隐藏",
  });

  expect(
    resolveStorageAction(state, {
      type: "toggleNomedia",
      entry: SAMPLE_NOMEDIA_UNLOCKED,
      hidden: false,
    }),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.nomedia.set",
        params: { path: SAMPLE_NOMEDIA_UNLOCKED.path, hidden: false, force: false },
      },
    ],
    notice: "已恢复系统相册可见",
  });
});

test("reduceStoragePanelState enforces 5-state machine transitions and snapshot retention", () => {
  const initial = createInitialStoragePanelState();

  const loading = reduceStoragePanelState(initial, { type: "refresh_start" });
  expect(loading.phase).toBe("loading");
  expect(loading.error).toBeNull();
  expect(loading.statusNotice).toBeNull();
  expect(initial.phase).toBe("idle");

  expect(reduceStoragePanelState(loading, { type: "refresh_start" })).toBe(loading);
  expect(reduceStoragePanelState(loading, { type: "mutation_start" })).toBe(loading);

  const ready = reduceStoragePanelState(loading, {
    type: "refresh_success",
    snapshot: SAMPLE_SNAPSHOT,
    nomediaEntries: [SAMPLE_NOMEDIA_UNLOCKED],
  });
  expect(ready.phase).toBe("ready");
  expect(ready.snapshot).toEqual(SAMPLE_SNAPSHOT);
  expect(ready.nomediaEntries).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);
  expect(ready.error).toBeNull();

  const refreshErr = reduceStoragePanelState(ready, {
    type: "refresh_error",
    error: "network timeout",
  });
  expect(refreshErr.phase).toBe("error");
  expect(refreshErr.error).toBe("network timeout");
  expect(refreshErr.snapshot).toEqual(SAMPLE_SNAPSHOT);
  expect(refreshErr.nomediaEntries).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);

  const mutating = reduceStoragePanelState(refreshErr, { type: "mutation_start" });
  expect(mutating.phase).toBe("mutating");
  expect(mutating.error).toBeNull();
  expect(mutating.statusNotice).toBeNull();
  expect(reduceStoragePanelState(mutating, { type: "mutation_start" })).toBe(mutating);
  expect(reduceStoragePanelState(mutating, { type: "refresh_start" })).toBe(mutating);

  const afterCancel = reduceStoragePanelState(mutating, { type: "picker_cancel" });
  expect(afterCancel.phase).toBe("ready");
  expect(afterCancel.error).toBeNull();
  expect(afterCancel.snapshot).toEqual(SAMPLE_SNAPSHOT);
  expect(reduceStoragePanelState(afterCancel, { type: "picker_cancel" })).toBe(afterCancel);
  expect(reduceStoragePanelState(loading, { type: "picker_cancel" })).toBe(loading);

  const afterMutKeep = reduceStoragePanelState(mutating, {
    type: "mutation_success",
    notice: "已更新",
  });
  expect(afterMutKeep.phase).toBe("ready");
  expect(afterMutKeep.statusNotice).toBe("已更新");
  expect(afterMutKeep.snapshot).toEqual(SAMPLE_SNAPSHOT);
  expect(afterMutKeep.nomediaEntries).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);

  const afterMutReplace = reduceStoragePanelState(mutating, {
    type: "mutation_success",
    notice: "已清空",
    snapshot: null,
    nomediaEntries: [],
  });
  expect(afterMutReplace.snapshot).toBeNull();
  expect(afterMutReplace.nomediaEntries).toEqual([]);

  const afterMutErr = reduceStoragePanelState(mutating, {
    type: "mutation_error",
    error: "write failed",
  });
  expect(afterMutErr.phase).toBe("error");
  expect(afterMutErr.error).toBe("write failed");
  expect(afterMutErr.snapshot).toEqual(SAMPLE_SNAPSHOT);
  expect(afterMutErr.nomediaEntries).toEqual([SAMPLE_NOMEDIA_UNLOCKED]);
});
