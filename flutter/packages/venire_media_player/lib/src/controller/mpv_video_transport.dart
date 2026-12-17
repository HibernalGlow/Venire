/// libmpv transport mapping [VideoTransport] and [MediaPlayerBackend] to `media_kit`.
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:fushi_video_player/fushi_video_player.dart';
import 'package:media_kit/media_kit.dart';
import 'package:media_kit_video/media_kit_video.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/model/web_media_source.dart';

class MpvKeys {
  static const hwdec = 'hwdec';
  static const deinterlace = 'deinterlace';
  static const video = 'video';
  static const vid = 'vid';
  static const speed = 'speed';
  static const mute = 'mute';
  static const loopFile = 'loop-file';
  static const abLoopA = 'ab-loop-a';
  static const abLoopB = 'ab-loop-b';
  static const brightness = 'brightness';
  static const contrast = 'contrast';
  static const saturation = 'saturation';
  static const subScale = 'sub-scale';
  static const subPos = 'sub-pos';
  static const subDelay = 'sub-delay';
  static const subColor = 'sub-color';
  static const subBackColor = 'sub-back-color';
  static const deband = 'deband';
  static const ditherDepth = 'dither-depth';
  static const audioPitchCorrection = 'audio-pitch-correction';
  static const subVisible = 'sub-visibility';
}

const Set<String> _pseudoTrackIds = <String>{'auto', 'no'};

/// Classifies libmpv log/error messages into explicit, user-readable network
/// failure reasons (HTTP 403/404/401/5xx, timeout, connection errors).
String? classifyMpvNetworkFailure(String raw) {
  final text = raw.trim();
  if (text.isEmpty) return null;
  final httpMatch = RegExp(
    r'HTTP error\s+(\d{3})(?:\s+([^\r\n]+))?',
    caseSensitive: false,
  ).firstMatch(text);
  if (httpMatch != null) {
    final code = httpMatch.group(1)!;
    final phrase = httpMatch.group(2)?.trim();
    return phrase != null && phrase.isNotEmpty
        ? 'HTTP $code $phrase'
        : 'HTTP $code';
  }
  final lower = text.toLowerCase();
  if (lower.contains('timed out') || lower.contains('timeout')) {
    return 'Network request timed out';
  }
  if (lower.contains('403 forbidden')) return 'HTTP 403 Forbidden';
  if (lower.contains('404 not found')) return 'HTTP 404 Not Found';
  if (lower.contains('401 unauthorized')) return 'HTTP 401 Unauthorized';
  if (lower.contains('connection refused')) return 'Connection refused';
  if (lower.contains('failed to resolve') ||
      lower.contains('nodename nor servname')) {
    return 'Unable to resolve media host';
  }
  return null;
}

bool isFatalMpvHttpStatus(String? failure) {
  if (failure == null) return false;
  return RegExp(
    r'^HTTP(?:\s+error)?\s+(401|403|404|410)\b',
    caseSensitive: false,
  ).hasMatch(failure.trim());
}

bool isMpvNetworkUri(String uri) {
  final lower = uri.trim().toLowerCase();
  return lower.startsWith('http://') ||
      lower.startsWith('https://') ||
      lower.startsWith('rtsp://') ||
      lower.startsWith('rtmp://') ||
      lower.startsWith('rtmps://') ||
      lower.startsWith('mms://') ||
      lower.startsWith('udp://') ||
      lower.startsWith('rtp://');
}

/// Default Rossi-compatible libmpv playback backend (preserves git HEAD Rossi semantics).
class MpvMediaPlayerBackend implements MediaPlayerBackend {
  const MpvMediaPlayerBackend({
    this.hardwareDecode = true,
    this.profile = const FushiMpvProfile.rossiDefaults(),
  });

  final bool hardwareDecode;
  final FushiMpvProfile profile;

  @override
  String get backendId => 'rossi.mpv';

