import 'dart:async';
import 'dart:collection';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';
import 'package:flutter/scheduler.dart';

import 'venire_performance_metrics.dart';

typedef VenireRustMetricsProvider = Future<VenireRustEngineMetrics> Function();

/// 跨模块共享性能监控服务（Release 同样生效，无页面订阅时不启定时器）：
/// - 低开销挂接 Flutter `SchedulerBinding.instance.addTimingsCallback`；
/// - 记录进程 RSS、Flutter `imageCache`、RPC/网络耗时与异常、以及可插拔 Rust 引擎指标；
/// - 自动生成健康评分与预警建议，供 Ptilo 与 Rossi 共用。
class VenirePerformanceMonitor {
  VenirePerformanceMonitor._();

  static final VenirePerformanceMonitor instance = VenirePerformanceMonitor._();

  static const int _maxFrameWindow = 120;
  static const int _maxChartHistory = 60;
  static const int _maxNetworkWindow = 80;
  static const int _maxNetworkHistory = 40;
  static const int _maxAnomalies = 12;
  static const double _jankThresholdMs = 16.67;
  static const double _severeJankThresholdMs = 33.33;
  static const int _slowRequestThresholdMs = 1500;

  final DateTime _startedAt = DateTime.now();

  final ValueNotifier<VenirePerformanceSnapshot> snapshot =
      ValueNotifier<VenirePerformanceSnapshot>(
        VenirePerformanceSnapshot(
          healthScore: 100,
          overallSeverity: VenirePerformanceSeverity.healthy,
          sampledAt: DateTime.now(),
          uptime: Duration.zero,
          frame: VenireFrameMetricsSnapshot.empty,
          memory: VenireMemoryMetricsSnapshot.empty,
          network: VenireNetworkMetricsSnapshot.empty,
          diagnostics: const <VenirePerformanceDiagnosticItem>[],
        ),
      );

  final ValueNotifier<bool> paused = ValueNotifier<bool>(false);

  VenireRustMetricsProvider? _rustMetricsProvider;
  bool _frameObserverAttached = false;
  int _activeSubscribers = 0;
  Timer? _timer;
  bool _samplingInFlight = false;

  final ListQueue<double> _buildMs = ListQueue<double>();
  final ListQueue<double> _rasterMs = ListQueue<double>();
  final ListQueue<double> _totalMs = ListQueue<double>();
  final ListQueue<double> _fpsHistory = ListQueue<double>();
  final ListQueue<double> _frameTimeHistoryMs = ListQueue<double>();
  int _totalSampledFrames = 0;
  int _jankFrameCount = 0;
  int _severeJankCount = 0;
  double _worstFrameMs = 0;
  double _recentFps = 0;

  final ListQueue<double> _rssHistoryMb = ListQueue<double>();
  VenireRustEngineMetrics _rustEngine = VenireRustEngineMetrics.unavailable;

  final ListQueue<double> _networkLatencyWindow = ListQueue<double>();
  final ListQueue<double> _networkChartHistory = ListQueue<double>();
  final ListQueue<VenireNetworkAnomalyRecord> _networkAnomalies =
      ListQueue<VenireNetworkAnomalyRecord>();
  int _totalRequests = 0;
  int _successCount = 0;
  int _errorCount = 0;
  int _slowRequestCount = 0;
  double _lastLatencyMs = 0;

  void registerRustMetricsProvider(VenireRustMetricsProvider provider) {
    _rustMetricsProvider = provider;
  }

  /// 幂等挂接帧耗时回调。
  void attachFrameObserver() {
    if (_frameObserverAttached) return;
    _frameObserverAttached = true;
    SchedulerBinding.instance.addTimingsCallback(_onFrameTimings);
  }

  void acquireLiveSampling() {
    attachFrameObserver();
    _activeSubscribers++;
    _ensureTimerState();
    unawaited(sampleNow());
  }

  void releaseLiveSampling() {
    if (_activeSubscribers > 0) _activeSubscribers--;
    _ensureTimerState();
  }

  void setPaused(bool value) {
    if (paused.value == value) return;
    paused.value = value;
    _ensureTimerState();
    if (!value && _activeSubscribers > 0) {
      unawaited(sampleNow());
    }
  }

