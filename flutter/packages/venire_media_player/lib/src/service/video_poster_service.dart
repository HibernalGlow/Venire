/// Video poster capture service and host-decoupled screenshot path builder.
library;

import 'dart:async';
import 'dart:collection';
import 'dart:io';
import 'dart:typed_data';

import 'package:media_kit/media_kit.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:venire_media_player/src/controller/media_kit_runtime.dart';

typedef ScreenshotDirectoryResolver = Future<String> Function();

class VideoPoster {
  const VideoPoster({required this.bytes, required this.path});

  final Uint8List bytes;
  final String path;
}

class VideoPosterService {
  VideoPosterService({
    this.captureAt = const Duration(milliseconds: 500),
    this.cacheDirResolver,
  });

  static final VideoPosterService instance = VideoPosterService();

  final Duration captureAt;
  final ScreenshotDirectoryResolver? cacheDirResolver;

  static const int _memoryCacheEntries = 64;
  final LinkedHashMap<String, Uint8List> _memory =
      LinkedHashMap<String, Uint8List>();
  final Map<String, Future<Uint8List?>> _inFlight =
      <String, Future<Uint8List?>>{};

  Player? _player;
  Future<void> _tail = Future<void>.value();
  Timer? _idleDispose;
  int _serial = 0;

  Future<String> _cacheDir() async {
    final resolver = cacheDirResolver;
    final dirPath = resolver != null
        ? await resolver()
        : p.join((await getTemporaryDirectory()).path, 'venire-video-posters');
    final dir = Directory(dirPath);
    if (!await dir.exists()) await dir.create(recursive: true);
    return dir.path;
  }

  static String cacheKeyFor(String path, int mtimeMs, int size) =>
      '${sha1ish('$path|$mtimeMs|$size')}.jpg';

  Future<Uint8List?> posterForFile(String videoPath) async {
    final file = File(videoPath);
    if (!await file.exists()) return null;
    final stat = await file.stat();
    final key = cacheKeyFor(
      videoPath,
      stat.modified.millisecondsSinceEpoch,
      stat.size,
    );

    final mem = _memory[key];
    if (mem != null) return mem;

    final dir = await _cacheDir();
    final disk = File(p.join(dir, key));
    if (await disk.exists()) {
      try {
        final bytes = await disk.readAsBytes();
        if (bytes.isNotEmpty) {
          _remember(key, bytes);
          return bytes;
        }
      } on FileSystemException {
        // Ignore partial cache file and regenerate.
      }
    }

    final pending = _inFlight[key];
    if (pending != null) return pending;

    final work = _capture(videoPath, key, disk);
    _inFlight[key] = work;
    try {
      return await work;
    } finally {
      _inFlight.remove(key);
    }
  }

  Future<Uint8List?> posterForBytes({
    required String identityKey,
    required Future<Uint8List> Function() readBytes,
  }) async {
    if (_memory[identityKey] != null) return _memory[identityKey];
    final dir = await _cacheDir();
    final disk = File(p.join(dir, '$identityKey.jpg'));
    if (await disk.exists() && await disk.length() > 0) {
      final bytes = await disk.readAsBytes();
      _remember(identityKey, bytes);
      return bytes;
    }
    final work = _serialize(() async {
      final temp = File(p.join(dir, '.tmp_${_serial++}.bin'));
      try {
        await temp.writeAsBytes(await readBytes(), flush: true);
        final bytes = await _captureBytes(temp.path);
        if (bytes != null) await disk.writeAsBytes(bytes, flush: true);
        return bytes;
      } finally {
        try {
          await temp.delete();
        } catch (_) {
          // Best-effort temporary file cleanup.
        }
      }
    });
    _inFlight[identityKey] = work;
    try {
      return await work;
    } finally {
      _inFlight.remove(identityKey);
    }
  }

