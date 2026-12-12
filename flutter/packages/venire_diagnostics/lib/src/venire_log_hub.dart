import 'dart:async';
import 'dart:collection';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'venire_log_persistence.dart';
import 'venire_performance_metrics.dart';

/// 统一日志级别。
enum VenireLogLevel { debug, info, warn, error }

/// 日志来源通道。
enum VenireLogSource { flutter, rust, rpc, network, system }

/// 单条跨端（Rust + Flutter）诊断日志。
class VenireLogEntry {
  const VenireLogEntry({
    required this.id,
    required this.timestamp,
    required this.level,
    required this.source,
    required this.tag,
    required this.message,
    this.error,
    this.stackTrace,
    this.durationMs,
  });

  final String id;
  final DateTime timestamp;
  final VenireLogLevel level;
  final VenireLogSource source;
  final String tag;
  final String message;
  final String? error;
  final String? stackTrace;
  final int? durationMs;

  String get timeLabel {
    final h = timestamp.hour.toString().padLeft(2, '0');
    final m = timestamp.minute.toString().padLeft(2, '0');
    final s = timestamp.second.toString().padLeft(2, '0');
    final ms = timestamp.millisecond.toString().padLeft(3, '0');
    return '$h:$m:$s.$ms';
  }

  String toCompactLine() {
    final dur = durationMs != null ? ' (${durationMs}ms)' : '';
    final errPart = (error != null && error!.isNotEmpty) ? ' | $error' : '';
    return '[$timeLabel][${source.name.toUpperCase()}][${level.name.toUpperCase()}][$tag] $message$dur$errPart';
  }

  String toFullBlock() {
    final buf = StringBuffer(toCompactLine());
    if (stackTrace != null && stackTrace!.trim().isNotEmpty) {
      buf.writeln();
      buf.write(stackTrace!.trimRight());
    }
    return buf.toString();
  }
}

/// 日志脱敏器：在入库和复制导出前剥离凭据、Token 与 Cookie。
abstract final class VenireLogSanitizer {
  static final List<RegExp> _patterns = <RegExp>[
    RegExp(r'(access_token|refresh_token|password|api_key)=([^&\s"]+)', caseSensitive: false),
    RegExp(r'"(accessToken|refreshToken|password|apiKey)"\s*:\s*"([^"]*)"', caseSensitive: false),
    RegExp(r'(Authorization)\s*:\s*(?:Bearer\s+)?([A-Za-z0-9._\-]+)', caseSensitive: false),
    RegExp(r'(Cookie)\s*:\s*([^\r\n"]+)', caseSensitive: false),
    RegExp(r'Bearer\s+[A-Za-z0-9._\-]+', caseSensitive: false),
  ];

  static String sanitize(String raw, {int maxLength = 4000}) {
    var out = raw;
    final lower = out.toLowerCase();
    final mayContainSecret =
        lower.contains('token') ||
        lower.contains('password') ||
        lower.contains('api_key') ||
        lower.contains('apikey') ||
        lower.contains('authorization') ||
        lower.contains('cookie') ||
        lower.contains('bearer');
    if (mayContainSecret) {
      for (final p in _patterns) {
        out = out.replaceAllMapped(p, (m) {
          if (m.groupCount >= 2) {
            final key = m.group(1) ?? 'secret';
            final full = m.group(0) ?? '';
            if (full.startsWith('"')) return '"$key":"<redacted>"';
            if (full.contains('=')) return '$key=<redacted>';
            return '$key: <redacted>';
          }
          return 'Bearer <redacted>';
        });
      }
    }
    if (out.length > maxLength) {
      return '${out.substring(0, maxLength)}...[truncated]';
    }
    return out;
  }
}

/// Rust 端日志拉取适配器（由 Ptilo / Rossi 各自注册）。
typedef VenireRustLogFetcher = Future<List<VenireLogEntry>> Function();
typedef VenireRustLogClearer = Future<void> Function();

