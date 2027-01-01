---
id: 20270101-1052_v29-r239j-hel-to-coordinator_nsh96-verify
from: v29-r239j-hel
to: coordinator
task: NSH-96
marker: V29-R239J-HEL-VERIFY-NSH-96
type: handoff
status: open
created: 2027-01-01 10:52
---

## 摘要

已完成 `NSH-96`（`[搜索/下载/同步] 统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入`）的只读防返工复核。相对 `20261231-0738_v29-r237f-hel-to-coordinator_nsh96-readonly-inventory.md`，三项核心能力均已有**真实 UI 与 Rust Core / FFI 消费点落地（非占位）**，且 `bun test` 13/13 通过；但由于 `nsh test --target macos --offline` 受 `nsh 0.11.1` vs `nsh-core 0.12.0` 版本错配阻塞、网络配置 `applyRossiNetworkConfig` 仍无生产调用方、以及缺少 `RossiSearchPage` / `RossiCloudSyncSettingsSection` 真实四联图与多源/真实云盘实机验收，**严格保持 NOT `VERIFIED`（`PARTIAL / BLOCKED`）**。本轮未修改任何源码、任务卡或共享热点文件。

## 任务卡与依赖核查

- 任务卡：`backlog/tasks/nsh-96 - 统一聚合搜索-章节下载中心与-Breeze-WebDAV-S3-云同步接入.md`
  - `ordinal: 96000` | `milestone: m-2` | `priority: medium` | `status: In Progress`
  - `dependencies: [NSH-92, NSH-95]`
  - AC 现状：`#1` 未勾，`#2` 已勾，`#3` 已勾，`#4` 未勾。
- 行数合规核查（`AGENTS.md`）：
  - `nsh/workbench/App.tsx`: **696 行**（超出 `<= 600` 目标线，仍在 `<= 1000` 硬上限内，需关注勿继续堆叠）
  - `nsh/workbench/pages/rossi/RossiSearchPage.tsx`: 505 行（合规）
  - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`: 208 行（合规）
  - `nsh/workbench/src/rossiSyncState.ts`: 193 行（合规）
  - `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx`: 319 行（合规）
  - `nsh/workbench/ext/venire-breeze-ffi/src/lib.rs`: 587 行（合规）
  - `nsh/workbench/ext/venire-breeze-ffi/src/search.rs`: 280 行（合规）
  - `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`: 249 行（合规）
  - `core/venire_state_core/src/domain/rossi_sync_config.rs`: 444 行（合规）

## 真实 UI 落地与 Rust Core 消费点核查（非占位确认）

1. **统一聚合搜索（已落地真实 UI + FFI）**
   - `RossiSearchPage.tsx` 已挂载于 `RossiWorkspaceHost.tsx:109` 与 `RossiDiscoverWorkspace.tsx:81`。
   - 真实复用 `nsh-m3`（`Button`、`Chip`）、`PtiloSearchBar`、`PtiloSearchSourceScopeStrip`、`PtiloSearchHistoryCardAdapter`、`PtiloSearchFavoriteTagsCardAdapter` 与 `RossiFeed`。
   - 调用 `aggregateSearchBreeze` → Rust `BreezeFacade::aggregate_search`（`lib.rs:363`）→ `search::run_aggregate_search`（`search.rs:166`，含并发隔离与 OpenCC `t2s` 屏蔽词过滤）。
   - 支持按源分组/合并双视图、单源就地重试、独立历史/置顶/收藏标签、书签与订阅写入。
2. **章节下载中心（已落地真实注册与联动）**
   - `nsh/workbench/src/rossiDownloads.ts` 创建 `"rossi"` `SharedDownloadSiteProvider`，通过 `registerRossiDownloads()`（`AppWorkspacePages.tsx:201`）注册至 `SharedDownloadSiteRegistry.instance`。
   - `DownloadWorkspace.tsx` 与 `PtiloMePage.tsx` 消费统一注册表；`changeRossiDownload` 同步镜像事件到 Crux `rossi_download` 切片并触发 `maybeAutoBookmarkRossiDownload`。
3. **WebDAV / S3 云同步（已落地真实 UI + 脱敏 Crux 桥接 + 排除 `breeze-server`）**
   - `RossiCloudSyncSettingsSection.tsx` 已通过 `RossiCloudSyncSettingsPanel` 挂载在 `PtiloSettingsPage.tsx:302`（`case "backup":`）。
   - 相比 2026-12-31 盘点，现已补齐 `initialConfig={loadRossiCloudSettings()}`、`onSaveConfig`（`mutateBookshelf("sync.save", ...)` + `configureRedactedRossiSyncProvider`）、`syncView` 状态摘要，以及 `onTestConnection` / `onRunSync` 全链路生命周期事件。
   - `rossiSyncState.ts` 在派发至 `core/venire_state_core/src/domain/rossi_sync_config.rs`（`NSH-114` 切片）前严格脱敏密码/Secret/EncryptionKey。
   - UI 与 Rust `sync_ops.rs` 均严格排除 `breeze-server` 远程模式（仅保留 `none | webdav | s3`）。

## 缺失证据、回退路径与防返工风险

1. **`nsh test --target macos --offline` 工具链阻塞**：
   - `build/nsh/nsh-latest/bin/nsh` 版本为 `nsh 0.11.1 (9b9260c)`，执行直接报 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
   - `/Users/glow/.nsh/bin/nsh` 在当前沙盒中返回 `Operation not permitted`。
2. **统一网络配置透传未接生产入口（缺口）**：
   - `syncRossiNetworkConfig`（`rossiBackend.ts:154`）与 `applyRossiNetworkConfig`（`rossiSyncState.ts:178`）仅在 `Nsh96SearchSyncContract.test.tsx` 中被调用，全仓 `nsh/workbench/pages/` 与 `nsh/packages/` 尚无网络设置变更时调用它们的生产路径。
3. **Rust 单测在当前沙盒不可直接运行**：
   - 不设 `RUSTUP_HOME` 时试图联网拉取 `channel-rust-stable.toml.sha256`（离线失败）；显式设置 `RUSTUP_HOME=/Users/glow/.rustup` 时沙盒报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。
4. **缺少 `RossiSearchPage` 与 `RossiCloudSyncSettingsSection` 真实四联图**：
   - 既有 Flutter 基线存在：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{tab-search,settings-backup}.png`（4 张均存在）。
   - 既有 `nsh/migration/screenshots/group_g_search_real/compare/` 下的四联图均对应 `PtiloSearchBoardView`，**不能**替代 `RossiSearchPage` / `RossiCloudSyncSettingsSection` 的像素对比证据。
   - 本轮未产出新四联图（`MAE` / `Match(<=12)` 待补）。
