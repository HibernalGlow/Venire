---
id: NSH-105
title: Telegram Quill 与 Wulfperl Skwir（GPUI）视频/动图详情与 Reader 适配
status: To Do
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - quill
  - telegram
  - skwir
  - wulfperl
  - gpui
  - video
  - reader
milestone: m-2
dependencies:
  - NSH-102
  - NSH-103
  - NSH-104
priority: high
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
为两个 GPUI 原生嵌入宿主（Telegram Quill `dev.venire/quill` 与 Wulfperl Skwir `dev.venire/skwir`）补齐视频/动图从 GPUI 视图进入 Venire 详情页与 Reader 的完整链路：

1. **Telegram Quill（GPUI `dev.venire/quill`）适配**：
   - 在 `nsh/workbench/src/quillContract.ts` 中新增辅助函数，将 `QuillOutboundEvent`（`open_image_detail` 与 `open_in_reader`，包含 `kind: "image" | "video" | "document"`）转换为 `LivePtiloArtwork`（含规范化 `mediaItems` 与 `file://` 本地视频路径）以及 `PtiloReaderLaunch`。
   - 在 `nsh/workbench/src/AppWorkspacePages.tsx` 中为 `<QuillTelegramTabView>` 接入 `onOutboundEvent`：
     - `open_image_detail` → 调用 `onOpenExternalDetail(artwork)` 打开详情页并直接播放视频/查看图片，详情页点击可无缝转入 Reader。
     - `open_in_reader` → 直接打开 `PtiloReaderHost` 播放 Quill 视频/图集，且支持在 Reader 内切页或点击查看详情。
   - 在 `nsh/workbench/App.tsx` 中调整 `DesktopDetailSidebarHost` 显隐条件：当 Telegram 工作区主动打开了外部详情（`backend.activeDetailArtwork()` 非空）时正常显示详情侧栏，关闭后恢复清爽聊天视图。
2. **Wulfperl Skwir（GPUI `dev.venire/skwir`）适配**：
   - 在 `nsh/workbench/src/skwirOpenContract.ts` 中扩展 `SkwirOpenTargetKind` 增加 `"video"` 与 `isSkwirVideoPath(path)`，让 GPUI `dev.venire/skwir` 发出的 `open` 事件（以及降级浏览器）能正确识别本地视频文件。
   - 在 `nsh/workbench/src/skwirReaderBridge.ts` 中更新 `resolveSkwirEntryClickAction`：点击 `item.isVideo` 或视频扩展名文件时触发 `open_reader`（支持同目录视频/图片混合翻页或单视频播放）。
   - 在 `nsh/workbench/src/WulfperlSkwirReaderPane.tsx` 中检测视频源并构造携带 `mediaItems`（`kind: "video"`）的 `PtiloReaderLaunch`，交由统一 Reader 播放层直接播放；同时支持从 Reader/Skwir 触发详情页查看并在详情页与 Reader 间无缝交接。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Telegram Quill 发出的 `open_image_detail` 与 `open_in_reader`（含视频）在 `AppWorkspacePages` 完整接线并可打开详情页/Reader 播放
- [ ] #2 Telegram 工作区打开详情页时 `DesktopDetailSidebarHost` 正常展示，关闭后恢复
- [ ] #3 Skwir（GPUI 原生事件与降级浏览器）可识别视频文件并直接进入统一 Reader 播放，同步支持详情页切换
- [ ] #4 `QuillOutbound` 与 `SkwirOpenContract` 均补充视频场景单元测试并通过
<!-- AC:END -->
