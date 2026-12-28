---
id: 20261228-r51_nsh55-capture-settings
from: v28-new-nsh55-capture-settings-r51
to: coordinator
task: NSH-55
type: implementation-and-audit
status: partial
created: 2026-12-28 02:51 PST
---

## 摘要

已完成 `NSH-55`（`local_ranking/` 本地采集完整设置项与运行控制状态机）对照只读 `vendor/ptilo/flutter/lib/` 与 `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs` 的逐项核对、缺口补齐、边界钳制校验、单元测试与现有基线四联图复测。未修改 `vendor/`、`*.gen.ts` 或共享热点文件，未执行 `git commit`。

因实时 `~/.freya/` 端到端 IPC 桥接（`nshm` / `local_ranking.config.{get,set}`）、`nsh check --offline`（当前环境未安装/未暴露 `nsh` 二进制）与 `>= 95%` 实机像素基线尚未达成，本轮状态记为 **PARTIAL（未标 VERIFIED）**。

## 1. 源码核对依据（只读）

- `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_config_sheet.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart`
- `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_local_ranking_run_actions.dart`
- `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_local_ranking_pages.dart`
- `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_runs.rs`
- `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/collection_windows.rs`

## 2. `rawJson.collectionConfig` 全量 13 字段缺口清单与修复结果

| 字段键名（Rust/Flutter 真源） | 类型 | Rust 默认值 | 校验范围 / 步长 | 修复前 NSH 状态 | 本轮修复结果 |
|---|---|---|---|---|---|
| `automatic` | boolean | `false` | — | 错误键名 `autoCollect`、默认值 `true` | 已修正键名与默认值（兼容旧 props 别名） |
| `onOpen` | boolean | `false` | — | 错误键名 `collectOnOpen`、默认值 `true` | 已修正键名与默认值 |
| `onStartup` | boolean | `true` | — | 错误键名 `collectOnStartup`、默认值 `false` | 已修正键名与默认值 |
| `onNetworkRestored` | boolean | `true` | — | 错误键名 `collectOnNetworkRestore` | 已修正键名 |
| `captureSnapshots` | boolean | `true` | — | 错误键名 `recordSnapshots` | 已修正键名 |
| `unrestrictedTimeRange` | boolean | `false` | — | 错误键名 `unlimitedTimeRange` | 已修正键名 |
| `incrementalMinutes` | integer | `360` | `15 ~ 10080` / step `30` | 错误键名 `incrementalIntervalMinutes`、默认 `60`、无钳制/无步进 | 已修正键名、默认值、范围提示与 `-`/`+` 步进钳制 |
| `refreshMinutes` | integer | `1440` | `15 ~ 43200` / step `120` | 错误键名 `fullRefreshIntervalMinutes`、无钳制/无步进 | 已修正键名、默认值、范围提示与 `-`/`+` 步进钳制 |
| `maxPages` | integer | `40` | `1 ~ 200` / step `5` | 错误键名 `maxPagesPerRun`、默认 `10`、无钳制/无步进 | 已修正键名、默认值、范围提示与 `-`/`+` 步进钳制 |
| `maxDetailsPerRun` | integer | `220` | `1 ~ 220` / step `20` | 错误键名 `maxDetailUpdatesPerRun`、默认 `100`、无钳制/无步进 | 已修正键名、默认值、范围提示与 `-`/`+` 步进钳制 |
| `newestMinutes` | integer | `360` | `1 ~ 43200` / step `60` | 错误键名 `recentWindowMinutes`、默认 `180`、无钳制/无步进 | 已修正键名、默认值、范围提示与 `-`/`+` 步进钳制 |
| `recentMinutes` | integer | `2880` | `1 ~ 43200` / step `120` | **缺失** | 已补齐 UI、默认值、钳制与单测 |
| `olderMinutes` | integer | `43200` | `1 ~ 43200` / step `720` | **缺失** | 已补齐 UI、默认值、钳制与单测 |

额外校验对齐：
- `normalizeLocalRankingConfig` 剥离未知键（对应 Rust `bogus` 断言）、拒绝非法类型（非 boolean / NaN / Infinity）、截断整数并严格按 `NUMBER_BOUNDS` 钳制。
- 分组结构对齐原版：`自动采集与触发`（4 项）、`范围与热度快照`（2 项）、`频率与上限参数`（7 项）。

## 3. 运行控制状态机核对与下沉模型

