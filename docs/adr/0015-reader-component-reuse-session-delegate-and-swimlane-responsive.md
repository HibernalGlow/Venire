# ADR-0015：阅读器组件原地复用、`ReaderSessionDelegate` 历史/收藏隔离与泳道容器宽度响应式

- **状态**：已采纳
- **日期**：2026-12-05
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)

## 背景与动机

1. **禁止重写 10,000 行 CMP 阅读器，且不是简单「跳转移交」**：Ptilo CMP 的图片/漫画/小说阅读器代码量超 10,000 行且深度耦合 Compose 手势与 `upstream/kototoro`。Venire 内 Rossi 已有原生 Flutter + Rust（超分 / OCR / `operation_binding_core` 操作绑定）图片阅读器，Fushi 负责小说阅读器——Ptilo 应当**直接使用阅读器组件**而非重复造轮子，同时保留 Rossi 的阅读设置与操作绑定系统。
2. **历史与收藏存在跨库污染风险**：此前 Rossi `ReaderHistoryService` 在打开来自 Ptilo 的 `ExternalReaderMediaEntry` 时，会无条件把 Pixiv 单图/多图写入 Rossi 自己的 `database.histories`，既冲爆漫画历史书架，又未将页码断点与收藏/Keep 操作回传给 Ptilo 纯血 Kotlin 核心。
3. **泳道内嵌 Ptilo 需要容器宽度驱动响应式**：在 Venire 桌面工作台设想中，Ptilo 整个 Flutter UI 可以作为 Rossi 泳道的一个面板内嵌运行，根据面板自身宽度在手机（`< 600dp`）、平板（`600–1023dp`）、桌面（`>= 1024dp`）三套完整 UI 之间无缝切换；此时点开图片应直接投进旁边的**中央阅读器泳道**，而独立全屏/手机模式下则原地直嵌阅读器组件。

## 决策内容

### 1. 数据与能力所有权（Single Source of Truth）

- **阅读体验、阅读设置与操作绑定**（翻页、双页、缩放、超分、补帧、OCR、`operation_binding_core` 键位/点击区/音量键）：100% 归 **Rossi**（图片/漫画）与 **Fushi**（小说）引擎，Ptilo 不维护平行设置，直接复用引擎设置与操作绑定组件。
- **收藏、关注、Keep 留存、稍后再看、屏蔽**：100% 归内容源自身（Ptilo 纯血 Kotlin Core），阅读器打开外部来源时不写入 Rossi 本地漫画收藏表，而是通过 `ReaderSessionDelegate` 回调内容源执行。
- **阅读历史与页码断点**：通过 `ReaderSessionDelegate.persistInHostHistory`（默认 `false`）实现来源分账——外部 Ptilo 作品默认**不写入 Rossi `database.histories` 与 `ComicReadChapterRepository`**，而是在翻页与关闭时通过 `onProgressChanged(pageIndex, totalPages)` 回调回 Ptilo 写入其自身的 `historyRepository` 与快速回顾已读状态。

### 2. 核心纯 Dart 契约：`ReaderSessionDelegate`

在 `venire_contracts`（零 Flutter 依赖）中定义 `ReaderSessionDelegate`，并作为可选字段挂载在 `OpenMediaRequest` 与 `OpenNovelRequest` 上：

- `persistInHostHistory`（`bool`，默认 `false`）：是否允许宿主阅读器将本次阅读写入自身本地历史库。
- `onProgressChanged(int pageIndex, int totalPages)`：页码推进或退出会话时回调内容源。
- `onToggleBookmark()` / `onToggleKeep()` / `onOpenAuthor()`：将阅读器顶栏/底栏的源动作直接委派回内容源（如 Ptilo Kotlin Core）。
- `initialBookmarked` / `initialKept`：会话打开时的初始状态快照。

### 3. 阅读器双模式呈现（组件直嵌 vs 泳道协同）

- **泳道模式（Ptilo 嵌在 Rossi 泳道面板内）**：点击作品后通过 `WorkspaceNavigationBridge.openReaderInLane(target)` 直接在中央阅读器泳道打开，保持左侧 Ptilo 浏览面板不被遮挡。
- **独立模式（手机端 / 独立 Ptilo 窗口）**：通过 `venire_shell_ui` 的 `VenireImageReaderHost` / `VenireNovelReaderHost` 原地直接渲染 Rossi `ComicReadPage` / Fushi 小说阅读器组件，保持 4 层隔离（`module_ptilo` 不直接 import `module_rossi` 或 `module_fushi`）。

### 4. 容器宽度驱动响应式（`VenireViewportScope`）

- 禁止在可入泳道的业务模块中用 `MediaQuery.sizeOf(context).width` 判定手机/平板/桌面布局；
- 统一在 `venire_shell_ui` 提供基于 `LayoutBuilder` 容器宽度的 `VenireViewportScope`（`compact < 600`、`medium 600..1023`、`expanded >= 1024`），使同一个 Ptilo UI 随泳道拖拽宽度实时切换手机/平板/桌面完整形态。

## 分阶段实施与验收

1. **阶段 1（契约与历史/收藏隔离）**：落地 `ReaderSessionDelegate`、扩展 `ExternalReaderMediaEntry`、在 `ReaderHistoryService` 隔离 `persistInHostHistory == false` 的写入并回调 `onProgressChanged`，在 `RossiModule` 与 `module_ptilo` 贯通传递。
2. **阶段 2（双模式路由与工具栏动作槽）**：在 `ComicReadPage` 顶栏/底栏消费 `ExternalReaderMediaEntry` 回调渲染源专属收藏/Keep/画师按钮，统一泳道 vs 原地组件路由。
3. **阶段 3（容器宽度响应式）**：落地 `VenireViewportScope` 并迁移 `module_ptilo` 全部屏幕宽度判断至容器宽度。
4. **阶段 4（阅读器设置收敛）**：Ptilo「阅读器与操作」设置分区直接复用 Rossi 阅读设置/操作绑定与 Fushi 小说排版组件。
