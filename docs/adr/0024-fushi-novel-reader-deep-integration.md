# ADR-0024: Fushi 小说阅读器深度接入、跨模块契约与气泡共生规范

- **状态**：已采纳（Accepted）
- **日期**：2026-12-07
- **关联 ADR**：[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0015](./0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)

---

## 1. 背景与问题

按照 ADR-0007 与 ADR-0015，Venire 采用 4 层隔离架构，由 `module_fushi` 向 `module_ptilo` 等内容源提供原地嵌入式小说阅读器组件（`VenireNovelReaderHost`），而非跳转离开原模块。但在早期最小可用接入阶段存在以下明显短板：

1. **内嵌插图断链**：Pixiv 小说正文包含 `[uploadedimage:...]` 与 `[pixivimage:...]` 标记，`FushiEmbeddedNovelReaderView` 早期直接调用裸 `Image.network(url)`，既缺少 `Referer: https://www.pixiv.net/`，也未接入 Ptilo Rust 引擎的直连 TLS 与磁盘缓存管线，导致插图加载失败或重复拉流。
2. **Pixiv 小说语法支持不完整**：缺少 `[[rb:汉字 > 注音]]` Ruby 注音、`[jump:页码]` 页内跳转按钮、`[[jumpuri:标题 > URL]]` 链接以及首页标签/简介折叠展示。
3. **会话委托与阅读断点未闭环**：`PtiloNovelWorkspaceView` 与 `handoffNovelToFushi` 仅传递了空的 `ReaderSessionDelegate(persistInHostHistory: false)`，未回传收藏 / Keep / 稍后再看 / 打开作者气泡 / 点击标签搜索，也未将阅读页码持久化至 Rust `reader_progress.save` 或在重开时恢复 `initialPage`。
4. **系列连续阅读与导出工具割裂**：缺乏上下章无缝切换、系列目录工作空间（`PtiloNovelSeriesWorkspaceHost`）、本地 TXT 导出（`novel.export_txt`）与批量合并工坊直连入口。
5. **UI 堆叠与冷启动抖动**：
   - 独立全屏交接时外层多套了一层空 `Scaffold(appBar: AppBar())`，造成双重顶栏；
   - 嵌入 Ptilo 气泡工作空间时，右上角气泡控制岛覆盖了 Fushi 顶栏右侧的工具按钮；
   - `VenireNovelReaderHost` 缺少 `prewarm(context)` 静默预热，且使用 `addPostFrameCallback` 引入 1 帧初始化延迟。

---

## 2. 架构决策

### 2.1 扩展跨模块小说阅读契约（`venire_contracts`）

在 `OpenNovelRequest` 中以完全向后兼容的方式新增下列只读字段与回调，保持 `module_ptilo` 与 `module_fushi` 零直接依赖：

- **网络与插图缓存**：`headers`、`embeddedImageUrls`、`imageFileResolver`（复用 `ExternalImageFileResolver`，优先返回 Rust 本地磁盘缓存路径，未命中时回退带 `headers` 的网络请求）。
- **元数据与系列连续阅读**：`description`、`prevChapterTitle`、`nextChapterTitle`、`onOpenPrevChapter`、`onOpenNextChapter`、`onOpenSeriesToc`。
- **内容工具委托**：`onExportTxt`（驱动 Rust `novel.export_txt`）、`onOpenMergeStudio`（打开批量合并工坊）。
- **宿主布局共生标记**：`reserveTopTrailingSpace`（默认 `false`；嵌入气泡悬浮窗时置为 `true`，指示 Fushi 顶栏为右上角悬浮控制岛预留右侧安全区）。

### 2.2 零帧延迟与冷启动预热（`venire_shell_ui`）

- 为 `VenireNovelReaderHost` 提供 `static void prewarm(BuildContext context)`，与 `VenireImageReaderHost.prewarm` 对称，在 `PtiloInteractiveWorkspace.initState()` 首帧后后台静默完成 `module_fushi` 初始化。
- `VenireNovelReaderHost` 内部初始化调度由 `addPostFrameCallback` 改为 `Future<void>.microtask`，消除未预热路径下的额外一帧空转。

### 2.3 Fushi 原地阅读器能力升级（`module_fushi`）

- **Pixiv 语法与缓存插图管线**（`fushi_novel_reader_view.dart` + `fushi_novel_reader_blocks.dart`）：
  - `[newpage]` 分页、`[chapter:...]` 目录、`[jump:N]` 交互跳页胶囊、`[[rb:原文 > 注音]]` 富文本注音、`[[jumpuri:标题 > URL]]` 链接；
  - 内嵌插图优先经 `imageFileResolver` 读取本地文件（`Image.file`），缺失时自动回退带 `headers` 的 `Image.network`。
- **沉浸无双重顶栏**：
  - 独立全屏路由（`!reserveTopTrailingSpace && ModalRoute.of(context)?.canPop == true`）由 Fushi 顶栏直接提供返回按钮，调用方不再外包多余 `AppBar`；
  - 气泡模式（`reserveTopTrailingSpace == true`）自动预留右侧 `156dp` 间距，与 Ptilo 气泡控制岛零重叠。
- **连续阅读与面板体系**（`fushi_novel_reader_preferences.dart` + `fushi_novel_reader_panels.dart`）：
  - 末页呈现「上一章 / 下一章」导航卡，桌面端支持 `ArrowLeft/Right` 与 `PageUp/Down` 在页边界自动切章；
  - 统一 `FushiNovelReaderPreferences`（字体、行距、段距、页边距、护眼纸张主题、TTS 语速、点击段落触发窗口翻译、静默恢复断点），与 Expressive 排版/目录/搜索/更多面板单源联动。

### 2.4 Ptilo 侧完整会话闭环与系列工作空间（`module_ptilo`）

- **统一会话委托**（`ptilo_reader_handoff.dart`）：新增 `buildPtiloNovelSessionDelegate` 与 `buildPtiloNovelImageResolver`，所有小说入口（气泡工作空间、详情页交接、搜索直达）统一绑定：
  - `onProgressChanged` → Rust `reader_progress.save`（按 `accountId` 隔离，键为 `novel:<id>`）；
  - `onToggleBookmark` / `onToggleKeep` / `onToggleWatchLater` / `onOpenAuthor` / `onOpenTag` → 直驱 `PtiloWorkspaceController`。
- **启动自动恢复与系列工作空间**（`ptilo_novel_workspace_view.dart` + `ptilo_novel_series_workspace_host.dart`）：
  - 打开小说气泡时自动查询 Rust `reader_progress.get` 恢复上次页码；
  - 点击系列标题、目录入口或搜索 `novel_series` 路由时，打开 `PtiloNovelSeriesWorkspaceHost`，集中展示章节列表、逐章进度、一键打开 Fushi 阅读、批量合并工坊与整套 TXT 导入/导出。

---

## 3. 后果与护栏

- **正向收益**：Ptilo 小说阅读体验与 Rossi 图片阅读器达到同等一等公民水准——插图走 Rust 直连缓存、阅读断点跨端可同步、气泡与全屏零顶栏冲突、模块间仍保持严格 4 层隔离（`module_ptilo` 零 import `module_fushi`）。
- **约束护栏**：
  - Fushi 阅读器必须维持 `persistInHostHistory: false` 默认隔离，外部源历史与阅读断点归内容源 Rust 数据库管理；
  - 任何新增小说语法解析或排版能力应下沉到 `module_fushi` 与 `OpenNovelRequest` 契约，禁止在 `module_ptilo` 复制第二套重型小说阅读器 UI。