  @override
  MediaBackendCapabilities get capabilities =>
      const MediaBackendCapabilities(supportsPiP: true, supportsChapters: true);

  @override
  MpvVideoTransport createTransport() =>
      MpvVideoTransport(hardwareDecode: hardwareDecode, profile: profile);
}

class MpvVideoTransport implements VideoTransport {
  MpvVideoTransport({
    Player? player,
    @visibleForTesting this._playerFactory,
    bool hardwareDecode = true,
    this.profile = const FushiMpvProfile.rossiDefaults(),
    this.prerollTimeout = const Duration(seconds: 20),
  }) : _ownsPlayer = player == null,
       _providedPlayer = player,
       _hwdec = hardwareDecode ? _defaultHwdec : 'no';

  final Player? _providedPlayer;
  final Player Function()? _playerFactory;
  Player? _ownedPlayerInstance;
  bool _playerInitialized = false;
  final bool _ownsPlayer;
  final FushiMpvProfile profile;
  final Duration prerollTimeout;
  bool _closed = false;
  Future<void>? _closing;
  int _openGeneration = 0;
  VideoController? _videoController;

  Player get _player {
    final provided = _providedPlayer;
    if (provided != null) return provided;
    _playerInitialized = true;
    return _ownedPlayerInstance ??= _playerFactory?.call() ?? Player();
  }

  NativePlayer? get _native {
    final active = _providedPlayer ?? _ownedPlayerInstance;
    if (active == null) return null;
    return active.platform is NativePlayer
        ? active.platform as NativePlayer
        : null;
  }

  String? _lastSelectedAid;
  Duration? _playableEnd;
  late final VideoAudioOutputRecovery _audioRecovery = VideoAudioOutputRecovery(
    reselectAudio: _reselectAudioAfterOutputLoss,
  );

  final StreamController<bool> _playingCtrl =
      StreamController<bool>.broadcast();
  final StreamController<Duration> _positionCtrl =
      StreamController<Duration>.broadcast();
  final StreamController<Duration> _durationCtrl =
      StreamController<Duration>.broadcast();
  final StreamController<bool> _completedCtrl =
      StreamController<bool>.broadcast();
  final StreamController<VideoEnginePhase> _phaseCtrl =
      StreamController<VideoEnginePhase>.broadcast();
  final StreamController<bool> _bufferingCtrl =
      StreamController<bool>.broadcast();

  final List<StreamSubscription<dynamic>> _subs =
      <StreamSubscription<dynamic>>[];
  VideoMetadata _metadata = VideoMetadata.unknown;
  List<VideoMediaTrack> _subtitleTracks = <VideoMediaTrack>[];
  List<VideoMediaTrack> _audioTracks = <VideoMediaTrack>[];

  final ValueNotifier<int> tracksRevision = ValueNotifier(0);
  VideoEnginePhase _phase = VideoEnginePhase.idle;
  bool _seeking = false;
  bool _buffering = false;
  Duration _bufferedPosition = Duration.zero;
  Timer? _seekClear;
  String? _failure;
  String? _lastNetworkLogError;

  String? _openUri;
  VideoOpenOptions _options = const VideoOpenOptions();
  bool _retryPending = true;
  Completer<void> _startupLatch = Completer<void>();

  static String get _defaultHwdec => Platform.isAndroid ? 'auto-safe' : 'auto';
  String _hwdec;

  VideoController get videoController => _videoController ??= VideoController(
    _player,
    configuration: VideoControllerConfiguration(hwdec: _hwdec),
  );

  @override
  Stream<bool> get playingStream => _playingCtrl.stream;
  @override
  Stream<Duration> get positionStream => _positionCtrl.stream;
  @override
  Stream<Duration> get durationStream => _durationCtrl.stream;
  @override
  Stream<bool> get completedStream => _completedCtrl.stream;
  @override
  Stream<VideoEnginePhase> get phaseStream => _phaseCtrl.stream;
  @override
  Stream<bool> get bufferingStream => _bufferingCtrl.stream;

