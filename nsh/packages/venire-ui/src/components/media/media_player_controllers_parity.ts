/**
 * 1:1 TypeScript parity barrel for `flutter/packages/venire_media_player/lib/src/controller/`:
 * - `mpv_video_transport.dart` -> `./media_player_mpv_transport_parity`
 * - `reader_video_controller.dart` & `video_action_dispatch.dart` -> `./media_player_reader_controller_parity`
 * - `webview_video_transport.dart` -> `./media_player_webview_transport_parity`
 */

export {
  UNKNOWN_VIDEO_METADATA,
  MpvKeys,
  classifyMpvNetworkFailure,
  isFatalMpvHttpStatus,
  isMpvNetworkUri,
  MpvMediaPlayerBackend,
  MpvVideoTransport,
  type VideoEnginePhase,
  type RelativeSeekOutcome,
  type VideoChapter,
  type VideoAbLoop,
  type VideoFilterState,
  type VideoSubtitleStyle,
  type VideoMediaTrack,
  type MediaPlaylistItem,
  type VideoOpenOptions,
  type VideoMetadata,
  type MediaBackendCapabilities,
  type FushiMpvProfile,
  type VideoStream,
  type VideoTransport,
  type MediaPlayerBackend,
  type ScreenshotDirectoryResolver,
  type WebViewJsExecutor,
  type WebViewVideoSessionLike,
  type WebViewSessionFactory,
  type MpvNativeBridge,
} from './media_player_mpv_transport_parity';

export {
  ReaderVideoLoopMode,
  nextReaderVideoLoopMode,
  ReaderVideoSnapshot,
  normalizePlaybackRateRuntime,
  VideoPlaybackProgress,
  ReaderVideoController,
  formatVideoTime,
  BindingVideoAction,
  kVideoActionIds,
  ActiveVideoScope,
  unawaitedSeek,
  remapPageTurnToSeekWhenSeekMode,
  resetVideoSubtitleActionState,
  dispatchVideoAction,
  type ReaderVideoHost,
} from './media_player_reader_controller_parity';

export {
  WebViewMediaPlayerBackend,
  WebViewVideoTransport,
} from './media_player_webview_transport_parity';
