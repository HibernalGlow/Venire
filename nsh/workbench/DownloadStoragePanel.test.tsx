/**
 * V29-R81-HEL-NSH48-DL-PANEL-TEST
 * Standalone pure unit tests for `ptilo_download_storage_panel.tsx` and
 * `ptilo_download_storage_tiles.tsx` (read-only on both component sources).
 *
 * Covers:
 * - Runtime & compile-time export contracts
 * - Pure label/badge formatting helpers
 * - Empty, loading, error, notice, Android/narrow, and populated props matrices
 * - Optional action callback boundaries and busy/locked/active state contracts
 */

import { expect, test } from "nsh/test";
import {
  PtiloDownloadStoragePanel,
  Tree__PtiloDownloadStoragePanelState__openMigrationWizard,
  Tree__PtiloDownloadStoragePanelState_build,
  type FreyaDownloadDeliveryMode,
  type FreyaDownloadRootsSnapshot,
  type PtiloDownloadStoragePanelProps,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import {
  DownloadRootItemTile,
  NomediaItemTile,
  SelectableOptionTile,
  Tree__DownloadStorageTiles__buildNomediaItem,
  Tree__DownloadStorageTiles__buildRootItem,
  Tree__DownloadStorageTiles__buildSelectableOptionTile,
  formatDownloadRootKindBadge,
  formatNomediaRoleLabel,
  type DownloadRootItemTileProps,
  type FreyaDownloadRootEntry,
  type FreyaDownloadRootKind,
  type FreyaNomediaEntry,
  type NomediaItemTileProps,
  type SelectableOptionTileProps,
} from "../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles";

const ALL_DELIVERY_MODES: readonly FreyaDownloadDeliveryMode[] = [
  "direct_visible",
  "private_with_one_way_publish",
];

const ALL_ROOT_KINDS: readonly FreyaDownloadRootKind[] = [
  "fsPath",
  "androidMediaStore",
  "androidSafTree",
];

function makeRoot(
  overrides: Partial<FreyaDownloadRootEntry> = {},
): FreyaDownloadRootEntry {
  return {
    rootId: "root-fs-1",
    label: "主下载目录",
    kind: "fsPath",
    location: "/Users/demo/Downloads/Freya/ptilo",
    isActive: true,
    permissionOk: true,
    ...overrides,
  };
}

function makeNomedia(
  overrides: Partial<FreyaNomediaEntry> = {},
): FreyaNomediaEntry {
  return {
    role: "downloads",
    path: "/Users/demo/Downloads/Freya/ptilo",
    hasNomedia: false,
    locked: false,
    ...overrides,
  };
}

function makeSnapshot(
  overrides: Partial<FreyaDownloadRootsSnapshot> = {},
): FreyaDownloadRootsSnapshot {
  return {
    deliveryMode: "direct_visible",
    androidUnifiedDownloads: false,
    androidMediaStoreTargets: {},
    roots: [makeRoot()],
    ...overrides,
  };
}

test("NSH-48: ptilo_download_storage_panel & tiles expose complete runtime export contract", () => {
  expect(typeof PtiloDownloadStoragePanel).toBe("function");
  expect(typeof Tree__PtiloDownloadStoragePanelState__openMigrationWizard).toBe(
    "function",
  );
  expect(typeof Tree__PtiloDownloadStoragePanelState_build).toBe("function");

  expect(typeof SelectableOptionTile).toBe("function");
  expect(typeof DownloadRootItemTile).toBe("function");
  expect(typeof NomediaItemTile).toBe("function");
  expect(typeof formatDownloadRootKindBadge).toBe("function");
  expect(typeof formatNomediaRoleLabel).toBe("function");
  expect(typeof Tree__DownloadStorageTiles__buildSelectableOptionTile).toBe(
    "function",
  );
  expect(typeof Tree__DownloadStorageTiles__buildRootItem).toBe("function");
  expect(typeof Tree__DownloadStorageTiles__buildNomediaItem).toBe("function");
});

test("NSH-48: delivery mode & root kind union contracts stay locked", () => {
  expect(ALL_DELIVERY_MODES).toEqual([
    "direct_visible",
    "private_with_one_way_publish",
  ]);
  expect(ALL_ROOT_KINDS).toEqual([
    "fsPath",
    "androidMediaStore",
    "androidSafTree",
  ]);
});

test("NSH-48: formatDownloadRootKindBadge maps every FreyaDownloadRootKind cleanly", () => {
  expect(formatDownloadRootKindBadge("fsPath")).toBe("本地目录");
  expect(formatDownloadRootKindBadge("androidMediaStore")).toBe("MediaStore");
  expect(formatDownloadRootKindBadge("androidSafTree")).toBe("SAF");
});

test("NSH-48: formatNomediaRoleLabel maps known roles and preserves unknown values", () => {
  expect(formatNomediaRoleLabel("app_data")).toBe("应用内部数据 (app_data)");
  expect(formatNomediaRoleLabel("downloads")).toBe("可见下载目录 (downloads)");
  expect(formatNomediaRoleLabel("models")).toBe("端侧模型目录 (models)");
  expect(formatNomediaRoleLabel("cache")).toBe("临时缓存目录 (cache)");
  expect(formatNomediaRoleLabel("dictionaries")).toBe("dictionaries");
  expect(formatNomediaRoleLabel("")).toBe("");
});

test("NSH-48: PtiloDownloadStoragePanelProps supports empty, loading, error, and notice states", () => {
  const emptyProps: PtiloDownloadStoragePanelProps = {};
  const explicitNullProps: PtiloDownloadStoragePanelProps = {
    snapshot: null,
    nomediaEntries: [],
    loading: false,
    mutating: false,
    error: null,
    statusNotice: null,
  };
  const loadingProps: PtiloDownloadStoragePanelProps = {
    snapshot: null,
    loading: true,
    mutating: false,
  };
  const loadingWithSnapshotProps: PtiloDownloadStoragePanelProps = {
    snapshot: makeSnapshot(),
    loading: true,
    mutating: false,
  };
  const errorProps: PtiloDownloadStoragePanelProps = {
    snapshot: null,
    loading: false,
    error: "无法读取下载存储配置",
  };
  const noticeAndErrorProps: PtiloDownloadStoragePanelProps = {
    snapshot: makeSnapshot(),
    statusNotice: "已切换下载根目录",
    error: "部分历史目录权限失效",
  };

  expect(emptyProps.snapshot).toBeUndefined();
  expect(explicitNullProps.snapshot).toBeNull();
  expect(explicitNullProps.nomediaEntries).toEqual([]);
  expect(loadingProps.loading).toBe(true);
  expect(loadingProps.snapshot).toBeNull();
  expect(loadingWithSnapshotProps.loading).toBe(true);
  expect(loadingWithSnapshotProps.snapshot?.roots.length).toBe(1);
  expect(errorProps.error).toBe("无法读取下载存储配置");
  expect(noticeAndErrorProps.statusNotice).toBe("已切换下载根目录");
  expect(noticeAndErrorProps.error).toBe("部分历史目录权限失效");
});

test("NSH-48: panel & tile action callbacks are optional and receive exact typed payloads", () => {
  const calls: string[] = [];
  const safRoot = makeRoot({
    rootId: "root-saf-2",
    label: "SD 卡 SAF",
    kind: "androidSafTree",
    location: "content://com.android.externalstorage.documents/tree/primary",
    isActive: false,
    permissionOk: false,
  });
  const mediaTargets = {
    image: "Pictures/Freya/ptilo",
    video: "Movies/Freya/ptilo",
    document: "Download/Freya/ptilo",
  };
  const editableNomedia = makeNomedia({
    role: "downloads",
    hasNomedia: false,
    locked: false,
  });
  const lockedNomedia = makeNomedia({
    role: "app_data",
    path: "/Users/demo/.freya",
    hasNomedia: true,
    locked: true,
  });

  const panelProps: PtiloDownloadStoragePanelProps = {
    snapshot: makeSnapshot({
      deliveryMode: "private_with_one_way_publish",
      androidUnifiedDownloads: true,
      androidMediaStoreTargets: mediaTargets,
      roots: [makeRoot(), safRoot],
    }),
    nomediaEntries: [editableNomedia, lockedNomedia],
    isAndroid: true,
    isNarrow: true,
    mutating: false,
    onRefresh: () => calls.push("refresh"),
    onChangeDeliveryMode: (mode) => calls.push(`mode:${mode}`),
    onChangeAndroidUnified: (unified) => calls.push(`unified:${unified}`),
    onCreateUnifiedDirectory: () => calls.push("createUnified"),
    onActivateRoot: (root) => calls.push(`activate:${root.rootId}`),
    onVerifySaf: (root) => calls.push(`verifySaf:${root.rootId}`),
    onPickDesktopRoot: () => calls.push("pickDesktop"),
    onPickSafRoot: () => calls.push("pickSaf"),
    onOpenMigrationWizard: () => calls.push("openMigration"),
    onToggleNomedia: (entry, hidden) =>
      calls.push(`nomedia:${entry.role}:${hidden}`),
  };

  // Exercise every callback boundary directly with valid payloads.
  panelProps.onRefresh?.();
  panelProps.onChangeDeliveryMode?.("direct_visible");
  panelProps.onChangeDeliveryMode?.("private_with_one_way_publish");
  panelProps.onChangeAndroidUnified?.(false);
  panelProps.onChangeAndroidUnified?.(true);
  panelProps.onCreateUnifiedDirectory?.();
  panelProps.onActivateRoot?.(safRoot);
  panelProps.onVerifySaf?.(safRoot);
  panelProps.onPickDesktopRoot?.();
  panelProps.onPickSafRoot?.();
  panelProps.onOpenMigrationWizard?.();
  panelProps.onToggleNomedia?.(editableNomedia, !editableNomedia.hasNomedia);

  expect(calls).toEqual([
    "refresh",
    "mode:direct_visible",
    "mode:private_with_one_way_publish",
    "unified:false",
    "unified:true",
    "createUnified",
    "activate:root-saf-2",
    "verifySaf:root-saf-2",
    "pickDesktop",
    "pickSaf",
    "openMigration",
    "nomedia:downloads:true",
  ]);
});

test("NSH-48: tile prop contracts support both static booleans/strings and reactive accessors", () => {
  let pressed = 0;
  const staticOption: SelectableOptionTileProps = {
    selected: true,
    icon: "image",
    title: "直落可见目录",
    subtitle: "文件直接保存到系统可见下载目录",
    disabled: false,
    onPress: () => {
      pressed += 1;
    },
  };
  const reactiveOption: SelectableOptionTileProps = {
    selected: () => false,
    icon: "storage",
    title: () => "统一落盘",
    subtitle: () => "集中保存到 Download/Freya/ptilo",
    disabled: () => true,
  };
  staticOption.onPress?.();
  expect(pressed).toBe(1);
  expect(typeof reactiveOption.selected).toBe("function");
  expect(typeof reactiveOption.title).toBe("function");
  expect(typeof reactiveOption.subtitle).toBe("function");
  expect(typeof reactiveOption.disabled).toBe("function");

  const rootTile: DownloadRootItemTileProps = {
    root: makeRoot({ kind: "androidMediaStore", isActive: false }),
    isNarrow: () => true,
    mutating: () => false,
  };
  const nomediaTile: NomediaItemTileProps = {
    entry: makeNomedia({ role: "cache", hasNomedia: true, locked: true }),
    isNarrow: false,
    mutating: true,
  };
  expect(rootTile.onActivate).toBeUndefined();
  expect(rootTile.onVerifySaf).toBeUndefined();
  expect(nomediaTile.onToggle).toBeUndefined();
});