  @override
  VideoMetadata get metadata => _metadata;
  @override
  Duration get position => _providedPlayer != null || _playerInitialized
      ? _player.state.position
      : Duration.zero;
  @override
  Duration get duration => _providedPlayer != null || _playerInitialized
      ? _effectiveDuration(_player.state.duration)
      : Duration.zero;
  @override
  Duration get bufferedPosition => _bufferedPosition;

  Duration _effectiveDuration(Duration reported) => profile.enablePlayableEndFix
      ? effectivePlayableDuration(reported: reported, playableEnd: _playableEnd)
      : reported;
  @override
  bool get isPlaying =>
      (_providedPlayer != null || _playerInitialized) && _player.state.playing;
  @override
  bool get isBuffering => _buffering;
  @override
  bool get isSeeking => _seeking;
  @override
  String? get failureReason => _failure;
  @override
  List<VideoMediaTrack> get subtitleTracks => _subtitleTracks;
  @override
  List<VideoMediaTrack> get audioTracks => _audioTracks;

  void _setPhase(VideoEnginePhase next) {
    if (_closed || _phase == next) return;
    _phase = next;
    if (!_phaseCtrl.isClosed) _phaseCtrl.add(next);
  }

  void _setBuffering(bool next) {
    if (_closed || _buffering == next) return;
    _buffering = next;
    if (!_bufferingCtrl.isClosed) _bufferingCtrl.add(next);
  }

  @override
  Future<void> open(
    String uri, {
    VideoOpenOptions options = const VideoOpenOptions(),
  }) async {
    if (_closed) return;
    final rejection = detectUntransferableSource(
      uri,
      mimeType: options.mimeType,
    );
    if (rejection != null) {
      ++_openGeneration;
      _signalStartup();
      _failure = untransferableReasonMessage(rejection);
      _setBuffering(false);
      _setPhase(VideoEnginePhase.failed);
      return;
    }
    final generation = ++_openGeneration;
    _signalStartup();
    _failure = null;
    _lastNetworkLogError = null;
    _openUri = uri;
    _options = options;
    _retryPending = true;
    _playableEnd = null;
    _lastSelectedAid = null;
    _bufferedPosition = Duration.zero;
    _setBuffering(false);
    _audioRecovery.reset();
    _startupLatch = Completer<void>();
    _setPhase(VideoEnginePhase.opening);
    _subscribe();

    _hwdec = options.hardwareDecode ? _defaultHwdec : 'no';
    try {
      final video = _videoController;
      if (video != null) await video.platform.future;
      if (_closed || generation != _openGeneration) return;
      await _set(MpvKeys.hwdec, _hwdec);
      await _set(MpvKeys.deinterlace, options.deinterlace ? 'yes' : 'no');
      if (profile.enableAudioRecovery || profile.audioPitchCorrection) {
        await _set(
          MpvKeys.audioPitchCorrection,
          profile.audioPitchCorrection ? 'yes' : 'no',
        );
      }
      if (profile.deband) await _set(MpvKeys.deband, 'yes');
      if (profile.dither) await _set(MpvKeys.ditherDepth, 'auto');
      if (isMpvNetworkUri(uri)) {
        await _set('cache', 'yes');
        await _set('cache-secs', '30');
        await _set('demuxer-max-bytes', '64MiB');
        await _set('demuxer-max-back-bytes', '16MiB');
        await _set('network-timeout', '20');
      }
      await _player.open(
        Media(uri, httpHeaders: options.headers),
        play: options.autoplay,
      );
    } catch (e) {
      _failure = classifyMpvNetworkFailure(e.toString()) ?? e.toString();
      _setPhase(VideoEnginePhase.failed);
      return;
    }

    if (_closed || generation != _openGeneration || _failure != null) return;
    await setVolume(options.volume);
    await setMuted(options.muted);
    await setRate(options.rate);
    await setVideoEnabled(!options.audioOnly);
    final resume = options.resumeAt;
    if (resume != null && resume > Duration.zero) await seek(resume);
    _setPhase(VideoEnginePhase.prerolling);
    unawaited(_awaitFirstFrame(generation));
  }

