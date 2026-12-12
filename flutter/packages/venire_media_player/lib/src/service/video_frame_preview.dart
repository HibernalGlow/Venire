/// Hover/scrub frame preview provider with ordered tolerance cache and dedicated decoder.
library;

import 'dart:async';
import 'dart:collection';
import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';

class VideoFramePreview {
  const VideoFramePreview({required this.at, required this.filePath});

  final Duration at;
  final String filePath;
}

/// Ordered frame cache indexed by quantized microseconds.
class VideoFrameCache {
  VideoFrameCache({this.maxEntries = 100});

  final int maxEntries;
  final SplayTreeMap<int, VideoFramePreview> _byMicros =
      SplayTreeMap<int, VideoFramePreview>();

  int get length => _byMicros.length;

  static int quantizeMicros(Duration at) =>
      (at.inMicroseconds ~/ 500000) * 500000;

  void put(Duration at, String filePath) {
    final key = quantizeMicros(at);
    _byMicros[key] = VideoFramePreview(at: at, filePath: filePath);
    while (_byMicros.length > maxEntries) {
      _byMicros.remove(_byMicros.firstKey());
    }
  }

  VideoFramePreview? nearest({
    required Duration target,
    Duration tolerance = const Duration(milliseconds: 1500),
  }) {
    if (_byMicros.isEmpty) return null;
    final key = quantizeMicros(target);
    final exact = _byMicros[key];
    if (exact != null && (target - exact.at).abs() <= tolerance) return exact;
    final pastKey = _byMicros.lastKeyBefore(key);
    if (pastKey != null) {
      final past = _byMicros[pastKey];
      if (past != null && target - past.at <= tolerance) return past;
    }
    final futureKey = _byMicros.firstKeyAfter(key);
    if (futureKey != null) {
      final future = _byMicros[futureKey];
      if (future != null && future.at - target <= tolerance) return future;
    }
    return null;
  }

  void clear() => _byMicros.clear();
}

class _SingleSlotScheduler {
  bool _busy = false;
  Duration? _pending;
  Completer<void>? _idle;

  Future<void> get idle => _idle?.future ?? Future<void>.value();

  Future<void> request(
    Duration at,
    Future<void> Function(Duration) work,
  ) async {
    if (_busy) {
      _pending = at;
      return;
    }
    _busy = true;
    _idle = Completer<void>();
    try {
      Duration? next = at;
      while (next != null) {
        await work(next);
        next = _pending;
        _pending = null;
      }
    } finally {
      _pending = null;
      _busy = false;
      _idle!.complete();
    }
  }
}

/// Provides seek-strip preview frames via a dedicated off-main transport.
class VideoFramePreviewProvider {
  VideoFramePreviewProvider({
    required VideoTransport Function() createPreviewTransport,
    VideoFrameCache? cache,
    this.cacheDirOverride,
    this.cacheDirectoryResolver,
    this.idleDispose = const Duration(minutes: 1),
  }) : _createTransport = createPreviewTransport,
       cache = cache ?? VideoFrameCache();

  final VideoTransport Function() _createTransport;
  final VideoFrameCache cache;
  final String? cacheDirOverride;
  final Future<String> Function()? cacheDirectoryResolver;
  final Duration idleDispose;

  static const Duration _openTimeout = Duration(seconds: 5);
  static const Duration _seekTimeout = Duration(seconds: 3);
  static const Duration _screenshotTimeout = Duration(seconds: 2);
  static const Duration _pollInterval = Duration(milliseconds: 40);
  static const Duration _shotRetryInterval = Duration(milliseconds: 120);
  static const Duration _seekTolerance = Duration(milliseconds: 400);

  final _SingleSlotScheduler _scheduler = _SingleSlotScheduler();
  Future<Directory>? _directory;
  bool _disposed = false;
  int _seq = 0;
  int _sourceGeneration = 0;
  String? _sourceUri;
  String? _readyUri;
  String? _brokenUri;
  VideoTransport? _grabber;
  Timer? _idleTimer;

  void setSource(String uri) {
    if (_disposed || uri == _sourceUri) return;
    _sourceUri = uri;
    _sourceGeneration++;
    _brokenUri = null;
    cache.clear();
    unawaited(_releaseGrabber());
  }

  Future<Directory> _createCacheDir() async {
    final path = cacheDirOverride ?? await cacheDirectoryResolver?.call();
    final base = path == null ? await getTemporaryDirectory() : Directory(path);
    await base.create(recursive: true);
    return base.createTemp('venire-video-previews-');
  }

