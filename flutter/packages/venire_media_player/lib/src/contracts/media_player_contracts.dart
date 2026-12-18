import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:fushi_video_player/fushi_video_player.dart';

import 'package:venire_media_player/src/controller/mpv_video_transport.dart';
import 'package:venire_media_player/src/controller/webview_video_transport.dart';
import 'package:venire_media_player/src/fushi/fushi_host_transport.dart';

/// Open capability descriptors and engine adapter boundaries for shared media playback.
@immutable
class MediaBackendCapabilities {
  const MediaBackendCapabilities({
    this.supportsSubtitles = true,
    this.supportsExternalSubtitles = true,
    this.supportsChapters = true,
    this.supportsFilters = true,
    this.supportsAudioTracks = true,
    this.supportsFrameStep = true,
    this.supportsScreenshot = true,
    this.supportsPiP = false,
  });

  final bool supportsSubtitles;
  final bool supportsExternalSubtitles;
  final bool supportsChapters;
  final bool supportsFilters;
  final bool supportsAudioTracks;
  final bool supportsFrameStep;
  final bool supportsScreenshot;
  final bool supportsPiP;
}

/// An item in a media playlist or reader file sequence.
@immutable
class MediaPlaylistItem {
  const MediaPlaylistItem({
    required this.id,
    required this.title,
    required this.source,
    this.subtitle,
    this.sourceKey,
    this.duration,
    this.initialPosition,
    this.thumbnailSource,
    this.headers = const <String, String>{},
    this.extras = const <String, Object?>{},
  });

  final String id;
  final String title;

  /// Local file path, asset/URI, or HTTP/WebDAV stream URL.
  final String source;
  final String? subtitle;

  /// Optional stable key used by [VideoProgressStore] and history entries.
  final String? sourceKey;
  final Duration? duration;
  final Duration? initialPosition;
  final String? thumbnailSource;
  final Map<String, String> headers;
  final Map<String, Object?> extras;

  MediaPlaylistItem copyWith({
    String? id,
    String? title,
    String? source,
    String? subtitle,
    String? sourceKey,
    Duration? duration,
    Duration? initialPosition,
    String? thumbnailSource,
    Map<String, String>? headers,
    Map<String, Object?>? extras,
  }) => MediaPlaylistItem(
    id: id ?? this.id,
    title: title ?? this.title,
    source: source ?? this.source,
    subtitle: subtitle ?? this.subtitle,
    sourceKey: sourceKey ?? this.sourceKey,
    duration: duration ?? this.duration,
    initialPosition: initialPosition ?? this.initialPosition,
    thumbnailSource: thumbnailSource ?? this.thumbnailSource,
    headers: headers ?? this.headers,
    extras: extras ?? this.extras,
  );
}

/// Open factory contract for concrete playback backends (Rossi MPV, future Fushi adapter, fakes).
abstract interface class MediaPlayerBackend {
  String get backendId;

  MediaBackendCapabilities get capabilities;

  VideoTransport createTransport();
}

/// Resume gating policy matching Fushi `VideoResumeMode`.
enum MediaResumeMode {
  /// Always start from beginning regardless of saved checkpoint.
  off,

  /// Resume saved checkpoint only when media duration meets [longVideoMinDuration]
  /// or when duration is not yet known.
  longVideos,

  /// Resume every video with a valid non-finished checkpoint.
  all;

  static const Duration longVideoMinDuration = Duration(minutes: 10);

  bool appliesTo(Duration? duration) => switch (this) {
    MediaResumeMode.off => false,
    MediaResumeMode.all => true,
    MediaResumeMode.longVideos =>
      duration == null ||
          duration <= Duration.zero ||
          duration >= longVideoMinDuration,
  };
}

/// Read-only playback timeline state compatible with Fushi's `VideoPlaybackSource`
/// and Rossi's controller observers.
abstract interface class MediaPlaybackReadView implements Listenable {
  bool get isPlaying;
  Duration? get position;
  Duration? get duration;
  Duration get subtitleDelay;
  double get speed;
}

/// Concrete or custom adapter connecting Fushi's playback ecosystem (`VideoPlayerController` /
/// `VideoPlaybackSource`, `VideoAudioOutputRecovery`, `VideoPlayableEnd`, `SeekTracker`,
/// and `EpisodeStartIntent`) into `venire_media_player` via [VideoTransport].
///
/// Note: the full Fushi app is an application target wired to 20 workspace packages and native
/// Rust FFIs (`fushi_compute`, `fushi_srs`, `fushi_p2p`, etc.), so this standalone package extracts
/// Fushi's reusable video core engines and accepts an optional Fushi host controller transport
/// via [FushiCompatMediaBackend] / [transportFactory].
abstract class FushiMediaAdapter implements MediaPlayerBackend {
  const FushiMediaAdapter();