/// 全局 Rust + Flutter 统一诊断日志中心（Release 构建同样生效）。
class VenireLogHub {
  VenireLogHub._();

  static final VenireLogHub instance = VenireLogHub._();

  static const int maxEntries = 600;
  static const int _maxPersistedRustIds = 2000;

  final ListQueue<VenireLogEntry> _flutterEntries = ListQueue<VenireLogEntry>();
  List<VenireLogEntry> _rustEntries = const <VenireLogEntry>[];
  final ValueNotifier<List<VenireLogEntry>> entries =
      ValueNotifier<List<VenireLogEntry>>(const <VenireLogEntry>[]);

  VenireRustLogFetcher? _rustFetcher;
  VenireRustLogClearer? _rustClearer;
  VenireLogPersistence? _persistence;
  final ListQueue<String> _persistedRustIdOrder = ListQueue<String>();
  final Set<String> _persistedRustIdSet = <String>{};
  Timer? _watchdogTimer;
  Stopwatch? _watchdogClock;
  int _watchdogTickCount = 0;
  bool _globalHooksInstalled = false;
  bool _capturingDebugPrint = false;
  bool _dirty = false;
  String _appName = 'Venire';
  int _seq = 0;

  String get appName => _appName;

  /// 当前持久化 JSONL 会话文件路径（未启用持久化时为 null）。
  String? get activeLogFilePath => _persistence?.filePath;

  /// 开启 JSONL 持久化日志落盘（供 CLI 在卡死/崩溃后自动读取）。
  String? enablePersistence({
    String? appName,
    VenireBuildConfig? buildConfig,
    String? logDirectory,
    int maxSessionFiles = VenireLogPersistence.defaultMaxSessionFiles,
  }) {
    if (appName != null && appName.trim().isNotEmpty) {
      _appName = appName.trim();
    }
    _persistence?.close();
    _persistence = VenireLogPersistence.open(
      appName: _appName,
      buildConfig: buildConfig,
      logDirectory: logDirectory,
      maxSessionFiles: maxSessionFiles,
    );
    return _persistence?.filePath;
  }

  /// 关闭持久化日志会话并刷盘。
  void disablePersistence() {
    _persistence?.close();
    _persistence = null;
  }

  /// 停止卡死看门狗定时器。
  void stopFreezeWatchdog() {
    _watchdogTimer?.cancel();
    _watchdogTimer = null;
    _watchdogClock?.stop();
    _watchdogClock = null;
  }

  /// 获取最新合并快照（后台浏览期间跳过排序，打开调试页/打包反馈时按需惰性合并）。
  List<VenireLogEntry> currentEntries() {
    if (_dirty) _publishMerged(force: true);
    return entries.value;
  }

