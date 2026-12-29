/**
 * V29-R91-HEL-NSH48-WIRE-TEST
 * Pure contract & round-trip verification test between `src/downloadStorageAdapter.ts`,
 * `ptilo_download_storage_panel.tsx`, and `ptilo_download_storage_tiles.tsx`.
 *
 * Strictly uses `nsh/test` (`test` / `expect`) with zero `node:*` imports.
 */

import { expect, test } from "nsh/test";
import type {
  FreyaDownloadDeliveryMode,
  FreyaDownloadRootsSnapshot,
  PtiloDownloadStoragePanelProps,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import type {
  FreyaDownloadRootEntry,
  FreyaDownloadRootKind,
  FreyaNomediaEntry,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles";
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
  type StorageDispatchResult,
  type StoragePanelAction,
  type StoragePanelPhase,
  type StoragePanelState,
  type StorageRpcRequest,
} from "./src/downloadStorageAdapter";

// Compile-time check: verify exact keys of `PtiloDownloadStoragePanelProps` (18 keys).
type ExpectedPanelPropKeys =
  | "snapshot"
  | "nomediaEntries"
  | "loading"
  | "mutating"
  | "isAndroid"
  | "isNarrow"
  | "error"
  | "statusNotice"
  | "onRefresh"
  | "onChangeDeliveryMode"
  | "onChangeAndroidUnified"
  | "onCreateUnifiedDirectory"
  | "onActivateRoot"
  | "onVerifySaf"
  | "onPickDesktopRoot"
  | "onPickSafRoot"
  | "onOpenMigrationWizard"
  | "onToggleNomedia";

type PanelPropsKeysMatch =
  Exclude<keyof PtiloDownloadStoragePanelProps, ExpectedPanelPropKeys> extends never
    ? Exclude<ExpectedPanelPropKeys, keyof PtiloDownloadStoragePanelProps> extends never
      ? true
      : false
    : false;
const PANEL_PROPS_KEYS_MATCH: PanelPropsKeysMatch = true;

// Compile-time check: verify `FreyaDownloadRootKind` and `FreyaDownloadDeliveryMode` unions.
const VALID_DELIVERY_MODES: readonly FreyaDownloadDeliveryMode[] = [
  "direct_visible",
  "private_with_one_way_publish",
];
const VALID_ROOT_KINDS: readonly FreyaDownloadRootKind[] = [
  "fsPath",
  "androidMediaStore",
  "androidSafTree",
];

// Compile-time check: `download.roots.register` RPC method shape stays compatible with entry types.
const SAMPLE_REGISTER_RPC: StorageRpcRequest = {
  method: "download.roots.register",
  params: {
    rootId: "root-custom",
    location: "/Users/glow/Downloads/Custom",
    kind: "fsPath",
    permissionOk: true,
    setActive: true,
  },
};

const FIXTURE_ROOTS: readonly FreyaDownloadRootEntry[] = [
  {
    rootId: "root-active",
    label: "主下载目录",
    kind: "fsPath",
    location: "/Users/glow/Downloads/Freya",
    isActive: true,
    permissionOk: true,
  },
  {
    rootId: "root-saf",
    label: "外置 SD 卡",
    kind: "androidSafTree",
    location: "content://tree/primary%3ADownload%2FFreya",
    isActive: false,
    permissionOk: true,
  },
  {
    rootId: "root-ms",
    label: "系统 MediaStore",
    kind: "androidMediaStore",
    location: "Download/Freya/ptilo",
    isActive: false,
    permissionOk: true,
  },
];

const FIXTURE_SNAPSHOT: FreyaDownloadRootsSnapshot = {
  deliveryMode: "direct_visible",
  androidUnifiedDownloads: false,
  androidMediaStoreTargets: {
    image: "Pictures/Freya",
    video: "Movies/Freya",
    document: "Download/Freya",
  },
  roots: FIXTURE_ROOTS,
};

const FIXTURE_NOMEDIA: readonly FreyaNomediaEntry[] = [
  {
    role: "app_data",
    path: "/data/user/0/app/.freya",
    hasNomedia: true,
    locked: true,
  },
  {
    role: "downloads",
    path: "/storage/emulated/0/Download/Freya",
    hasNomedia: false,
    locked: false,
  },
];

test("NSH-48 wire verify: PtiloDownloadStoragePanelProps exposes exact 18/18 keys", () => {
  expect(PANEL_PROPS_KEYS_MATCH).toBe(true);
  expect(VALID_DELIVERY_MODES).toEqual([
    "direct_visible",
    "private_with_one_way_publish",
  ]);
  expect(VALID_ROOT_KINDS).toEqual([
    "fsPath",
    "androidMediaStore",
    "androidSafTree",
  ]);
  expect(SAMPLE_REGISTER_RPC.method).toBe("download.roots.register");

  const readyState = {
    ...createInitialStoragePanelState({ isAndroid: true, isNarrow: false }),
    phase: "ready" as const,
    snapshot: FIXTURE_SNAPSHOT,
    nomediaEntries: FIXTURE_NOMEDIA,
    statusNotice: "已就绪",
  };

  const propsWithDispatch = mapStorageStateToPanelProps(readyState, () => {});
  expect(Object.keys(propsWithDispatch).sort()).toEqual([
    "error",
    "isAndroid",
    "isNarrow",
    "loading",
    "mutating",
    "nomediaEntries",
    "onActivateRoot",
    "onChangeAndroidUnified",
    "onChangeDeliveryMode",
    "onCreateUnifiedDirectory",
    "onOpenMigrationWizard",
    "onPickDesktopRoot",
    "onPickSafRoot",
    "onRefresh",
    "onToggleNomedia",
    "onVerifySaf",
    "snapshot",
    "statusNotice",
  ]);

  const propsWithoutDispatch = mapStorageStateToPanelProps(readyState);
  expect(Object.keys(propsWithoutDispatch).sort()).toEqual([
    "error",
    "isAndroid",
    "isNarrow",
    "loading",
    "mutating",
    "nomediaEntries",
    "snapshot",
    "statusNotice",
  ]);
  expect(propsWithoutDispatch.onRefresh).toBeUndefined();
  expect(propsWithoutDispatch.onToggleNomedia).toBeUndefined();
});

test("NSH-48 wire verify: boolean overrides use nullish coalescing (false overrides true)", () => {
  const androidNarrow = createInitialStoragePanelState({
    isAndroid: true,
    isNarrow: true,
  });
  const overridden = mapStorageStateToPanelProps(androidNarrow, undefined, {
    isAndroid: false,
    isNarrow: false,
  });
  expect(overridden.isAndroid).toBe(false);
  expect(overridden.isNarrow).toBe(false);

  const partialOverride = mapStorageStateToPanelProps(androidNarrow, undefined, {
    isNarrow: false,
  });
  expect(partialOverride.isAndroid).toBe(true);
  expect(partialOverride.isNarrow).toBe(false);
});

test("NSH-48 wire verify: normalizers enforce panel & tile entry contracts", () => {
  expect(normalizeDeliveryMode("private_with_one_way_publish")).toBe(
    "private_with_one_way_publish",
  );
  expect(normalizeDeliveryMode("direct_visible")).toBe("direct_visible");
  expect(normalizeDeliveryMode("unknown_mode")).toBe("direct_visible");
  expect(normalizeDeliveryMode(null)).toBe("direct_visible");

  expect(normalizeRootKind("androidMediaStore")).toBe("androidMediaStore");
  expect(normalizeRootKind("androidSafTree")).toBe("androidSafTree");
  expect(normalizeRootKind("fsPath")).toBe("fsPath");
  expect(normalizeRootKind("legacy")).toBe("fsPath");

  expect(normalizeDownloadRootEntry(null)).toBeNull();
  expect(normalizeDownloadRootEntry({ rootId: "   " })).toBeNull();
  expect(
    normalizeDownloadRootEntry({
      rootId: "  r-ext ",
      label: "",
      kind: "androidMediaStore",
      location: "Download/Freya",
      isActive: false,
      permissionOk: false,
    }),
  ).toEqual({
    rootId: "r-ext",
    label: "r-ext",
    kind: "androidMediaStore",
    location: "Download/Freya",
    isActive: false,
    permissionOk: false,
  });

  expect(normalizeNomediaEntry(undefined)).toBeNull();
  expect(normalizeNomediaEntry({ role: "cache", path: "  " })).toBeNull();
  expect(
    normalizeNomediaEntry({
      role: "",
      path: "/storage/emulated/0/Download/Freya",
      hasNomedia: 1,
      locked: 0,
    }),
  ).toEqual({
    role: "downloads",
    path: "/storage/emulated/0/Download/Freya",
    hasNomedia: true,
    locked: false,
  });

  expect(
    normalizeNomediaEntries({
      ok: true,
      result: {
        items: [
          { role: "models", path: "/app/models", hasNomedia: true, locked: true },
        ],
      },
    }),
  ).toEqual([
    { role: "models", path: "/app/models", hasNomedia: true, locked: true },
  ]);
  expect(normalizeNomediaEntries({})).toEqual([]);
  expect(normalizeDownloadRootsSnapshot("null")).toBeNull();
  expect(
    normalizeDownloadRootsSnapshot({
      deliveryMode: "unknown",
      androidUnifiedDownloads: 1,
      androidMediaStoreTargets: ["invalid"],
      roots: "not-an-array",
    }),
  ).toEqual({
    deliveryMode: "direct_visible",
    androidUnifiedDownloads: true,
    androidMediaStoreTargets: {},
    roots: [],
  });
});

test("NSH-48 wire verify: all 10 panel callbacks round-trip into expected RPC/picker/wizard results", () => {
  const readyState = {
    ...createInitialStoragePanelState({ isAndroid: true }),
    phase: "ready" as const,
    snapshot: FIXTURE_SNAPSHOT,
    nomediaEntries: FIXTURE_NOMEDIA,
  };

  const results: StorageDispatchResult[] = [];
  const props = mapStorageStateToPanelProps(readyState, (action: StoragePanelAction) => {
    results.push(resolveStorageAction(readyState, action, { safPermissionOk: true }));
  });

  props.onRefresh?.();
  props.onChangeDeliveryMode?.("direct_visible");
  props.onChangeAndroidUnified?.(false);
  props.onCreateUnifiedDirectory?.();
  props.onActivateRoot?.(FIXTURE_ROOTS[2]);
  props.onVerifySaf?.(FIXTURE_ROOTS[1]);
  props.onPickDesktopRoot?.();
  props.onPickSafRoot?.();
  props.onOpenMigrationWizard?.();
  props.onToggleNomedia?.(FIXTURE_NOMEDIA[1], false);

  expect(results).toEqual([
    {
      kind: "rpc",
      requests: [
        { method: "download.roots.get", params: {} },
        { method: "download.nomedia.list", params: {} },
      ],
    },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.roots.set_delivery_mode",
          params: { mode: "direct_visible" },
        },
      ],
      notice: "已切换为直落可见目录",
    },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.roots.set_android_unified",
          params: { unified: false },
        },
      ],
      notice: "已切换为按类型分桶保存",
    },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.roots.set_android_unified",
          params: { unified: true },
        },
      ],
      notice: "已检查并启用统一下载目录",
    },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.roots.set_active",
          params: { rootId: "root-ms" },
        },
      ],
      notice: "已切换下载根目录：系统 MediaStore",
    },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.roots.update_health",
          params: { rootId: "root-saf", permissionOk: true },
        },
      ],
      notice: "SAF 目录授权有效",
    },
    { kind: "host_picker", picker: "desktop_root" },
    { kind: "host_picker", picker: "saf_root" },
    { kind: "open_migration_wizard" },
    {
      kind: "rpc",
      requests: [
        {
          method: "download.nomedia.set",
          params: {
            path: "/storage/emulated/0/Download/Freya",
            hidden: false,
            force: false,
          },
        },
      ],
      notice: "已恢复系统相册可见",
    },
  ]);
});

