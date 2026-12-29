---
id: 20261229-r81_hel-nsh48-dl-panel-test
from: helium-nsh48
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2026-12-29 07:17
---

## 摘要

已完成独立纯单测 `nsh/workbench/DownloadStoragePanel.test.tsx`（只读 `ptilo_download_storage_panel.tsx` 与 `ptilo_download_storage_tiles.tsx`，未改动任何组件源码、热点文件、`vendor/` 或 `App.tsx`），覆盖导出契约、类型联合契约、格式化辅助函数、空态/加载/错误/提示态 props 矩阵以及可选动作回调边界。当前沙箱拦截 `~/.nsh/bin/nsh`，已记录待宿主复跑命令。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已先读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`，并核对两份组件源码及 `Nsh48StorageContract.test.ts`、`Nsh48StorageHelpers.test.ts` 约定。
- Zeron 连接检查：`/Users/glow/.local/zeron-cli/zeron status` exit 0（`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`）。
- 边界与红线检查：
  - `nsh/workbench/App.tsx`：`437` 行（`<= 600` 行）。
  - 未修改 `ptilo_download_storage_panel.tsx` 与 `ptilo_download_storage_tiles.tsx`（两者在 `git status` 中均为既有 `M` 状态）。
  - 未改动 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - 未执行 `git commit`。
- 4-Panel Parity：N/A（纯单测任务）。
- Motion Keyframe Filmstrip：N/A（纯单测任务）。
- 测试命令与结果：
  - `/Users/glow/.nsh/bin/nsh check --offline nsh/workbench/DownloadStoragePanel.test.tsx`：**沙箱拦截 `~/.nsh/bin/nsh`（`Operation not permitted`, exit 126），待宿主复跑**。
  - `/Users/glow/.nsh/bin/nsh test nsh/workbench/DownloadStoragePanel.test.tsx`：**沙箱拦截 `~/.nsh/bin/nsh`（`Operation not permitted`, exit 126），待宿主复跑**。

## 覆盖测试项 (`nsh/workbench/DownloadStoragePanel.test.tsx`)

1. 运行时导出契约：`PtiloDownloadStoragePanel`、`Tree__PtiloDownloadStoragePanelState__openMigrationWizard`、`Tree__PtiloDownloadStoragePanelState_build`、`SelectableOptionTile`、`DownloadRootItemTile`、`NomediaItemTile`、`formatDownloadRootKindBadge`、`formatNomediaRoleLabel`、`Tree__DownloadStorageTiles__buildSelectableOptionTile`、`Tree__DownloadStorageTiles__buildRootItem`、`Tree__DownloadStorageTiles__buildNomediaItem` 均为 function。
2. 联合类型契约：`FreyaDownloadDeliveryMode`（`direct_visible` / `private_with_one_way_publish`）、`FreyaDownloadRootKind`（`fsPath` / `androidMediaStore` / `androidSafTree`）。
3. 格式化辅助函数：`formatDownloadRootKindBadge` 全量枚举映射；`formatNomediaRoleLabel` 已知角色（`app_data` / `downloads` / `models` / `cache`）、未知角色及空字符串透传。
4. 状态矩阵 props 契约：默认空态、显式 `null` + 空数组、`loading: true`（无快照/有快照）、`error`、`statusNotice + error` 并存。
5. 动作回调边界：全部 10 个面板回调与瓷砖回调均为可选且参数签名精确；验证 `SelectableOptionTileProps` / `DownloadRootItemTileProps` / `NomediaItemTileProps` 同时兼容静态值与响应式 accessor 函数。

## 涉及改动文件

- `nsh/workbench/DownloadStoragePanel.test.tsx`（新增）
- `nsh/migration/handoffs/20261229-r81_hel-nsh48-dl-panel-test.md`（新增）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑：`~/.nsh/bin/nsh check --offline nsh/workbench/DownloadStoragePanel.test.tsx`
- [ ] 宿主复跑：`~/.nsh/bin/nsh test nsh/workbench/DownloadStoragePanel.test.tsx`
