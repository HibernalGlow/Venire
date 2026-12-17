/// Active video focus scope, persisted playback settings, and UI label bundles.
library;

import 'dart:async';
import 'dart:ui' show Locale;

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/model/video_media_kind.dart';
import 'package:venire_contracts/venire_contracts.dart';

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
    this.untransferableBlob = 'Browser blob video cannot be handed off',
    this.untransferableDrm = 'DRM-protected video cannot be handed off',
    this.untransferableMse =
        'MediaSource stream cannot be handed off without a direct URL',
    this.untransferableMedia = 'This media source cannot be handed off',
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
  final String untransferableBlob;
  final String untransferableDrm;
  final String untransferableMse;
  final String untransferableMedia;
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

  static const VideoLabels _defaults = VideoLabels();

  /// Complete Simplified Chinese UI labels used when the active locale is `zh`.
  static const VideoLabels zh = VideoLabels(
    play: '播放',
    pause: '暂停',
    backward: '后退 10 秒',
    forward: '前进 10 秒',
    loop: '切换循环',
    loopSingle: '单曲循环',
    loopOff: '关闭循环',
    speed: '倍速',
    volume: '音量',
    subtitles: '字幕',
    subtitleOff: '关闭字幕',
    filters: '画面滤镜',
    resetFilters: '重置滤镜',
    abLoop: 'A-B 循环',
    abClear: '清除 A-B',
    screenshot: '截图',
    audioOnly: '仅音频',
    seekMode: '精细定位',
    fullscreen: '全屏',
    pin: '常驻控制栏',
    unpin: '取消常驻',
    info: '媒体信息',
    frameStepForward: '下一帧',
    frameStepBackward: '上一帧',
    pip: '画中画',
    audio: '音轨',
    audioOff: '关闭音频',
    more: '更多',
    muted: '已静音',
    brightness: '亮度',
    contrast: '对比度',
    saturation: '饱和度',
    reset: '重置',
    subSize: '字号',
    subBg: '背景不透明度',
    subBottom: '底部边距',
    subLargeYellow: '大号黄字',
    cannotPlay: '无法播放该媒体',
    retry: '重试',
    buffering: '缓冲中...',
    switchToRossi: '切换到 Rossi',
    switchToFushi: '切换到 Fushi',
    switchToWebView: '切换到 WebView',
    untransferableBlob: '浏览器 blob 视频无法直接移交播放',
    untransferableDrm: '受 DRM 保护的视频无法移交播放',
    untransferableMse: '缺少直链的 MSE 流无法移交播放',
    untransferableMedia: '该媒体来源无法移交播放',
    noBytes: '缺少可播放路径或数据',
    notAvailable: '—',
    duration: '总时长',
    position: '当前位置',
    size: '分辨率',
    rotation: '旋转角度',
    dar: '显示比例',
    fps: '帧率',
    bitrate: '码率',
    videoCodec: '视频编码',
    audioCodec: '音频编码',
    avDrift: '音画同步偏差',
    loopMode: '循环模式',
    playbackRate: '播放倍速',
    abRange: 'A-B 区间',
    sidecarSubtitles: '外挂字幕',
    playlist: '文件列表',
    history: '播放历史',
    playerTab: '播放器',
    previousItem: '上一个文件',
    nextItem: '下一个文件',
    clearHistory: '清空历史',
    removeEntry: '移除记录',
    emptyPlaylist: '队列中暂无媒体文件',
    emptyHistory: '暂无播放历史',
    completedTag: '已播完',
  );

  /// Fills any untouched default English labels with Chinese when [locale] is `zh`,
  /// while preserving explicit caller-provided overrides.
  VideoLabels localizedFor(Locale? locale) {
    if (locale?.languageCode != 'zh') return this;
    String pick(String value, String def, String zhVal) =>
        value == def ? zhVal : value;
    return VideoLabels(
      play: pick(play, _defaults.play, zh.play),
      pause: pick(pause, _defaults.pause, zh.pause),
      backward: pick(backward, _defaults.backward, zh.backward),
      forward: pick(forward, _defaults.forward, zh.forward),
      loop: pick(loop, _defaults.loop, zh.loop),
      loopSingle: pick(loopSingle, _defaults.loopSingle, zh.loopSingle),
      loopOff: pick(loopOff, _defaults.loopOff, zh.loopOff),
      speed: pick(speed, _defaults.speed, zh.speed),
      volume: pick(volume, _defaults.volume, zh.volume),
      subtitles: pick(subtitles, _defaults.subtitles, zh.subtitles),
      subtitleOff: pick(subtitleOff, _defaults.subtitleOff, zh.subtitleOff),
      filters: pick(filters, _defaults.filters, zh.filters),
      resetFilters: pick(resetFilters, _defaults.resetFilters, zh.resetFilters),
      abLoop: pick(abLoop, _defaults.abLoop, zh.abLoop),
      abClear: pick(abClear, _defaults.abClear, zh.abClear),
      screenshot: pick(screenshot, _defaults.screenshot, zh.screenshot),
      audioOnly: pick(audioOnly, _defaults.audioOnly, zh.audioOnly),
      seekMode: pick(seekMode, _defaults.seekMode, zh.seekMode),
      fullscreen: pick(fullscreen, _defaults.fullscreen, zh.fullscreen),
      pin: pick(pin, _defaults.pin, zh.pin),
      unpin: pick(unpin, _defaults.unpin, zh.unpin),
      info: pick(info, _defaults.info, zh.info),
      frameStepForward: pick(
        frameStepForward,
        _defaults.frameStepForward,
        zh.frameStepForward,
      ),
      frameStepBackward: pick(
        frameStepBackward,
        _defaults.frameStepBackward,
        zh.frameStepBackward,
      ),
      pip: pick(pip, _defaults.pip, zh.pip),
      audio: pick(audio, _defaults.audio, zh.audio),
      audioOff: pick(audioOff, _defaults.audioOff, zh.audioOff),
      more: pick(more, _defaults.more, zh.more),
      muted: pick(muted, _defaults.muted, zh.muted),
      brightness: pick(brightness, _defaults.brightness, zh.brightness),
      contrast: pick(contrast, _defaults.contrast, zh.contrast),
      saturation: pick(saturation, _defaults.saturation, zh.saturation),
      reset: pick(reset, _defaults.reset, zh.reset),
      subSize: pick(subSize, _defaults.subSize, zh.subSize),
      subBg: pick(subBg, _defaults.subBg, zh.subBg),
      subBottom: pick(subBottom, _defaults.subBottom, zh.subBottom),
      subLargeYellow: pick(
        subLargeYellow,
        _defaults.subLargeYellow,
        zh.subLargeYellow,
      ),
      cannotPlay: pick(cannotPlay, _defaults.cannotPlay, zh.cannotPlay),
      retry: pick(retry, _defaults.retry, zh.retry),
      buffering: pick(buffering, _defaults.buffering, zh.buffering),
      switchToRossi: pick(
        switchToRossi,
        _defaults.switchToRossi,
        zh.switchToRossi,
      ),
      switchToFushi: pick(
        switchToFushi,
        _defaults.switchToFushi,
        zh.switchToFushi,
      ),
      switchToWebView: pick(
        switchToWebView,
        _defaults.switchToWebView,
        zh.switchToWebView,
      ),
      untransferableBlob: pick(
        untransferableBlob,
        _defaults.untransferableBlob,
        zh.untransferableBlob,
      ),
      untransferableDrm: pick(
        untransferableDrm,
        _defaults.untransferableDrm,
        zh.untransferableDrm,
      ),
      untransferableMse: pick(
        untransferableMse,
        _defaults.untransferableMse,
        zh.untransferableMse,
      ),
      untransferableMedia: pick(
        untransferableMedia,
        _defaults.untransferableMedia,
        zh.untransferableMedia,
      ),
      noBytes: pick(noBytes, _defaults.noBytes, zh.noBytes),
      notAvailable: pick(notAvailable, _defaults.notAvailable, zh.notAvailable),
      duration: pick(duration, _defaults.duration, zh.duration),
      position: pick(position, _defaults.position, zh.position),
      size: pick(size, _defaults.size, zh.size),
      rotation: pick(rotation, _defaults.rotation, zh.rotation),
      dar: pick(dar, _defaults.dar, zh.dar),
      fps: pick(fps, _defaults.fps, zh.fps),
      bitrate: pick(bitrate, _defaults.bitrate, zh.bitrate),
      videoCodec: pick(videoCodec, _defaults.videoCodec, zh.videoCodec),
      audioCodec: pick(audioCodec, _defaults.audioCodec, zh.audioCodec),
      avDrift: pick(avDrift, _defaults.avDrift, zh.avDrift),
      loopMode: pick(loopMode, _defaults.loopMode, zh.loopMode),
      playbackRate: pick(playbackRate, _defaults.playbackRate, zh.playbackRate),
      abRange: pick(abRange, _defaults.abRange, zh.abRange),
      sidecarSubtitles: pick(
        sidecarSubtitles,
        _defaults.sidecarSubtitles,
        zh.sidecarSubtitles,
      ),
      playlist: pick(playlist, _defaults.playlist, zh.playlist),
      history: pick(history, _defaults.history, zh.history),
      playerTab: pick(playerTab, _defaults.playerTab, zh.playerTab),
      previousItem: pick(previousItem, _defaults.previousItem, zh.previousItem),
      nextItem: pick(nextItem, _defaults.nextItem, zh.nextItem),
      clearHistory: pick(clearHistory, _defaults.clearHistory, zh.clearHistory),
      removeEntry: pick(removeEntry, _defaults.removeEntry, zh.removeEntry),
      emptyPlaylist: pick(
        emptyPlaylist,
        _defaults.emptyPlaylist,
        zh.emptyPlaylist,
      ),
      emptyHistory: pick(emptyHistory, _defaults.emptyHistory, zh.emptyHistory),
      completedTag: pick(completedTag, _defaults.completedTag, zh.completedTag),
    );
  }
}