  Future<void> _awaitFirstFrame(
    int generation, {
    bool allowRetry = true,
  }) async {
    bool current() => !_closed && generation == _openGeneration;
    if (!current()) return;
    try {
      await _startupLatch.future.timeout(prerollTimeout);
    } on TimeoutException {
      if (!current()) return;
      if (isFatalMpvHttpStatus(_lastNetworkLogError)) {
        _failure ??= _lastNetworkLogError;
        _setBuffering(false);
        _setPhase(VideoEnginePhase.failed);
        return;
      }
      final uri = _retryableUri(allowRetry: allowRetry);
      if (uri != null) {
        _retryPending = false;
        try {
          await _player.open(
            Media(uri, httpHeaders: _options.headers),
            play: _options.autoplay,
          );
        } catch (e) {
          _failure = classifyMpvNetworkFailure(e.toString()) ?? e.toString();
          _setBuffering(false);
          _setPhase(VideoEnginePhase.failed);
          return;
        }
        await _awaitFirstFrame(generation, allowRetry: false);
        return;
      }
      _failure ??=
          _lastNetworkLogError ?? 'Timed out waiting for first video frame';
      _setBuffering(false);
      _setPhase(VideoEnginePhase.failed);
      return;
    }
    if (!current() || _phase == VideoEnginePhase.failed) return;
    await _refreshMetadata();
    if (current()) _setPhase(VideoEnginePhase.ready);
  }

  String? _retryableUri({required bool allowRetry}) =>
      allowRetry && _retryPending && _openUri != null ? _openUri : null;

  void _signalStartup() {
    if (!_startupLatch.isCompleted) _startupLatch.complete();
  }

  void _subscribe() {
    if (_subs.isNotEmpty) return;
    _subs.add(
      _player.stream.log.listen((entry) {
        if (_closed) return;
        final classified = classifyMpvNetworkFailure(entry.text);
        if (classified != null) {
          _lastNetworkLogError = classified;
          if (isFatalMpvHttpStatus(classified) &&
              (_phase == VideoEnginePhase.opening ||
                  _phase == VideoEnginePhase.prerolling)) {
            _failure = classified;
            _setBuffering(false);
            _setPhase(VideoEnginePhase.failed);
            _signalStartup();
          }
        }
      }),
    );
    _subs.add(
      _player.stream.error.listen((e) {
        if (e.isEmpty) return;
        if (e.startsWith('Error writing screenshot') ||
            e.startsWith('Taking screenshot failed')) {
          return;
        }
        if (profile.enableAudioRecovery && isVideoAudioOutputLostMessage(e)) {
          _audioRecovery.onPlayerError(e);
          return;
        }
        _failure = _lastNetworkLogError ?? classifyMpvNetworkFailure(e) ?? e;
        _setBuffering(false);
        _setPhase(VideoEnginePhase.failed);
        _signalStartup();
      }),
    );
    _subs.add(
      _player.stream.buffering.listen((value) {
        if (_closed) return;
        _setBuffering(value);
      }),
    );
    _subs.add(
      _player.stream.buffer.listen((buffered) {
        if (_closed) return;
        _bufferedPosition = buffered;
      }),
    );
    _subs.add(
      _player.stream.audioDevices.listen((_) {
        if (profile.enableAudioRecovery) {
          _audioRecovery.onAudioDevicesChanged();
        }
      }),
    );
    _subs.add(_player.stream.playing.listen((v) => _playingCtrl.add(v)));
    _subs.add(
      _player.stream.position.listen((v) {
        final end = _playableEnd;
        if (end != null &&
            playableEndContradictedByPosition(position: v, playableEnd: end)) {
          _playableEnd = null;
          final raw = _player.state.duration;
          _durationCtrl.add(raw);
          _metadata = _copyMeta(duration: raw);
        }
        _positionCtrl.add(v);
        if (v > Duration.zero) _signalStartup();
        if (_seeking) {
          _seekClear?.cancel();
          _seekClear = Timer(const Duration(milliseconds: 120), () {
            _seeking = false;
          });
        }
      }),
    );
    _subs.add(
      _player.stream.duration.listen((v) {
        final effective = _effectiveDuration(v);
        _durationCtrl.add(effective);
        if (effective > Duration.zero) _signalStartup();
        _metadata = _copyMeta(duration: effective);
      }),
    );
    _subs.add(_player.stream.completed.listen(_completedCtrl.add));
    _subs.add(_player.stream.tracks.listen((_) => _refreshTracks()));
    _subs.add(_player.stream.track.listen((_) => _refreshTracks()));
    _subs.add(
      _player.stream.videoParams.listen((p) {
        final w = p.w ?? 0;
        final h = p.h ?? 0;
        if (w == 0 || h == 0) return;
        _signalStartup();
        final par = p.par ?? 1.0;
        final sar = VideoMetadata.normalizeSar((par * 1000).round(), 1000);
        _metadata = _copyMeta(
          width: w,
          height: h,
          sarNum: sar.$1,
          sarDen: sar.$2,
          rotate: p.rotate?.round(),
        );
      }),
    );
    _subs.add(
      _player.stream.audioBitrate.listen((b) {
        if (b == null) return;
        _metadata = _copyMeta(bitrateKbps: b.round());
      }),
    );
  }