test("NSH-48 wire verify: busy guard and invalid input noop reasons", () => {
  const phases: readonly StoragePanelPhase[] = [
    "idle",
    "loading",
    "ready",
    "mutating",
    "error",
  ];
  expect(phases.map((p) => isStoragePanelBusy(p))).toEqual([
    false,
    true,
    false,
    true,
    false,
  ]);

  const loadingState = {
    ...createInitialStoragePanelState(),
    phase: "loading" as const,
  };
  expect(resolveStorageAction(loadingState, { type: "pickDesktopRoot" })).toEqual({
    kind: "noop",
    reason: "busy",
  });
  expect(resolveStorageAction(loadingState, { type: "openMigrationWizard" })).toEqual({
    kind: "noop",
    reason: "busy",
  });

  const readyState = {
    ...createInitialStoragePanelState(),
    phase: "ready" as const,
    snapshot: FIXTURE_SNAPSHOT,
    nomediaEntries: FIXTURE_NOMEDIA,
  };

  expect(
    resolveStorageAction(readyState, {
      type: "activateRoot",
      root: { ...FIXTURE_ROOTS[1], rootId: "   " },
    }),
  ).toEqual({ kind: "noop", reason: "invalid_root_id" });

  expect(
    resolveStorageAction(readyState, {
      type: "verifySaf",
      root: { ...FIXTURE_ROOTS[1], rootId: "" },
    }),
  ).toEqual({ kind: "noop", reason: "invalid_root_id" });

  expect(
    resolveStorageAction(readyState, {
      type: "toggleNomedia",
      entry: { role: "downloads", path: "  ", hasNomedia: false, locked: false },
      hidden: true,
    }),
  ).toEqual({ kind: "noop", reason: "invalid_path" });
});