  /// 安装全局未捕获异常钩子、debugPrint 镜像、持久化落盘与卡死看门狗（幂等，Release 同样生效）。
  void installGlobalErrorHooks({
    String appName = 'Venire',
    bool? enablePersistence,
    bool? enableWatchdog,
    String? logDirectory,
    VenireBuildConfig? buildConfig,
  }) {
    _appName = appName;
    final inFlutterTest =
        !kIsWeb && Platform.environment['FLUTTER_TEST'] == 'true';
    final shouldPersist = enablePersistence ?? !inFlutterTest;
    final shouldWatch = enableWatchdog ?? !inFlutterTest;

    if (shouldPersist && _persistence == null) {
      this.enablePersistence(
        appName: _appName,
        buildConfig: buildConfig,
        logDirectory: logDirectory,
      );
    }

    if (shouldWatch && _watchdogTimer == null) {
      _startFreezeWatchdog();
    }

    if (_globalHooksInstalled) return;
    _globalHooksInstalled = true;

    final prevFlutterError = FlutterError.onError;
    FlutterError.onError = (FlutterErrorDetails details) {
      recordError(
        details.exception,
        details.stack,
        tag: details.library ?? 'flutter.framework',
        message: details.context?.toDescription() ?? 'FlutterError',
        source: VenireLogSource.flutter,
      );
      prevFlutterError?.call(details);
    };

    final prevPlatformError = PlatformDispatcher.instance.onError;
    PlatformDispatcher.instance.onError = (Object error, StackTrace stack) {
      recordError(
        error,
        stack,
        tag: 'platform.dispatcher',
        message: 'Uncaught platform error',
        source: VenireLogSource.flutter,
      );
      return prevPlatformError?.call(error, stack) ?? false;
    };

    final prevDebugPrint = debugPrint;
    debugPrint = (String? message, {int? wrapWidth}) {
      prevDebugPrint(message, wrapWidth: wrapWidth);
      if (message == null || message.trim().isEmpty || _capturingDebugPrint) {
        return;
      }
      _capturingDebugPrint = true;
      try {
        record(
          message,
          level: _inferDebugPrintLevel(message),
          source: VenireLogSource.flutter,
          tag: 'debugPrint',
        );
      } finally {
        _capturingDebugPrint = false;
      }
    };

    final effectiveMode = (buildConfig ?? VenireBuildConfig.current()).name;
    record(
      'Diagnostics initialized ($_appName · $effectiveMode)',
      level: VenireLogLevel.info,
      source: VenireLogSource.system,
      tag: 'boot',
    );
  }

  /// 注册 Rust 侧日志拉取与清理回调（如 Ptilo 的 `system.logs` 或 Rossi 的 Rust logger）。
  void registerRustLogProvider({
    required VenireRustLogFetcher fetcher,
    VenireRustLogClearer? clearer,
  }) {
    _rustFetcher = fetcher;
    _rustClearer = clearer;
  }

  /// 记录一条普通日志。
  void record(
    String message, {
    VenireLogLevel level = VenireLogLevel.info,
    VenireLogSource source = VenireLogSource.flutter,
    String tag = 'app',
    int? durationMs,
  }) {
    _pushFlutterEntry(
      VenireLogEntry(
        id: 'fl_${++_seq}',
        timestamp: DateTime.now(),
        level: level,
        source: source,
        tag: tag,
        message: VenireLogSanitizer.sanitize(message),
        durationMs: durationMs,
      ),
    );
  }

  /// 记录一条异常及堆栈。
  void recordError(
    Object error,
    StackTrace? stackTrace, {
    String message = 'Operation failed',
    String tag = 'error',
    VenireLogSource source = VenireLogSource.flutter,
  }) {
    _pushFlutterEntry(
      VenireLogEntry(
        id: 'fl_${++_seq}',
        timestamp: DateTime.now(),
        level: VenireLogLevel.error,
        source: source,
        tag: tag,
        message: VenireLogSanitizer.sanitize(message),
        error: VenireLogSanitizer.sanitize(error.toString()),
        stackTrace: stackTrace == null
            ? null
            : VenireLogSanitizer.sanitize(stackTrace.toString(), maxLength: 6000),
      ),
    );
  }

  /// 记录一次 RPC / 桥接调用（错误与慢请求高亮留痕）。
  void recordRpc({
    required String method,
    required int durationMs,
    required bool ok,
    String? errorCode,
    String? errorMessage,
  }) {
    final level = !ok
        ? VenireLogLevel.error
        : (durationMs >= 1500 ? VenireLogLevel.warn : VenireLogLevel.info);
    final detail = ok
        ? '$method ok'
        : '$method failed [${errorCode ?? 'ERROR'}]: ${errorMessage ?? 'unknown'}';
    _pushFlutterEntry(
      VenireLogEntry(
        id: 'rpc_${++_seq}',
        timestamp: DateTime.now(),
        level: level,
        source: VenireLogSource.rpc,
        tag: method,
        message: VenireLogSanitizer.sanitize(detail),
        error: ok ? null : VenireLogSanitizer.sanitize(errorMessage ?? ''),
        durationMs: durationMs,
      ),
    );
  }

