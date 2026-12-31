---
id: NSH-113
title: 'Crux 阅读器会话域：单书偏好、跨书导航、自动裁边与 AI 增强/视频编排状态纳管'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - reader
  - p1
milestone: m-2
dependencies:
  - NSH-108
  - NSH-93
references:
  - vendor/rossi/lib/service/reader/reader_history_service.dart
  - vendor/rossi/lib/service/reader/chapter_read_mark_service.dart
  - vendor/rossi/lib/service/reader/shelf_book_navigation.dart
  - vendor/rossi/lib/service/reader/external_reader_media_resolver.dart
  - vendor/rossi/lib/cubit/comic_read_preference_cubit.dart
  - vendor/rossi/lib/util/comic/comic_quick_read.dart
  - vendor/rossi/lib/reader/auto_trim_settings.dart
  - vendor/rossi/lib/page/comic_read/method/reader_gesture_logic.dart
  - vendor/rossi/lib/service/ocr/translated_page_builder.dart
  - vendor/rossi/lib/page/setting/real_sr/model/super_resolution_condition.dart
  - vendor/rossi/lib/page/setting/real_sr/service/manga_colorizer.dart
  - backlog/tasks/nsh-98 - Rossi-漫画页-OCR-翻译.md
  - backlog/tasks/nsh-99 - Rossi-阅读器超分和上色.md
  - backlog/tasks/nsh-100 - Rossi-Reader-视频页.md
priority: medium
ordinal: 113000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 阅读器会话控制、单书偏好覆写、跨书连读导航、自动裁边与手势决策下沉到 Crux，并作为统一状态编排层收口 `NSH-98`（OCR 翻译）、`NSH-99`（超分/上色）与 `NSH-100`（视频页）的上层业务状态，使 NSH 阅读器成为纯粹的视口与控件绘制层。

### 待下沉的 Dart 模块清单
1. **阅读会话、历史与跨书导航**（`reader_history_service.dart`、`chapter_read_mark_service.dart`、`shelf_book_navigation.dart`、`local_book_navigation_controller.dart`、`external_reader_media_resolver.dart`、`comic_quick_read.dart`）：快速阅读入口决策、章节已读标记、书架上下文跨书连读、外部媒体解析。
2. **单书全量阅读偏好覆写**（`comic_read_preference_cubit.dart`）：补齐 `rossi.rs` 目前仅读取 `readMode`/`doublePageMode` 的缺口，覆盖裁边、增强、双页偏移、方向等全量单书覆写与全局继承回退。
3. **自动裁边与手势决策**（`auto_trim_settings.dart`、`margin_fit_cache.dart`、`page_trim_layout.dart`、`reader_gesture_logic.dart`）：与 `vendor/rossi/rust/reader_engine` 统一状态口径。
4. **AI 增强与视频编排状态纳管（联动 NSH-98 / NSH-99 / NSH-100）**
   - OCR 翻译状态机（对应 `service/ocr/`：`translated_page_builder`、`translated_page_cache`、`ocr_vlm_refine`、`mokuro_importer`、`chapter_pre_translate_controller`）：任务队列、切书取消、缓存命中、原图/译图显示模式切换纳入 Crux。
   - 超分/降噪/上色条件策略（对应 `real_sr/model/super_resolution_condition.dart`、`super_resolution_policy_service.dart`、`manga_colorizer.dart`、`real_sr_book_scope.dart`）：按尺寸/格式/书籍规则决定是否触发增强，并与 `NSH-99` 的 `reader_engine` 管线对接。
   - 视频页状态（对应 `video/service/video_progress_store.dart`、`video_subtitle.dart`、`video_poster_service.dart`）：与 `NSH-100` 共用 Crux 阅读会话。

### Crux 边界设计
- **Event**：扩展 `VenireEvent::ReaderProgress` / 新增 `RossiReaderSessionEvent`（切页、切章、跨书跳转、偏好覆写、切换翻译/超分/上色模式、手势动作解析）。
- **Model / ViewModel**：输出当前会话元数据、单书生效偏好、工具栏/状态徽章投影、OCR 译文气泡布局元数据（不含大图字节）。
- **Effect**：图像解码、OCR/ONNX 推理、历史落库走 `HostOperation`；GPU 视口纹理与渲染帧走 `OpaqueShellOperation`（`Parked` 通道）。
- **NSH 绘制层**：仅承载 GPUI 视口纹理与顶栏/底栏/气泡叠加层绘制，零业务决策。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 阅读会话、快速阅读决策（`resolve_quick_read`）、单书全量偏好覆写（`GlobalReadPreference::resolve_with`）与跨书连读导航已在 `core/venire_state_core/src/domain/rossi_reader_session.rs` 落地并通过 Rust 单测。
- [x] #2 `NSH-98`（OCR epoch 隔离状态）、`NSH-99`（超分 1.1x/48MP 条件策略 `evaluate_super_resolution_condition` 与原图对比开关）与 `NSH-100`（视频页状态与翻页停播）已统一收口至 Crux。
- [x] #3 `RossiReaderSessionView` 仅投影轻量级会话/偏好/状态字段，并通过 `StateFacade::rossi_query` 暴露无状态策略查询。
<!-- AC:END -->
