---
id: 20261229-r77_hel-nsh48-storage-plan
from: worker-r77-hel
to: coordinator
task: NSH-48
type: plan-handoff
status: open
created: 2026-12-29 06:42
---

# V29-R77-HEL-NSH48-STORAGE-PLAN

## 摘要

承接 `20261229-r76_hel-nsh48-storage.md`，以纯只读方式核对 `NSH-48`（下载、同步与 Freya 存储统一后端接入 NSH）的当前缺口、`freyaSharedStore*` 已拆分模块边界与可落地最小 PR 切片（含精确文件清单与单测目标）。

- **改动范围**：仅新建本规划 handoff 文档；未修改任何业务源码、`App.tsx`（`43` 行）、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
- **验证状态**：**不得标为 `VERIFIED`**——沙箱对 `/Users/glow/.nsh/bin/nsh` 仍返回 `Operation not permitted`，待宿主机具备 `~/.nsh` 与 Rust 工具链时复跑单测与构建。
- **本轮新增关键发现**：`nsh/workbench/FreyaSharedStore.test.tsx` 当前为 **`1,059` 行**，已超出 `AGENTS.md` 的自有源码/测试 `<= 1,000` 行上限（超 59 行），建议单列最小拆分切片。

## 实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 备注 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.nsh/bin/nsh --version 2>&1 \|\| true` | `0` | 输出 `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截，待宿主复跑 `nsh test`） |
| `wc -l nsh/workbench/src/App.tsx nsh/workbench/src/freyaSharedStore*.ts nsh/workbench/FreyaSharedStore.test.tsx nsh/workbench/PtiloMeDownloadQueue.test.tsx nsh/workbench/src/ptiloDownloadQueue.ts nsh/workbench/src/syncCompat.ts nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts nsh/packages/venire-ui/src/components/downloads/*.tsx nsh/workbench/src/ptilo/catalog.gen.ts` | `0` | `App.tsx=43`、`freyaSharedStore.ts=558`、`Helpers=545`、`Persistence=575`、`Types=165`、`FreyaSharedStore.test.tsx=1059`（超红线） |
| `grep -nE '^  "(sync\|booru_download\|model\|freya)\.' nsh/workbench/src/ptilo/catalog.gen.ts` | `0` | `booru_download.*` 命中 9 项（67–75 行）；`sync.*` 命中 9 项（396–404 行）；`model.*` / `freya.*` 命中 `0` 项 |
| `grep -rnE "directVisible\|privateWithOneWayPublish\|buildPtiloPathPreview\|simulateLocalError\|simulateNetworkError" nsh/workbench/src/ nsh/workbench/*.test.tsx nsh/packages/venire-ui/src/components/downloads/` | `0` | 所有命中均局限在 `downloads/` 目录内，工作台源码与测试无外部引用 |
| `git status --short -- flutter vendor nsh/workbench/src/freyaSharedStore*.ts nsh/workbench/PtiloMeDownloadQueue.test.tsx` | `0` | 仅既有子模块状态 `? vendor/ptilo`、` m vendor/rossi`，零新增源码改动 |

## 一、NSH-48 当前缺口核对（对照 AC #1–#3）

任务卡：`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`（状态 `To Do`，依赖 `NSH-44`，AC #1–#3 均为 `[ ]`）。