  Future<Uint8List?> _capture(String videoPath, String key, File disk) =>
      _serialize(() async {
        final bytes = await _captureBytes(videoPath);
        if (bytes != null) {
          try {
            await disk.writeAsBytes(bytes, flush: true);
          } on FileSystemException {
            // Ignore partial cache file and regenerate.
          }
          _remember(key, bytes);
        }
        return bytes;
      });

  Future<Uint8List?> _serialize(Future<Uint8List?> Function() work) {
    final next = _tail.then((_) => work());
    _tail = next.then<void>((_) {}, onError: (_) {});
    unawaited(next.whenComplete(_armIdleDispose));
    return next;
  }

  void _armIdleDispose() {
    _idleDispose?.cancel();
    _idleDispose = Timer(const Duration(seconds: 60), () async {
      final player = _player;
      _player = null;
      await player?.dispose();
    });
  }

  Future<Uint8List?> _captureBytes(String videoPath) async {
    initializeVenireMediaKit();
    final player = _player ??= Player(
      configuration: const PlayerConfiguration(title: 'venire-video-poster'),
    );
    try {
      final native = player.platform;
      if (native is NativePlayer) {
        await native.setProperty('vid', 'auto');
      }
      await player.open(Media(_uri(videoPath)), play: false);
      await player.stream.duration
          .firstWhere((d) => d > Duration.zero)
          .timeout(const Duration(seconds: 5));
      final target = captureAt < player.state.duration
          ? captureAt
          : player.state.duration ~/ 4;
      await player.seek(target);
      await player.stream.videoParams
          .firstWhere((v) => (v.w ?? 0) > 0)
          .timeout(const Duration(seconds: 5));
      for (var attempt = 0; attempt < 4; attempt++) {
        final shot = await player.screenshot();
        if (shot != null && shot.isNotEmpty) return shot;
        await Future<void>.delayed(const Duration(milliseconds: 150));
      }
      return null;
    } catch (_) {
      return null;
    } finally {
      try {
        await player.stop();
      } catch (_) {}
    }
  }

  String _uri(String path) => 'file://${Uri.file(path).path}';

  void _remember(String key, Uint8List bytes) {
    _memory[key] = bytes;
    while (_memory.length > _memoryCacheEntries) {
      _memory.remove(_memory.keys.first);
    }
  }

  Future<void> shutdown() async {
    _idleDispose?.cancel();
    final player = _player;
    _player = null;
    await player?.dispose();
  }
}

/// Host-configurable screenshot path registry.
class VideoScreenshotPaths {
  VideoScreenshotPaths._();

  static ScreenshotDirectoryResolver? defaultDirectoryResolver;

  static Future<String> nextPath({
    String ext = 'png',
    ScreenshotDirectoryResolver? directoryResolver,
  }) async {
    final resolver = directoryResolver ?? defaultDirectoryResolver;
    final String base;
    if (resolver != null) {
      base = await resolver();
    } else {
      final docs = await getApplicationDocumentsDirectory();
      base = docs.path;
    }
    final dir = Directory(p.join(base, 'video_screenshots'));
    if (!await dir.exists()) await dir.create(recursive: true);
    final now = DateTime.now();
    String two(int v) => v.toString().padLeft(2, '0');
    return p.join(
      dir.path,
      'screenshot_${now.year}-${two(now.month)}-${two(now.day)}'
      '_${two(now.hour)}-${two(now.minute)}-${two(now.second)}.$ext',
    );
  }
}

Future<String> nextVideoScreenshotPath({
  String ext = 'png',
  ScreenshotDirectoryResolver? directoryResolver,
}) => VideoScreenshotPaths.nextPath(
  ext: ext,
  directoryResolver: directoryResolver,
);

String sha1ish(String input) {
  var h1 = 0x67452301;
  var h2 = 0xefcdab89;
  for (final unit in input.codeUnits) {
    h1 = (h1 * 31 + unit) & 0x7FFFFFFF;
    h2 = (h2 * 37 + (unit ^ h1)) & 0x7FFFFFFF;
  }
  return '${h1.toRadixString(16).padLeft(8, '0')}${h2.toRadixString(16).padLeft(8, '0')}';
}