  void _ensureTimerState() {
    final shouldRun = _activeSubscribers > 0 && !paused.value;
    if (shouldRun) {
      _timer ??= Timer.periodic(
        const Duration(seconds: 1),
        (_) => unawaited(sampleNow()),
      );
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }

  void _onFrameTimings(List<FrameTiming> timings) {
    if (timings.isEmpty) return;
    double batchTotalMs = 0;
    for (final t in timings) {
      final build = t.buildDuration.inMicroseconds / 1000.0;
      final raster = t.rasterDuration.inMicroseconds / 1000.0;
      final total = t.totalSpan.inMicroseconds / 1000.0;
      _pushBounded(_buildMs, build, _maxFrameWindow);
      _pushBounded(_rasterMs, raster, _maxFrameWindow);
      _pushBounded(_totalMs, total, _maxFrameWindow);
      _totalSampledFrames++;
      if (total > _jankThresholdMs) _jankFrameCount++;
      if (total > _severeJankThresholdMs) _severeJankCount++;
      if (total > _worstFrameMs) _worstFrameMs = total;
      batchTotalMs += total;
    }
    final avgBatchMs = batchTotalMs / timings.length;
    if (avgBatchMs > 0) {
      final instantFps = (1000.0 / avgBatchMs).clamp(1.0, 120.0);
      _recentFps = _recentFps == 0
          ? instantFps
          : (_recentFps * 0.7 + instantFps * 0.3);
    }
  }

  /// 记录一次 RPC / 网络请求耗时与状态。
  void recordNetworkRequest({
    required String target,
    required String method,
    required int durationMs,
    bool isError = false,
    String? statusLabel,
  }) {
    final safeMs = durationMs < 0 ? 0 : durationMs;
    _totalRequests++;
    if (isError) {
      _errorCount++;
    } else {
      _successCount++;
    }
    if (safeMs >= _slowRequestThresholdMs) {
      _slowRequestCount++;
    }
    _lastLatencyMs = safeMs.toDouble();
    _pushBounded(_networkLatencyWindow, safeMs.toDouble(), _maxNetworkWindow);
    _pushBounded(_networkChartHistory, safeMs.toDouble(), _maxNetworkHistory);

    if (isError || safeMs >= _slowRequestThresholdMs) {
      _pushBounded(
        _networkAnomalies,
        VenireNetworkAnomalyRecord(
          target: target,
          method: method.toUpperCase(),
          durationMs: safeMs,
          isError: isError,
          statusLabel: statusLabel,
          timestamp: DateTime.now(),
        ),
        _maxAnomalies,
      );
    }
  }

  Future<void> sampleNow() async {
    if (_samplingInFlight) return;
    _samplingInFlight = true;
    try {
      var currentRss = 0;
      var maxRss = 0;
      if (!kIsWeb) {
        try {
          currentRss = ProcessInfo.currentRss;
          maxRss = ProcessInfo.maxRss;
        } catch (_) {}
      }
      if (currentRss > 0) {
        _pushBounded(
          _rssHistoryMb,
          currentRss / (1024 * 1024),
          _maxChartHistory,
        );
      }

      final avgBuild = _average(_buildMs);
      final avgRaster = _average(_rasterMs);
      final avgTotal = _average(_totalMs);
      final p95Total = _percentile(_totalMs, 0.95);
      final effectiveFps = _recentFps > 0
          ? _recentFps
          : (avgTotal > 0 ? (1000.0 / avgTotal).clamp(1.0, 120.0) : 60.0);

      if (_totalSampledFrames > 0) {
        _pushBounded(_fpsHistory, effectiveFps, _maxChartHistory);
        _pushBounded(_frameTimeHistoryMs, avgTotal, _maxChartHistory);
      }

      final imageCache = PaintingBinding.instance.imageCache;
      final rustProvider = _rustMetricsProvider;
      if (rustProvider != null) {
        try {
          _rustEngine = await rustProvider();
        } catch (_) {
          _rustEngine = VenireRustEngineMetrics.unavailable;
        }
      }

      final frameSnap = VenireFrameMetricsSnapshot(
        currentFps: _totalSampledFrames > 0 ? effectiveFps : 0,
        avgBuildMs: avgBuild,
        avgRasterMs: avgRaster,
        avgTotalMs: avgTotal,
        p95TotalMs: p95Total,
        worstFrameMs: _worstFrameMs,
        totalSampledFrames: _totalSampledFrames,
        jankFrameCount: _jankFrameCount,
        severeJankCount: _severeJankCount,
        fpsHistory: List<double>.unmodifiable(_fpsHistory),
        frameTimeHistoryMs: List<double>.unmodifiable(_frameTimeHistoryMs),
      );

      final memSnap = VenireMemoryMetricsSnapshot(
        processRssBytes: currentRss,
        maxRssBytes: maxRss,
        imageCacheCurrentBytes: imageCache.currentSizeBytes,
        imageCacheMaxBytes: imageCache.maximumSizeBytes,
        imageCacheCount: imageCache.currentSize,
        imageCacheMaxCount: imageCache.maximumSize,
        liveImageCount: imageCache.liveImageCount,
        pendingImageCount: imageCache.pendingImageCount,
        rustEngine: _rustEngine,
        rssHistoryMb: List<double>.unmodifiable(_rssHistoryMb),
      );

      final netSnap = VenireNetworkMetricsSnapshot(
        totalRequests: _totalRequests,
        successCount: _successCount,
        errorCount: _errorCount,
        slowRequestCount: _slowRequestCount,
        avgLatencyMs: _average(_networkLatencyWindow),
        p95LatencyMs: _percentile(_networkLatencyWindow, 0.95),
        lastLatencyMs: _lastLatencyMs,
        recentLatenciesMs: List<double>.unmodifiable(_networkChartHistory),
        recentAnomalies: List<VenireNetworkAnomalyRecord>.unmodifiable(
          _networkAnomalies.toList().reversed,
        ),
      );

      final analysis = _analyze(frame: frameSnap, memory: memSnap, network: netSnap);
      snapshot.value = VenirePerformanceSnapshot(
        healthScore: analysis.score,
        overallSeverity: analysis.severity,
        sampledAt: DateTime.now(),
        uptime: DateTime.now().difference(_startedAt),
        frame: frameSnap,
        memory: memSnap,
        network: netSnap,
        diagnostics: analysis.items,
      );
    } finally {
      _samplingInFlight = false;
    }
  }

  Future<int> clearMemoryImageCache() async {
    final imageCache = PaintingBinding.instance.imageCache;
    final freed = imageCache.currentSizeBytes;
    imageCache.clear();
    imageCache.clearLiveImages();
    await sampleNow();
    return freed;
  }

  Future<void> resetSessionMetrics() async {
    _buildMs.clear();
    _rasterMs.clear();
    _totalMs.clear();
    _fpsHistory.clear();
    _frameTimeHistoryMs.clear();
    _totalSampledFrames = 0;
    _jankFrameCount = 0;
    _severeJankCount = 0;
    _worstFrameMs = 0;
    _recentFps = 0;

    _networkLatencyWindow.clear();
    _networkChartHistory.clear();
    _networkAnomalies.clear();
    _totalRequests = 0;
    _successCount = 0;
    _errorCount = 0;
    _slowRequestCount = 0;
    _lastLatencyMs = 0;
    await sampleNow();
  }

  ({
    int score,
    VenirePerformanceSeverity severity,
    List<VenirePerformanceDiagnosticItem> items,
  })
  _analyze({
    required VenireFrameMetricsSnapshot frame,
    required VenireMemoryMetricsSnapshot memory,
    required VenireNetworkMetricsSnapshot network,
  }) {
    var score = 100;
    final items = <VenirePerformanceDiagnosticItem>[];

    if (frame.hasSamples && frame.jankRate >= 0.15) {
      final critical = frame.jankRate >= 0.30;
      score -= critical ? 28 : 14;
      items.add(
        VenirePerformanceDiagnosticItem(
          id: 'frame_jank',
          severity: critical
              ? VenirePerformanceSeverity.critical
              : VenirePerformanceSeverity.warning,
          category: VenirePerformanceCategory.frame,
          metricBadge: '${(frame.jankRate * 100).toStringAsFixed(1)}% jank',
          titleZh: critical ? '渲染掉帧偏高' : '存在轻微掉帧',
          titleEn: critical ? 'High Frame Jank' : 'Mild Frame Jank',
          descriptionZh:
              'P95 帧耗时 ${frame.p95TotalMs.toStringAsFixed(1)} ms，峰值 ${frame.worstFrameMs.toStringAsFixed(1)} ms。',
          descriptionEn:
              'P95 frame ${frame.p95TotalMs.toStringAsFixed(1)} ms, worst ${frame.worstFrameMs.toStringAsFixed(1)} ms.',
          suggestionZh: '可在性能档位切换为 60Hz 省电模式，或清理图片内存缓存降低解码压力。',
          suggestionEn: 'Switch to 60Hz efficient mode or clear Flutter image cache.',
          quickAction: VenirePerformanceQuickAction.clearImageCache,
        ),
      );
    }

    if (memory.imageCacheBytesRatio >= 0.85) {
      score -= 12;
      items.add(
        VenirePerformanceDiagnosticItem(
          id: 'image_cache_high',
          severity: VenirePerformanceSeverity.warning,
          category: VenirePerformanceCategory.imageCache,
          metricBadge: '${(memory.imageCacheBytesRatio * 100).toStringAsFixed(0)}%',
          titleZh: '图片内存缓存接近上限',
          titleEn: 'ImageCache Near Limit',
          descriptionZh:
              '已用 ${formatVenirePerfBytes(memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(memory.imageCacheMaxBytes)}。',
          descriptionEn:
              'Using ${formatVenirePerfBytes(memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(memory.imageCacheMaxBytes)}.',
          suggestionZh: '点击下方按钮可立即释放 Flutter 图片内存缓存。',
          suggestionEn: 'Tap below to release Flutter in-memory image cache.',
          quickAction: VenirePerformanceQuickAction.clearImageCache,
        ),
      );
    }

    final rssMb = memory.processRssBytes / (1024 * 1024);
    final isMobile = !kIsWeb && (Platform.isAndroid || Platform.isIOS);
    final rssWarnMb = isMobile ? 650.0 : 1200.0;
    if (rssMb >= rssWarnMb) {
      final critical = rssMb >= rssWarnMb * 1.4;
      score -= critical ? 25 : 12;
      items.add(
        VenirePerformanceDiagnosticItem(
          id: 'rss_high',
          severity: critical
              ? VenirePerformanceSeverity.critical
              : VenirePerformanceSeverity.warning,
          category: VenirePerformanceCategory.memory,
          metricBadge: formatVenirePerfBytes(memory.processRssBytes),
          titleZh: '进程内存占用偏高',
          titleEn: 'High Process Memory (RSS)',
          descriptionZh:
              '当前常驻内存 ${formatVenirePerfBytes(memory.processRssBytes)}，峰值 ${formatVenirePerfBytes(memory.maxRssBytes)}。',
          descriptionEn:
              'Current RSS ${formatVenirePerfBytes(memory.processRssBytes)}, peak ${formatVenirePerfBytes(memory.maxRssBytes)}.',
          suggestionZh: '建议清理图片内存缓存，或在遇到持续上涨时一键复制诊断包反馈。',
          suggestionEn: 'Clear image cache or copy a diagnostic bundle if RSS keeps growing.',
          quickAction: VenirePerformanceQuickAction.clearImageCache,
        ),
      );
    }

    if (network.totalRequests >= 4 && network.errorRate >= 0.15) {
      final critical = network.errorRate >= 0.35;
      score -= critical ? 25 : 14;
      items.add(
        VenirePerformanceDiagnosticItem(
          id: 'network_errors',
          severity: critical
              ? VenirePerformanceSeverity.critical
              : VenirePerformanceSeverity.warning,
          category: VenirePerformanceCategory.network,
          metricBadge: '${network.errorCount}/${network.totalRequests} ERR',
          titleZh: 'RPC / 网络请求错误率偏高',
          titleEn: 'Elevated RPC / Network Errors',
          descriptionZh:
              '最近 ${network.totalRequests} 次调用中失败 ${network.errorCount} 次，慢请求 ${network.slowRequestCount} 次。',
          descriptionEn:
              '${network.errorCount} failed and ${network.slowRequestCount} slow out of ${network.totalRequests} requests.',
          suggestionZh: '请切换到「Rust + Flutter 日志」查看具体报错，并一键复制反馈。',
          suggestionEn: 'Switch to Rust + Flutter Logs to inspect errors and copy feedback.',
          quickAction: VenirePerformanceQuickAction.syncRustLogs,
        ),
      );
    }

    if (items.isEmpty) {
      items.add(
        const VenirePerformanceDiagnosticItem(
          id: 'healthy',
          severity: VenirePerformanceSeverity.healthy,
          category: VenirePerformanceCategory.frame,
          metricBadge: 'OK',
          titleZh: '运行状态健康',
          titleEn: 'Running Healthy',
          descriptionZh: '帧率、进程内存、图片缓存与 Rust/RPC 通道均处于健康区间。',
          descriptionEn: 'Frame rate, memory, image cache, and Rust/RPC channels are healthy.',
          suggestionZh: '如在 Release 版遇到偶发问题，可直接点击顶部「截图+反馈」留存现场。',
          suggestionEn: 'If you hit a release issue, tap Screenshot + Feedback anytime.',
        ),
      );
    }

    final clamped = score.clamp(0, 100);
    final severity = clamped >= 85
        ? VenirePerformanceSeverity.healthy
        : (clamped >= 65
            ? VenirePerformanceSeverity.warning
            : VenirePerformanceSeverity.critical);
    return (score: clamped, severity: severity, items: items);
  }

  static void _pushBounded<T>(ListQueue<T> q, T item, int maxLen) {
    q.addLast(item);
    while (q.length > maxLen) {
      q.removeFirst();
    }
  }

  static double _average(Iterable<double> values) {
    var count = 0;
    var sum = 0.0;
    for (final v in values) {
      sum += v;
      count++;
    }
    return count == 0 ? 0 : sum / count;
  }

  static double _percentile(Iterable<double> values, double p) {
    final sorted = values.toList()..sort();
    if (sorted.isEmpty) return 0;
    final idx = ((sorted.length - 1) * p).round().clamp(0, sorted.length - 1);
    return sorted[idx];
  }
}
