---
id: 20261228-r60_nsh58-sync-merge
from: r60-nsh58-sync-merge
to: coordinator
task: NSH-58
type: handoff
status: open
created: 2026-12-28 04:45
---

# 【V28-R60-NSH58-SYNC-MERGE-TESTS】同步 JSON 合并边界单测交接

- **Task**: `NSH-58`（同步体系原版 100% 兼容移植（一致设置字段、兼容扩展 JSON 合并、单数据目录））
- **Dependencies**: `NSH-32`, `NSH-48`（来自 `backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`）
- **Round**: `R60`
- **Date**: `2026-12-28`
- **Status**: `IN_PROGRESS`（已新增边界单测文件并完成静态边界核对；本轮沙盒对 `/Users/glow/.local/bin/nsh`、`/Users/glow/.nsh/bin/nsh` 与 `/Users/glow/.local/state/gemini-nsh-dispatch` 返回 `Operation not permitted`，且 Zeron IPC `127.0.0.1:27654` 未监听，未能执行 `nsh test` / `nsh check`，**缺运行证据，未标为 `VERIFIED`**）

## 摘要

在保留 R51 既有 `nsh/workbench/SyncCompat.test.tsx`（237 行）不被覆盖的前提下，基于 `nsh/workbench/src/syncCompat.ts`（615 行）新增独立边界测试文件 `nsh/workbench/SyncMergeEdge.test.tsx`（481 行，10 条用例），完整覆盖四大要求边界：

1. **原版载荷（`#1a`–`#1c`）**
   - `remote = null` 首次 `PUSH` 语义（强制 `version: 2`、`timestamp: nowMs`、`localChanged = 3`、`remoteChanged = 0`、`conflictsResolved = 0`、`preservedUnknownKeys` 仅计非内部未知顶层键）。
   - 完全一致快照合并返回 `NO_OP` 且保留 `widgetBoardsUpdatedAt` 与未知键。
   - `CANONICAL_SYNC_DOMAINS` 共 23 个唯一键且与 `CANONICAL_SYNC_META_KEYS` 无交集。
   - 单边变更（`PULL` / `PUSH`）、`settingsUpdatedAt` 逐键时间戳优先与平局归本地（仅 `rKeyTs > lKeyTs` 取远端）、`__ephemeral` 与 `cloudSync.*` 内部键剥离、缺少 `widgetBoards` 时不输出 `widgetBoardsUpdatedAt`。
2. **含未知额外字段扩展载荷（`#2a`–`#2c`）**
   - 全 JSON 值类型（`null`、`false`、`0`、字符串、对象数组、3 层以上深层嵌套对象）与 `settings` 内未知键原样保留。
   - `isSensitiveSyncKey` / `stripSyncCredentials` 递归剥离嵌套对象与数组内敏感字段（`password`/`passwd`/`token`/`secret`/`apiKey`/`api_key`/`cookie`/`authorization`/`refreshToken`/`accessToken`），保留 `hasWebDavPassword` / `hasGithubToken` 标志。
   - `normalizeSyncConfig` 与 `clampSyncIntervalMinutes` 边界（负数、`0`、`14.9` -> `15`；`120.7` -> `120`；`361`/`999` -> `360`；`NaN`/`Infinity`/非数字 -> `60`），非布尔 `syncInclude*` / `githubUseCli` / `githubUseVault` 回退默认值，保留未知配置项。
3. **双向冲突合并零丢字段（`#3a`–`#3d`）**
   - 显式删除 vs 单边修改：基于 `base` 区分「远端/本地显式删除」与「单边新增」，修改方胜出不丢数据；未知标量冲突按 `timestamp` 平局归本地。
   - `PREFER_LOCAL` / `PREFER_REMOTE` 冲突策略验证：冲突字段按策略裁决，双方不冲突的未知顶层键均得以保留。
   - 防误删（anti-clobber）守卫与不可变性：远端 `settings: {}` 或省略标准域不清空本地数据；空数组/空对象不误计变更；修改合并输出不污染入参 `local` / `remote`。
   - 对称性验证：互不冲突的双边新增下 `(local, remote)` 与 `(remote, local)` 合并结果完全一致（`conflictsResolved = 0`）。
4. **单 `~/.freya/` 目录校验（`#4`）**
   - `FREYA_CANONICAL_ROOT_NAME === ".freya"`；`FREYA_SHARED_PATHS` 全部 6 项均以 `~/.freya` 开头并通过 `validateSingleFreyaDataRoot`。
   - 兼容前后空白、尾随 `/`、POSIX 与 Windows 反斜杠路径；拒绝空串、空白串及平行/近似目录（`.venire-nsh`、`.nsh-data`、`.ptilo-nsh`、`.freya-nsh`、`.freya2`、`.freya-backup`）。

## 实测与验收证据

- **Zeron CLI 状态**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出：`Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`
- **行数检查**：
  - 命令：`wc -l nsh/workbench/SyncMergeEdge.test.tsx nsh/workbench/SyncCompat.test.tsx nsh/workbench/src/syncCompat.ts`
  - 退出码：`0`
  - 输出：`SyncMergeEdge.test.tsx` `481` 行、`SyncCompat.test.tsx` `237` 行、`src/syncCompat.ts` `615` 行（均符合 `<= 1000` 行要求）
- **仓库边界检查**：
  - 命令：`git status --short -- flutter vendor nsh/workbench/SyncMergeEdge.test.tsx nsh/workbench/SyncCompat.test.tsx nsh/workbench/src/syncCompat.ts`
  - 退出码：`0`
  - 输出：仅 `? vendor/ptilo`（既有未跟踪项）与 `?? nsh/workbench/SyncMergeEdge.test.tsx`；未改动 `App.tsx`、`vendor/`、`flutter/`、`SyncCompat.test.tsx`，未执行 `git commit`。
- **四联图 / Parity**：`N/A`（纯 JSON 合并与目录校验边界单测任务，无 UI 变更）。

## 阻塞项与剩余步骤

1. **`nsh` CLI 在当前会话沙盒不可访问**：
   - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.local/bin/nsh --version` 及 `export PATH="/Users/glow/.nsh/bin:/Users/glow/.local/bin:$PATH"; nsh test SyncMergeEdge.test.tsx SyncCompat.test.tsx`
   - 退出码：`126` / `127`
   - 错误：`/bin/sh: /Users/glow/.local/bin/nsh: Operation not permitted`；`ls: /Users/glow/.nsh/bin/: Operation not permitted`；`command not found`。
2. **Zeron IPC 未监听**：`127.0.0.1:27654` 未监听，无法经由 `zeron mcp` / `tool call run_command` 代跑测试。
3. **待调度者/具备权限的 runner 执行**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test SyncMergeEdge.test.tsx SyncCompat.test.tsx
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   ```
   全部通过后再将 `NSH-58` 标为 `VERIFIED`。

## 涉及文件

- `nsh/workbench/SyncMergeEdge.test.tsx`（新建，481 行）
- `nsh/migration/handoffs/20261228-r60_nsh58-sync-merge.md`（新建，只追加交接）
