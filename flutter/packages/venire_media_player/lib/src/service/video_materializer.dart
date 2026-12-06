/// Bounded temporary disk materialization for archive video entries.
library;

import 'dart:async';
import 'dart:collection';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart' as crypto;
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

class MaterializedVideo {
  const MaterializedVideo({
    required this.filePath,
    required this.fromArchive,
    this.sizeInBytes = 0,
  });

  final String filePath;
  final bool fromArchive;
  final int sizeInBytes;

  String get uri => 'file://${Uri.file(filePath).path}';
}

class VideoMaterializer {
  VideoMaterializer({
    Duration? keepAlive,
    this.rootDirectoryProvider,
  }) : _keepAlive = keepAlive ?? const Duration(minutes: 2);

  static final VideoMaterializer shared = VideoMaterializer();

  static const int maxItemBytes = 2 * 1024 * 1024 * 1024;
  static const int maxTotalBytes = 4 * 1024 * 1024 * 1024;

  final Duration _keepAlive;
  final Future<String> Function()? rootDirectoryProvider;
  final Map<String, _CachedEntry> _entries = <String, _CachedEntry>{};
  final Map<String, Future<MaterializedVideo>> _inFlight =
      <String, Future<MaterializedVideo>>{};

  Future<String> _root() async {
    final provider = rootDirectoryProvider;
    final dirPath = provider != null
        ? await provider()
        : p.join((await getTemporaryDirectory()).path, 'venire-video-cache');
    final dir = Directory(dirPath);
    if (!await dir.exists()) await dir.create(recursive: true);
    return dir.path;
  }

  static String cacheKeyFor({
    required String sourcePath,
    required int pageIndex,
    required String entryName,
    required int size,
  }) => '${sha1Hex('$sourcePath|$entryName|$pageIndex|$size')}.bin';

  static MaterializedVideo fromFolder(String path, {int size = 0}) =>
      MaterializedVideo(filePath: path, fromArchive: false, sizeInBytes: size);

  Future<MaterializedVideo> materialize({
    required String sourcePath,
    required int pageIndex,
    required String entryName,
    required int entrySize,
    required Future<Uint8List> Function() readBytes,
  }) async {
    final root = await _root();
    final key = cacheKeyFor(
      sourcePath: sourcePath,
      pageIndex: pageIndex,
      entryName: entryName,
      size: entrySize,
    );

    final hit = _entries[key];
    if (hit != null) {
      hit.touch();
      return MaterializedVideo(
        filePath: hit.path,
        fromArchive: true,
        sizeInBytes: hit.bytes,
      );
    }

    final pending = _inFlight[key];
    if (pending != null) return pending;

    final work = _write(root, key, entryName, readBytes);
    _inFlight[key] = work;
    try {
      return await work;
    } finally {
      _inFlight.remove(key);
    }
  }

  Future<MaterializedVideo> _write(
    String root,
    String key,
    String entryName,
    Future<Uint8List> Function() readBytes,
  ) async {
    final bytes = await readBytes();
    if (bytes.lengthInBytes > maxItemBytes) {
      throw VideoMaterializeLimitExceeded(bytes.lengthInBytes, maxItemBytes);
    }
    await _evictTo(bytes.lengthInBytes);
    final path = p.join(root, '$key${p.extension(entryName)}');
    final file = File(path);
    await file.writeAsBytes(bytes, flush: true);
    _entries[key] = _CachedEntry(path: path, bytes: bytes.lengthInBytes);
    _scheduleCleanup();
    return MaterializedVideo(
      filePath: path,
      fromArchive: true,
      sizeInBytes: bytes.lengthInBytes,
    );
  }

  Future<void> _evictTo(int incomingBytes) async {
    int total() => _entries.values.fold(0, (sum, e) => sum + e.bytes);
    final byLastSeen = SplayTreeMap<int, List<_CachedEntry>>();
    for (final e in _entries.values) {
      byLastSeen.putIfAbsent(e.lastSeenMs, () => <_CachedEntry>[]).add(e);
    }
    for (final group in byLastSeen.values) {
      if (total() + incomingBytes <= maxTotalBytes) break;
      for (final entry in group) {
        await _drop(entry);
      }
    }
  }

  Future<void> _drop(_CachedEntry entry) async {
    _entries.removeWhere((_, v) => v == entry);
    try {
      await File(entry.path).delete();
    } on FileSystemException {
      // Already deleted.
    }
  }

  void _scheduleCleanup() {
    unawaited(
      Future<void>.delayed(_keepAlive * 2, () async {
        final cutoff = DateTime.now()
            .subtract(_keepAlive)
            .millisecondsSinceEpoch;
        final stale = _entries.entries
            .where((e) => e.value.lastSeenMs < cutoff)
            .toList(growable: false);
        for (final e in stale) {
          await _drop(e.value);
        }
      }),
    );
  }

  Future<void> clearAll() async {
    for (final entry in _entries.values.toList(growable: false)) {
      await _drop(entry);
    }
  }
}

class _CachedEntry {
  _CachedEntry({required this.path, required this.bytes})
    : lastSeenMs = DateTime.now().millisecondsSinceEpoch;

  final String path;
  final int bytes;
  int lastSeenMs;

  void touch() => lastSeenMs = DateTime.now().millisecondsSinceEpoch;
}

class VideoMaterializeLimitExceeded implements Exception {
  const VideoMaterializeLimitExceeded(this.actual, this.limit);

  final int actual;
  final int limit;

  @override
  String toString() => '视频条目 $actual 字节，超过单条目上限 $limit 字节';
}

String sha1Hex(String input) =>
    crypto.sha1.convert(utf8.encode(input)).toString();
