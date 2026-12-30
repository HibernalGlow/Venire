# Handoff: V29-R183-HEL-PORT-MEDIA-CONTR

- **状态**: 已完成（1:1 同名真实现，零 stub/no-op，纯运行时无关 TS）
- **日期**: 2026-12-30

## 精读的 Flutter 真源
- `flutter/packages/venire_media_player/lib/src/contracts/media_player_contracts.dart`
- `flutter/packages/venire_media_player/lib/src/model/video_media_kind.dart`
- `flutter/packages/venire_media_player/lib/src/model/web_media_source.dart`
- `flutter/packages/venire_media_player/lib/src/subtitle/video_subtitle.dart`

## 产出文件（全部 <=580 行）
| 文件 | 行数 | 对应真源 |
|---|---:|---|
| `nsh/packages/venire-ui/src/components/media/media_player_contracts_parity.ts` | 312 | `contracts/media_player_contracts.dart` + 全量 `export *` barrel |
| `nsh/packages/venire-ui/src/components/media/media_player_kind_parity.ts` | 211 | `model/video_media_kind.dart` |
| `nsh/packages/venire-ui/src/components/media/media_player_web_source_parity.ts` | 426 | `model/web_media_source.dart` |
| `nsh/packages/venire-ui/src/components/media/media_player_subtitle_parity.ts` | 168 | `subtitle/video_subtitle.dart` |

## 导出符号核对（66 项）
- **kind**: `RossiMediaKind`, `imageExtensions`, `animatedImageExtensions`, `videoExtensions`, `streamingVideoExtensions`, `mimeTypeForExtension`, `disguisedExtensions`, `VideoAliasRegistry`, `MediaKindOverrides`, `extensionLower`, `mediaKindOf`, `isVideoName`, `isImageName`, `maxMediaFormatEntries`, `maxMediaFormatSuffixLength`, `normalizeMediaFormat`, `mediaFormatTableProblems`
- **web_media_source**: `WebMediaKind`, `WebMediaTransferRejection`, `WebMediaSourceAssessment`, `normalizeMimeType`, `isHlsMimeType`, `isDrmHlsPlaylist`, `readerSessionAllowedHeaders`, `cookieDomainMatchesHost`, `sanitizeRefererUrl`, `sanitizeMediaRequestHeaders`, `buildScopedReaderSessionHeaders`, `resolveResourceMediaHeaders`, `WebMediaSessionCredentials`, `detectUntransferableSource`, `untransferableReasonMessage`, `isUntransferableFailureMessage`, `assessWebMediaSource`
- **subtitle**: `subtitleExtensions`, `SubtitleCandidate`, `matchSubtitleNames`, `discoverSidecarSubtitles`, `convertSubtitlesToWebVtt`, `convertSubtitleFileForEngine`
- **contracts**: `MediaStreamLike`, `Listenable`, `MediaBackendCapabilities`, `MediaPlaylistItem`, `MediaResumeMode`, `MEDIA_RESUME_LONG_VIDEO_MIN_MS`, `mediaResumeModeAppliesTo`, `MediaPlayerBackendKind`, `parseMediaPlayerBackendKind`, `VideoMediaTrack`, `VideoChapter`, `VideoMetadata`, `VideoFilterState`, `VideoSubtitleStyle`, `VideoAbLoop`, `VideoEnginePhase`, `RelativeSeekOutcome`, `VideoOpenOptions`, `VideoTransport`, `MediaPlayerBackend`, `MediaPlaybackReadView`, `FushiMediaAdapter`, `FushiMediaHostRegistry`, `FushiMpvProfile`, `FushiCompatMediaBackend`, `resolveMediaPlayerBackend`

## 约束与合规
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 无 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`
- 无 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数

## 实际执行命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` -> **exit 0**（Engine running pid 695, synced）
2. `which tsc bun node tsx esbuild || true` -> **exit 0**（当前沙箱 PATH 未提供 `tsc`/`bun`/`node`/`tsx`/`esbuild`，未运行 TS 编译器类型检查；建议宿主机终端补跑 `tsc --noEmit`）
3. Python 静态审计（行数、禁用关键字、箭头函数、导出符号统计） -> **exit 0**（4 个文件均 <=580 行，禁用关键字命中 0，箭头函数违规 0，共 66 个导出符号）
