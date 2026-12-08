/// 诊断严重等级（与 Rossi 性能监控中心对齐）。
enum VenirePerformanceSeverity { healthy, info, warning, critical }

/// 诊断所属维度。
enum VenirePerformanceCategory {
  frame,
  memory,
  imageCache,
  rustEngine,
  network,
}

/// 预警卡片支持的一键快捷操作。
enum VenirePerformanceQuickAction {
  clearImageCache,
  resetSessionMetrics,
  syncRustLogs,
}

/// 帧率与渲染管线指标快照。
class VenireFrameMetricsSnapshot {
  const VenireFrameMetricsSnapshot({
    required this.currentFps,
    required this.avgBuildMs,
    required this.avgRasterMs,
    required this.avgTotalMs,
    required this.p95TotalMs,
    required this.worstFrameMs,
    required this.totalSampledFrames,
    required this.jankFrameCount,
    required this.severeJankCount,
    required this.fpsHistory,
    required this.frameTimeHistoryMs,
  });

  static const empty = VenireFrameMetricsSnapshot(
    currentFps: 0,
    avgBuildMs: 0,
    avgRasterMs: 0,
    avgTotalMs: 0,
    p95TotalMs: 0,
    worstFrameMs: 0,
    totalSampledFrames: 0,
    jankFrameCount: 0,
    severeJankCount: 0,
    fpsHistory: <double>[],
    frameTimeHistoryMs: <double>[],
  );

  final double currentFps;
  final double avgBuildMs;
  final double avgRasterMs;
  final double avgTotalMs;
  final double p95TotalMs;
  final double worstFrameMs;
  final int totalSampledFrames;
  final int jankFrameCount;
  final int severeJankCount;
  final List<double> fpsHistory;
  final List<double> frameTimeHistoryMs;

  double get jankRate =>
      totalSampledFrames <= 0 ? 0 : jankFrameCount / totalSampledFrames;

  bool get hasSamples => totalSampledFrames > 0;
}

/// 可插拔 Rust / 引擎侧状态快照（供 Ptilo / Rossi 各自提供）。
class VenireRustEngineMetrics {
  const VenireRustEngineMetrics({
    this.available = false,
    this.allocatedBytes = 0,
    this.peakBytes = 0,
    this.extraStats = const <String, String>{},
  });

  static const unavailable = VenireRustEngineMetrics();

  final bool available;
  final int allocatedBytes;
  final int peakBytes;
  final Map<String, String> extraStats;
}

/// 进程、Flutter 图片缓存与 Rust 侧内存快照。
class VenireMemoryMetricsSnapshot {
  const VenireMemoryMetricsSnapshot({
    required this.processRssBytes,
    required this.maxRssBytes,
    required this.imageCacheCurrentBytes,
    required this.imageCacheMaxBytes,
    required this.imageCacheCount,
    required this.imageCacheMaxCount,
    required this.liveImageCount,
    required this.pendingImageCount,
    required this.rustEngine,
    required this.rssHistoryMb,
  });

  static const empty = VenireMemoryMetricsSnapshot(
    processRssBytes: 0,
    maxRssBytes: 0,
    imageCacheCurrentBytes: 0,
    imageCacheMaxBytes: 0,
    imageCacheCount: 0,
    imageCacheMaxCount: 0,
    liveImageCount: 0,
    pendingImageCount: 0,
    rustEngine: VenireRustEngineMetrics.unavailable,
    rssHistoryMb: <double>[],
  );

  final int processRssBytes;
  final int maxRssBytes;
  final int imageCacheCurrentBytes;
  final int imageCacheMaxBytes;
  final int imageCacheCount;
  final int imageCacheMaxCount;
  final int liveImageCount;
  final int pendingImageCount;
  final VenireRustEngineMetrics rustEngine;
  final List<double> rssHistoryMb;

  double get imageCacheBytesRatio =>
      imageCacheMaxBytes <= 0 ? 0 : imageCacheCurrentBytes / imageCacheMaxBytes;
}

