---
id: 20261229-r87_hel-nsh48-wire-adapter
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-29 07:48
---

## 摘要

承接 `20261229-r85_hel-nsh48-wire-spec.md`，已新增纯适配模块 `nsh/workbench/src/downloadStorageAdapter.ts`（531 行）与配套 `nsh/test` 单元测试 `nsh/workbench/src/downloadStorageAdapter.test.ts`（316 行）。本轮未修改 `PtiloMePage.tsx`、`ptilo_download_storage_*.tsx`、`App.tsx`、`vendor/`、共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`）或 `done_queue.jsonl`，未执行 `git commit`。

## 新增内容

### 1. `nsh/workbench/src/downloadStorageAdapter.ts`（531 行）

- **纯类型与零副作用边界**：仅通过 `import type` 引用 `ptilo_download_storage_panel.tsx` 与 `ptilo_download_storage_tiles.tsx` 的类型契约；无 `nsh` 运行时、无 `venire-ptilo-native`、无 DOM/文件系统/`node:*` 导入。
- **View-Model 归一化与信封解包**：
  - `unwrapStorageEnvelope`：兼容 JSON 字符串/对象、`{ ok: true, data }`、`{ ok: true, result }`、裸载荷及 `{ ok: false, error }`（支持字符串与 `{ message }`）。
  - `normalizeDeliveryMode` / `normalizeRootKind` / `normalizeDownloadRootEntry` / `normalizeDownloadRootsSnapshot` / `normalizeNomediaEntry` / `normalizeNomediaEntries`：严格清洗空 `rootId`、空 `path`、非法枚举与非字符串 `androidMediaStoreTargets` 值。
- **Props 投影**：
  - `mapStorageStateToPanelProps(state, dispatch?, overrides?)`：输出完整 `PtiloDownloadStoragePanelProps`（含 `loading`、`mutating`、`isAndroid`、`isNarrow`、`error`、`statusNotice` 及 10 个回调分发器）。
- **动作分发纯函数与防重入**：
  - `resolveStorageAction(state, action, options?)`：把面板 10 类动作映射为精确的 `catalog.gen.ts` RPC 请求描述符（`download.roots.get`、`download.nomedia.list`、`download.roots.set_delivery_mode`、`download.roots.set_android_unified`、`download.roots.set_active`、`download.roots.update_health`、`download.nomedia.set`）、`host_picker`（`desktop_root` / `saf_root`）、`open_migration_wizard` 或 `noop`（`busy` / `locked_nomedia` / `already_active` / `invalid_root_id` / `invalid_path`）。
  - `createUnifiedDirectory` 当前按 R85 §3 复用 `download.roots.set_android_unified({ unified: true })`（待总控拍板是否独立新增 RPC）。
- **5 态状态机 Reducer**：
  - `createInitialStoragePanelState` / `isStoragePanelBusy` / `reduceStoragePanelState`：实现 `idle | loading | ready | mutating | error` 状态流转；忙态忽略重复 `refresh_start` / `mutation_start`，错误态保留上次有效 `snapshot` 与 `nomediaEntries`，`picker_cancel` 回到 `ready` 且清空 `error`。

### 2. `nsh/workbench/src/downloadStorageAdapter.test.ts`（316 行）

- 严格使用 `import { expect, test } from "nsh/test";`，零 `node:*` 导入。
- 覆盖 5 组用例：信封解包与错误提取、快照与 `.nomedia` 字段清洗、`mapStorageStateToPanelProps` 覆盖与 10 个回调分发、`resolveStorageAction` RPC 映射与 busy/locked/already_active 守卫、`reduceStoragePanelState` 5 态流转与错误态快照保留。

## 实测与红线检查

- **已读规范与目录**：已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`20261229-r85_hel-nsh48-wire-spec.md`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`ptiloDownloadQueue.ts`、`appMobileShell.test.ts`、`catalog.gen.ts`；已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`）。
- **行数与红线核对**：
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行，零改动）
  - `nsh/workbench/src/downloadStorageAdapter.ts`：`531` 行
  - `nsh/workbench/src/downloadStorageAdapter.test.ts`：`316` 行
  - `git diff --name-only` 对 `PtiloMePage.tsx`、`ptilo_download_storage_panel.tsx`、`ptilo_download_storage_tiles.tsx`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 均为空。
  - `grep "node:"` 确认仅出现在注释说明中，无任何 `node:*` 导入。
- **待宿主机复跑项（沙箱拦截 `~/.nsh`）**：
  - 执行 `/Users/glow/.nsh/bin/nsh test src/downloadStorageAdapter.test.ts` 返回 `exit_code: 126`（`Operation not permitted` / `Access denied by sandbox: Gemini cannot read /Users/glow/.nsh/bin`）。
  - 请在宿主机 `nsh/workbench` 目录复跑：`~/.nsh/bin/nsh test src/downloadStorageAdapter.test.ts`。

## 涉及改动文件

- `nsh/workbench/src/downloadStorageAdapter.ts`（新增）
- `nsh/workbench/src/downloadStorageAdapter.test.ts`（新增）
- `nsh/migration/handoffs/20261229-r87_hel-nsh48-wire-adapter.md`（新增，本文件）

## 后续接线说明

- 后续在 `ext/venire-ptilo-native/src/facades.rs` 补齐 `download.roots.*` / `download.nomedia.*` 后，可由 `ptiloDownloadStorage.ts` 与 `AppWorkspacePages.tsx` 直接复用本模块的 `normalize*`、`resolveStorageAction`、`reduceStoragePanelState` 和 `mapStorageStateToPanelProps`。