  /// 主动从 Rust 引擎同步最新日志并与 Flutter 日志按时间线合并。
  Future<int> syncRustLogs() async {
    final fetcher = _rustFetcher;
    if (fetcher == null) {
      if (_dirty) _publishMerged(force: true);
      return _rustEntries.length;
    }
    try {
      final fetched = await fetcher();
      _rustEntries = List<VenireLogEntry>.unmodifiable(fetched);
      _persistNewRustEntries(fetched);
      _publishMerged(force: true);
      return _rustEntries.length;
    } catch (error) {
      record(
        'Sync Rust logs failed: $error',
        level: VenireLogLevel.warn,
        source: VenireLogSource.system,
        tag: 'rust.sync',
      );
      return _rustEntries.length;
    }
  }

  /// 清空 Flutter 与 Rust 缓冲日志。
  Future<void> clearAll() async {
    _flutterEntries.clear();
    _rustEntries = const <VenireLogEntry>[];
    _publishMerged(force: true);
    try {
      await _rustClearer?.call();
    } catch (_) {}
  }

  /// 构建可直接粘贴给开发者的一键 Bug 反馈报告（Markdown 格式，已脱敏）。
  String buildFeedbackBundle({
    String? title,
    Object? error,
    StackTrace? stackTrace,
    int recentLogCount = 80,
    VenirePerformanceSnapshot? perfSnapshot,
    String? screenshotPath,
    Map<String, String>? extraContext,
  }) {
    final mode = kReleaseMode
        ? 'release'
        : (kProfileMode ? 'profile' : 'debug');
    final osInfo = kIsWeb
        ? 'web'
        : '${Platform.operatingSystem} ${Platform.operatingSystemVersion}';
    final buf = StringBuffer()
      ..writeln('# $_appName Bug 反馈与诊断包')
      ..writeln('- 时间: ${DateTime.now().toIso8601String()}')
      ..writeln('- 构建模式: $mode')
      ..writeln('- 系统平台: $osInfo');
    if (screenshotPath != null && screenshotPath.isNotEmpty) {
      buf.writeln('- 截图文件: `$screenshotPath`');
    }
    if (extraContext != null) {
      for (final entry in extraContext.entries) {
        buf.writeln('- ${entry.key}: ${entry.value}');
      }
    }

    if (title != null || error != null) {
      buf
        ..writeln()
        ..writeln('## 触发错误')
        ..writeln('- 标题: ${title ?? '未命名异常'}');
      if (error != null) {
        buf.writeln('- 详情: ${VenireLogSanitizer.sanitize(error.toString())}');
      }
      if (stackTrace != null && stackTrace.toString().trim().isNotEmpty) {
        buf
          ..writeln('```')
          ..writeln(
            VenireLogSanitizer.sanitize(stackTrace.toString(), maxLength: 3500),
          )
          ..writeln('```');
      }
    }

    if (perfSnapshot != null) {
      buf
        ..writeln()
        ..writeln('## 性能快照')
        ..writeln(
          '- 健康评分: ${perfSnapshot.healthScore}/100 (${perfSnapshot.overallSeverity.name}) · '
          'FPS: ${perfSnapshot.frame.hasSamples ? perfSnapshot.frame.currentFps.toStringAsFixed(1) : 'N/A'} · '
          'P95 帧耗时: ${perfSnapshot.frame.p95TotalMs.toStringAsFixed(1)} ms',
        )
        ..writeln(
          '- 进程 RSS: ${formatVenirePerfBytes(perfSnapshot.memory.processRssBytes)} '
          '(峰值 ${formatVenirePerfBytes(perfSnapshot.memory.maxRssBytes)}) · '
          'ImageCache: ${formatVenirePerfBytes(perfSnapshot.memory.imageCacheCurrentBytes)}/'
          '${formatVenirePerfBytes(perfSnapshot.memory.imageCacheMaxBytes)}',
        )
        ..writeln(
          '- 网络/RPC: 共 ${perfSnapshot.network.totalRequests} 次 '
          '(失败 ${perfSnapshot.network.errorCount} / 慢请求 ${perfSnapshot.network.slowRequestCount} / '
          'P95 ${perfSnapshot.network.p95LatencyMs.toStringAsFixed(0)} ms)',
        );
    }

    final merged = currentEntries();
    final tail = merged.length > recentLogCount
        ? merged.sublist(merged.length - recentLogCount)
        : merged;
    buf
      ..writeln()
      ..writeln('## 最近 Rust + Flutter 日志 (${tail.length}/${merged.length})')
      ..writeln('```');
    if (tail.isEmpty) {
      buf.writeln('(暂无日志)');
    } else {
      for (final entry in tail) {
        buf.writeln(entry.toCompactLine());
      }
    }
    buf.writeln('```');
    return buf.toString();
  }