  /// Resume policy preference honored when computing [buildOpenOptions].
  MediaResumeMode get resumeMode => MediaResumeMode.all;

  /// Resolves an adapter-specific [MediaPlaylistItem] into open options understood
  /// by this backend's transport.
  VideoOpenOptions buildOpenOptions(MediaPlaylistItem item) => VideoOpenOptions(
    resumeAt: resumeMode.appliesTo(item.duration) ? item.initialPosition : null,
    headers: item.headers,
  );
}

/// Selectable playback backend kind exposed to hosts and settings UI.
enum MediaPlayerBackendKind {
  /// Original Rossi libmpv transport semantics (`rossi.mpv`, default).
  rossi,

  /// Fushi playback backend (`fushi.host_port` when a live Fushi controller port
  /// is registered; otherwise `fushi.mpv_compat` fallback).
  fushi,

  /// Emergency fallback that plays the network source in the platform WebView
  /// (WKWebView / Chromium) instead of the in-process libmpv engine. Used when
  /// the native engine cannot decode or crashes; no per-site adapter required.
  webview;

  static MediaPlayerBackendKind parse(String? raw) => switch (raw) {
    'fushi' => MediaPlayerBackendKind.fushi,
    'webview' || 'web' => MediaPlayerBackendKind.webview,
    _ => MediaPlayerBackendKind.rossi,
  };
}

/// Process-wide registration slot allowing a Fushi host app to inject its live
/// `VideoPlayerController` adapter without creating a compile-time dependency
/// from `venire_media_player` onto the Fushi app.
class FushiMediaHostRegistry {
  FushiMediaHostRegistry._();

  static final FushiMediaHostRegistry instance = FushiMediaHostRegistry._();

  FushiMediaAdapter? liveHostAdapter;

  bool get hasLiveHostController => liveHostAdapter != null;
}

/// Fushi-compatible libmpv tuning profile (subset of Fushi `VideoMpvConfig` safe for shared hosts).
@immutable
class FushiMpvProfile {
  const FushiMpvProfile({
    this.hardwareDecode = true,
    this.deinterlace = false,
    this.audioPitchCorrection = true,
    this.deband = false,
    this.dither = false,
    this.enableAudioRecovery = true,
    this.enablePlayableEndFix = true,
  });

  /// Original Rossi git HEAD behavior profile (zero Fushi-only overrides).
  const FushiMpvProfile.rossiDefaults({
    this.hardwareDecode = true,
    this.deinterlace = false,
  }) : audioPitchCorrection = false,
       deband = false,
       dither = false,
       enableAudioRecovery = false,
       enablePlayableEndFix = false;

  final bool hardwareDecode;
  final bool deinterlace;
  final bool audioPitchCorrection;
  final bool deband;
  final bool dither;
  final bool enableAudioRecovery;
  final bool enablePlayableEndFix;

  FushiMpvProfile copyWith({
    bool? hardwareDecode,
    bool? deinterlace,
    bool? audioPitchCorrection,
    bool? deband,
    bool? dither,
    bool? enableAudioRecovery,
    bool? enablePlayableEndFix,
  }) => FushiMpvProfile(
    hardwareDecode: hardwareDecode ?? this.hardwareDecode,
    deinterlace: deinterlace ?? this.deinterlace,
    audioPitchCorrection: audioPitchCorrection ?? this.audioPitchCorrection,
    deband: deband ?? this.deband,
    dither: dither ?? this.dither,
    enableAudioRecovery: enableAudioRecovery ?? this.enableAudioRecovery,
    enablePlayableEndFix: enablePlayableEndFix ?? this.enablePlayableEndFix,
  );

  @override
  bool operator ==(Object other) =>
      other is FushiMpvProfile &&
      other.hardwareDecode == hardwareDecode &&
      other.deinterlace == deinterlace &&
      other.audioPitchCorrection == audioPitchCorrection &&
      other.deband == deband &&
      other.dither == dither &&
      other.enableAudioRecovery == enableAudioRecovery &&
      other.enablePlayableEndFix == enablePlayableEndFix;

  @override
  int get hashCode => Object.hash(
    hardwareDecode,
    deinterlace,
    audioPitchCorrection,
    deband,
    dither,
    enableAudioRecovery,
    enablePlayableEndFix,
  );
}

/// Default concrete [FushiMediaAdapter] powering Venire & Rossi shared playback with
/// Fushi's audio-output recovery, playable-end correction, chapter parsing, and optional
/// external Fushi host `VideoPlayerController` transport injection.
class FushiCompatMediaBackend extends FushiMediaAdapter {
  const FushiCompatMediaBackend({
    this.resumeMode = MediaResumeMode.all,
    this.profile = const FushiMpvProfile(),
    this.transportFactory,
  });