  void _refreshTracks() {
    if (_closed) return;
    final tracks = _player.state.tracks;
    _subtitleTracks = tracks.subtitle
        .where((t) => !_pseudoTrackIds.contains(t.id))
        .map(
          (t) => VideoMediaTrack(
            id: t.id,
            title: t.title ?? t.language ?? t.id,
            language: t.language,
            external: t.uri || t.data,
            selected: _player.state.track.subtitle.id == t.id,
          ),
        )
        .toList(growable: false);
    _audioTracks = tracks.audio
        .where((t) => !_pseudoTrackIds.contains(t.id))
        .map(
          (t) => VideoMediaTrack(
            id: t.id,
            title: t.title ?? t.language ?? t.id,
            language: t.language,
            selected: _player.state.track.audio.id == t.id,
          ),
        )
        .toList(growable: false);
    final selectedAid = _player.state.track.audio.id;
    if (!_pseudoTrackIds.contains(selectedAid) && selectedAid.isNotEmpty) {
      _lastSelectedAid = selectedAid;
    }
    if (profile.enablePlayableEndFix && _native != null) {
      unawaited(_refreshPlayableEnd(_openGeneration));
    }
    tracksRevision.value++;
  }

  Future<void> _refreshPlayableEnd(int generation) async {
    final raw = await _get('track-list');
    if (_closed || generation != _openGeneration || raw == null) return;
    final micros = playableEndMicrosFromTrackList(raw);
    if (micros == null) return;
    final nextEnd = Duration(microseconds: micros);
    if (_playableEnd == nextEnd) return;
    _playableEnd = nextEnd;
    final effective = _effectiveDuration(_player.state.duration);
    if (!_durationCtrl.isClosed) _durationCtrl.add(effective);
    _metadata = _copyMeta(duration: effective);
  }

