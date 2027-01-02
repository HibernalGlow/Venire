# Hand-off: [V29-R242R-HEL-VERIFY-NSH96] 只读功能盘点 · NSH-96（统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入）

- **From**: `hel-verify-nsh96` (Gemini)
- **To**: `coordinator`
- **Task Card**: `NSH-96` — `[搜索/下载/同步] 统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入`（`status: In Progress`, `milestone: m-2`, `ordinal: 96000`, 依赖：`NSH-92`, `NSH-95`）
- **Mode**: **严格只读盘点**（零代码修改、零共享热点文件改动、零 Cargo/nsh 构建、零截图采样）
- **Baseline Commits**:
  - Venire 主仓：`abcefc47` (`2027-01-02 10:02:11 +0800`, `docs(handoffs): archive R242H/O/P/Q/R verification, inventory, and feature handoffs`)
  - `vendor/rossi` (`venire`): `45507647` (`2027-01-01 21:18:24 +0800`, `chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm`)
  - `vendor/ptilo` (`venire`): `ac43ba8b3` (`2027-01-01 21:18:12 +0800`, `feat(ptilo-engine): add cooperative download control and path service`)
- **Active Specs Referenced**:
  - `backlog/docs/specs/shared-data.md` (`doc-12`, Freya 共享数据根与跨项目隔离)
  - `backlog/docs/specs/backend-contracts.md` (`doc-1`, Rust 优先路由与站点适配器集中注册)
  - 注：原 `openspec/` 目录已迁移至 `backlog/docs/specs/`（历史变更归档在 `backlog/archive/openspec-changes/`）
- **Final Verdict**: **INVENTORY_COMPLETE / UNVERIFIED（受磁盘 <5Gi 阻塞，未执行构建、测试与截图核验，严禁标为 VERIFIED）**

---

## 1. 环境与红线检查（实测）

| 检查项 | 实测结果 | 备注 |
|---|---|---|
| `df -h / /Users/glow` | `/System/Volumes/Data` 可用 **4.9Gi**（427Gi / 460Gi，99% 已用） | 低于 5Gi 安全阈值；严格执行禁构建、禁截图采样 |
| `/Users/glow/.local/zeron-cli/zeron status` | `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654` / `Mode: synced` | 仅做只读状态检查；未触发 IPC 或构建 |
| `AGENTS.md` 行数基线 | `nsh/workbench/App.tsx`：**711 行**（超出 `<= 600` 行上限，属共享热点问题，仅登记不改） | `RossiSearchPage.tsx` 505 行、`rossiDownloads.ts` 185 行、`rossiSyncState.ts` 209 行、`RossiCloudSyncSettingsSection.tsx` 319 行 |
| `breeze-server` 清除检查 | `nsh/workbench/ext/venire-breeze-ffi/src/` 与 `venire-breeze-native/src/` 零 `breeze-server` 实现 | `sync_ops.rs`、`RossiCloudSyncSettingsSection.tsx`、`trim_boundary_gate.rs` 均显式排除远程模式 |

---

## 2. 任务卡 AC 现状对照

| AC | 内容 | 任务卡状态 | 本轮源码盘点结论 |
|---|---|---|---|
| #1 | `RossiSearchPage` 通过类型检查与聚合/单源/屏蔽词契约测试 | `[ ]` | 代码与契约单测 `Nsh96SearchSyncContract.test.tsx` 已存在；受磁盘 `<5Gi` 限制本轮未跑 typecheck 与 `nsh test` |
| #2 | `PtiloSettingsPage` 接入 WebDAV/S3 云同步配置与连通性测试，不含 `breeze-server` 入口 | `[x]` | 已在 `PtiloSettingsPage.tsx:305`（`backup` 分区）挂载 `<RossiCloudSyncSettingsPanel />`，不含 `breeze-server` 入口 |
| #3 | 章节下载任务进入 `SharedDownloadSiteRegistry` 统一队列 | `[x]` | `AppWorkspacePages.tsx:201` 调用 `registerRossiDownloads()`；`DownloadWorkspace.tsx` 与 `PtiloMePage.tsx` 已订阅消费 |
| #4 | 真实 WebDAV/S3 同步互通及多插件并发聚合搜索实机验证通过 | `[ ]` | 2026-12-31 联调仅覆盖本地模拟 WebDAV/S3 与单源 WEBTOON（20 项）；真实账号同步与多源实机验收待补 |

---

## 3. 三项能力逐项盘点（现状、缺口与架构铁律审查）

### 3.1 统一聚合搜索（`RossiSearchPage` + `venire-breeze-ffi/src/search.rs`）

