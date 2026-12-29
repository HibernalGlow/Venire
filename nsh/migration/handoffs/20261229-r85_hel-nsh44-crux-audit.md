---
id: 20261229-r85_hel-nsh44-crux-audit
from: hel-r85
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2026-12-29 07:35
---

## 摘要

已完成 `backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md` 的全量只读核查：**`core/venire_state_core`（Crux 0.20 三通道 `EffectRouter`）与 `nsh/workbench/ext/venire-state-nshm`（`StateFacade` 薄桥接）已完成全部 5 大业务域的 `Event → Model → Effect → ViewModel` 接线并通过 PoC/单测层验证；但生产 UI 接线度仍为 `0`（除 `StateNshmPoc.test.tsx` 外，无任何生产 `.ts/.tsx` 导入 `StateFacade`），NSH 生产侧仍存在分散状态（`222` 个生产文件、`720` 处 `signal(...)` 调用，其中含核心业务状态 `appBackendController.ts`、`PtiloLibraryPage.tsx`、`ptiloDownloadQueue.ts` 等）。** 本次未修改任何源码、未执行 `git commit`、未写入 `done_queue.jsonl`。

## 实测与验收证据

- **规则与技能核对**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`backlog/tasks/nsh-44 - *.md` 及前序交接 `20261229-r65_neon-nsh44-crux.md`。严守不改源码、不碰 `vendor/`、不碰共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- **`App.tsx` 行数红线**：实测 `nsh/workbench/App.tsx` = `437` 行（符合目标 `<= 600` 行、硬上限 `<= 1000` 行）。
- **Zeron CLI 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`）
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
- **4-Panel Parity / Motion Filmstrip**：`N/A`（纯只读状态运行时核查，无 UI 改动）。
- **待宿主复跑项**：
  - 当前沙箱 `/bin/sh` 未加载 `cargo`（`PATH` 中未找到 `cargo`，`exit 127`），且未在沙箱内修改环境或触发构建；请在宿主终端复跑以下两项并清理临时目录：
    1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml`
    2. `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r85-nsh44 nsh test --offline StateNshmPoc.test.tsx`（注：R65 已记录 `venire-state-nshm` 与 `venire_state_core` 原生 Rust `23/23` 全绿，但 `StateNshmPoc.test.tsx` 因 `.describe.lock` 竞争超时仍缺退出码 `0` 实证）
- **工作区既有未提交改动（只读观察，未触碰）**：
  - `core/venire_state_core/src/domain/library_guard.rs`（`+33` 行）
  - 未跟踪测试：`core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs`

## 当前 `Event → Model → Effect → ViewModel` 接入度

### 1. Rust Core 与 `nshm` 桥接层（已完成）

| 层级 | 文件 / 行数 | 覆盖度 | 现状说明 |
| --- | --- | --- | --- |
| Crux Core 入口 | `core/venire_state_core/src/{lib.rs (36L), app.rs (481L), effect.rs (144L), revision.rs (56L), runtime.rs (427L)}` | 5/5 域全覆盖 | 纯 Rust、`crux_core = "0.20"`，零 FRB/UniFFI/NSH 依赖；实现三通道 `EffectRouter`（`Host` 走 `Buffer`/`AsyncWorker`、`OpaqueShell` 走 `Parked`、`Render`/`ShellBridge` 走 `Serialized`/direct `watch`）。 |
| 域 1：`AccountSyncState` | `domain/account_sync.rs`（177L） | Core + Bridge + PoC ✅ / UI ❌ | 支持注册、激活、切换隔离、移除回退、`RequestSync`→`TriggerSync`、`SyncStatus` 进度钳位 `[0,1]`。 |
| 域 2：`LibraryGuardState` | `domain/library_guard.rs`（365L，含工作区 `+33L`） | Core + Bridge + PoC ✅ / UI ❌ | 支持按账号隔离 `Keep`/`Bookmark`/`Mute`（tag/pixiv user/pixiv work/external key），幂等校验与 `Persist*` Effect。 |
| 域 3：`DownloadQueueState` | `domain/download.rs`（405L） | Core + Bridge + PoC ✅ / UI ❌ | 支持入队、暂停、恢复、重试、取消、完成、失败、清理，`ScheduleDownload`/`PauseDownload` 等 Effect。 |
| 域 4：`NovelProgressState` | `domain/novel_progress.rs`（155L） | Core + Bridge + PoC ✅ / UI ❌ | 支持进度更新、标记完成、重置，`PersistNovelProgress` Effect（`progress_bps` 定点化）。 |
| 域 5：`ArtistWorkspaceState` | `domain/artist_workspace.rs`（208L） | Core + Bridge + PoC ✅ / UI ❌ | 支持画师关注 `SetFollow`→`PersistArtistFollow` Effect 与轻量工作区视图投影。 |
| NSH 薄桥接 `nshm` | `nsh/workbench/ext/venire-state-nshm/src/lib.rs`（802L） | 4/4 API 就绪 | 暴露 `StateFacade.{dispatch, subscribe, get_view_model, execute}`；内部持有 `OnceLock<Mutex<VenireStateRuntime::buffered()>>`，`dispatch_and_resolve` 同进程执行 `validate → update → drain_host_buffer → resolve_buffered_host(HostAck::Ok)`；自动生成 `.nsh/types/venire-state-nshm.d.ts`。 |
| 桥接测试 | `ext/venire-state-nshm/tests/state_core_roundtrip.rs`（405L）、`nsh/workbench/StateNshmPoc.test.tsx`（385L） | 契约已覆盖 | 验证原子错误不递增 `revision`、账号隔离、`subscribe(sinceRevision)` 增量裁剪、以及 5 域 `ViewModel` 无瀑布流/UI 瞬态（`items`/`waterfall`/`hover`/`popover`/`scroll`/`draft_input`）泄漏。 |