| # | 缺口 | 精确位置 | 影响 AC | 严重度 |
| --- | --- | --- | --- | --- |
| G1 | `DownloadDeliveryMode` 枚举命名分叉：TSX 使用 camelCase `"directVisible"` / `"privateWithOneWayPublish"`，而 Rust `core/freya_download_core/src/roots.rs:24-30` 使用 `#[serde(rename_all = "snake_case")]`（`"direct_visible"` / `"private_with_one_way_publish"`） | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx:16-17,225,231,238,246` | AC #1, #2 | P0 |
| G2 | 双份 TSX 侧路径拼接 `buildPtiloPathPreview`（违反「无 TSX 侧路径拼接」红线） | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter.tsx:138-139,215`、`ptilo_download_path_planner_card.tsx:56,315` | AC #1 | P0 |
| G3 | 缩略图生产接口暴露故障注入 props（`simulateLocalError` / `simulateNetworkError`） | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx:50-51,150-157` | AC #1 | P1 |
| G4 | `catalog.gen.ts` 缺失 `model.*` 与 `freya.*` 命名空间（0 个方法） | `nsh/workbench/src/ptilo/catalog.gen.ts`（当前仅有 `booru_download.*` 67–75 与 `sync.*` 396–404） | AC #1, #3 | P0 |
| G5 | `ptilo_sync_settings_pane.tsx` 尚未串联 `sync.config.save` / `sync.test` / `sync.status` / `sync.now` RPC | `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx:64`；`nsh/workbench/src/syncCompat.ts`（672L） | AC #1 | P1 |
| G6 | `ptiloDownloadQueue.ts`（113L）缺少单测覆盖（`unwrapEnvelope` 异常/多形态、`parseDownloadQueuePayload`、`fetchLiveDownloadQueue` 降级、`retryFailedDownloadTasks` 顺序重试） | `nsh/workbench/src/ptiloDownloadQueue.ts` vs `nsh/workbench/PtiloMeDownloadQueue.test.tsx`（134L） | AC #1 | P2 |
| G7 | `FreyaSharedStore.test.tsx` 行数达 `1,059` 行，超出 `AGENTS.md` `<= 1,000` 行红线（含 15 个 `test(...)` 块，分布在 152–1026 行） | `nsh/workbench/FreyaSharedStore.test.tsx` | 规范红线 | P2 |

## 二、已拆分 `freyaSharedStore*` 模块边界

当前 4 个主分片（共 `1,843` 行）+ 1 个纯重置辅助模块（`freyaStoreResets.ts`）职责边界清晰、单向依赖、零循环引用：

| 模块 | 行数 | 职责边界 | 关键导出 / 上游依赖 |
| --- | ---: | --- | --- |
| `freyaSharedStoreTypes.ts` | `165` | 契约接口定义与 `DEFAULT_ADAPTER` | `FreyaBackendAdapter`、`FreyaStoreSignals`、`FreyaKvReaders`、`FreyaThemeSeedConfig`、`FreyaCardDensityConfig`、`FreyaPersistenceDeps` 等（仅依赖 `freyaSharedStoreHelpers` 类型） |
| `freyaSharedStoreHelpers.ts` | `545` | 纯函数解析、KV 扁平化、工作区权限过滤、Schema v1 导入迁移 | `TAB_CATALOG`、`THEME_PRESET_SEEDS`、`OFFLINE_FALLBACK_WORKSPACES`、`clampInt`、`normalizeHexSeed`、`readNested`/`writeNested`/`flattenKv`、`workspaceAllowsTab`、`parseCustomizersImportPayload`（零副作用） |
| `freyaSharedStorePersistence.ts` | `575` | KV 读取器、卡片读者、`hydrate`、写回 setter、会话持久化、customizers 导出/导入 | `createFreyaKvReaders`、`createFreyaCardReaders`、`createFreyaStorePersistence`（依赖 `Helpers` + `Types`） |
| `freyaSharedStore.ts` | `558` | 响应式信号装配、主题种子优先级、桌面/移动端 Dock & TopBar 解析、启动 Tab 解析与完整 re-export 门面 | `createFreyaSharedStore`、`FreyaSharedStore` 及对 `Helpers`/`Types` 的全量 re-export |
| `freyaStoreResets.ts` | — | 纯重置辅助函数（`NSH-32` / `NSH-39`） | 无反向依赖 |

**外部调用方核对**：
- 运行时源码：`appBackendController.ts:9`、`AppWorkspacePages.tsx:12`（均只依赖 `freyaSharedStore` 门面导出类型）。
- 测试套件：`FreyaSharedStore.test.tsx`、`FreyaWaterfallDefaults.test.tsx`、`GlobalCustomizersContract.test.tsx`、`Nsh42ShellContract.test.tsx`、`Nsh65I18n.test.tsx`、`SharedConfigSync.test.tsx`、`WaterfallFreyaMatrix.test.tsx`。
- UI 契约文档注释引用：`settings_dynamic_stage_contract.ts`、`PtiloFoundationSettingsPanel.tsx`、`PtiloTopBar.tsx`（无反向运行时 import）。
- **结论**：`freyaSharedStore*` 模块边界已稳定，**本阶段不需要再次拆分业务分片**；后续仅需处理 `FreyaSharedStore.test.tsx` 超 1,000 行问题。

## 三、可落地最小 PR 切片（严守 `AGENTS.md`）

所有切片均**不触碰** `nsh/workbench/src/App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