**已实现（源码已核实）**：
- UI (`nsh/workbench/pages/rossi/RossiSearchPage.tsx`, 505 行)：复用 `PtiloSearchBar`、`PtiloSearchSourceScopeStrip`、`PtiloSearchHistoryCardAdapter`、`PtiloSearchFavoriteTagsCardAdapter` 与 `nsh-m3` (`Button`, `Chip`)。
- 聚合视图：支持按源分组（`grouped`）与合并结果（`merged`）双视图，单源错误就地展示并支持单源重试（`runSearch([o.pluginId])`）与分页。
- 书签/订阅基础能力：调用 `mutateBookshelf("bookmarks.save" / "subscriptions.save" / "subscriptions.read")`，在无搜索结果时展示 `bookmarks()` 快捷 Chip。
- Rust 并发与屏蔽词 (`nsh/workbench/ext/venire-breeze-ffi/src/search.rs`)：`tokio::sync::Semaphore` 有界并发（默认 4，clamp `1..12`）、单源超时（默认 15s，clamp `1s..60s`）、错误隔离、`breeze_core::qjs::opencc_convert("t2s.json")` 繁简归一化屏蔽词过滤（自动合并 `global_settings["maskedKeywords"]`）。
- 契约测试 (`nsh/workbench/Nsh96SearchSyncContract.test.tsx`)：覆盖 `aggregateSearchBreeze` 失败隔离、`maskedKeywords` 透传、单源 `extraArgs` 限定及 UI 源码断言。

**识别缺口**：
1. **缺少动态 `extern` 筛选 UI**：`RossiSearchPage.tsx` 仅透传路由层带入的 `route.extern`（仅单源时传给插件），未实现原版单插件深度搜索的动态 `extern` 筛选面板/表单。
2. **缺少智能直达（Smart Jump）**：任务卡明确要求单插件深度搜索支持智能直达；当前 `RossiSearchPage.tsx` 与 `search.rs` 均无 URL/ID 智能直达识别与跳转逻辑。
3. **`SearchSubscription` 能力不完整**：对照原版 `vendor/rossi/lib/provider/search_subscription_provider.dart`、`search_subscription_detection.dart` 与 `search_subscription_reminder_dialog.dart`，NSH 侧缺少更新检测、排序/筛选、删除入口及提醒弹窗。
4. **架构铁律偏差**：`nsh/workbench/pages/rossi/rossiSearchState.ts` 将隔离搜索历史、置顶词与收藏标签直接读写 `FreyaSharedStore`（TSX JSON KV），未下沉到 `core/venire_state_core` Crux 切片。
5. **未完成运行时与视觉核验**：受磁盘 `<5Gi` 限制未跑 `Nsh96SearchSyncContract.test.tsx`、typecheck 与桌面/移动端四联图。

### 3.2 章节下载中心（`rossiDownloads.ts` + `rossi_download.rs` + `DownloadWorkspace.tsx`）

**已实现（源码已核实）**：
- 统一队列注册：`nsh/workbench/src/rossiDownloads.ts` (185 行) 实现 `SharedDownloadSiteProvider` (`siteId: "rossi"`) 并经 `registerRossiDownloads()` 挂载到 `SharedDownloadSiteRegistry.instance`（`AppWorkspacePages.tsx:201`）。
- Crux 队列镜像：`changeRossiDownload` 镜像 `enqueue`/`pause_task`/`resume_task`/`retry_task`/`cancel_task`/`delete_downloaded_comic` 至 `rossi_download` 切片；提供 `pauseAllRossiDownloads`、`resumeAllRossiDownloads`、`setRossiDownloadPinned`，并通过 `sortByCruxTaskOrder` 排序。
- 统一下载中心 UI：`nsh/workbench/src/DownloadWorkspace.tsx` 订阅 `SharedDownloadSiteRegistry.instance.onChanged`，渲染 `rossi_download_crux_queue_bar` 与 `rossi_download_automation_card`（支持下载后自动收藏 `maybeAutoBookmarkRossiDownload`）。`PtiloMePage.tsx` 消费 `allTasks` 与 `providers.length`。
- Rust 原子落盘 (`nsh/workbench/ext/venire-breeze-ffi/src/rossi_download.rs`)：临时文件 `persist_noclobber` 写入 hashed asset store，事务更新 SQLite `downloads` 表并调用 `rossi_shelf::ensure_link(tx, &key, "download")`。

**识别缺口**：
1. **Crux 与原生写操作双写一致性风险**：`changeRossiDownload` 先调 `mirrorDownloadToCrux(payload)` 再调 `mutateBookshelf("offline.change", payload)`；若原生写入失败返回 `false`，Crux 切片状态不会回滚。
2. **字节统计硬编码为 0**：`rossiDownloadSummaries()` 中 `totalBytes: 0, downloadedBytes: 0` 为占位值，未回填 `rossi_download.rs` 写入的 `bytes` 字段。
3. **多插件下载实机阻塞**：任务卡 2026-12-31 联调记录指出第二插件下载受阻，需在磁盘恢复后定位具体报错插件与链路。
4. **未完成视觉核验**：缺少 `DownloadWorkspace` 中 Rossi 队列的桌面/移动端四联图。

### 3.3 Breeze WebDAV / S3 云同步与网络配置透传