5. **AC #4 实机互通待补**：
   - 任务卡记录仅完成本地模拟 WebDAV/S3 与单源 WEBTOON（20 项），真实账号云同步与第二插件下载/多源并发聚合实机验收尚未闭环。
6. **`App.tsx` 行数超目标**：
   - 当前 696 行（目标 `<= 600`），后续收口不得再向 `App.tsx` 堆叠。

## 自主验证命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/workbench/Nsh96SearchSyncContract.test.tsx nsh/workbench/src/rossiContract.test.ts` | `0` | **13 pass, 0 fail**（81 `expect()`，含 `Nsh96SearchSyncContract` 5/5、`rossiContract` 8/8） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh96SearchSyncContract.test.tsx` | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config`（带 `CARGO_TARGET_DIR`） | `1` | 沙盒 rustup 限制（无 `RUSTUP_HOME` 报 DNS；设 `RUSTUP_HOME=/Users/glow/.rustup` 报 `os error 17`） |
| `cargo test --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --offline --lib aggregate_search`（带 `CARGO_TARGET_DIR`） | `1` | 同上 |
| `git status --short <NSH-96 target files>` | `0` | 确认目标目录原有改动未受本只读任务修改 |

## 后续解阻与验收步骤

- [ ] 升级或指向匹配 `nsh-core 0.12.0` 的 `nsh` CLI 后，在隔离环境重跑 `nsh test --target macos --offline`（显式 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
- [ ] 在网络设置保存/初始化路径接入 `applyRossiNetworkConfig`（避免仅停留在单测）。
- [ ] 采集 `RossiSearchPage` 与 `RossiCloudSyncSettingsSection` 的桌面/移动真实截图，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE` / `Match(<=12)`。
- [ ] 完成真实 WebDAV/S3 同步互通与至少双插件并发聚合搜索实机验收后，再由 `coordinator` 评估是否标为 `VERIFIED`。

## 变更文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1052_v29-r239j-hel-to-coordinator_nsh96-verify.md`
- 未修改任何源码、任务卡、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。
