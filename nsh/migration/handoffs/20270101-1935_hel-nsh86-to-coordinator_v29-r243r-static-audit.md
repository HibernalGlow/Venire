# [V29-R243R-HEL-VERIFY-NSH86] NSH-86 只读静态盘点与可派发任务清单

- **Date**: 2027-01-01
- **From**: `hel-nsh86`
- **To**: `coordinator`
- **Task**: `[V29-R243R-HEL-VERIFY-NSH86]` / `NSH-86`（`Ptilo NSH 点图进入新 Reader：全入口接入、在线图源链路与返回上下文恢复`）
- **Ordinal / Dependencies / Status**: `ordinal: 86000` / `dependencies: [NSH-84, NSH-85]` / `status: In Progress`（`PARTIAL`，缺构建、单测、双端实机截图与 MAE/Match，**不得标为 VERIFIED**）
- **Mode**: **纯只读静态盘点** — 零源码修改、零共享热点文件改动、零 Cargo/nsh 构建、零截图采样。
- **Disk Check**: `df -h / /Users/glow/Base/Code/Freya/Venire` → `/dev/disk3s5 460Gi 427Gi 5.8Gi 99%`（`exit_code: 0`）。遵守告警，严禁构建与截图采样。
- **App.tsx 行数核查**: `nsh/workbench/App.tsx` 当前 **`711` 行**（已超出 `AGENTS.md` `<= 600` 行红线；此前 V29-R238J 时为 `555` 行）。

---

## 1. 关键实测发现（对旧交接的纠偏）

1. **`reader_entry/index.ts` 入口盘点清单已过时**：
   - `nsh/workbench/src/ptilo/reader_entry/index.ts` 仍将 `following`、`library`、`downloads_center`、`quick_review` 标为 `adapter_ready`，但实码已接入：
     - `following`：`AppWorkspacePages.tsx:346` → `PtiloFollowingPage.tsx:506` → `ptilo_following_page_feed.tsx:156,358` → `ptilo_following_page_cards.tsx:335`。
     - `library`：`AppWorkspacePages.tsx:382` → `ptilo_library_page_views.tsx:831`。
     - `quick_review`：`AppWorkspacePages.tsx:484` → `PtiloQuickReviewShellPage.tsx:827,894` → `ptilo_quick_review_shell_parts.tsx:212`。
     - `downloads_center`：`AppWorkspacePages.tsx:449` 挂载 `DownloadWorkspace`；`DownloadWorkspace.tsx:210` 已调用 `breezeComicReaderLaunch`，`:263` 已调用 `downloadReaderLaunch`。
   - **真正仍未接入 `onOpenReader` 的页面仅剩 `search`**：`PtiloSearchBoardView.tsx:93,556,802,862,988` 当前仅接收 `onOpenDetail` / `onPreview`，无 `onOpenReader` prop，且 `AppWorkspacePages.tsx:312-320` 未向其传递 `openImage`。
2. **`thumbnailUrl` 占位策略与 2026-12-30 原像素指令冲突（须总控拍板）**：
   - `nsh/migration/handoffs/nsh-86-reader-api.md`（2026-12-30）记录：“用户最新指示覆盖此前 thumbnailUrl 占位方案。86 的 `artworkReaderLaunch` 只传原图 src，不给阅读视口传中图”。
   - **但当前实码已回退为渐进式缩略图占位**：`nsh/workbench/src/ptilo/readerLaunch.ts:175-182` 向 `pages[i]` 写入 `thumbnailUrl`；`nsh/workbench/ext/venire-reader/src/session.rs:367-370` 在原图返回前先 `emit(frame, true)` 下发缩略图帧。
   - **风险**：若用户仍坚持“首帧不传中图/原像素直显”，需同步修正 `readerLaunch.ts` 与 `session.rs`；若已恢复渐进占位（对齐 Rosier `stale` 机制与原版 `buildPtiloMediaRequest` 的 `pageThumbnailPaths`），需更新 `nsh-86-reader-api.md` 与任务卡记录。
3. **OpenSpec `ptilo-reader-auto-save`（`doc-10`）存在实现缺口**：
   - 已实现“优先读取已下载媒体”：`core/venire_state_core/src/reader_source.rs:19-67` 通过 `download.find_shared_asset`（Pixiv）与 `booru_download.list`（外站）优先匹配已完成文件。
   - **未实现“Reader 成功接管后按站点开关自动保存（边看边存）”**：对 `core/venire_state_core/src`、`nsh/workbench/src`、`nsh/workbench/ext/venire-reader/src` 全文检索 `auto_save|autoSave|auto-save` 为 **0 命中**。`DownloadWorkspace.tsx:280` 仅暴露 `downloads.applyOnSaveWhileReading` 设置项，无接管自动入队链路。

---

## 2. 12 处入口现状逐项对照（以实时源码为准）

