import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'venire_log_hub.dart';

/// 应用构建配置（与 Flutter `debug` / `profile` / `release` 一一对应）。
enum VenireBuildConfig {
  debug,
  profile,
  release;

  static VenireBuildConfig current() {
    if (kReleaseMode) return VenireBuildConfig.release;
    if (kProfileMode) return VenireBuildConfig.profile;
    return VenireBuildConfig.debug;
  }

  static VenireBuildConfig? tryParse(String? raw) {
    return switch (raw?.trim().toLowerCase()) {
      'debug' => VenireBuildConfig.debug,
      'profile' => VenireBuildConfig.profile,
      'release' => VenireBuildConfig.release,
      _ => null,
    };
  }
}

/// 面向卡死/崩溃场景的 JSONL 持久化日志写入器。
///
/// 路径遵循 ADR-0023 Freya 共享目录规范：
/// `<freyaRoot>/logs/<app>/session_<YYYYMMDDTHHMMSS>_<buildMode>_pid<pid>.jsonl`
///
/// 每条日志以单行自包含 JSON 同步写入 OS 页缓存，warn/error 级立即 `flushSync()`，
/// 即使主线程随后彻底卡死或被强杀（SIGKILL），CLI 仍可直接读取卡死前的最后日志。
class VenireLogPersistence {
  VenireLogPersistence._({
    required this.appSlug,
    required this.buildConfig,
    required this.sessionId,
    required this.filePath,
    required RandomAccessFile sink,
  }) : _sink = sink;

  static const int defaultMaxSessionFiles = 24;

  final String appSlug;
  final VenireBuildConfig buildConfig;
  final String sessionId;
  final String filePath;
  RandomAccessFile? _sink;
  bool _closed = false;

  bool get isClosed => _closed;

  /// 解析默认的 `<freyaRoot>/logs/<app>` 目录路径。
  static String resolveDefaultLogDirectory({
    required String appName,
    Map<String, String>? environment,
  }) {
    final env = environment ?? Platform.environment;
    final slug = sanitizeAppSlug(appName);
    final freyaOverride = env['FREYA_ROOT']?.trim();
    if (freyaOverride != null && freyaOverride.isNotEmpty) {
      final base = freyaOverride.replaceAll(RegExp(r'[/\\]+$'), '');
      final root = base.endsWith('.freya') ? base : '$base/.freya';
      return '$root/logs/$slug';
    }
    if (Platform.isAndroid) {
      return '/storage/emulated/0/.freya/logs/$slug';
    }
    final home = (env['HOME'] ?? env['USERPROFILE'] ?? '').trim();
    if (home.isEmpty) {
      return '.freya/logs/$slug';
    }
    final trimmedHome = home.replaceAll(RegExp(r'[/\\]+$'), '');
    return '$trimmedHome/.freya/logs/$slug';
  }

  static String sanitizeAppSlug(String appName) {
    final lower = appName.trim().toLowerCase();
    final cleaned = lower.replaceAll(RegExp(r'[^a-z0-9_-]+'), '_');
    return cleaned.isEmpty ? 'venire' : cleaned;
  }

  /// 打开一个新的持久化日志会话；如遇文件系统异常则返回 null，绝不阻塞应用启动。
  static VenireLogPersistence? open({
    required String appName,
    VenireBuildConfig? buildConfig,
    String? logDirectory,
    int maxSessionFiles = defaultMaxSessionFiles,
    DateTime? now,
    int? processId,
  }) {
    if (kIsWeb) return null;
    try {
      final slug = sanitizeAppSlug(appName);
      final config = buildConfig ?? VenireBuildConfig.current();
      final dirPath = (logDirectory != null && logDirectory.trim().isNotEmpty)
          ? logDirectory.trim()
          : resolveDefaultLogDirectory(appName: slug);
      final dir = Directory(dirPath);
      if (!dir.existsSync()) {
        dir.createSync(recursive: true);
      }

      final ts = (now ?? DateTime.now()).toUtc();
      final stamp = _formatFileTimestamp(ts);
      final currentPid = processId ?? pid;
      final sessionId = 'session_${stamp}_${config.name}_pid$currentPid';
      final filePath = '${dir.path}${Platform.pathSeparator}$sessionId.jsonl';
      final sink = File(filePath).openSync(mode: FileMode.append);

      final persistence = VenireLogPersistence._(
        appSlug: slug,
        buildConfig: config,
        sessionId: sessionId,
        filePath: filePath,
        sink: sink,
      );
      _pruneOldSessions(dir, keep: maxSessionFiles, keepFileName: '$sessionId.jsonl');
      return persistence;
    } catch (_) {
      return null;
    }
  }

