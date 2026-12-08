# ADR-0015：阅读器组件原地复用、`ReaderSessionDelegate` 历史/收藏隔离与泳道容器宽度响应式

- **状态**：已采纳
- **日期**：2026-12-05
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0011](./0011-ptilo-pure-kotlin-cmp-compatibility.md)

## 背景与动机

1. **禁止重写 10,000 行 CMP 阅读器，且不是简单「跳转移交」**：Ptilo CMP 的图片/漫画/小说阅读器代码量超 10,000 行且深度耦合 Compose 手势与 `upstream/kototoro`。Venire 内 Rossi 已有原生 Flutter + Rust（超分 / OCR / `operation_binding_core` 操作绑定）图片阅读器，Fushi 负责小说阅读器——Ptilo 应当**直接使用阅读器组件**而非重复造轮子，同时保留 Rossi 的阅读设置与操作绑定系统。
2. **历史与收藏存在跨库污染风险**：此前 Rossi `ReaderHistoryService` 在打开来自 Ptilo 的 `ExternalReaderMediaEntry` 时，会无条件把 Pixiv 单图/多图写入 Rossi 自己的 `database.histories`，既冲爆漫画历史书架，又未将页码断点与收藏/Keep 操作回传给 Ptilo 内容源。
3. **泳道内嵌 Ptilo 需要容器宽度驱动响应式**：在 Venire 桌面工作台设想中，Ptilo 整个 Flutter UI 可以作为 Rossi 泳道的一个面板内嵌运行，根据面板自身宽度在手机（`< 600dp`）、平板（`600–1023dp`）、桌面（`>= 1024dp`）三套完整 UI 之间无缝切换；此时点开图片应直接投进旁边的**中央阅读器泳道**，而独立全屏/手机模式下则原地直嵌阅读器组件。

## 决策内容

### 1. 数据与能力所有权（Single Source of Truth）

- **阅读体验、阅读设置与操作绑定**（翻页、双页、缩放、超分、补帧、OCR、`operation_binding_core` 键位/点击区/音量键）：100% 归 **Rossi**（图片/漫画）与 **Fushi**（小说）引擎，Ptilo 不维护平行设置，直接复用引擎设置与操作绑定组件。
- **收藏、关注、Keep 留存、稍后再看、屏蔽**：归内容源自身（Ptilo 后端路由见 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)），阅读器打开外部来源时不写入 Rossi 本地漫画收藏表，而是通过 `ReaderSessionDelegate` 回调内容源执行。
- **阅读历史与页码断点**：通过 `ReaderSessionDelegate.persistInHostHistory`（默认 `false`）实现来源分账——外部 Ptilo 作品默认**不写入 Rossi `database.histories` 与 `ComicReadChapterRepository`**，而是在翻页与关闭时通过 `onProgressChanged(pageIndex, totalPages)` 回调回 Ptilo 写入其自身的 `historyRepository` 与快速回顾已读状态。

### 2. 核心纯 Dart 契约：`ReaderSessionDelegate`

在 `venire_contracts`（零 Flutter 依赖）中定义 `ReaderSessionDelegate`，并作为可选字段挂载在 `OpenMediaRequest` 与 `OpenNovelRequest` 上：

- `persistInHostHistory`（`bool`，默认 `false`）：是否允许宿主阅读器将本次阅读写入自身本地历史库。
- `onProgressChanged(int pageIndex, int totalPages)`：页码推进或退出会话时回调内容源。
- `onToggleBookmark()` / `onToggleKeep()` / `onOpenAuthor()`：将阅读器顶栏/底栏的源动作直接委派回内容源（如 Ptilo 后端）。
- `initialBookmarked` / `initialKept`：会话打开时的初始状态快照。

### 3. 阅读器实现归属与交付责任（Rossi / Fushi 专责）