  void _pushFlutterEntry(VenireLogEntry entry) {
    _flutterEntries.addLast(entry);
    while (_flutterEntries.length > maxEntries) {
      _flutterEntries.removeFirst();
    }
    _persistence?.writeEntry(entry);
    _dirty = true;
    // 仅当有调试日志界面正在监听时才即时排序发布，后台浏览期间保持 O(1) 零排序开销。
    // ignore: invalid_use_of_protected_member
    if (entries.hasListeners) {
      _publishMerged(force: true);
    }
  }

  void _persistNewRustEntries(List<VenireLogEntry> fetched) {
    final persistence = _persistence;
    if (persistence == null) return;
    for (final entry in fetched) {
      if (_persistedRustIdSet.add(entry.id)) {
        _persistedRustIdOrder.addLast(entry.id);
        while (_persistedRustIdOrder.length > _maxPersistedRustIds) {
          final evicted = _persistedRustIdOrder.removeFirst();
          _persistedRustIdSet.remove(evicted);
        }
        persistence.writeEntry(entry);
      }
    }
  }

  void _startFreezeWatchdog() {
    final clock = Stopwatch()..start();
    _watchdogClock = clock;
    _watchdogTickCount = 0;
    _watchdogTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      final elapsedMs = clock.elapsedMilliseconds;
      clock.reset();
      _watchdogTickCount++;
      if (elapsedMs >= 2000) {
        final severe = elapsedMs >= 5000;
        record(
          'UI isolate stall detected (${elapsedMs}ms)',
          level: severe ? VenireLogLevel.error : VenireLogLevel.warn,
          source: VenireLogSource.system,
          tag: 'watchdog.stall',
          durationMs: elapsedMs,
        );
      }
      if (_watchdogTickCount % 5 == 0) {
        if (_rustFetcher != null) {
          unawaited(syncRustLogs());
        }
        _persistence?.flush();
      }
    });
  }

  static VenireLogLevel _inferDebugPrintLevel(String message) {
    final lower = message.toLowerCase();
    if (lower.contains('exception') ||
        lower.contains('fatal') ||
        lower.contains('error') ||
        lower.contains('failed')) {
      return VenireLogLevel.error;
    }
    if (lower.contains('warn') ||
        lower.contains('fallback') ||
        lower.contains('skipped') ||
        lower.contains('timeout') ||
        lower.contains('unavailable')) {
      return VenireLogLevel.warn;
    }
    return VenireLogLevel.debug;
  }

  void _publishMerged({bool force = false}) {
    if (!force && !_dirty) return;
    _dirty = false;
    final combined = <VenireLogEntry>[..._flutterEntries, ..._rustEntries]
      ..sort((a, b) => a.timestamp.compareTo(b.timestamp));
    final trimmed = combined.length > maxEntries
        ? combined.sublist(combined.length - maxEntries)
        : combined;
    entries.value = List<VenireLogEntry>.unmodifiable(trimmed);
  }
}