| Surface | 实时状态 | NSH 源码依据 | Flutter 原版参考 | 关键缺口 / 备注 |
| --- | --- | --- | --- | --- |
| `detail` | `wired` | `src/DesktopDetailSidebarHost.tsx:157,202` | `features/detail/ptilo_image_detail_page.dart` | 已接 `artworkReaderLaunch` + `breezeComicReaderLaunch`；未实机验返回滚动位置。 |
| `recommend` | `wired` | `src/AppWorkspacePages.tsx:493` → `pages/PtiloRecommendPage.tsx:529` | `features/recommend/ptilo_recommend_page.dart` | 已传 `onOpenReader={openImage}` 及页码索引。 |
| `discover` | `wired` | `src/AppWorkspacePages.tsx:323` → `pages/PtiloDiscoverPage.tsx:247,273,381,406,417` | `features/discover/ptilo_discover_page.dart` | 部分 bento 卡片仍仅 `onLongPress` 触发 `onOpenReader`，单击优先 `onOpenDetail`。 |
| `following` | `wired`（清单过期） | `src/AppWorkspacePages.tsx:346` → `pages/PtiloFollowingPage.tsx:506` | `features/following/ptilo_following_page.dart` | 已实际接线；`reader_entry/index.ts` 仍误标 `adapter_ready`。 |
| `search` | **未接线** | `PtiloSearchBoardView.tsx:93,556,802,862,988` | `features/search/ptilo_search_page.dart` | **真实缺口**：缺少 `onOpenReader` prop 及 `AppWorkspacePages.tsx` 透传。 |
| `library` | `wired`（清单过期） | `src/AppWorkspacePages.tsx:382` → `pages/ptilo_library_page_views.tsx:831` | `features/library/ptilo_library_bookmarks.dart` | 已实际接线；`reader_entry/index.ts` 仍误标 `adapter_ready`。 |
| `me_downloads` | `wired` | `pages/ptilo_me_page_sections_parts.tsx:23,85,115` | `features/me/ptilo_me_downloads_widget.dart` | 已走 `downloadReaderLaunch` → `PtiloReaderHost`。 |
| `downloads_center` | `wired`（清单过期） | `src/DownloadWorkspace.tsx:210,263` | `features/downloads/ptilo_downloads_page.dart` | 已走 `breezeComicReaderLaunch` / `downloadReaderLaunch`；清单仍误标 `adapter_ready`。 |
| `quick_review` | `wired`（清单过期） | `src/AppWorkspacePages.tsx:484` → `pages/PtiloQuickReviewShellPage.tsx:827,894` | `features/quick_review/ptilo_quick_review_page.dart` | 已实际接线；清单仍误标 `adapter_ready`。 |
| `series_overlay` | `wired` | `src/ReaderSeriesOverlay.tsx`（见 `nsh-86-reader-api.md`） | `features/detail/ptilo_manga_series_workspace_host.dart` | 待补充初始页索引传递与跨章实机验证。 |
| `skwir_browser` | `wired` | `src/WulfperlSkwirReaderPane.tsx:5,42` + `src/skwirReaderBridge.ts` | `features/reader/ptilo_manga_reader_view.dart` | 已传 `local` 路径与 `initialPageName`，保留目录/标签返回上下文。 |
| `breeze_comic` | `wired` | `src/DesktopDetailSidebarHost.tsx:202` + `src/DownloadWorkspace.tsx:210` | `features/reader/ptilo_reader_handoff.dart` | 已接章节队列与 `venire-breeze://` 解析。 |

另：`AppWorkspacePages.tsx:250` 已额外接入 Telegram `open_in_reader` → `openImage`。

---

## 3. Rust Core / `nshm` 下沉边界审计

### 已下沉至纯 Rust（符合架构铁律）
- **进度与书签 Crux 切片**：`core/venire_state_core/src/reader_source.rs:202-317` + `core/venire_state_core/src/app/reader_progress.rs`（`ReaderProgressEvent::{Open, Page, ToggleBookmark}`，`validate` → `reduce` → `project`）。
- **图源解析与本地下载优先**：`core/venire_state_core/src/reader_source.rs:19-199`（`downloaded_original`、`resolve_page_image`、`is_valid_breeze_picture_url`、`step_breeze_chapter`），安全过滤仅允许 `referer/origin/user-agent/accept` 请求头。
- **在线会话与解码工作线程**：`nsh/workbench/ext/venire-reader/src/online.rs`（`Files` 24 槽 LRU + 单飞行预取队列）与 `session.rs`（`Book::open` / `render` / `warm`）。
- **薄 Bridge**：`nsh/workbench/ext/venire-state-nshm/src/lib.rs` 仅透传 `dispatch` / `get_domain` / `subscribe_delta`。