class ActiveVideoScope {
  ActiveVideoScope._();

  static final ActiveVideoScope instance = ActiveVideoScope._();

  final ValueNotifier<ReaderVideoController?> _controller =
      ValueNotifier<ReaderVideoController?>(null);

  ValueListenable<ReaderVideoController?> get listenable => _controller;

  ReaderVideoController? get controller => _controller.value;
  String? get mediaIdentity => _mediaIdentity;

  bool get hasTarget => _controller.value != null;

  bool get seekModeActive => _controller.value?.snapshot.seekMode ?? false;

  final StreamController<String> _uiActions =
      StreamController<String>.broadcast();

  ValueChanged<String>? _onUiAction;
  VoidCallback? _onExport;
  String? _mediaIdentity;

  Stream<String> get uiActions => _uiActions.stream;

  void publishUiAction(String actionId) {
    _onUiAction?.call(actionId);
    if (!_uiActions.isClosed) _uiActions.add(actionId);
  }

  void claim(
    ReaderVideoController controller, {
    ValueChanged<String>? onUiAction,
    VoidCallback? onExport,
    String? mediaIdentity,
  }) {
    _onUiAction = onUiAction;
    _onExport = onExport;
    _mediaIdentity = mediaIdentity;
    _controller.value = controller;
  }

  void updateMediaIdentity(
    ReaderVideoController controller,
    String mediaIdentity,
  ) {
    if (!identical(_controller.value, controller)) return;
    _mediaIdentity = mediaIdentity;
  }

  ReaderPlaybackHandoff? export() {
    final controller = _controller.value;
    final identity = _mediaIdentity;
    if (controller == null ||
        identity == null ||
        controller.isDisposed ||
        controller.transport == null ||
        controller.snapshot.phase == VideoEnginePhase.idle ||
        controller.snapshot.phase == VideoEnginePhase.failed) {
      return null;
    }
    _onExport?.call();
    _onUiAction = null;
    _onExport = null;
    _mediaIdentity = null;
    _controller.value = null;
    return ReaderPlaybackHandoff(
      mediaIdentity: identity,
      payload: controller,
      onRelease: (payload) async {
        final staleController = payload as ReaderVideoController;
        final staleTransport = staleController.transport;
        staleController.dispose();
        await staleTransport?.close();
      },
    );
  }

  void release(ReaderVideoController controller) {
    if (!identical(_controller.value, controller)) return;
    _onUiAction = null;
    _onExport = null;
    _mediaIdentity = null;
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