/// 慢请求或失败请求记录。
class VenireNetworkAnomalyRecord {
  const VenireNetworkAnomalyRecord({
    required this.target,
    required this.method,
    required this.durationMs,
    required this.isError,
    required this.timestamp,
    this.statusLabel,
  });

  final String target;
  final String method;
  final int durationMs;
  final bool isError;
  final String? statusLabel;
  final DateTime timestamp;
}

/// 网络与 RPC 请求统计快照。
class VenireNetworkMetricsSnapshot {
  const VenireNetworkMetricsSnapshot({
    required this.totalRequests,
    required this.successCount,
    required this.errorCount,
    required this.slowRequestCount,
    required this.avgLatencyMs,
    required this.p95LatencyMs,
    required this.lastLatencyMs,
    required this.recentLatenciesMs,
    required this.recentAnomalies,
  });

  static const empty = VenireNetworkMetricsSnapshot(
    totalRequests: 0,
    successCount: 0,
    errorCount: 0,
    slowRequestCount: 0,
    avgLatencyMs: 0,
    p95LatencyMs: 0,
    lastLatencyMs: 0,
    recentLatenciesMs: <double>[],
    recentAnomalies: <VenireNetworkAnomalyRecord>[],
  );

  final int totalRequests;
  final int successCount;
  final int errorCount;
  final int slowRequestCount;
  final double avgLatencyMs;
  final double p95LatencyMs;
  final double lastLatencyMs;
  final List<double> recentLatenciesMs;
  final List<VenireNetworkAnomalyRecord> recentAnomalies;

  double get errorRate => totalRequests <= 0 ? 0 : errorCount / totalRequests;
}

/// 单条预警或优化建议。
class VenirePerformanceDiagnosticItem {
  const VenirePerformanceDiagnosticItem({
    required this.id,
    required this.severity,
    required this.category,
    required this.metricBadge,
    required this.titleZh,
    required this.titleEn,
    required this.descriptionZh,
    required this.descriptionEn,
    required this.suggestionZh,
    required this.suggestionEn,
    this.quickAction,
  });

  final String id;
  final VenirePerformanceSeverity severity;
  final VenirePerformanceCategory category;
  final String metricBadge;
  final String titleZh;
  final String titleEn;
  final String descriptionZh;
  final String descriptionEn;
  final String suggestionZh;
  final String suggestionEn;
  final VenirePerformanceQuickAction? quickAction;
}

/// 性能监控中心完整聚合快照。
class VenirePerformanceSnapshot {
  const VenirePerformanceSnapshot({
    required this.healthScore,
    required this.overallSeverity,
    required this.sampledAt,
    required this.uptime,
    required this.frame,
    required this.memory,
    required this.network,
    required this.diagnostics,
  });

  final int healthScore;
  final VenirePerformanceSeverity overallSeverity;
  final DateTime sampledAt;
  final Duration uptime;
  final VenireFrameMetricsSnapshot frame;
  final VenireMemoryMetricsSnapshot memory;
  final VenireNetworkMetricsSnapshot network;
  final List<VenirePerformanceDiagnosticItem> diagnostics;

  int get warningOrCriticalCount => diagnostics
      .where(
        (d) =>
            d.severity == VenirePerformanceSeverity.warning ||
            d.severity == VenirePerformanceSeverity.critical,
      )
      .length;
}

/// 字节数格式化工具。
String formatVenirePerfBytes(int bytes) {
  if (bytes < 0) return 'N/A';
  if (bytes < 1024) return '$bytes B';
  const kb = 1024;
  const mb = 1024 * 1024;
  const gb = 1024 * 1024 * 1024;
  if (bytes >= gb) return '${(bytes / gb).toStringAsFixed(2)} GB';
  if (bytes >= mb) return '${(bytes / mb).toStringAsFixed(1)} MB';
  return '${(bytes / kb).toStringAsFixed(1)} KB';
}
