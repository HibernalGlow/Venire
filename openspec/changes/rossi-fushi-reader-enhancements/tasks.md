# Tasks

## 1. 调研落盘与 OpenSpec 建立

- [x] 1.1 将 Fushi 漫画阅读器（除 OCR 外）的源码评估、与 Rossi 现状核实对照矩阵及 GPU 结合优化方案落盘至 `vendor/rossi/docs/fushi-reader-evaluation.md`。验证文件可读且无脱节结论。
- [x] 1.2 建立 `openspec/changes/rossi-fushi-reader-enhancements/`（proposal / design / spec / tasks）并在 `openspec/ids.yaml` 登记 4 条稳定 ID。验证 `openspec validate rossi-fushi-reader-enhancements --strict`。

## 2. P0 — 双页宽页独占分段配对与锚点偏移

- [x] 2.1 升级 `vendor/rossi/lib/page/comic_read/widgets/modes/read_mode_utils.dart`：新增 `soloWidePages`、`anchorEntryIndex` 与 `resolveReadModeSpreadAnchorEntryIndex`，保持默认参数 100% 向后兼容。验证 `dart analyze lib/page/comic_read/widgets/modes/read_mode_utils.dart`（0 issues）。
- [ ] 2.2 扩充 `vendor/rossi/test/comic_read/read_mode_pairing_remap_test.dart`，覆盖宽页独占、分段配对、宽页后锚点段切换偏移、切配对保位以及与横长页拆分互斥边界。`dart analyze` 通过（0 issues）；Unknown/Needs Verification：沙盒无 `/Volumes/BOX/rossi-target` 卷访问权限导致 native-assets hook 无法复用 Rust 缓存，需在宿主机终端执行 `flutter test test/comic_read/read_mode_pairing_remap_test.dart`，以及后续在 `ReaderSeamlessCubit` 实际 UI 开关与真机双页画布上的联动表现。

## 3. P0 — 会话级非连续跳转历史与同话滑块刻度

- [x] 3.1 新增 `vendor/rossi/lib/page/comic_read/model/reader_jump_history.dart`，实现 `ReaderJumpSource`、`ReaderJumpPoint`、`ReaderJumpHistory` 与 `computeJumpHistorySliderMarks`（支持 LTR/RTL 镜像与跨话过滤）。验证 `dart analyze lib/page/comic_read/model/reader_jump_history.dart`（0 issues）。
- [ ] 3.2 新增 `vendor/rossi/test/comic_read/reader_jump_history_test.dart`，覆盖入栈、同位置去重、多步返回/前进、新跳转清前进栈、容量截断与同话/跨话滑块刻度。`dart analyze` 通过（0 issues）；Unknown/Needs Verification：需在宿主机终端执行 `flutter test test/comic_read/reader_jump_history_test.dart`，以及顶栏返回/前进胶囊与底栏滑块刻度绘制的视觉验收。

## 4. P0 — 导航统一错误边界与同错去重守卫

- [x] 4.1 新增 `vendor/rossi/lib/page/comic_read/controller/reader_navigation_notice_guard.dart`，实现 `ReaderNavigationNoticeOnce` 与 `guardReaderChapterNavigation`。验证 `dart analyze lib/page/comic_read/controller/reader_navigation_notice_guard.dart`（0 issues）。
- [ ] 4.2 新增 `vendor/rossi/test/comic_read/reader_navigation_notice_guard_test.dart`，覆盖同错去重、不同错放行、成功重置、编程 `Error` 上抛与 `onFailure` 清理。`dart analyze` 通过（0 issues）；Unknown/Needs Verification：需在宿主机终端执行 `flutter test test/comic_read/reader_navigation_notice_guard_test.dart`。

## 5. P1/P2 — 后续接入与 GPU 管线演进（下一阶段）

- [ ] 5.1 将 `soloWidePages`/`anchorEntryIndex`、`ReaderJumpHistory` 与 `ReaderNavigationNoticeOnce` 接入 `ReaderSeamlessCubit`、`ComicReadPage` 顶栏/底栏与导航入口。Unknown/Needs Verification：macOS / Android 真机双页与滑块刻度实测。
- [ ] 5.2 在 `vendor/rossi/rust/gpu_present/` 中核查 `R8Unorm` 灰度 ICC TRC 映射，并设计面积平均/文字感知 Gamma 采样档位与超分 `1.1x` 跳算门控、`swin_unet` 384/64 分块约束。Unknown/Needs Verification：Apple M4 Metal 与 Windows wgpu 实测帧耗与画质对账。
- [ ] 5.3 基于 Rossi 现有 GPU 纹理实现零截图圆柱仿真卷页原型与稀疏 JSON 每书偏好覆写。Unknown/Needs Verification：120Hz 高刷屏跟手帧率与内存峰值实测。

## Out of Scope

- 不实现 Fushi 的 OCR、词典、Anki/SRS、漫画朗读与 Shadow DOM 连续章节。
- 本轮不执行 `git commit` / `git push`，也不修改工作区中与阅读器无关的既有未提交改动。
