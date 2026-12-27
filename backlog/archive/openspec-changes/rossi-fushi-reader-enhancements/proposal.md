# Proposal

## Why

对 `/Users/glow/Base/Code/Freya/fushi-wt/venire-player-interactions`（Fushi 漫画阅读器）进行除 OCR 外的全面评估后（详见 `vendor/rossi/docs/fushi-reader-evaluation.md`），确认 Rossi 漫画阅读器在底层 Metal/wgpu GPU 呈现、半无缝拼接与键盘长按防抖上已具优势，但在双页宽页分段偏移、会话级非连续跳转历史、导航同错去重，以及结合 GPU 管线的画质缩放/仿真卷页演进上仍有明确高价值缺口。将这些与 WebView 解耦的纯逻辑与优化思路系统移植到 Rossi，可显著提升长篇漫画阅读体验并避免重复踩坑。

## What Changes

- **P0 — 双页宽页独占分段配对与锚点偏移**：升级 `read_mode_utils.dart` 的双页分槽与切配对重映射算法，支持在不拆分横长页时让宽页独占整槽并按宽页自动分段，支持按 `anchorEntryIndex` 将「错开一页」偏移精确作用在当前段。
- **P0 — 会话级非连续跳转历史与同话滑块刻度**：新增 `model/reader_jump_history.dart`，在目录选章、滑块跳转、跳页、页网格等非连续跳转前记录出发点，提供多步返回/前进、连续同点去重、容量上限及同话内 LTR/RTL 滑块落点刻度计算。
- **P0 — 导航同错去重守卫**：新增 `controller/reader_navigation_notice_guard.dart`，收敛 fire-and-forget 换章/自动装载导航的运行期异常，保证同一作用域的同一种错误只提示一次，成功恢复后重置。
- **P1/P2 — GPU 画质增强与零截图仿真卷页规划**：在 `design.md` 与 `tasks.md` 中明确 `gpu_present` 灰度 ICC TRC 核查、面积平均/文字感知 Gamma 采样、超分跳算门控与 `swin_unet` 384/64 分块约束、以及复用现成 GPU 纹理的零截图仿真卷页与分镜弹簧镜头演进路径。

## Capabilities

### New Capabilities

- `rossi-reader-enhancements`：覆盖 Rossi 漫画阅读器从 Fushi 吸收并适配 GPU 架构的排版、导航、交互与画质增强能力。

### Modified Capabilities

无。

## Impact

- 变更分类：`FEATURE`、`BEHAVIOR`、`ARCHITECTURE`。
- 稳定 ID：`feature.rossi_reader.wide_page_segmented_spread`、`feature.rossi_reader.session_jump_history`、`feature.rossi_reader.navigation_notice_dedup`、`feature.rossi_reader.gpu_quality_and_curl_roadmap`。
- 影响 `vendor/rossi/lib/page/comic_read/`（`widgets/modes/read_mode_utils.dart`、`model/reader_jump_history.dart`、`controller/reader_navigation_notice_guard.dart` 及其单测）、`vendor/rossi/docs/fushi-reader-evaluation.md`，后续阶段触及 `vendor/rossi/rust/gpu_present/`。
- 严格遵守 `vendor/rossi` 的 `venire` 分支隔离，不修改其他工作区未提交文件，不引入 Fushi 的 WebView/JS 代码。

## Out of Scope

- 不移植 Fushi 的 OCR 引擎、词典 FFI、Anki/SRS 制卡、台词文字条、漫画朗读或学习统计。
- 不移植 Fushi 的 Shadow DOM 连续无缝章节方案（Rossi 已有 `ReaderSeamlessCubit`）或 `MangaHeldTurnGate`（Rossi 已有更精细的 `ReaderKeyboardController`）。
- 不移植 `fushi_sched` 分布式测试调度器。
- 本变更只维护 `rossi-reader-enhancements` capability，不批量生成其他 capability、迁移账本或 ADR。