  Future<VideoFramePreview?> request(Duration at) async {
    if (_disposed) return null;
    final hit = cache.nearest(target: at);
    if (hit != null) return hit;
    if (_sourceUri == null || _brokenUri == _sourceUri) return null;
    final Directory dir;
    try {
      dir = await (_directory ??= _createCacheDir());
    } on FileSystemException {
      return null;
    }
    if (_disposed) return null;
    final generation = _sourceGeneration;
    unawaited(
      _scheduler.request(at, (target) async {
        final path = await _decode(generation, target, dir);
        if (path != null) cache.put(target, path);
        if (!_disposed) _armIdleDispose();
      }),
    );
    return null;
  }

  bool _isStale(int generation) => _disposed || generation != _sourceGeneration;

  Future<String?> _decode(
    int generation,
    Duration target,
    Directory dir,
  ) async {
    try {
      final grabber = await _ensureGrabber(generation);
      if (grabber == null || _isStale(generation)) return null;
      await grabber.seek(target);
      if (!await _awaitSeekLanded(grabber, generation, target) ||
          _isStale(generation)) {
        return null;
      }
      final path = p.join(dir.path, 'f${_seq++}.jpg');
      final watch = Stopwatch()..start();
      while (watch.elapsed < _screenshotTimeout) {
        if (_isStale(generation)) return null;
        final shot = await grabber.screenshot(path);
        if (shot != null) return _isStale(generation) ? null : shot;
        await Future<void>.delayed(_shotRetryInterval);
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<VideoTransport?> _ensureGrabber(int generation) async {
    final uri = _sourceUri;
    if (uri == null) return null;
    final existing = _grabber;
    if (existing != null && _readyUri == uri) return existing;
    await _releaseGrabber();
    if (_isStale(generation)) return null;
    final grabber = _createTransport();
    _grabber = grabber;
    try {
      await grabber.open(uri, options: const VideoOpenOptions(autoplay: false));
    } catch (_) {
      return _failGrabber(uri);
    }
    if (_isStale(generation)) {
      await _releaseGrabber();
      return null;
    }
    var ready = await _awaitDuration(grabber, generation);
    if (!ready && !_isStale(generation)) {
      try {
        await grabber.open(
          uri,
          options: const VideoOpenOptions(autoplay: false),
        );
        ready = await _awaitDuration(grabber, generation);
      } catch (_) {
        ready = false;
      }
    }
    if (!ready) {
      if (_isStale(generation)) return null;
      return _failGrabber(uri);
    }
    if (_isStale(generation)) {
      await _releaseGrabber();
      return null;
    }
    _readyUri = uri;
    return grabber;
  }

  Future<VideoTransport?> _failGrabber(String uri) async {
    _brokenUri = uri;
    await _releaseGrabber();
    return null;
  }

  Future<void> _releaseGrabber() async {
    _idleTimer?.cancel();
    _idleTimer = null;
    final grabber = _grabber;
    _grabber = null;
    _readyUri = null;
    if (grabber == null) return;
    try {
      await grabber.close();
    } catch (_) {}
  }

  void _armIdleDispose() {
    _idleTimer?.cancel();
    _idleTimer = Timer(idleDispose, () => unawaited(_releaseGrabber()));
  }

  Future<bool> _awaitDuration(VideoTransport grabber, int generation) async {
    final watch = Stopwatch()..start();
    while (watch.elapsed < _openTimeout) {
      if (_isStale(generation)) return false;
      if (grabber.duration > Duration.zero) return true;
      if (grabber.failureReason != null) return false;
      await Future<void>.delayed(_pollInterval);
    }
    return false;
  }

  Future<bool> _awaitSeekLanded(
    VideoTransport grabber,
    int generation,
    Duration target,
  ) async {
    final watch = Stopwatch()..start();
    while (watch.elapsed < _seekTimeout) {
      if (_isStale(generation)) return false;
      if ((grabber.position - target).abs() <= _seekTolerance) return true;
      await Future<void>.delayed(_pollInterval);
    }
    return false;
  }

  VideoFramePreview? peek(Duration at) => cache.nearest(target: at);

  Future<void> dispose() async {
    _disposed = true;
    _sourceGeneration++;
    cache.clear();
    await _scheduler.idle;
    await _releaseGrabber();
    final directory = _directory;
    if (directory == null) return;
    try {
      await (await directory).delete(recursive: true);
    } on FileSystemException {
      // Directory already reclaimed by OS.
    }
  }
}

/// Normalized RMS waveform amplitude strip across a video duration.
class VideoWaveformStrip {
  const VideoWaveformStrip({
    required this.samples,
    required this.duration,
    this.binSecs = 0.1,
  });

  static const VideoWaveformStrip empty = VideoWaveformStrip(
    samples: <double>[],
    duration: Duration.zero,
  );

  final List<double> samples;
  final Duration duration;
  final double binSecs;

  bool get isEmpty => samples.isEmpty;
}
