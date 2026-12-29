---
id: 20261229-r89_hel-nsh48-wire-verify
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-29 07:56
---

## 摘要

承接 `20261229-r87_hel-nsh48-wire-adapter.md`，已完成对 `nsh/workbench/src/downloadStorageAdapter.ts` 与 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`（含 `ptilo_download_storage_tiles.tsx`）的只读类型对齐核验、零报错静态核验结论记录，以及 `nsh/workbench/pages/PtiloMePage.tsx` 的最小接线 diff 草稿。本轮未修改任何源码、未触碰热点文件或 `vendor/`、未写 `done_queue.jsonl`、未执行 `git commit`。

## Props 与类型契约 100% 对齐核对

### 1. 类型导入路径与引用

- `nsh/workbench/src/downloadStorageAdapter.ts` 仅使用 `import type`，零运行时依赖：
  - `../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel`：导入 `FreyaDownloadDeliveryMode`、`FreyaDownloadRootsSnapshot`、`PtiloDownloadStoragePanelProps`（与源码导出完全一致）。
  - `../../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles`：导入 `FreyaDownloadRootEntry`、`FreyaDownloadRootKind`、`FreyaNomediaEntry`（与源码导出完全一致）。

### 2. 数据模型字段核对

- `FreyaDownloadRootsSnapshot`（`ptilo_download_storage_panel.tsx` L19-24 vs `normalizeDownloadRootsSnapshot`）：
  - `deliveryMode: FreyaDownloadDeliveryMode`（`"direct_visible" | "private_with_one_way_publish"`）：完全对齐
  - `androidUnifiedDownloads: boolean`：完全对齐
  - `androidMediaStoreTargets: Readonly<Record<string, string>>`：完全对齐（非字符串值被过滤）
  - `roots: readonly FreyaDownloadRootEntry[]`：完全对齐
- `FreyaDownloadRootEntry`（`ptilo_download_storage_tiles.tsx` L13-20 vs `normalizeDownloadRootEntry`）：
  - `rootId: string`、`label: string`、`kind: FreyaDownloadRootKind`（`"fsPath" | "androidMediaStore" | "androidSafTree"`）、`location: string`、`isActive: boolean`、`permissionOk: boolean`：6/6 完全对齐
- `FreyaNomediaEntry`（`ptilo_download_storage_tiles.tsx` L22-27 vs `normalizeNomediaEntry`）：
  - `role: string`、`path: string`、`hasNomedia: boolean`、`locked: boolean`：4/4 完全对齐

### 3. `PtiloDownloadStoragePanelProps` 逐项核对（18/18 对齐）

| # | Prop 名 | `ptilo_download_storage_panel.tsx` 类型 | `mapStorageStateToPanelProps` 输出 | 对齐 |
|---|---|---|---|---|
| 1 | `snapshot` | `FreyaDownloadRootsSnapshot \| null` (optional) | `state.snapshot` | ✅ |
| 2 | `nomediaEntries` | `readonly FreyaNomediaEntry[]` (optional) | `state.nomediaEntries` | ✅ |
| 3 | `loading` | `boolean` (optional) | `state.phase === "loading"` | ✅ |
| 4 | `mutating` | `boolean` (optional) | `state.phase === "mutating"` | ✅ |
| 5 | `isAndroid` | `boolean` (optional) | `overrides.isAndroid ?? state.isAndroid` | ✅ |
| 6 | `isNarrow` | `boolean` (optional) | `overrides.isNarrow ?? state.isNarrow` | ✅ |
| 7 | `error` | `string \| null` (optional) | `state.error` | ✅ |
| 8 | `statusNotice` | `string \| null` (optional) | `state.statusNotice` | ✅ |
| 9 | `onRefresh` | `() => void` (optional) | `() => dispatch({ type: "refresh" })` | ✅ |
| 10 | `onChangeDeliveryMode` | `(mode: FreyaDownloadDeliveryMode) => void` (optional) | `(mode) => dispatch({ type: "changeDeliveryMode", mode })` | ✅ |
| 11 | `onChangeAndroidUnified` | `(unified: boolean) => void` (optional) | `(unified) => dispatch({ type: "changeAndroidUnified", unified })` | ✅ |
| 12 | `onCreateUnifiedDirectory` | `() => void` (optional) | `() => dispatch({ type: "createUnifiedDirectory" })` | ✅ |
| 13 | `onActivateRoot` | `(root: FreyaDownloadRootEntry) => void` (optional) | `(root) => dispatch({ type: "activateRoot", root })` | ✅ |
| 14 | `onVerifySaf` | `(root: FreyaDownloadRootEntry) => void` (optional) | `(root) => dispatch({ type: "verifySaf", root })` | ✅ |
| 15 | `onPickDesktopRoot` | `() => void` (optional) | `() => dispatch({ type: "pickDesktopRoot" })` | ✅ |
| 16 | `onPickSafRoot` | `() => void` (optional) | `() => dispatch({ type: "pickSafRoot" })` | ✅ |
| 17 | `onOpenMigrationWizard` | `() => void` (optional) | `() => dispatch({ type: "openMigrationWizard" })` | ✅ |
| 18 | `onToggleNomedia` | `(entry: FreyaNomediaEntry, hidden: boolean) => void` (optional) | `(entry, hidden) => dispatch({ type: "toggleNomedia", entry, hidden })` | ✅ |

- 当未传 `dispatch` 时，函数仅返回前 8 项状态字段，10 个可选回调保持缺省，仍完全满足 `PtiloDownloadStoragePanelProps`。
- `StorageRpcRequest` 额外预留了 `download.roots.register`，用于 `host_picker`（桌面目录/SAF 目录选择）返回后完成注册，与面板回调契约无冲突。

## 静态核验与红线检查

- **已读规范与目录**：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`20261229-r87_hel-nsh48-wire-adapter.md`、`downloadStorageAdapter.ts`、`downloadStorageAdapter.test.ts`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`PtiloMePage.tsx`、`ptilo_me_page_types.ts`、`ptilo_me_page_sections.tsx`；已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
- **`node:*` 导入检查**：`grep -nE 'from\s+["\x27]node:|require\s*\(\s*["\x27]node:'` 对 `downloadStorageAdapter.ts` 与 `downloadStorageAdapter.test.ts` 输出 `NO_NODE_IMPORTS`（零违规）。
- **行数与红线检查**：
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行，零改动）
  - `nsh/workbench/src/downloadStorageAdapter.ts`：`531` 行
  - `nsh/workbench/src/downloadStorageAdapter.test.ts`：`316` 行
  - `git diff --name-only` 确认本任务未改动任何源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- **静态核验结论**：人工逐项比对 `downloadStorageAdapter.ts`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`downloadStorageAdapter.test.ts` 零类型不一致、零未定义字段、零 `node:*` 导入、零 `any` 逃逸。
- **工具链限制与待宿主机复跑项**：
  - 沙箱 shell 中无 `tsc` / `node` / `bun`。
  - 执行 `/Users/glow/.nsh/bin/nsh test src/downloadStorageAdapter.test.ts` 被沙箱拦截（`Operation not permitted`）。
  - 请在宿主机 `nsh/workbench` 目录复跑：`~/.nsh/bin/nsh test src/downloadStorageAdapter.test.ts`（并可按需补跑类型检查）。

## `PtiloMePage.tsx` 最小接线 Diff 草稿（未应用）

以下 diff 采用可选 prop 注入，不破坏现有调用方，且完全复用 `downloadStorageAdapter.ts` 的 `mapStorageStateToPanelProps` 投影结果：

```diff
diff --git a/nsh/workbench/pages/ptilo_me_page_types.ts b/nsh/workbench/pages/ptilo_me_page_types.ts
--- a/nsh/workbench/pages/ptilo_me_page_types.ts
+++ b/nsh/workbench/pages/ptilo_me_page_types.ts
@@ -12,6 +12,7 @@ import type {
 import type { VenireDownloadQueueView } from "../../packages/venire-ui/src/components/me/download_queue_adapter";
 import type { MeLibraryPreviewItem } from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
 import type { MeFrequentSettingRow } from "../../packages/venire-ui/src/components/me/PtiloMeControlWidgets";
+import type { PtiloDownloadStoragePanelProps } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
 
 /** Compatible structural subset of `PtiloNavTabId` from `src/freyaSharedStore.ts`. */
 export type PtiloMeNavTabId =
@@ -94,6 +95,8 @@ export interface PtiloMePageProps {
   readonly activeDownloadCount?: number;
   readonly failedDownloadCount?: number;
   readonly downloadProgressPct?: number;
+  /** Optional props projected by `mapStorageStateToPanelProps` (`NSH-48`). */
+  readonly downloadStoragePanelProps?: PtiloDownloadStoragePanelProps;
   /** Custom placements (defaults to real `~/.freya/` `FREYA_ME_PLACEMENTS`). */
   readonly placements?: readonly MeWidgetPlacement[];
   /** Frequent settings rows (defaults to built-in order). */
```

```diff
diff --git a/nsh/workbench/pages/PtiloMePage.tsx b/nsh/workbench/pages/PtiloMePage.tsx
--- a/nsh/workbench/pages/PtiloMePage.tsx
+++ b/nsh/workbench/pages/PtiloMePage.tsx
@@ -46,6 +46,7 @@ import {
   type VenirePalettePreset,
 } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
 import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock";
+import { PtiloDownloadStoragePanel } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
 import { projectVenireDownloadQueue } from "../../packages/venire-ui/src/components/me/download_queue_adapter";
 import type { MeQuickReviewLayout } from "../../packages/venire-ui/src/components/me/PtiloMeContentWidgets";
 import type {
@@ -306,6 +307,13 @@ function PtiloMePageInner(props: PtiloMePageProps) {
           onOpenAuth={props.onOpenAuth}
         />
 
+        {props.downloadStoragePanelProps ? (
+          <PtiloDownloadStoragePanel
+            {...props.downloadStoragePanelProps}
+            isNarrow={props.downloadStoragePanelProps.isNarrow ?? isPhone()}
+          />
+        ) : null}
+
         <MeWorkbenchBoardHeader
           isPhone={isPhone}
           s={s}
```

> 接线时在宿主页（如 `AppWorkspacePages.tsx`）只需传入 `downloadStoragePanelProps={mapStorageStateToPanelProps(storageState(), dispatchStorageAction)}` 即可完成 `NSH-48` 端到端接线。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r89_hel-nsh48-wire-verify.md`（新增，本文件）
