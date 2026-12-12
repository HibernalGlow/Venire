/// Active video focus scope, persisted playback settings, and UI label bundles.
library;

import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/model/video_media_kind.dart';

typedef MediaFormatSyncCallback = void Function({
  required List<String> image,
  required List<String> video,
  required List<String> extraVideo,
});

/// Localized UI labels passed by hosts so this package stays decoupled from app i18n.
@immutable
class VideoLabels {
  const VideoLabels({
    this.play = 'Play',
    this.pause = 'Pause',
    this.backward = 'Back 10s',
    this.forward = 'Forward 10s',
    this.loop = 'Cycle loop',
    this.loopSingle = 'Loop single',
    this.loopOff = 'Loop off',
    this.speed = 'Speed',
    this.volume = 'Volume',
    this.subtitles = 'Subtitles',
    this.subtitleOff = 'Subtitles off',
    this.filters = 'Color filters',
    this.resetFilters = 'Reset filters',
    this.abLoop = 'A-B loop',
    this.abClear = 'Clear A-B',
    this.screenshot = 'Screenshot',
    this.audioOnly = 'Audio only',
    this.seekMode = 'Seek mode',
    this.fullscreen = 'Fullscreen',
    this.pin = 'Pin controls',
    this.unpin = 'Unpin controls',
    this.info = 'Media info',
    this.frameStepForward = 'Next frame',
    this.frameStepBackward = 'Previous frame',
    this.pip = 'Picture in picture',
    this.audio = 'Audio track',
    this.audioOff = 'Disable audio',
    this.more = 'More',
    this.muted = 'Muted',
    this.brightness = 'Brightness',
    this.contrast = 'Contrast',
    this.saturation = 'Saturation',
    this.reset = 'Reset',
    this.subSize = 'Font size',
    this.subBg = 'Background opacity',
    this.subBottom = 'Bottom margin',
    this.subLargeYellow = 'Large yellow',
    this.cannotPlay = 'Unable to play media',
    this.retry = 'Retry',
    this.buffering = 'Buffering...',
    this.switchToRossi = 'Switch to Rossi',
    this.switchToFushi = 'Switch to Fushi',
    this.switchToWebView = 'Switch to WebView',
    this.noBytes = 'No playable bytes or path',
    this.notAvailable = '—',
    this.duration = 'Duration',
    this.position = 'Position',
    this.size = 'Dimensions',
    this.rotation = 'Rotation',
    this.dar = 'Display aspect ratio',
    this.fps = 'Frame rate',
    this.bitrate = 'Bitrate',
    this.videoCodec = 'Video codec',
    this.audioCodec = 'Audio codec',
    this.avDrift = 'A/V drift',
    this.loopMode = 'Loop mode',
    this.playbackRate = 'Playback rate',
    this.abRange = 'A-B range',
    this.sidecarSubtitles = 'Sidecar subtitles',
    this.playlist = 'Files',
    this.history = 'History',
    this.playerTab = 'Player',
    this.previousItem = 'Previous file',
    this.nextItem = 'Next file',
    this.clearHistory = 'Clear history',
    this.removeEntry = 'Remove entry',
    this.emptyPlaylist = 'No media files in queue',
    this.emptyHistory = 'No playback history yet',
    this.completedTag = 'Completed',
  });

  final String play;
  final String pause;
  final String backward;
  final String forward;
  final String loop;
  final String loopSingle;
  final String loopOff;
  final String speed;
  final String volume;
  final String subtitles;
  final String subtitleOff;
  final String filters;
  final String resetFilters;
  final String abLoop;
  final String abClear;
  final String screenshot;
  final String audioOnly;
  final String seekMode;
  final String fullscreen;
  final String pin;
  final String unpin;
  final String info;
  final String frameStepForward;
  final String frameStepBackward;
  final String pip;
  final String audio;
  final String audioOff;
  final String more;
  final String muted;
  final String brightness;
  final String contrast;
  final String saturation;
  final String reset;
  final String subSize;
  final String subBg;
  final String subBottom;
  final String subLargeYellow;
  final String cannotPlay;
  final String retry;
  final String buffering;
  final String switchToRossi;
  final String switchToFushi;
  final String switchToWebView;
  final String noBytes;
  final String notAvailable;
  final String duration;
  final String position;
  final String size;
  final String rotation;
  final String dar;
  final String fps;
  final String bitrate;
  final String videoCodec;
  final String audioCodec;
  final String avDrift;
  final String loopMode;
  final String playbackRate;
  final String abRange;
  final String sidecarSubtitles;
  final String playlist;
  final String history;
  final String playerTab;
  final String previousItem;
  final String nextItem;
  final String clearHistory;
  final String removeEntry;
  final String emptyPlaylist;
  final String emptyHistory;
  final String completedTag;
}

class ActiveVideoScope {
  ActiveVideoScope._();

  static final ActiveVideoScope instance = ActiveVideoScope._();

  final ValueNotifier<ReaderVideoController?> _controller =
      ValueNotifier<ReaderVideoController?>(null);

