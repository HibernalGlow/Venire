part of '../video_page_surface.dart';

class VideoPageTarget {
  const VideoPageTarget({
    required this.sourcePath,
    required this.entryName,
    required this.pageIndex,
    required this.progressKey,
    required this.resolveDirectPath,
    required this.readBytes,
    this.sizeBytes = 0,
    this.siblingEntryNames = const <String>[],
    this.headers = const <String, String>{},
  });

  final String sourcePath;
  final String entryName;
  final int pageIndex;
  final String progressKey;
  final Future<String?> Function() resolveDirectPath;
  final Future<Uint8List?> Function() readBytes;
  final int sizeBytes;
  final List<String> siblingEntryNames;

  /// 网络流（http/https）请求头，如 Referer / Cookie。
  final Map<String, String> headers;

  bool get playable => true;
}

bool _isNetworkPath(String path) {
  final lower = path.trim().toLowerCase();
  return lower.startsWith('http://') ||
      lower.startsWith('https://') ||
      lower.startsWith('rtsp://') ||
      lower.startsWith('rtmp://') ||
      lower.startsWith('rtmps://') ||
      lower.startsWith('mms://') ||
      lower.startsWith('udp://') ||
      lower.startsWith('rtp://');
}

class VideoPageSettings {
  const VideoPageSettings({
    this.autoplay = true,
    this.controlsPinned = false,
    this.hardwareDecode = true,
    this.minRate = 0.25,
    this.maxRate = 16,
    this.rateStep = 0.25,
    this.subtitleStyle = const VideoSubtitleStyle(),
    this.autoHideMilliseconds = 3000,
    this.volumePercent = 100,
    this.deinterlace = false,
    this.reduceMotion = false,
    this.playerBackend = MediaPlayerBackendKind.rossi,
  });

  final bool autoplay;
  final bool controlsPinned;
  final bool hardwareDecode;
  final double minRate;
  final double maxRate;
  final double rateStep;
  final VideoSubtitleStyle subtitleStyle;
  final int autoHideMilliseconds;
  final int volumePercent;
  final bool deinterlace;
  final bool reduceMotion;
  final MediaPlayerBackendKind playerBackend;
}