在 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.ts` 中 1:1 对齐 `collection_runs.rs`：
- 状态集合：`QUEUED`、`DISCOVERING`、`UPDATING`、`PAUSED`、`PARTIAL`、`COMPLETED`、`FAILED`、`CANCELLED`
- 活跃可控制态：`QUEUED | DISCOVERING | UPDATING | PAUSED | PARTIAL`（排除 `PARTIAL` 且 `autoResume === false`）
- 自动续采判定 `isCollectionRunAutoResumable`：`QUEUED`/`DISCOVERING`/`UPDATING` 为 `true`；`PAUSED` 仅当 `retryAt` 存在且 `reason ∈ {network, rate_limit}`；`PARTIAL` 仅当 `reason === "page_budget"`
- 指数退避 `computeCollectionBackoffMs`：`max(retryAfterMs ?? 0, 30_000 * 2^clamp(attempts, 0, 8))`
- 主按钮文案 `resolveCollectionPrimaryLabel`：`busy -> 暂停` / 可续采 -> `继续采集` / `totalCount > 0 -> 立即更新` / 空列表 -> `首次补采`
- 控制动作 `applyCollectionControlAction`：`pause -> PAUSED` / `resume -> QUEUED` / `cancel -> CANCELLED`（非活跃态返回 `changed: false`）
- RPC 常量 `LOCAL_RANKING_RPC`：对齐 `local_ranking.config.{get,set}`、`local_ranking.run.{status,control,begin,page,checkpoint,pause_retry,finish}`、`local_ranking.revisions.list`

## 4. 本轮修改 / 新增文件

- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.ts`
- 新增 `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts`
- 更新 `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（导出 `PtiloLocalRankingSettingsModel`）
- 重写 `nsh/packages/venire-ui/src/components/discover/ptilo_local_ranking_config_sheet.tsx`（完整 13 字段、分组、范围提示、步进器与钳制回调，保留旧导出名及兼容 props）
- 生成对比图（独立 `r51_nsh55_*` 前缀，不覆盖其他并行产物）：
  - `nsh/migration/screenshots/compare/r51_nsh55_local_ranking_dark_compare.png`
  - `nsh/migration/screenshots/compare/r51_nsh55_local_ranking_light_compare.png`

## 5. 实测命令、退出码与指标

### 5.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 关键输出：`Engine: not running`, `IPC: not listening on 127.0.0.1:27654`, `cannot read the IPC token (/Users/glow/.zeron/ipc-token): Operation not permitted (os error 1)`

### 5.2 新增单元测试
- 命令：`/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts`
- 退出码：`0`
- 结果：`tests 5 / pass 5 / fail 0 / duration_ms 156.645666`

### 5.3 四联像素对比图（现有原图复测）
- 深色：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_dark.png nsh/migration/screenshots/compare/r51_nsh55_local_ranking_dark_compare.png "NSH-55 R51 Local Ranking Dark"`
  - 退出码：`0`
  - 指标：`MAE=17.60, Match(<=12)=73.0%`
- 浅色：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/nsh_latest/ptilo_local_ranking_light.png nsh/migration/screenshots/compare/r51_nsh55_local_ranking_light_compare.png "NSH-55 R51 Local Ranking Light"`
  - 退出码：`0`
  - 指标：`MAE=13.72, Match(<=12)=74.0%`

## 6. 阻塞项与后续步骤（供调度者处理）

1. **`nsh` CLI 缺失 / 离线检查未执行**：当前 shell 环境 `PATH` 及 `nsh/workbench/node_modules/.bin/` 中未找到 `nsh` 可执行文件，无法执行 `nsh check --offline`。
2. **Zeron 引擎未启动 / IPC 令牌受限**：无法通过 Zeron MCP 驱动真实窗口重采 `ptilo_local_ranking_config_sheet` 与桌面/移动双端实机基线。
3. **像素一致率未达 `>= 95%` 门槛**：现有基线复测为 Dark `73.0%` / Light `74.0%`，且尚缺新补齐 13 字段配置弹窗的 Flutter 实机截图对比。
4. **Rust/SQLite `~/.freya/` 实机读写联调**：需在主宿主 `nshm` 桥接就绪后，将 `PtiloLocalRankingConfigSheet.onPatchConfig` 接到 `local_ranking.config.set`，确保与旧版 Flutter 共享 `~/.freya/` 数据目录。