  ValueListenable<ReaderVideoController?> get listenable => _controller;

  ReaderVideoController? get controller => _controller.value;

  bool get hasTarget => _controller.value != null;

  bool get seekModeActive => _controller.value?.snapshot.seekMode ?? false;

  final StreamController<String> _uiActions =
      StreamController<String>.broadcast();

  ValueChanged<String>? _onUiAction;

  Stream<String> get uiActions => _uiActions.stream;

  void publishUiAction(String actionId) {
    _onUiAction?.call(actionId);
    if (!_uiActions.isClosed) _uiActions.add(actionId);
  }

  void claim(
    ReaderVideoController controller, {
    ValueChanged<String>? onUiAction,
  }) {
    _onUiAction = onUiAction;
    _controller.value = controller;
  }

  void release(ReaderVideoController controller) {
    if (!identical(_controller.value, controller)) return;
    _onUiAction = null;
    _controller.value = null;
  }
}

class VideoSettingsStore {
  const VideoSettingsStore({this.key = 'rossi.video.settings'});

  final String key;
  static const VideoSettingsStore instance = VideoSettingsStore();

  /// Optional native/Rust format table sync callback wired by hosts such as Rossi.
  static MediaFormatSyncCallback? onMediaFormatsChanged;

  static final ValueNotifier<bool> integrateControlsWithBottomBar =
      ValueNotifier(true);
  static final ValueNotifier<MediaPlayerBackendKind> selectedBackend =
      ValueNotifier<MediaPlayerBackendKind>(MediaPlayerBackendKind.rossi);
  static final ValueNotifier<VideoSettings> current =
      ValueNotifier<VideoSettings>(const VideoSettings());

  Future<VideoSettings> load() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(key);
    final settings = raw == null
        ? const VideoSettings()
        : VideoSettings.parse(raw);
    _apply(settings);
    return settings;
  }

  Future<void> save(VideoSettings settings) async {
    _apply(settings);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(key, settings.encode());
  }

  void _apply(VideoSettings settings) {
    current.value = settings;
    selectedBackend.value = settings.playerBackend;
    integrateControlsWithBottomBar.value =
        settings.integrateControlsWithBottomBar;
    VideoAliasRegistry.instance.update(settings.extraVideoExtensions);
    onMediaFormatsChanged?.call(
      image: settings.imageFormats,
      video: settings.videoFormats,
      extraVideo: settings.extraVideoExtensions,
    );
  }
}

class VideoSettings {
  const VideoSettings({
    this.controlsPinned = false,
    this.integrateControlsWithBottomBar = true,
    this.hardwareDecode = true,
    this.autoPlay = true,
    this.minRate = 0.25,
    this.maxRate = 16,
    this.rateStep = 0.25,
    this.autoHideMilliseconds = 3000,
    this.volumePercent = 100,
    this.animatedVideoEnabled = false,
    this.animatedVideoKeywords = const <String>['[#dyna]'],
    this.extraVideoExtensions = const <String>[],
    this.imageFormats = const <String>[],
    this.videoFormats = const <String>[],
    this.deinterlace = false,
    this.subtitleStyle = const VideoSubtitleStyle(),
    this.reduceMotion = false,
    this.playerBackend = MediaPlayerBackendKind.rossi,
  });

  final bool controlsPinned;
  final bool integrateControlsWithBottomBar;
  final bool hardwareDecode;
  final bool autoPlay;
  final double minRate;
  final double maxRate;
  final double rateStep;
  final int autoHideMilliseconds;
  final int volumePercent;
  final bool animatedVideoEnabled;
  final List<String> animatedVideoKeywords;
  final List<String> extraVideoExtensions;
  final List<String> imageFormats;
  final List<String> videoFormats;
  final bool deinterlace;
  final VideoSubtitleStyle subtitleStyle;
  final bool reduceMotion;
  final MediaPlayerBackendKind playerBackend;

  static String encodeSubtitleStyle(VideoSubtitleStyle s) =>
      '${s.sizeEm.toStringAsFixed(2)},${s.colorHex},'
      '${s.backgroundOpacityPercent},${s.bottomPercent}';

  static VideoSubtitleStyle parseSubtitleStyle(String? raw) {
    if (raw == null || raw.isEmpty) return const VideoSubtitleStyle();
    final parts = raw.split(',');
    if (parts.length < 4) return const VideoSubtitleStyle();
    return VideoSubtitleStyle(
      sizeEm: double.tryParse(parts[0]) ?? 1.0,
      colorHex: parts[1],
      backgroundOpacityPercent: int.tryParse(parts[2]) ?? 70,
      bottomPercent: int.tryParse(parts[3]) ?? 5,
    );
  }