### 仍滞留 TSX 的平行状态 / 业务逻辑（需下沉）
1. **`nsh/workbench/src/PtiloReaderHost.tsx`（697 行）**：
   - 平行信号状态：`progress`、`errorMessage`、`loading`、`currentPage`、`checked`（media probe）、`bookmarkRevision`、`detail` 侧栏状态、`hasPerWorkOverride`、`chapterDownloaded`、`downloadingChapter`。
   - 副作用与持久化：直接调用 `Storage.setItem` 存全局/单作品偏好（键未按登录账号隔离，违反 `doc-12` 多账号隔离预期）。
   - 重复的媒体探测与翻页逻辑（`stepMediaPage` / `resolveReaderMediaAt`）。
2. **`nsh/workbench/src/ptilo/reader_entry/index.ts`（454 行）**：
   - 入口归一化、页索引钳制、标签去重、在线详情 fallback 编排均在 TS 实现；建议把纯校验/归一化迁入 `core/venire_state_core::reader_source`，TS 仅作类型封装。
3. **`nsh/workbench/src/ptilo/readerLaunch.ts`（324 行）**：
   - `artworkReaderLaunch` 内的 Pixiv `/img-original/` 校验、Ugoira 判定、`thumbnailUrl` 拼接与 `progressKey` 构造可收敛为 Rust 统一描述符校验。

---

## 4. OpenSpec / 原版基线截图对照与缺口

- **最新规范依据**：
  - `backlog/docs/specs/ptilo-reader-auto-save.md`（`doc-10`）：**边看边存自动入队缺失**；优先读已下载文件已实现。
  - `backlog/docs/specs/navigation.md`（`doc-7`）：顶层保活挂载已对齐（Overlay 不卸载上层列表）；桌面/移动端返回与滚动位置恢复待实机验证。
  - `backlog/docs/specs/shared-data.md`（`doc-12`）：`.freya` 单一真源；NSH 阅读进度 `rossi.reader.v1:<key>` 尚未按账号隔离。
- **原版基线截图现状（仅盘点目录，未运行采样）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 存在 `detail-center.png`、`detail-dockedLeft.png`、`detail-dockedRight.png`、`detail-floatingLeft.png`、`detail-floatingRight.png`、`settings-reader.png` 等基线；
  - `nsh/migration/screenshots/` 下已有 `nsh94_r242b`、`r242a_neon_nsh83_reader`、`r240g_hel_verify_page_cont` 等历史四联图（多为设置/阅读器栏位）；**缺少 NSH-86 全入口点图打开→原图呈现→关闭返回上下文恢复的双端实机截图与四联图**。

---

## 5. 可派发子任务清单（按优先级排序）

1. **`NSH-86-A`（P0 · 决策门）**：总控/用户拍板 `thumbnailUrl` 渐进占位 vs 原像素直显唯一口径，同步更新 `readerLaunch.ts:175-182`、`session.rs:367-370` 与 `nsh-86-reader-api.md`。
2. **`NSH-86-B`（P0 · 入口补齐）**：为 `PtiloSearchBoardView.tsx` 补齐 `onOpenReader` prop 并从 `AppWorkspacePages.tsx:312` 透传 `openImage`；同步修正 `reader_entry/index.ts` 中 4 处过期 `adapter_ready` 标记。
3. **`NSH-86-C`（P0 · OpenSpec 补齐）**：按 `doc-10`（`ptilo-reader-auto-save`）在 Rust Core 或 `PtiloReaderHost` 接管成功回调中接入按 `sourceId` 读取边看边存开关并自动入队持久化下载队列（排除 `webpage` 会话态，遵循原版 `_webpageReaderSessionDelegate`）。
4. **`NSH-86-D`（P1 · 架构收敛）**：将 `PtiloReaderHost.tsx` 的偏好覆盖、探测状态与 `reader_entry` 描述符校验下沉 `core/venire_state_core::reader_source` / `reader_progress`，并将 `rossi.reader.v1:` 进度键增加账号作用域；同时拆瘦 `App.tsx`（当前 `711` 行 → `<= 600` 行，另立总控任务处理）。
5. **`NSH-86-E`（P1 · 验证闭环，待磁盘释放后执行）**：
   - 重跑 `cargo test -j2 --offline --locked --manifest-path core/venire_state_core/Cargo.toml --test reader_source`
   - 重跑 `nsh test --target macos --offline`（含 `Nsh86ReaderStorage.test.ts`、`Nsh62ReaderDetailContract.test.ts`、`Nsh63SkwirReaderBridge.test.ts`、`readerEntryAdapter.test.ts`、`readerLaunch.test.ts`、`skwirReaderBridge.test.ts`）
   - 采集 macOS + Android 实机打开→首帧占位/原图→返回恢复截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图与实测 MAE/Match。

---

## 6. 本轮未验证项（磁盘 99% 保护限制）

- **未执行** `cargo` 构建/测试、`nsh test`、`nsh check`（避免 `no space left on device`）。
- **未执行** GUI 启动、macOS/Android 截图采样与 `compare_parity.py` 四联图（MAE / Match 未采集）。
- **状态结论**：维持 `In Progress` / `PARTIAL`，本文件仅为只读静态盘点与任务派发依据，不构成 `VERIFIED`。