  @override
  final MediaResumeMode resumeMode;
  final FushiMpvProfile profile;

  /// Optional host bridge when running inside Fushi app to adapt its live controller.
  final VideoTransport Function(FushiMpvProfile profile)? transportFactory;

  @override
  String get backendId => 'fushi.mpv_compat';

  @override
  MediaBackendCapabilities get capabilities => const MediaBackendCapabilities(
    supportsPiP: true,
    supportsChapters: true,
    supportsSubtitles: true,
    supportsExternalSubtitles: true,
    supportsFilters: true,
    supportsAudioTracks: true,
    supportsFrameStep: true,
    supportsScreenshot: true,
  );

  @override
  VideoTransport createTransport() =>
      transportFactory?.call(profile) ??
      MpvVideoTransport(
        hardwareDecode: profile.hardwareDecode,
        profile: profile,
      );
}

/// Resolves the concrete [MediaPlayerBackend] for [kind] and playback flags.
MediaPlayerBackend resolveMediaPlayerBackend({
  MediaPlayerBackendKind kind = MediaPlayerBackendKind.rossi,
  bool hardwareDecode = true,
  bool deinterlace = false,
  FushiMpvProfile? fushiProfile,
  MediaResumeMode resumeMode = MediaResumeMode.all,
  FushiMediaAdapter? liveFushiAdapter,
}) {
  switch (kind) {
    case MediaPlayerBackendKind.rossi:
      return MpvMediaPlayerBackend(
        hardwareDecode: hardwareDecode,
        profile: FushiMpvProfile.rossiDefaults(
          hardwareDecode: hardwareDecode,
          deinterlace: deinterlace,
        ),
      );
    case MediaPlayerBackendKind.fushi:
      final registered =
          liveFushiAdapter ?? FushiMediaHostRegistry.instance.liveHostAdapter;
      if (registered != null) return registered;
      final profile =
          fushiProfile ??
          FushiMpvProfile(
            hardwareDecode: hardwareDecode,
            deinterlace: deinterlace,
          );
      return FushiExtractedMediaBackend(
        resumeMode: resumeMode,
        options: FushiStandaloneMpvOptions(
          hardwareDecode: profile.hardwareDecode,
          deinterlace: profile.deinterlace,
          audioPitchCorrection: profile.audioPitchCorrection,
          deband: profile.deband,
          dither: profile.dither,
          enableAudioRecovery: profile.enableAudioRecovery,
          enablePlayableEndFix: profile.enablePlayableEndFix,
        ),
      );
    case MediaPlayerBackendKind.webview:
      return const WebViewMediaPlayerBackend();
  }
}

/// One subtitle or audio track exposed by a playback transport.
class VideoMediaTrack {
  const VideoMediaTrack({
    required this.id,
    required this.title,
    this.language,
    this.external = false,
    this.selected = false,
  });

  final String id;
  final String title;
  final String? language;

  /// Whether this track comes from an external sidecar file rather than a container stream.
  final bool external;
  final bool selected;

  VideoMediaTrack copyWith({
    String? id,
    String? title,
    String? language,
    bool? external,
    bool? selected,
  }) => VideoMediaTrack(
    id: id ?? this.id,
    title: title ?? this.title,
    language: language ?? this.language,
    external: external ?? this.external,
    selected: selected ?? this.selected,
  );

  @override
  String toString() => 'VideoMediaTrack($id, $title, ext=$external)';
}

/// Chapter boundary inside a media container or timeline.
@immutable
class VideoChapter {
  const VideoChapter({
    required this.index,
    required this.title,
    required this.at,
  });

  final int index;
  final String title;
  final Duration at;

  Duration get start => at;

  @override
  bool operator ==(Object other) =>
      other is VideoChapter &&
      other.index == index &&
      other.title == title &&
      other.at == at;

  @override
  int get hashCode => Object.hash(index, title, at);
}

/// Metadata reported for an opened media stream.
class VideoMetadata {
  const VideoMetadata({
    required this.duration,
    this.width = 0,
    this.height = 0,
    this.frameRate,
    this.bitrateKbps,
    this.videoCodec,
    this.audioCodec,
    this.chapters = const <VideoChapter>[],
    this.sarNum = 1,
    this.sarDen = 1,
    this.rotate,
  });

  static const VideoMetadata unknown = VideoMetadata(duration: Duration.zero);

  final Duration duration;
  final int width;
  final int height;
  final double? frameRate;
  final int? bitrateKbps;
  final String? videoCodec;
  final String? audioCodec;
  final List<VideoChapter> chapters;
  final int sarNum;
  final int sarDen;
  final int? rotate;

  /// Reduced sample aspect ratio; falls back to `1:1` for non-positive components.
  (int, int) get normalizedSar => normalizeSar(sarNum, sarDen);