test("NSH-48 wire verify: reducer preserves snapshot on refresh_error and handles picker_cancel", () => {
  let state: StoragePanelState = {
    ...createInitialStoragePanelState(),
    phase: "ready" as const,
    snapshot: FIXTURE_SNAPSHOT,
    nomediaEntries: FIXTURE_NOMEDIA,
  };

  // picker_cancel outside mutating is a no-op returning the same reference
  expect(reduceStoragePanelState(state, { type: "picker_cancel" })).toBe(state);

  state = reduceStoragePanelState(state, { type: "refresh_start" });
  expect(state.phase).toBe("loading");
  expect(reduceStoragePanelState(state, { type: "refresh_start" })).toBe(state);

  state = reduceStoragePanelState(state, {
    type: "refresh_error",
    error: "网络超时",
  });
  expect(state.phase).toBe("error");
  expect(state.error).toBe("网络超时");
  expect(state.snapshot).toEqual(FIXTURE_SNAPSHOT);
  expect(state.nomediaEntries).toEqual(FIXTURE_NOMEDIA);

  // Explicit null snapshot in mutation_success clears it; omitted preserves it.
  state = reduceStoragePanelState(state, {
    type: "mutation_success",
    notice: "已清空",
    snapshot: null,
  });
  expect(state.phase).toBe("ready");
  expect(state.snapshot).toBeNull();
  expect(state.nomediaEntries).toEqual(FIXTURE_NOMEDIA);
});
