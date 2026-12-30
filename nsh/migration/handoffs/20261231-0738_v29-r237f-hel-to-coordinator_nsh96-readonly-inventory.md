---
id: 20261231-0738_v29-r237f-hel-to-coordinator_nsh96-readonly-inventory
from: v29-r237f-hel
to: coordinator
task: NSH-96
marker: V29-R237F-HEL-NSH-96
type: handoff
status: open
created: 2026-12-31 07:38
---

## 摘要

已完成 `NSH-96`（`[搜索/下载/同步] 统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入`）的无冲突只读盘点与独立交接。由于前置依赖 `NSH-92`（`In Progress`，AC #1 阻塞于 `vendor/rossi/rust/rquickjs_playground` 单测）与 `NSH-95`（`To Do`）尚未完成，本轮**未修改任何源码、任务卡或共享热点文件**，仅核对现状、差异清单、文件/函数边界与后续验收步骤，并执行了可运行的契约验证。

## 任务卡与依赖核查

- **卡名与元数据**：`backlog/tasks/nsh-96 - 统一聚合搜索-章节下载中心与-Breeze-WebDAV-S3-云同步接入.md`
  - `ordinal: 96000` | `milestone: m-2` | `priority: medium` | `status: To Do`
  - `dependencies: [NSH-92, NSH-95]`
- **依赖状态**：
  - `NSH-92`（`ordinal: 92000`, `status: In Progress`）：AC #2/#3/#4 已通过，`nsh/workbench/target/debug/libvenire_breeze_ffi.dylib`（64,403,288 B）已存在；AC #1 阻塞于只读子模块 `vendor/rossi/rust/rquickjs_playground`（31 项单测失败：29 项 `127.0.0.1` 内网拦截 + 2 项 HTTP 响应元数据断言）。详见 `nsh/migration/handoffs/20261231-r223_neon-nsh92.md`。
  - `NSH-95`（`ordinal: 95000`, `status: To Do`）：依赖 `NSH-92` 与 `NSH-93`，尚未完结。

## 关键文件与行数边界（AGENTS.md 核查）

| 文件 | 行数 | 上限合规 | 职责与当前状态 |
| --- | ---: | --- | --- |
| `nsh/workbench/App.tsx` | 555 | 通过 (`<=600`) | 顶层壳层与路由装配 |
| `nsh/workbench/PtiloSearchBoardView.tsx` | 673 | 通过 (`<=1000`) | 搜索看板视觉基准（已使用 `useVenireExpressiveTheme()` 动态 Token） |
| `nsh/workbench/pages/PtiloSettingsPage.tsx` | 584 | 通过 (`<=1000`) | 20 个设置分区；`case "backup":` 已挂载 `<RossiCloudSyncSettingsPanel />` |
| `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | 170 | 通过 (`<=1000`) | 20 个设置分区元数据定义（`backup` 为“同步与备份”） |
| `nsh/workbench/pages/rossi/RossiSearchPage.tsx` | 264 | 通过 (`<=1000`) | 已有 Rossi 聚合搜索初版，挂在 `RossiWorkspaceHost.tsx:45` |
| `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 176 | 通过 (`<=1000`) | 连接 `RossiCloudSyncSettingsSection` 到 `testRossiCloudSync` / `runRossiCloudSync` |
| `nsh/workbench/src/rossiBackend.ts` | 561 | 通过 (`<=1000`) | `BreezeFacade` 类型化封装（含 `aggregateSearchBreeze`、`syncRossiNetworkConfig`、`testRossiCloudSync`、`runRossiCloudSync`） |
| `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx` | 253 | 通过 (`<=1000`) | WebDAV / S3 云同步 UI，仅含 `none | webdav | s3`，明确排除 `breeze-server` |
| `nsh/workbench/ext/venire-breeze-ffi/src/lib.rs` | 528 | 通过 (`<=1000`) | `BreezeFacade` 与 C ABI 分发（含 `configure_network`、`aggregate_search`、`test_cloud_sync`、`run_cloud_sync`） |
| `nsh/workbench/ext/venire-breeze-ffi/src/search.rs` | 261 | 通过 (`<=1000`) | 有界并发（1–12，默认 4）、超时隔离（15s）、OpenCC `t2s.json` 屏蔽词过滤 |
| `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs` | 156 | 通过 (`<=1000`) | 封装 `breeze_core::sync`，无 `breeze-server` |

## 差异清单与未闭环项

1. **AC #1：`RossiSearchPage` 与 `PtiloSearchBoardView` 对齐**
   - 已落地：并发聚合搜索 RPC、按源分组/合并双视图切换、单源就地重试、`bookmarks.put` / `subscriptions.put` 基础写入。
   - 缺口：
     - 视觉与布局未对齐 `PtiloSearchBoardView.tsx`：当前结果使用裸 `Chip` 列表，缺少封面卡片网格、横向滚动分组条及桌面端右侧预览栏。
     - 单插件深度搜索缺失：未提供动态 `extern` 筛选弹窗、智能直达（ID/URL 识别跳转）、书签/订阅删除与编辑。
     - 全局屏蔽词未接线：`maskedKeywords` 仅作为可选 prop 存在，未接入全局屏蔽规则存储。
     - 缺少专门的 `RossiSearchPage` 聚合/单源/屏蔽词 `nsh test` 用例。
2. **统一网络配置透传（Proxy / SOCKS5 / DoH / TLS）**
   - 已落地：Rust 侧 `BreezeFacade::configure_network`（`lib.rs:95`）与 TS 侧 `syncRossiNetworkConfig`（`rossiBackend.ts:129`）均已定义。
   - 缺口：全仓 `nsh/packages`、`nsh/workbench/src`、`nsh/workbench/pages` **0 处调用** `syncRossiNetworkConfig`，网络设置页变更未同步至 `BreezeFacade`。
