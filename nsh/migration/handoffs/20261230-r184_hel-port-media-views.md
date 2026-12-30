# V29-R184-HEL-PORT-MEDIA-VIEWS 回执

## 范围与真源
- 源目录：`flutter/packages/venire_media_player/lib/src/view/`（跳过 `active_video_scope.dart` 与 `animation_progress_bar.dart`）。
- 覆盖 9 个 `.dart`：`media_history_sheet.dart`、`media_playlist_sheet.dart`、`reader_video_controls_scope.dart`、`video_info_sheet.dart`、`video_surface_portal.dart`、`webview_video_surface.dart`、`video_control_overlay.dart`、`venire_media_player_shell.dart`、`video_page_surface.dart`。

## 产出文件（全部 `<= 580` 行）
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_parity.tsx`（332 行）：`VideoPageSurface` 及全部同名组件/类型/函数完整再导出。
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_parts.tsx`（518 行）：`VideoLabels`、`DEFAULT_VIDEO_LABELS`、`MediaPlaybackHistoryEntry`、`VideoControlIcons`、`kPlaybackRatePresets`、`VideoPanelController`、`MediaHistoryView`、`showMediaHistorySheet`、`MediaPlaylistView`、`showMediaPlaylistSheet`、`showVideoInfoSheet`。
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_portal_parts.tsx`（333 行）：`ReaderVideoControls`、`ReaderVideoControlsSlot`、`ReaderVideoControlsScope`、`useReaderVideoControlsScope`、`ReaderVideoControlsHost`、`VideoSurfacePortalController`、`VideoSurfacePortalActivity`、`useVideoSurfacePortalActivity`、`VideoSurfacePortal`、`VideoSurfacePortalSlot`、`WebViewVideoSurface`（含静态 `isSupported`）。
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_overlay_parts.tsx`（409 行）：`VideoControlOverlay`（完整模式与紧凑模式）。
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_overlay_panels_parts.tsx`（311 行）：`renderVideoOverlayPanel`、`OverlayPopoverId`、`VideoOverlayPanelArgs`。
- `nsh/packages/venire-ui/src/components/media/media_player_extra_views_shell_parts.tsx`（290 行）：`VenireMediaPlayerShell`。

## 验证命令与退出码
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running, IPC not listening on `127.0.0.1:27654`）。
- Python 行数与硬规静态扫描（6 个 TSX 文件）→ `exit_code: 0`，`TOTAL_ERRORS=0`（无 `numberOfLines`、`accessibilityRole`、`errorContainer`、`outline`、箭头函数 `style`/`accessibilityLabel`/`accessibilityState`，全部 `role="button"` 均含中文 `accessibilityLabel`）。
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。

## 未决说明
- `nsh/workbench/node_modules/.bin` 与 `nsh/node_modules/.bin` 当前未安装本地 `tsc` 可执行文件，未跑全仓重编译；已按 `nsh` 与 `nsh-m3` 既有导出规范完成 1:1 静态对齐。