### 2. NSH 生产 UI 接线度（待打通，当前 `0/5`）

精确检索 `nsh/`（排除 `target/`、`.nsh/`、`node_modules/`、`.git/`）中所有 `.ts/.tsx` 生产文件：

- **导入 `StateFacade` / `"venire-state-nshm"` 的生产文件数：`0`**（唯一调用方为 `nsh/workbench/StateNshmPoc.test.tsx`）。
- 仅存在 2 处**纯类型/状态名镜像**，未接入真实运行时：
  - `nsh/workbench/src/ptiloDownloadQueue.ts`（`parseDownloadQueuePayload` 仅兼容 `venire_state_core::DownloadQueueView` JSON 形态，实际拉取仍走 `PtiloDownloadFacade.booruDownloadList()`）。
  - `nsh/packages/venire-ui/src/components/me/download_queue_adapter.ts`（镜像 `DownloadStatus` / `DownloadTask` / `DownloadSummary` / `DownloadQueueView` 类型与归一化函数）。
  - 另 `reader-kit/.../posture.ts`、`rossi_reader_contract.ts`、`reader_detail_adapter_contract.ts`、`media_player_controls_contract.ts` 仅在注释中预留对接说明。
- **持久化执行缺口**：当前 `venire-state-nshm` 的 `dispatch_and_resolve` 使用 `HostAck::Ok` 原地确认 `Buffer<HostOperation>`，尚未将 `PersistKeepState` / `PersistBookmarkState` / `PersistMuteRules` / `PersistNovelProgress` / `PersistArtistFollow` / `TriggerSync` 真正转发到持久化 SQLite/网络后端 handler。

## 剩余 TS 侧分散状态清单

全量扫描 `nsh/workbench/App.tsx`、`nsh/workbench/src/`、`nsh/workbench/pages/`、`nsh/packages/`（排除测试与 `.d.ts`）：**共 `222` 个生产文件、`720` 处 `signal(...)` 调用**（含泛型签名 `signal<T>(...)`）。按「应下沉 Crux 业务状态」与「应保留在前端的视觉瞬态」分类如下：

### A. 优先级高：应迁入 Crux `venire_state_core` 的分散业务状态

| 文件 | `signal` 数 | 承载的业务状态（对应 Crux 域） | 现状与风险 |
| --- | ---: | --- | --- |
| `nsh/workbench/src/appBackendController.ts` | 21 | `activeAccountId`、`authLabel`、`backendReady`（`AccountSync`）；`bookmarkedIds`、`keptIds`（`LibraryGuard`）；`followedArtists`（`ArtistWorkspace`）；`artworks`/`searchArtworksCache`/`recommendBatchId`/`feedLoading` | 直接在 TS 维护 `bookmarkedIds`/`keptIds`/`followedArtists` 乐观数组并在失败时手动 `toggleIn` 回滚，与 Crux `VenireModel` 脱节；`activeAccountId` 与账号隔离未走 `AccountSync`。 |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | 28 | 收藏/归档/过滤/多选等库管理状态（`LibraryGuard` / `DownloadQueue`） | 生产文件中 `signal` 数量最多，需拆出业务变更与纯 UI 选择/弹层瞬态。 |
| `nsh/workbench/src/ptiloDownloadQueue.ts` + `PtiloDownloadsViewAdapter.tsx` | 9（Adapter） | 下载队列快照、重试与状态聚合（`DownloadQueue`） | 直接调 `PtiloDownloadFacade`，仅静态归一化状态，未订阅 Crux `downloads` 投影。 |
| `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bookmark_novel_download_stage.tsx` | 14 | 书签、小说与下载相关阶段配置与动作状态（`LibraryGuard` / `NovelProgress` / `DownloadQueue`） | 与 `PtiloSettingsStoreAdapter` 及后端设置分散并行。 |
| `nsh/workbench/src/freyaSharedStore.ts` | 7 | `hydrated`、`workspaces`、`orderedWorkspaces`、`activeWorkspaceId`、`sessions`、`snapshot`、`kvCache` | 绑定 `~/.freya/` 设置真源（NSH-32），**不应强塞进 `VenireViewModel`**，但 `activeAccountId`/账号同步状态应与 `AccountSync` 对齐单源。 |
| `nsh/workbench/pages/PtiloFollowingPage.tsx` | 18 | 关注动态筛选（`hideBookmarked`、`hideAi`、`groupByArtist`）与拉取态 | 部分筛选偏好属业务域/设置，弹层开关（`filterSheetOpen`、`quickBarSheetOpen`）留前端。 |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | 22 | `r18Enabled`、`batchCounter`、加载态及推荐流交互 | 业务刷新/批次控制可配合后端，popover/drawer/chip 展开留前端。 |
| `nsh/packages/reader-kit/src/reader/ptilo_novel_workspace_view.tsx` / `ptilo_novel_reader_view.tsx` | — | `localBookmarked`（`LibraryGuard`）、`chapterIndex`（`NovelProgress`） | 书签与章节进度应在提交/翻章时分发至 Crux，避免切页丢失。 |