  static (int, int) normalizeSar(int num, int den) {
    if (num <= 0 || den <= 0) return (1, 1);
    int gcd(int a, int b) => b == 0 ? a : gcd(b, a % b);
    final g = gcd(num, den);
    return (num ~/ g, den ~/ g);
  }
}

/// Three-channel video color adjustment (`0..200%`, `100` is neutral).
class VideoFilterState {
  const VideoFilterState({
    this.brightness = 100,
    this.contrast = 100,
    this.saturation = 100,
  });

  final int brightness;
  final int contrast;
  final int saturation;

  bool get isDefault =>
      brightness == 100 && contrast == 100 && saturation == 100;

  VideoFilterState copyWith({
    int? brightness,
    int? contrast,
    int? saturation,
  }) => VideoFilterState(
    brightness: brightness ?? this.brightness,
    contrast: contrast ?? this.contrast,
    saturation: saturation ?? this.saturation,
  );

  static const VideoFilterState neutral = VideoFilterState();
}

/// Subtitle rendering preferences.
class VideoSubtitleStyle {
  const VideoSubtitleStyle({
    this.sizeEm = 1.0,
    this.colorHex = 'ffffff',
    this.backgroundOpacityPercent = 70,
    this.bottomPercent = 5,
  });

  final double sizeEm;
  final String colorHex;
  final int backgroundOpacityPercent;
  final int bottomPercent;
}

/// Active A-B repeat window.
class VideoAbLoop {
  const VideoAbLoop({required this.a, required this.b});

  final Duration a;
  final Duration b;

  bool contains(Duration position) => position >= a && position <= b;
}

/// Playback readiness phase gating control overlay and list progression.
enum VideoEnginePhase {
  idle,
  opening,

  /// Initial frames / duration are available for display and audio output.
  prerolling,
  ready,
  failed,
}

/// Options applied when opening a media source on a [VideoTransport].
class VideoOpenOptions {
  const VideoOpenOptions({
    this.autoplay = true,
    this.resumeAt,
    this.hardwareDecode = true,
    this.deinterlace = false,
    this.audioOnly = false,
    this.volume = 100,
    this.muted = false,
    this.rate = 1.0,
    this.headers = const <String, String>{},
    this.mimeType,
  });

  final bool autoplay;
  final Duration? resumeAt;
  final bool hardwareDecode;
  final bool deinterlace;
  final bool audioOnly;
  final int volume;
  final bool muted;
  final double rate;
  final Map<String, String> headers;
  final String? mimeType;
}

/// Outcome of a relative seek command.
enum RelativeSeekOutcome { applied, clampedToStart, clampedToEnd, noMedia }

/// Media transport abstraction implemented by libmpv or test/adapter backends.
abstract class VideoTransport {
  Stream<bool> get playingStream;
  Stream<Duration> get positionStream;
  Stream<Duration> get durationStream;
  Stream<bool> get completedStream;
  Stream<VideoEnginePhase> get phaseStream;
  Stream<bool> get bufferingStream => const Stream<bool>.empty();

  VideoMetadata get metadata;
  Duration get position;
  Duration get duration;
  Duration get bufferedPosition => Duration.zero;
  bool get isPlaying;
  bool get isBuffering => false;
  bool get isSeeking;

  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  });
  Future<void> close();

  Future<void> play();
  Future<void> pause();
  Future<void> playOrPause();
  Future<void> setPlaying(bool playing);

  Future<void> seek(Duration to);
  Future<RelativeSeekOutcome> seekRelative(Duration delta);

  /// Seeks without resuming playback when paused (used for frame inspection).
  Future<void> seekPaused(Duration to);

  /// Advances or steps back by one frame (`direction = +/-1`).
  Future<void> stepFrame(int direction);

  /// Jumps by one chapter (`direction = +/-1`). No-op if container has no chapters.
  Future<void> jumpChapter(int direction);

  Future<void> setRate(double rate);
  Future<void> setVolume(int percent);
  Future<void> setMuted(bool muted);

  Future<void> setLoopFile(bool enabled);
  Future<void> setAbLoop(VideoAbLoop? range);

  Future<void> setFilter(VideoFilterState filter);
  Future<void> setSubtitleStyle(VideoSubtitleStyle style);
  Future<void> setSubtitleDelay(Duration delay);

  List<VideoMediaTrack> get subtitleTracks;
  List<VideoMediaTrack> get audioTracks;
  Future<void> selectSubtitleTrack(String? id);
  Future<void> selectAudioTrack(String? id);

  Future<void> addSubtitleFile(String path);

  Future<void> setVideoEnabled(bool enabled);

  Future<String?> screenshot(String path);

  Future<double> avDriftMs();

  String? get failureReason;
}
