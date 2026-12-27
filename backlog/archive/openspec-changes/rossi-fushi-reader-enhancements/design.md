# Design

## Context

Fushi 漫画阅读器采用 WebView + JS 手势机 + CPU Rust 重采样/JPEG 编解码；Rossi 漫画阅读器采用 Flutter 原生控件 + `ReaderSeamlessCubit` 半无缝槽位 + Metal / DXGI / wgpu 零拷贝 GPU 渲染。移植原则是**只吸收与 WebView 无关的纯领域模型、交互状态机与画质实测结论，并在 GPU 呈现层做降维重写**。

完整评估与对照矩阵见 `vendor/rossi/docs/fushi-reader-evaluation.md`。

## Decisions

### 1. 双页宽页独占分段配对与锚点偏移（`feature.rossi_reader.wide_page_segmented_spread`）

- 在 `vendor/rossi/lib/page/comic_read/widgets/modes/read_mode_utils.dart` 中，保持现有 `buildReadModeDoublePageSlots`、`buildReadModeSlotEntryIndexes`、`remapReadModeSlotIndexForPairingChange` 默认参数向后兼容。
- 新增 `soloWidePages`（默认 `false`）与 `anchorEntryIndex`（默认 `null`）：
  - 当 `soloWidePages == true` 且 `splitLandscapePages == false` 时，满足 `isLandscape(entryIndex) == true` 的图片条目独占一个双页槽位（`ReadModeDoublePageSlot.images(left: item)`），并将连续普通图片切分为多个独立配对段（runs）。
  - 若某普通页段包含 `anchorEntryIndex`（以原始条目下标计），则该段首是否留白由 `(anchorOffsetInRun.isOdd != insertLeadingBlank)` 决定，使「错开一页」开关始终作用在读者当前所在段，而非仅作用在卷首段。
  - 若某普通页段不含锚点：紧邻首张或过渡卡片的段遵循 `insertLeadingBlank`；紧邻独占宽页之后的新段默认直接两两配对（宽页已重新对齐左右页序）。
  - 提供纯函数 `resolveReadModeSpreadAnchorEntryIndex`，用于在双页中切换「错开一页」时从当前槽位首图计算锚点。
  - `splitLandscapePages == true` 时仍按既有的横长页拆分逻辑优先，不触发宽页独占。

### 2. 会话级非连续跳转历史与同话滑块刻度（`feature.rossi_reader.session_jump_history`）

- 新增纯领域文件 `vendor/rossi/lib/page/comic_read/model/reader_jump_history.dart`，不依赖 Flutter Widget 树，便于 100% 单元测试。
- 核心类型：
  - `ReaderJumpSource`：枚举非连续跳转来源（`chapterCatalog`、`chapterButton`、`progressSlider`、`jumpPageDialog`、`pageGrid`、`backToStart`、`externalCommand`）。
  - `ReaderJumpPoint`：不可变值对象，记录 `chapterOrder`、`chapterId`、`chapterTitle`、`pageIndex`（0-based）、`pageCount` 与连续滚动模式下的 `scrollFraction`（默认 `0.0`），并支持按 `isSameLocation` 去重。
  - `ReaderJumpHistory`：维护有界 `backStack`（默认上限 32）与 `forwardStack`。`recordDeparture(point, source: ...)` 在非连续跳转前入栈（若与栈顶同位置则去重），并清空 `forwardStack`；`goBackSteps` / `goForwardSteps` 支持单步及面板多步跳转。
  - `computeJumpHistorySliderMarks`：仅筛选与当前 `chapterOrder` 相同的返回/前进落点，归一化到 `[0.0, 1.0]` 并按 `rtl` 方向镜像，供底栏滑块直接绘制刻度（视觉样式后续遵循 `venire.DESIGN` 中阅读器 Chrome 契约，不在此写死 token 数值）。

### 3. 导航统一错误边界与同错去重（`feature.rossi_reader.navigation_notice_dedup`）

- 新增 `vendor/rossi/lib/page/comic_read/controller/reader_navigation_notice_guard.dart`：
  - `ReaderNavigationNoticeOnce`：按 `(scope, message)` 去重，同一章节/作用域的相同错误文本仅首次返回 `true`，在 `forget(scope)`（成功加载后）重置。
  - `guardReaderChapterNavigation`：收敛异步换章/自动装载导航中的 `Exception`（编程 `Error` 仍上抛），统一执行 `onFailure` 清理、日志回调与去重后的用户提示。

### 4. GPU 画质缩放、超分门控与零截图仿真卷页演进（`feature.rossi_reader.gpu_quality_and_curl_roadmap`）

- **GPU 采样与色彩**：后续在 `vendor/rossi/rust/gpu_present/` 中核查 `R8Unorm` 灰度路径的 ICC TRC 处理，并提供面积平均/文字感知 Gamma 混合选项，避免在 CPU 侧重复 JPEG 编解码。
- **超分策略**：在 Rossi 超分调度层引入跳算门控（`displayWidth < sourceWidth * 1.1` 跳过）与 `swin_unet` 384 块 / 64 上下文参数规范。
- **零截图仿真卷页**：复用 Fushi `page_curl.dart` 中的书脊圆柱约束数学模型，但纹理输入直接绑定 Rossi 现成的当前页/邻页 GPU 纹理，跳过 WebView 截图与解码步骤。

## Out of Scope

- 本设计不包含 OCR 识别管线改动、词典/Anki 集成与任何跨模块（Ptilo/Venire 宿主）契约修改。
- UI 外观与 Chrome 布局调整如涉及视觉变更，将按 `venire.DESIGN` 的 `READ → FOLLOW → UPDATE → VERIFY` 流程另行验收。