  Future<VideoAudioRecoveryAttempt> _reselectAudioAfterOutputLoss() async {
    if (_closed || _native == null) {
      return VideoAudioRecoveryAttempt.notApplicable;
    }
    final generation = _openGeneration;
    final fallback = _audioTracks.isNotEmpty ? _audioTracks.first.id : null;
    final target = videoAudioRecoveryTargetAid(
      _player.state.track.audio.id,
      _lastSelectedAid ?? fallback,
    );
    if (target == null) return VideoAudioRecoveryAttempt.notApplicable;
    final currentAid = (await _get('aid'))?.trim();
    if (_closed || generation != _openGeneration) {
      return VideoAudioRecoveryAttempt.notApplicable;
    }
    if (currentAid == 'no') {
      await _set('aid', target);
      await Future<void>.delayed(const Duration(milliseconds: 500));
      if (_closed || generation != _openGeneration) {
        return VideoAudioRecoveryAttempt.notApplicable;
      }
    }
    final ao = (await _get('current-ao'))?.trim() ?? '';
    if (_closed || generation != _openGeneration) {
      return VideoAudioRecoveryAttempt.notApplicable;
    }
    return ao.isNotEmpty
        ? VideoAudioRecoveryAttempt.recovered
        : VideoAudioRecoveryAttempt.stillBroken;
  }

  VideoMetadata _copyMeta({
    Duration? duration,
    int? width,
    int? height,
    int? sarNum,
    int? sarDen,
    int? rotate,
    int? bitrateKbps,
  }) => VideoMetadata(
    duration: duration ?? _metadata.duration,
    width: width ?? _metadata.width,
    height: height ?? _metadata.height,
    frameRate: _metadata.frameRate,
    bitrateKbps: bitrateKbps ?? _metadata.bitrateKbps,
    videoCodec: _metadata.videoCodec,
    audioCodec: _metadata.audioCodec,
    chapters: _metadata.chapters,
    sarNum: sarNum ?? _metadata.sarNum,
    sarDen: sarDen ?? _metadata.sarDen,
    rotate: rotate ?? _metadata.rotate,
  );

  Future<void> _refreshMetadata() async {
    final fps = double.tryParse(await _get('container-fps') ?? '');
    final bitrate = int.tryParse(
      (await _get('bitrate') ?? '').replaceAll(RegExp(r'[^\d]'), ''),
    );
    final codec = await _get('video-codec');
    final audioCodec = await _get('audio-codec-name');
    final chapters = await _readChapters();
    _metadata = VideoMetadata(
      duration: _effectiveDuration(_player.state.duration),
      width: _metadata.width,
      height: _metadata.height,
      frameRate: fps,
      bitrateKbps: bitrate ?? _metadata.bitrateKbps,
      videoCodec: _clean(codec),
      audioCodec: _clean(audioCodec),
      chapters: chapters,
      sarNum: _metadata.sarNum,
      sarDen: _metadata.sarDen,
      rotate: _metadata.rotate,
    );
  }

  String? _clean(String? v) =>
      v == null || v.isEmpty || v == '(null)' ? null : v;