### PR-1：清理 `downloads/` 枚举分叉与调试 props（纯前端零风险切片）
- **目标**：消除 G1（`DownloadDeliveryMode` camelCase → snake_case 对齐 `freya_download_core/src/roots.rs:24-30`）与 G3（移除生产 props `simulateLocalError` / `simulateNetworkError`）。
- **精确文件清单**：
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`（第 16–17, 225, 231, 238, 246 行）
  - `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx`（第 50–51, 150–157 行）
- **单测目标**：
  - 新增/补充 `nsh/workbench/PtiloDownloadStoragePanel.test.tsx`（或并入既有下载测试）校验 `"direct_visible"` / `"private_with_one_way_publish"` 与 Rust serde 一致。
  - `cargo test -p freya_download_core`（宿主机复核 `DownloadDeliveryMode` serde 契约）。

### PR-2：补齐 `ptiloDownloadQueue.ts` 单测 & 拆分超限 `FreyaSharedStore.test.tsx`
- **目标**：消除 G6 与 G7（将 `FreyaSharedStore.test.tsx` 降至 `<= 800` 行，把 R36–R43 边界/迁移/纯函数用例拆出）。
- **精确文件清单**：
  - `nsh/workbench/PtiloMeDownloadQueue.test.tsx`（补充 `parseDownloadQueuePayload` envelope 解包与异常、`fetchLiveDownloadQueue` 降级、`retryFailedDownloadTasks` 顺序重试、`normalizeDownloadStatus("done" | "in_progress")`）
  - `nsh/workbench/FreyaSharedStore.test.tsx`（保留核心信号、主题、多工作区、Tab/Dock/TopBar 用例，移出 754–1059 行）
  - `nsh/workbench/FreyaSharedStoreCompat.test.tsx`（新增，承接 R36/R39/R42/R43 边缘与纯函数单测）
- **单测目标**：
  - `nsh test nsh/workbench/PtiloMeDownloadQueue.test.tsx`
  - `nsh test nsh/workbench/FreyaSharedStore.test.tsx`
  - `nsh test nsh/workbench/FreyaSharedStoreCompat.test.tsx`

### PR-3：收敛双份 `buildPtiloPathPreview`（依赖 Rust 路径预览契约）
- **目标**：消除 G2，将 `PtiloDownloadPathPlannerAdapter.tsx` 与 `ptilo_download_path_planner_card.tsx` 中的双份 TSX 路径拼接改为单一纯展示契约或对接 Rust 预览 RPC。
- **精确文件清单**：
  - `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter.tsx`（第 138–139, 215 行）
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx`（第 56, 315 行）
  - 对应 `booru_download.*` 或新增路径预览契约文件（由 `coordinator` 决定是否先在 `ptilo-engine` 暴露预览方法）
- **单测目标**：
  - 对应 path planner adapter / card 渲染与契约测试。

### PR-4：串联 `ptilo_sync_settings_pane.tsx` 与 `sync.*` RPC
- **目标**：消除 G5，将既有 `sync.config.save` / `sync.test` / `sync.status` / `sync.now`（`catalog.gen.ts:396-404`）与 `syncCompat.ts` 接入设置面板。
- **精确文件清单**：
  - `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx`
  - `nsh/workbench/src/syncCompat.ts`（仅必要处补充薄调用封装，保持 <=750 行）
  - `nsh/workbench/SyncSettingsParity.test.tsx`
- **单测目标**：
  - `nsh test nsh/workbench/SyncCompat.test.tsx nsh/workbench/SyncMergeEdge.test.tsx nsh/workbench/SyncSettingsParity.test.tsx nsh/workbench/VenireSyncStatusCard.test.tsx`
  - `cargo test -p venire_sync_core`

### PR-5：补齐 `model.*` 与 `freya.*` RPC 桥接（AC #2 / #3 关口）
- **目标**：消除 G4，对接 `core/freya_core`（数据根健康/布局校验）与 `core/venire_model_runtime`（宿主注入模型目录），刷新 `catalog.gen.ts`。
- **精确文件清单**：
  - Rust `nshm` / `ptilo-engine` 桥接层（暴露 `freya.status`、`freya.storage_capabilities`、`model.*`）
  - `nsh/workbench/src/ptilo/catalog.gen.ts`（按生成器刷新，不手改共享热点）
  - 新增对应薄适配器与契约单测
- **单测目标**：
  - `cargo test -p freya_core -p venire_model_runtime -p venire_source_core -p venire_translation_core`
  - 对应 NSH 契约测试（宿主机执行）。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r77_hel-nsh48-storage-plan.md`（新建只追加规划 handoff）

## 需要对方处理的事项

- [ ] 由 `coordinator` 按 PR-1 → PR-2 → PR-3 → PR-4 → PR-5 顺序派发执行（PR-1 与 PR-2 可零冲突并行）。
- [ ] 在具备 `~/.nsh` 与 Rust 工具链的宿主机统一复跑 `nsh test` 与 6 大 `core/` crate 的 `cargo test`；证据齐备前保持 `NSH-48` 状态为非 `VERIFIED`。