  VideoSettings copyWith({
    bool? controlsPinned,
    bool? integrateControlsWithBottomBar,
    bool? hardwareDecode,
    bool? autoPlay,
    double? minRate,
    double? maxRate,
    double? rateStep,
    int? autoHideMilliseconds,
    int? volumePercent,
    bool? animatedVideoEnabled,
    List<String>? animatedVideoKeywords,
    List<String>? extraVideoExtensions,
    List<String>? imageFormats,
    List<String>? videoFormats,
    bool? deinterlace,
    VideoSubtitleStyle? subtitleStyle,
    bool? reduceMotion,
    MediaPlayerBackendKind? playerBackend,
  }) => VideoSettings(
    controlsPinned: controlsPinned ?? this.controlsPinned,
    integrateControlsWithBottomBar:
        integrateControlsWithBottomBar ?? this.integrateControlsWithBottomBar,
    hardwareDecode: hardwareDecode ?? this.hardwareDecode,
    autoPlay: autoPlay ?? this.autoPlay,
    minRate: minRate ?? this.minRate,
    maxRate: maxRate ?? this.maxRate,
    rateStep: rateStep ?? this.rateStep,
    autoHideMilliseconds: autoHideMilliseconds ?? this.autoHideMilliseconds,
    volumePercent: volumePercent ?? this.volumePercent,
    animatedVideoEnabled: animatedVideoEnabled ?? this.animatedVideoEnabled,
    animatedVideoKeywords: animatedVideoKeywords ?? this.animatedVideoKeywords,
    extraVideoExtensions: extraVideoExtensions ?? this.extraVideoExtensions,
    imageFormats: imageFormats ?? this.imageFormats,
    videoFormats: videoFormats ?? this.videoFormats,
    deinterlace: deinterlace ?? this.deinterlace,
    subtitleStyle: subtitleStyle ?? this.subtitleStyle,
    reduceMotion: reduceMotion ?? this.reduceMotion,
    playerBackend: playerBackend ?? this.playerBackend,
  );

  String encode() => <String, String>{
    'pinned': '$controlsPinned',
    'bottomBarControls': '$integrateControlsWithBottomBar',
    'hw': '$hardwareDecode',
    'autoPlay': '$autoPlay',
    'minRate': '$minRate',
    'maxRate': '$maxRate',
    'rateStep': '$rateStep',
    'autoHide': '$autoHideMilliseconds',
    'volume': '$volumePercent',
    'animatedVideo': '$animatedVideoEnabled',
    'animatedKeywords': animatedVideoKeywords.join('\u001f'),
    'videoAliases': extraVideoExtensions.join('\u001f'),
    'imageFormats': imageFormats.join('\u001f'),
    'videoFormats': videoFormats.join('\u001f'),
    'deinterlace': '$deinterlace',
    'subStyle': encodeSubtitleStyle(subtitleStyle),
    'reduceMotion': '$reduceMotion',
    'backend': playerBackend.name,
  }.entries.map((e) => '${e.key}=${e.value}').join('\n');

  static VideoSettings parse(String text) {
    const base = VideoSettings();
    final map = <String, String>{};
    for (final line in text.split('\n')) {
      final separator = line.indexOf('=');
      if (separator <= 0) continue;
      map[line.substring(0, separator)] = line.substring(separator + 1);
    }
    double? d(String k) => double.tryParse(map[k] ?? '');
    int? i(String k) => int.tryParse(map[k] ?? '');
    bool? b(String k) {
      final raw = map[k];
      return raw == null ? null : raw == 'true';
    }

    List<String> list(String k, List<String> fallback) {
      final raw = map[k];
      if (raw == null || raw.isEmpty) return fallback;
      return raw
          .split('\u001f')
          .map(normalizeMediaFormat)
          .where((e) => e.isNotEmpty)
          .toList(growable: false);
    }

    return VideoSettings(
      controlsPinned: b('pinned') ?? base.controlsPinned,
      integrateControlsWithBottomBar:
          b('bottomBarControls') ?? base.integrateControlsWithBottomBar,
      hardwareDecode: b('hw') ?? base.hardwareDecode,
      autoPlay: b('autoPlay') ?? base.autoPlay,
      minRate: d('minRate') ?? base.minRate,
      maxRate: d('maxRate') ?? base.maxRate,
      rateStep: d('rateStep') ?? base.rateStep,
      autoHideMilliseconds: i('autoHide') ?? base.autoHideMilliseconds,
      volumePercent: i('volume') ?? base.volumePercent,
      animatedVideoEnabled: b('animatedVideo') ?? base.animatedVideoEnabled,
      animatedVideoKeywords:
          (map['animatedKeywords']?.split('\u001f')) ??
          base.animatedVideoKeywords,
      extraVideoExtensions:
          (map['videoAliases']?.split('\u001f')) ?? base.extraVideoExtensions,
      imageFormats: list('imageFormats', base.imageFormats),
      videoFormats: list('videoFormats', base.videoFormats),
      deinterlace: b('deinterlace') ?? base.deinterlace,
      subtitleStyle: parseSubtitleStyle(map['subStyle']),
      reduceMotion: b('reduceMotion') ?? base.reduceMotion,
      playerBackend: map['backend'] != null
          ? MediaPlayerBackendKind.parse(map['backend'])
          : base.playerBackend,
    );
  }
}