### B. 明确保留在 NSH 前端（不进 Rust / Crux，遵守 NSH-44 AC #3）

- **外壳与布局瞬态**：`nsh/workbench/App.tsx`（9 个 `signal`：`viewportWidth`、`switcherOpen`、`topBarOverflowOpen`、`topCustomizerOpen`、`detailSidebarExpanded` 等）、`DesktopDetailSidebarHost.tsx`（7：`orderEditorOpen` 等）。
- **详情与阅读器视觉瞬态**：`nsh/workbench/src/ptilo/imageDetail.ts`（9：`page`、`reader`、图片懒加载窗口队列 `queue`、`actionError`）、`RossiReaderView.tsx`（11：`chromeVisible`、当前页缩放/手势瞬态）。
- **弹层/表单未提交输入/演示预览**：各类 `*Dialog`、`*Sheet`、`*Popover`、`*LiveStage`（如 `ptilo_extra_dialogs.tsx` 11、`ptilo_detail_live_settings_sheet.tsx` 12、`ptilo_settings_extra_dialog_parts.tsx` 11、`ptilo_settings_browse_stage.tsx` 9、`PtiloQuickReviewShellPage.tsx` 10）。

## 下一批推荐切片（按最小风险增量推进）

1. **切片 1（先闭环验证基线，不改架构）**：在宿主无 `.describe.lock` 竞争时跑通 `StateNshmPoc.test.tsx`（目标 3/3 退出码 `0`），并复核 `core/venire_state_core` 既有未提交的 `library_guard.rs` `+33L` 与 `quick_review_zero_rpc_contract_tests.rs` 是否绿灯。
2. **切片 2（薄 TS 订阅适配器 + 真实 `HostEffectHandler` 规划）**：新建 `nsh/workbench/src/venireStateClient.ts`（薄封装 `StateFacade.dispatch` / `subscribe(lastRevision)` / `getViewModel` → 单一 NSH reactive `signal<Revisioned<VenireViewModel>>`），明确 `lastRevision` 增量拉取与错误透传；同时在 `venire-state-nshm` 侧设计可插拔 `HostEffectHandler` 接口，把 `Persist*` / `TriggerSync` 从 `HostAck::Ok` 空确认逐步替换为真实 Rust 后端调用。
3. **切片 3（`appBackendController.ts` 接入 `AccountSync` + `LibraryGuard` + `ArtistWorkspace`）**：将 `bookmarkedIds`、`keptIds`、`followedArtists`、`activeAccountId` 从本地 `signal` + 手动 `toggleIn` 回滚切换为「派发 `VenireEvent` → 按 `revision` 读 `VenireViewModel` 投影」，保持旧版 Flutter 接口零回归与瀑布流不进 `ViewModel`。
4. **切片 4（`ptiloDownloadQueue.ts` + 小说阅读进度接入）**：让 `PtiloMePage` / `PtiloDownloadsViewAdapter` 与 `ptilo_novel_reader_view` 分别接入 Crux `DownloadQueue` 与 `NovelProgress` 域的 `dispatch`/`subscribe`。
5. **切片 5（`PtiloLibraryPage.tsx` 瘦身）**：审计其 `28` 处 `signal`，只将库保护/批量操作状态迁入 `LibraryGuard`/`DownloadQueue`，保留选择态、弹层与滚动在 TS 侧。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r85_hel-nsh44-crux-audit.md`（仅新增本只读核查 handoff，无任何源码改动）

## 需要对方处理的事项

- [ ] 在宿主终端复跑 `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）与 `nsh test --offline StateNshmPoc.test.tsx`，补齐退出码 `0` 实证。
- [ ] 协调器确认 `core/venire_state_core/src/domain/library_guard.rs` 当前未提交 `+33L` 的归属，并按切片 2→3→4→5 分派实施回合。
