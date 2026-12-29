/**
 * NSH-48 R87 unit tests for `src/downloadStorageAdapter.ts`.
 * Strictly uses `nsh/test` (`test` / `expect`) with zero `node:*` imports.
 */

import { expect, test } from "nsh/test";
import {
  createInitialStoragePanelState,
  mapStorageStateToPanelProps,
  normalizeDownloadRootsSnapshot,
  normalizeNomediaEntries,
  reduceStoragePanelState,
  resolveStorageAction,
  unwrapStorageEnvelope,
  type StoragePanelAction,
} from "./downloadStorageAdapter";

const SAMPLE_SNAPSHOT = {
  deliveryMode: "direct_visible" as const,
  androidUnifiedDownloads: false,
  androidMediaStoreTargets: {
    image: "Pictures/Freya",
    video: "Movies/Freya",
  },
  roots: [
    {
      rootId: "root-default",
      label: "默认目录",
      kind: "fsPath" as const,
      location: "/Users/glow/Downloads/Freya",
      isActive: true,
      permissionOk: true,
    },
    {
      rootId: "root-saf",
      label: "SD 卡 SAF",
      kind: "androidSafTree" as const,
      location: "content://tree/downloads",
      isActive: false,
      permissionOk: true,
    },
  ],
};

const SAMPLE_NOMEDIA = [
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

test("unwrapStorageEnvelope handles data/result envelopes, bare objects, and ok:false errors", () => {
  expect(unwrapStorageEnvelope(JSON.stringify({ ok: true, data: { a: 1 } }))).toEqual({ a: 1 });
  expect(unwrapStorageEnvelope({ ok: true, result: [1, 2] })).toEqual([1, 2]);
  expect(unwrapStorageEnvelope({ deliveryMode: "direct_visible" })).toEqual({
    deliveryMode: "direct_visible",
  });
  expect(() =>
    unwrapStorageEnvelope(JSON.stringify({ ok: false, error: { message: "权限不足" } })),
  ).toThrow("权限不足");
  expect(() => unwrapStorageEnvelope({ ok: false, error: "RPC 失败" })).toThrow("RPC 失败");
});

test("normalizeDownloadRootsSnapshot and normalizeNomediaEntries sanitize fields", () => {
  const snap = normalizeDownloadRootsSnapshot(
    JSON.stringify({
      ok: true,
      data: {
        deliveryMode: "private_with_one_way_publish",
        androidUnifiedDownloads: true,
        androidMediaStoreTargets: { image: "Pictures/Freya", bad: 42 },
        roots: [
          { rootId: "r1", location: "/tmp/r1", kind: "androidSafTree", isActive: 1 },
          { rootId: "  ", location: "/tmp/skip" },
        ],
      },
    }),
  );
  expect(snap).toEqual({
    deliveryMode: "private_with_one_way_publish",
    androidUnifiedDownloads: true,
    androidMediaStoreTargets: { image: "Pictures/Freya" },
    roots: [
      {
        rootId: "r1",
        label: "r1",
        kind: "androidSafTree",
        location: "/tmp/r1",
        isActive: true,
        permissionOk: true,
      },
    ],
  });

  expect(normalizeDownloadRootsSnapshot([])).toBeNull();

  const entries = normalizeNomediaEntries({
    ok: true,
    data: {
      entries: [
        { role: "app_data", path: "/a/.freya", hasNomedia: true, locked: true },
        { role: "", path: "   ", hasNomedia: false, locked: false },
      ],
    },
  });
  expect(entries).toEqual([
    { role: "app_data", path: "/a/.freya", hasNomedia: true, locked: true },
  ]);
  expect(normalizeNomediaEntries(SAMPLE_NOMEDIA)).toEqual(SAMPLE_NOMEDIA);
});

test("mapStorageStateToPanelProps projects flags, overrides, and all action dispatchers", () => {
  const dispatched: StoragePanelAction[] = [];
  const state = {
    ...createInitialStoragePanelState({ isAndroid: false, isNarrow: false }),
    phase: "ready" as const,
    snapshot: SAMPLE_SNAPSHOT,
    nomediaEntries: SAMPLE_NOMEDIA,
    statusNotice: "已刷新",
  };

  const props = mapStorageStateToPanelProps(state, (action) => dispatched.push(action), {
    isNarrow: true,
    isAndroid: true,
  });

  expect(props.loading).toBe(false);
  expect(props.mutating).toBe(false);
  expect(props.isNarrow).toBe(true);
  expect(props.isAndroid).toBe(true);
  expect(props.statusNotice).toBe("已刷新");

  props.onRefresh?.();
  props.onChangeDeliveryMode?.("private_with_one_way_publish");
  props.onChangeAndroidUnified?.(true);
  props.onCreateUnifiedDirectory?.();
  props.onActivateRoot?.(SAMPLE_SNAPSHOT.roots[1]);
  props.onVerifySaf?.(SAMPLE_SNAPSHOT.roots[1]);
  props.onPickDesktopRoot?.();
  props.onPickSafRoot?.();
  props.onOpenMigrationWizard?.();
  props.onToggleNomedia?.(SAMPLE_NOMEDIA[1], true);

  expect(dispatched.map((a) => a.type)).toEqual([
    "refresh",
    "changeDeliveryMode",
    "changeAndroidUnified",
    "createUnifiedDirectory",
    "activateRoot",
    "verifySaf",
    "pickDesktopRoot",
    "pickSafRoot",
    "openMigrationWizard",
    "toggleNomedia",
  ]);
});

test("resolveStorageAction maps actions to RPC descriptors and guards busy/locked/active states", () => {
  const ready = {
    ...createInitialStoragePanelState(),
    phase: "ready" as const,
    snapshot: SAMPLE_SNAPSHOT,
    nomediaEntries: SAMPLE_NOMEDIA,
  };

  expect(resolveStorageAction(ready, { type: "refresh" })).toEqual({
    kind: "rpc",
    requests: [
      { method: "download.roots.get", params: {} },
      { method: "download.nomedia.list", params: {} },
    ],
  });

  expect(
    resolveStorageAction(ready, {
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

  expect(resolveStorageAction(ready, { type: "createUnifiedDirectory" })).toEqual({
    kind: "rpc",
    requests: [
      { method: "download.roots.set_android_unified", params: { unified: true } },
    ],
    notice: "已检查并启用统一下载目录",
  });

  expect(
    resolveStorageAction(ready, { type: "activateRoot", root: SAMPLE_SNAPSHOT.roots[0] }),
  ).toEqual({ kind: "noop", reason: "already_active" });

  expect(
    resolveStorageAction(ready, { type: "activateRoot", root: SAMPLE_SNAPSHOT.roots[1] }),
  ).toEqual({
    kind: "rpc",
    requests: [{ method: "download.roots.set_active", params: { rootId: "root-saf" } }],
    notice: "已切换下载根目录：SD 卡 SAF",
  });

  expect(
    resolveStorageAction(
      ready,
      { type: "verifySaf", root: SAMPLE_SNAPSHOT.roots[1] },
      { safPermissionOk: false },
    ),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.roots.update_health",
        params: { rootId: "root-saf", permissionOk: false },
      },
    ],
    notice: "SAF 目录授权已失效，请重新授权",
  });

  expect(
    resolveStorageAction(ready, {
      type: "toggleNomedia",
      entry: SAMPLE_NOMEDIA[0],
      hidden: false,
    }),
  ).toEqual({ kind: "noop", reason: "locked_nomedia" });

  expect(
    resolveStorageAction(ready, {
      type: "toggleNomedia",
      entry: SAMPLE_NOMEDIA[1],
      hidden: true,
    }),
  ).toEqual({
    kind: "rpc",
    requests: [
      {
        method: "download.nomedia.set",
        params: { path: SAMPLE_NOMEDIA[1].path, hidden: true, force: false },
      },
    ],
    notice: "已从系统相册隐藏",
  });

  expect(resolveStorageAction(ready, { type: "pickDesktopRoot" })).toEqual({
    kind: "host_picker",
    picker: "desktop_root",
  });
  expect(resolveStorageAction(ready, { type: "pickSafRoot" })).toEqual({
    kind: "host_picker",
    picker: "saf_root",
  });
  expect(resolveStorageAction(ready, { type: "openMigrationWizard" })).toEqual({
    kind: "open_migration_wizard",
  });

  const busy = { ...ready, phase: "mutating" as const };
  expect(resolveStorageAction(busy, { type: "refresh" })).toEqual({
    kind: "noop",
    reason: "busy",
  });
});

test("reduceStoragePanelState follows the 5-state machine and preserves snapshot on error", () => {
  let state = createInitialStoragePanelState();
  state = reduceStoragePanelState(state, { type: "refresh_start" });
  expect(state.phase).toBe("loading");

  // Re-entrant start while loading is ignored
  expect(reduceStoragePanelState(state, { type: "mutation_start" })).toBe(state);

  state = reduceStoragePanelState(state, {
    type: "refresh_success",
    snapshot: SAMPLE_SNAPSHOT,
    nomediaEntries: SAMPLE_NOMEDIA,
  });
  expect(state.phase).toBe("ready");
  expect(state.snapshot).toEqual(SAMPLE_SNAPSHOT);

  state = reduceStoragePanelState(state, { type: "mutation_start" });
  expect(state.phase).toBe("mutating");

  state = reduceStoragePanelState(state, { type: "picker_cancel" });
  expect(state.phase).toBe("ready");
  expect(state.error).toBeNull();

  state = reduceStoragePanelState(state, { type: "mutation_start" });
  state = reduceStoragePanelState(state, { type: "mutation_error", error: "写入失败" });
  expect(state.phase).toBe("error");
  expect(state.error).toBe("写入失败");
  // Previous valid snapshot is preserved on error
  expect(state.snapshot).toEqual(SAMPLE_SNAPSHOT);

  state = reduceStoragePanelState(state, {
    type: "mutation_success",
    notice: "已切换下载根目录",
  });
  expect(state.phase).toBe("ready");
  expect(state.error).toBeNull();
  expect(state.statusNotice).toBe("已切换下载根目录");
});