  Future<List<VideoChapter>> _readChapters() async {
    final raw = await _get('chapter-list');
    if (raw == null || raw.isEmpty || raw == '(null)') {
      return const <VideoChapter>[];
    }
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const <VideoChapter>[];
      final out = <VideoChapter>[];
      for (final item in decoded.whereType<Map>()) {
        final title = item['title'];
        if (title is! String || title.isEmpty) continue;
        final time = item['time'];
        out.add(
          VideoChapter(
            index: (item['num'] as num?)?.toInt() ?? out.length,
            title: title,
            at: Duration(
              milliseconds: (((time as num?)?.toDouble() ?? 0.0) * 1000)
                  .round(),
            ),
          ),
        );
      }
      return out;
    } on FormatException {
      return const <VideoChapter>[];
    }
  }

  Future<void> _set(String key, String value) async {
    await _cmd(<String>['set', key, value]);
  }

  Future<String?> _get(String key) async {
    final native = _native;
    if (native == null || _closed) return null;
    try {
      final value = await native.getProperty(key);
      return value == 'nil' ? null : value;
    } catch (_) {
      return null;
    }
  }

  Future<void> _cmd(List<String> args) async {
    final native = _native;
    if (native == null || _closed) return;
    try {
      await native.command(args);
    } catch (_) {}
  }

  Future<void> _safeOp(Future<void> Function() op) async {
    if (_closed) return;
    try {
      await op();
    } catch (_) {}
  }

  @override
  Future<void> play() => _safeOp(_player.play);

  @override
  Future<void> pause() => _safeOp(_player.pause);

  @override
  Future<void> playOrPause() => _safeOp(_player.playOrPause);

  @override
  Future<void> setPlaying(bool playing) =>
      _safeOp(playing ? _player.play : _player.pause);

  @override
  Future<void> seek(Duration to) async {
    if (_closed) return;
    _seeking = true;
    _seekClear?.cancel();
    _seekClear = Timer(const Duration(seconds: 2), () => _seeking = false);
    await _safeOp(() => _player.seek(to));
  }

  @override
  Future<void> seekPaused(Duration to) async {
    if (isPlaying) await pause();
    await seek(to);
  }

  @override
  Future<RelativeSeekOutcome> seekRelative(Duration delta) async {
    final total = duration;
    if (total <= Duration.zero) return RelativeSeekOutcome.noMedia;
    final next = position + delta;
    if (next < Duration.zero) {
      await seek(Duration.zero);
      return RelativeSeekOutcome.clampedToStart;
    }
    if (next > total) {
      await seek(total);
      return RelativeSeekOutcome.clampedToEnd;
    }
    await seek(next);
    return RelativeSeekOutcome.applied;
  }

  @override
  Future<void> stepFrame(int direction) =>
      _cmd(<String>[direction < 0 ? 'frame-back-step' : 'frame-step']);

  @override
  Future<void> jumpChapter(int direction) =>
      _cmd(<String>['add', 'chapter', direction < 0 ? '-1' : '1']);

  @override
  Future<void> setRate(double rate) => _safeOp(() => _player.setRate(rate));

  @override
  Future<void> setVolume(int percent) =>
      _safeOp(() => _player.setVolume(percent.clamp(0, 130).toDouble()));

  @override
  Future<void> setMuted(bool muted) => _set(MpvKeys.mute, muted ? 'yes' : 'no');

  @override
  Future<void> setLoopFile(bool enabled) =>
      _set(MpvKeys.loopFile, enabled ? 'inf' : 'no');

  @override
  Future<void> setAbLoop(VideoAbLoop? range) async {
    if (range == null) {
      await _set(MpvKeys.abLoopA, 'no');
      await _set(MpvKeys.abLoopB, 'no');
      return;
    }
    await _set(MpvKeys.abLoopA, _mpvSeconds(range.a));
    await _set(MpvKeys.abLoopB, _mpvSeconds(range.b));
  }

  static String _mpvSeconds(Duration at) =>
      (at.inMilliseconds / 1000.0).toStringAsFixed(3);

  @override
  Future<void> setFilter(VideoFilterState filter) async {
    await _set(
      MpvKeys.brightness,
      (filter.brightness - 100).clamp(-100, 100).toString(),
    );
    await _set(
      MpvKeys.contrast,
      (filter.contrast - 100).clamp(-100, 100).toString(),
    );
    await _set(
      MpvKeys.saturation,
      (filter.saturation - 100).clamp(-100, 100).toString(),
    );
  }

  @override
  Future<void> setSubtitleStyle(VideoSubtitleStyle style) async {
    await _set(MpvKeys.subScale, style.sizeEm.toStringAsFixed(2));
    await _set(
      MpvKeys.subPos,
      (100 - style.bottomPercent.clamp(0, 100)).toString(),
    );
    await _set(MpvKeys.subColor, _mpvColor(style.colorHex, 100));
    await _set(
      MpvKeys.subBackColor,
      _mpvColor('000000', style.backgroundOpacityPercent),
    );
    await _set(MpvKeys.subVisible, 'yes');
  }

  String _mpvColor(String hex, int opacityPercent) {
    final clean = hex.trim().replaceFirst(RegExp(r'^#'), '');
    final rgb = RegExp(r'^[0-9a-fA-F]{6}$').hasMatch(clean) ? clean : 'ffffff';
    final alpha = (opacityPercent.clamp(0, 100) * 255 / 100).round();
    return '#${alpha.toRadixString(16).padLeft(2, '0')}$rgb';
  }

  @override
  Future<void> setSubtitleDelay(Duration delay) =>
      _set(MpvKeys.subDelay, (delay.inMilliseconds / 1000).toStringAsFixed(3));

  @override
  Future<void> selectSubtitleTrack(String? id) async {
    if (id == null) {
      await _safeOp(() => _player.setSubtitleTrack(SubtitleTrack.no()));
      return;
    }
    final match = _subtitleTracks.where((t) => t.id == id).firstOrNull;
    final isTrackNumber = int.tryParse(id) != null;
    if (match != null && match.external && !isTrackNumber) {
      await _safeOp(
        () => _player.setSubtitleTrack(
          SubtitleTrack.uri(id, title: match.title, language: match.language),
        ),
      );
      return;
    }
    await _safeOp(
      () => _player.setSubtitleTrack(SubtitleTrack(id, null, null)),
    );
  }

  @override
  Future<void> selectAudioTrack(String? id) async {
    if (id != null && !_pseudoTrackIds.contains(id)) {
      _lastSelectedAid = id;
    }
    await _safeOp(
      () => _player.setAudioTrack(
        id == null ? AudioTrack.no() : AudioTrack(id, null, null),
      ),
    );
  }

  @override
  Future<void> addSubtitleFile(String path) async {
    if (!await File(path).exists()) return;
    await _cmd(<String>['sub-add', path]);
  }

  @override
  Future<void> setVideoEnabled(bool enabled) async {
    await _set(MpvKeys.vid, enabled ? 'auto' : 'no');
    await _set(MpvKeys.video, enabled ? 'yes' : 'no');
  }

  @override
  Future<String?> screenshot(String path) async {
    if (_closed) return null;
    try {
      final format = path.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';
      final bytes = await _player.screenshot(format: format);
      if (bytes == null || bytes.isEmpty) return null;
      final file = File(path);
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes, flush: true);
      return path;
    } catch (_) {
      return null;
    }
  }

  @override
  Future<double> avDriftMs() async {
    final raw = await _get('avsync');
    return (double.tryParse(raw ?? '') ?? 0) * 1000;
  }

  @override
  Future<void> close() => _closing ??= _close();

  Future<void> _close() async {
    _closed = true;
    ++_openGeneration;
    _options = const VideoOpenOptions();
    _openUri = null;
    _lastNetworkLogError = null;
    _audioRecovery.dispose();
    _signalStartup();
    for (final sub in _subs) {
      await sub.cancel();
    }
    _subs.clear();
    tracksRevision.dispose();
    _seekClear?.cancel();
    final activePlayer = _providedPlayer ?? _ownedPlayerInstance;
    // NativePlayer.dispose already stops the player before terminating mpv.
    // Calling stop here first makes the owned native client process stop twice
    // during teardown. Keep the explicit stop only for externally owned players.
    if (!_ownsPlayer) {
      try {
        if (activePlayer != null) await activePlayer.stop();
      } catch (_) {}
    }
    try {
      if (_ownsPlayer && _playerInitialized && activePlayer != null) {
        await activePlayer.dispose();
      }
    } catch (_) {
    } finally {
      _ownedPlayerInstance = null;
      await Future.wait<void>([
        _playingCtrl.close(),
        _positionCtrl.close(),
        _durationCtrl.close(),
        _completedCtrl.close(),
        _phaseCtrl.close(),
        _bufferingCtrl.close(),
      ]);
    }
  }
}