  /// 同步追加一条脱敏日志记录（JSONL）。
  void writeEntry(VenireLogEntry entry, {bool forceFlush = false}) {
    final sink = _sink;
    if (_closed || sink == null) return;
    try {
      final utc = entry.timestamp.toUtc();
      final payload = <String, Object?>{
        'id': entry.id,
        'sessionId': sessionId,
        'app': appSlug,
        'buildMode': buildConfig.name,
        'pid': pid,
        'timestamp': utc.toIso8601String(),
        'timestampMs': utc.millisecondsSinceEpoch,
        'level': entry.level.name,
        'source': entry.source.name,
        'tag': entry.tag,
        'message': entry.message,
        if (entry.error != null && entry.error!.isNotEmpty) 'error': entry.error,
        if (entry.stackTrace != null && entry.stackTrace!.isNotEmpty)
          'stackTrace': entry.stackTrace,
        if (entry.durationMs != null) 'durationMs': entry.durationMs,
      };
      sink.writeStringSync('${jsonEncode(payload)}\n');
      if (forceFlush ||
          entry.level == VenireLogLevel.warn ||
          entry.level == VenireLogLevel.error) {
        sink.flushSync();
      }
    } catch (_) {
      // 日志落盘失败时静默降级，避免引发二次异常。
    }
  }

  void flush() {
    final sink = _sink;
    if (_closed || sink == null) return;
    try {
      sink.flushSync();
    } catch (_) {}
  }

  void close() {
    if (_closed) return;
    _closed = true;
    final sink = _sink;
    _sink = null;
    if (sink == null) return;
    try {
      sink.flushSync();
      sink.closeSync();
    } catch (_) {}
  }

  static String _formatFileTimestamp(DateTime utc) {
    final y = utc.year.toString().padLeft(4, '0');
    final mo = utc.month.toString().padLeft(2, '0');
    final d = utc.day.toString().padLeft(2, '0');
    final h = utc.hour.toString().padLeft(2, '0');
    final mi = utc.minute.toString().padLeft(2, '0');
    final s = utc.second.toString().padLeft(2, '0');
    final ms = utc.millisecond.toString().padLeft(3, '0');
    return '$y$mo${d}T$h$mi${s}_$ms';
  }

  static void _pruneOldSessions(
    Directory dir, {
    required int keep,
    required String keepFileName,
  }) {
    if (keep <= 0) return;
    try {
      final files = dir
          .listSync(followLinks: false)
          .whereType<File>()
          .where((f) {
            final name = f.uri.pathSegments.isEmpty
                ? ''
                : f.uri.pathSegments.last;
            return name.startsWith('session_') && name.endsWith('.jsonl');
          })
          .toList(growable: false);
      if (files.length <= keep) return;

      final withStat = files
          .map((f) => (file: f, modified: f.statSync().modified))
          .toList(growable: false)
        ..sort((a, b) => b.modified.compareTo(a.modified));

      for (var i = keep; i < withStat.length; i++) {
        final candidate = withStat[i].file;
        final name = candidate.uri.pathSegments.isEmpty
            ? ''
            : candidate.uri.pathSegments.last;
        if (name == keepFileName) continue;
        try {
          candidate.deleteSync();
        } catch (_) {}
      }
    } catch (_) {}
  }
}