3. **AC #2：`PtiloSettingsPage` WebDAV/S3 云同步接入**
   - 已落地：`PtiloSettingsPage.tsx:311` 已在 `backup` 分区挂载 `<RossiCloudSyncSettingsPanel />`，UI 与 Rust 均严格排除 `breeze-server`。
   - 缺口：
     - `RossiSettingsPanels.tsx:169` 未向 `RossiCloudSyncSettingsSection` 传入 `initialConfig` 与 `onSaveConfig`，配置尚未持久化回写到 SQLite / `FreyaSharedStore`。
     - 分区文案目前复用 `backup`（「同步与备份」），未单独增设「Rossi 插件与云同步」标题或子分区说明。
     - 缺少真实 WebDAV / S3 端到端连通性与互通实测记录。
4. **AC #3：章节下载任务桥接至 `SharedDownloadSiteRegistry`**
   - 已落地：Flutter `flutter/packages/venire_shared_download/lib/src/shared_download_site_registry.dart:77` 与 NSH `nsh/packages/venire-ui/src/components/downloads/shared_download_parity.ts:301` 均已存在，并被 `AppWorkspacePages.tsx` 与 `PtiloMePage.tsx` 消费。
   - 缺口：**未实现或注册** Rossi / Breeze 对应的 `SharedDownloadSiteProvider`，章节下载任务尚未进入统一队列。
5. **AC #4：实机验证与视觉四联图**
   - 既有 Flutter 基线存在：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{tab-search,settings-backup}.png`。
   - 既有搜索对比参考（属于 `PtiloSearchBoardView`，非 `RossiSearchPage`）：`nsh/migration/screenshots/group_g_search_real/compare/r237_search_{desktop,mobile}_dark_4panel.png`（引自 `20261231-0735_r237_hel-to-coordinator_nsh78-search-theme.md`：桌面 `MAE 17.36 / Match 56.5%`、移动 `MAE 17.65 / Match 68.8%`）。
   - 本轮未产出 `RossiSearchPage` / `RossiCloudSyncSettingsSection` 新截图与四联图（原因见下节阻塞）。

## 自主验证命令、退出码与阻塞

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/workbench/src/rossiContract.test.ts` | `0` | **7 pass, 0 fail**（25 `expect()`，覆盖 Rossi 工作区合同、封面 URL 编码、详情映射与 Reader 启动） |
| `.../nsh test --target macos --offline nsh/workbench/Nsh56SearchDialectContract.test.ts` | `1` | 阻塞：`error run cargo metadata: No such file or directory (os error 2)` |
| `.../nsh test --target macos --offline nsh/workbench/Nsh58SyncFieldParity.test.ts` | `1` | 阻塞：`error run cargo metadata: No such file or directory (os error 2)` |
| `.../nsh test --target macos --offline nsh/workbench/search/SearchResultsPane.test.tsx` | `1` | 阻塞：`error run cargo metadata: No such file or directory (os error 2)` |
| `.../nsh test --target macos --offline nsh/workbench/src/rossiContract.test.ts` | `1` | 该文件依赖 `bun:test`，应使用 `bun test` 而非 `nsh test` |
| `/opt/homebrew/bin/bun test nsh/workbench/Nsh56SearchDialectContract.test.ts nsh/workbench/Nsh58SyncFieldParity.test.ts` | `0` | 2 file error（`Cannot find module 'nsh/test'`，需在具备 cargo 与 WindowServer 的环境下用 `nsh test` 执行） |

**环境说明**：
- `client:run_command` 沙盒内 `PATH` 中无 `cargo`（`which cargo` 为空），且 Zeron IPC 未监听在 `127.0.0.1:27654`，导致 `nsh test --target macos --offline` 与 GUI 截图采集无法在本轮沙盒中完成。
- 严格保持 **NOT `VERIFIED`**（`PARTIAL / BLOCKED`）。

## 后续解阻与验收步骤

1. **前置解阻**：先闭环 `NSH-92` AC #1（`vendor/rossi/rust/rquickjs_playground` 31 项失败单测）与 `NSH-95`（Rossi 工作区页面与插件闭环）。
2. **代码补齐（按独立文件边界，不堆叠进 `App.tsx`）**：
   - `nsh/workbench/pages/rossi/RossiSearchPage.tsx`：对齐 `PtiloSearchBoardView` 视觉（封面卡片网格、横向分组条、桌面预览栏），接入动态 `extern` 筛选、智能直达与全局屏蔽词。
   - 网络配置接线：在网络设置保存/初始化路径调用 `syncRossiNetworkConfig`（`rossiBackend.ts:129`）。
   - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`：传入 `initialConfig` / `onSaveConfig` 持久化 WebDAV/S3 配置，确认零 `breeze-server` 入口。
   - 新增 Rossi 章节下载 `SharedDownloadSiteProvider` 并注册到 `SharedDownloadSiteRegistry.instance`。
3. **验证与截图门禁（在具备 cargo 与 macOS WindowServer 的终端运行，显式使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh56SearchDialectContract.test.ts
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh58SyncFieldParity.test.ts
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/search/SearchResultsPane.test.tsx
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     <flutter.png> <nsh.png> <out_4panel.png> "<title>"
   ```
4. 完成真实 WebDAV/S3 同步互通、多插件并发聚合搜索实机验证及四联图 `Match(<=12) >= 95%` 后，方可由总控标为 `VERIFIED`。

## 变更文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20261231-0738_v29-r237f-hel-to-coordinator_nsh96-readonly-inventory.md`
- 未修改任何源码、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/` 或 `flutter/`。
