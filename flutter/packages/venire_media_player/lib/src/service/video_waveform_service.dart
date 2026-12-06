/// Audio RMS waveform extraction & normalization service decoupled from native FFI.
library;

import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:venire_media_player/src/service/video_frame_preview.dart';

typedef VideoWaveformDecoder = Future<Float32List> Function({
  required String path,
  required double start,
  required double end,
  required double binSecs,
});

class VideoWaveformService {
  VideoWaveformService({this.targetBins = 180, this.decoder});

  /// Process-wide host decoder hook (e.g., Rossi wires `localVideoWavePeaks`).
  static VideoWaveformDecoder? defaultDecoder;

  static final VideoWaveformService instance = VideoWaveformService();

  final int targetBins;
  final VideoWaveformDecoder? decoder;

  static const double _minBinSecs = 0.1;
  static const int _maxCacheEntries = 24;

  final Map<String, VideoWaveformStrip> _cache = <String, VideoWaveformStrip>{};
  final Map<String, Future<VideoWaveformStrip>> _inFlight =
      <String, Future<VideoWaveformStrip>>{};

  Future<VideoWaveformStrip> stripFor(String path, Duration duration) async {
    final activeDecoder = decoder ?? defaultDecoder;
    if (activeDecoder == null || duration <= Duration.zero) {
      return VideoWaveformStrip.empty;
    }
    final file = File(path);
    final FileStat stat;
    try {
      stat = await file.stat();
    } on FileSystemException {
      return VideoWaveformStrip.empty;
    }
    if (stat.size == 0) return VideoWaveformStrip.empty;

    final key = '$path|${stat.size}|${stat.modified.millisecondsSinceEpoch}';
    final cached = _cache[key];
    if (cached != null) return cached;
    final pending = _inFlight[key];
    if (pending != null) return pending;

    final work = _build(key, path, duration, activeDecoder);
    _inFlight[key] = work;
    try {
      return await work;
    } finally {
      _inFlight.remove(key);
    }
  }

  Future<VideoWaveformStrip> _build(
    String key,
    String path,
    Duration duration,
    VideoWaveformDecoder decoder,
  ) async {
    final seconds = duration.inMicroseconds / 1e6;
    final binSecs = math.max(_minBinSecs, seconds / targetBins);
    final Float32List raw;
    try {
      raw = await decoder(
        path: path,
        start: 0.0,
        end: seconds,
        binSecs: binSecs,
      );
    } catch (_) {
      return VideoWaveformStrip.empty;
    }
    if (raw.isEmpty) return VideoWaveformStrip.empty;

    var max = 0.0;
    for (final value in raw) {
      if (value > max) max = value;
    }
    final samples = <double>[
      if (max > 0)
        for (final value in raw) (value / max).clamp(0.0, 1.0)
      else
        for (final _ in raw) 0.0,
    ];
    final strip = VideoWaveformStrip(
      samples: samples,
      duration: duration,
      binSecs: binSecs,
    );
    _cache[key] = strip;
    while (_cache.length > _maxCacheEntries) {
      _cache.remove(_cache.keys.first);
    }
    return strip;
  }

  void clearCache() => _cache.clear();
}