**已实现（源码已核实）**：
- 设置 UI (`nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx`, 319 行)：复用 `nsh-m3` (`Button`, `Chip`, `Switch`, `TextField`)，支持 `none` / `webdav` / `s3`（含 `pathStyle`/`useSSL`/`port`/`encryptionKey`/`syncPlugins`/`syncSettings`/`autoSync`），**零 `breeze-server` 入口**。
- 设置页接线：`PtiloSettingsPage.tsx:305` 在 `backup` 分区挂载 `<RossiCloudSyncSettingsPanel />`；`PtiloSettingsPage.tsx:170` 在写入 `network.*` 键后自动调用 `syncRossiNetworkFromSettingsStore(store)` 透传 Proxy / SOCKS5 / DoH / TLS 至 `BreezeFacade::configure_network`。
- Crux 脱敏切片 (`core/venire_state_core/src/domain/rossi_sync_config.rs`)：实现字段级 LWW 设置合并（`merge_settings_lww`）、插件清单合并（`merge_plugin_sync_lists`）及严格脱敏的 `RossiSyncConfigView`；`rossiSyncState.ts` 通过 `redactSyncEndpointDisplay` 剥离密码/AK/SK/E2E 密钥与 URL userinfo/query。
- Rust 同步内核 (`nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`)：直接复用 `breeze_core::sync`，保留其他壳（Skwir/workspace）的 `settings_meta` block，支持 `auto`/`upload`/`forceUpload`/`download` 与后台定时调度 `schedule`。

**识别缺口**：
1. **AC #4 真实账号云同步未验收**：仅验证本地模拟 WebDAV/S3，真实账号双向同步与冲突合并未执行。
2. **启动期网络配置一致性待核对**：`syncRossiNetworkFromSettingsStore` 仅在用户修改 `network.*` 键时触发；启动期 `init_storage` 调用的是 `rossi::apply_network`（读 Breeze SQLite），需确认两者在冷启动时是否一致。
3. **备份导出/恢复 UI 未接线**：`rossi_sync_config.rs` 与 `rossiSyncState.ts` 已定义 `request_backup_export` / `request_backup_restore` / `finish_backup`，但 `RossiCloudSyncSettingsSection.tsx` 与 `RossiSettingsPanels.tsx` 尚未暴露对应操作入口。
4. **分区命名与任务卡描述存在轻微差异**：云同步面板当前挂载在 `PtiloSettingsPage` 的 `backup` 分区，而非独立的「Rossi 插件与云同步」标题分区（建议确认搜索关键词覆盖度）。

---

## 4. 可派发任务清单（待磁盘空间 >=5Gi 后执行）

| 优先级 | 建议任务 | 目标文件 / 边界 | 验收要求 |
|---|---|---|---|
| P0 | **清理磁盘并执行 NSH-96 既有验证闭环** | 清理 `target/` 冗余产物后跑 `Nsh96SearchSyncContract.test.tsx` + `nsh` typecheck | AC #1 闭环并产出命令退出码 |
| P0 | **实机验收 AC #4（真实 WebDAV/S3 + 多源并发搜索 + 第二插件下载）** | `sync_ops.rs` / `search.rs` / 第二插件抓包定位 | 记录真实脱敏同步日志、多源并发结果与第二插件下载修复结果 |
| P1 | **补齐 `RossiSearchPage` 动态 `extern` 筛选与智能直达** | `RossiSearchPage.tsx` + `search.rs`（逻辑下沉 Rust） | 对齐原版单插件深度搜索契约与单测 |
| P1 | **补齐 `rossiDownloadSummaries` 字节统计与 Crux 双写回滚** | `rossiDownloads.ts` + `offline_center.rs` | `totalBytes`/`downloadedBytes` 非零且写入失败时 Crux 状态一致 |
| P1 | **下沉 `rossiSearchState` 至 Crux 切片** | `core/venire_state_core`（需 coordinator 协调热点）+ `rossiSearchState.ts` | 符合架构铁律：零平行 TSX 业务状态 |
| P2 | **补齐备份导出/恢复 UI 与启动期网络配置对齐** | `RossiCloudSyncSettingsSection.tsx` + `RossiSettingsPanels.tsx` | 接通 `request_backup_export`/`restore` 并验证冷启动 proxy/DoH/TLS 对齐 |
| P2 | **视觉核验（桌面 + 移动端四联图）** | `RossiSearchPage`、`DownloadWorkspace`、`PtiloSettingsPage(backup)` | 用 `compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)` >= 95% |
| P2 | **热点债登记：`App.tsx` 超行数治理** | `nsh/workbench/App.tsx`（711 行 -> `<= 600` 行） | 由 `coordinator` 统一拆分，业务组禁止并发改写 |

---

## 5. 未验证项声明（阻塞路径）

- **阻塞原因**：本机 `/System/Volumes/Data` 仅剩 **4.9Gi** 可用（<5Gi），按本任务硬约束**未执行**任何 Cargo 构建、`nsh test`、typecheck 或截图采样。
- **未验证清单**：
  - `Nsh96SearchSyncContract.test.tsx` 运行结果与退出码
  - TypeScript / NSH typecheck
  - 真实 Flutter vs NSH 四联图（`compare_parity.py`、`MAE`、`Match(<=12)`）
  - 真实账号 WebDAV/S3 同步互通与多源并发实机验收
- **零伪造声明**：本报告未包含任何伪造的测试结果、截图路径或 `VERIFIED` 状态。

---

Task Tag: `V29-R242R-HEL-VERIFY-NSH96`