- **Rossi 专责图片与漫画阅读器**：`ComicReadPage`、图片/漫画渲染、分页与阅读模式、超分、OCR、操作绑定、阅读设置及其实现、修复、回归验收，均由 Rossi 专责工作流负责。Venire 不在 `module_ptilo`、`venire_shell_ui` 或其他自有包中重写一套等价阅读器。
- **Fushi 专责小说阅读器**：小说/EPUB 阅读器、排版分页、阅读设置、进度恢复及其实现、修复、回归验收，均由 Fushi 专责工作流负责。Venire 只提供宿主接入、会话契约和外围工作台能力。
- **Venire / Ptilo 的责任边界**：作品详情、预览与快速回顾仍归各自工作台；进入正式阅读后，Venire / Ptilo 仅负责 `VenireImageReaderHost` / `VenireNovelReaderHost` 的宿主接线、`OpenMediaRequest` / `OpenNovelRequest` 契约转换、`ReaderSessionDelegate` 来源分账、泳道路由与生命周期管理；不得复制 Rossi/Fushi 的阅读器界面、状态机、手势、分页或设置实现。
- **验收责任**：阅读器引擎本体的功能、性能和 UI 回归由对应 Rossi/Fushi 专责工作流验收；Venire 只验收宿主契约、路由、来源历史/收藏隔离、容器响应式及嵌入后生命周期。Venire 的对账报告应明确标注“宿主接入验收”，不得将未由 Rossi/Fushi 专责工作流交付的阅读器本体宣称为 Venire 已完成。

### 4. 阅读器双模式呈现（组件直嵌 vs 泳道协同）

- **泳道模式（Ptilo 嵌在 Rossi 泳道面板内）**：点击作品后通过 `WorkspaceNavigationBridge.openReaderInLane(target)` 直接在中央阅读器泳道打开，保持左侧 Ptilo 浏览面板不被遮挡。
- **独立模式（手机端 / 独立 Ptilo 窗口）**：通过 `venire_shell_ui` 的 `VenireImageReaderHost` / `VenireNovelReaderHost` 原地直接渲染 Rossi `ComicReadPage` / Fushi 小说阅读器组件，保持 4 层隔离（`module_ptilo` 不直接 import `module_rossi` 或 `module_fushi`）。

### Ptilo 图片阅读器配置隔离与手动同步

- Ptilo 全屏、泳道和「阅读器与操作」设置页使用同一份本机配置。配置与 Rossi 原生阅读器独立落盘，首次使用以当前 Rossi 配置为初值，之后互不跟随。
- 配置复用 Rossi 的 `ReadSettingState` 和 `OperationBindingSettingState`，包括阅读模式、画面偏好、快捷键、手势与轮盘。Ptilo 不实现第二套设置模型或绑定引擎。
- 「从 Rossi 导入」与「导出到 Rossi」是一次性、单向覆盖，先确认，再写入目标。不同步阅读历史、单本覆写、主题、账户或 OCR 服务配置等应用级数据。

### 5. 容器宽度驱动响应式（`VenireViewportScope`）

- 禁止在可入泳道的业务模块中用 `MediaQuery.sizeOf(context).width` 判定手机/平板/桌面布局；
- 统一在 `venire_shell_ui` 提供基于 `LayoutBuilder` 容器宽度的 `VenireViewportScope`（`compact < 600`、`medium 600..1023`、`expanded >= 1024`），使同一个 Ptilo UI 随泳道拖拽宽度实时切换手机/平板/桌面完整形态。

## 分阶段实施与验收

1. **阶段 1（契约与历史/收藏隔离）**：落地 `ReaderSessionDelegate`、扩展 `ExternalReaderMediaEntry`、在 `ReaderHistoryService` 隔离 `persistInHostHistory == false` 的写入并回调 `onProgressChanged`，在 `RossiModule` 与 `module_ptilo` 贯通传递。
2. **阶段 2（双模式路由与工具栏动作槽）**：在 `ComicReadPage` 顶栏/底栏消费 `ExternalReaderMediaEntry` 回调渲染源专属收藏/Keep/画师按钮，统一泳道 vs 原地组件路由。
3. **阶段 3（容器宽度响应式）**：落地 `VenireViewportScope` 并迁移 `module_ptilo` 全部屏幕宽度判断至容器宽度。
4. **阶段 4（阅读器设置收敛）**：Ptilo「阅读器与操作」设置分区只接入 Rossi/Fushi 专责工作流交付的公开阅读设置、操作绑定与小说排版组件，不在 Venire/Ptilo 重写实现。
