import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'venire_error_feedback.dart';
import 'venire_log_hub.dart';
import 'venire_performance_charts.dart';
import 'venire_performance_metrics.dart';
import 'venire_performance_monitor.dart';

/// 跨模块共用的「调试与性能监控中心」视图（Ptilo 与 Rossi 共用）：
/// - Tab 0：性能监控中心（健康评分仪表盘、KPI 网格、预警建议、FPS/帧耗时/RSS/网络实时折线图、ImageCache 与 Rust 引擎指标）
/// - Tab 1：Rust + Flutter 统一日志（来源/级别过滤、搜索、同步 Rust 环形日志、一键复制诊断日志、一键截屏+打包反馈）
class VenireDiagnosticsCenterView extends StatefulWidget {
  const VenireDiagnosticsCenterView({
    super.key,
    this.appName = 'Venire',
    this.initialTab = 0,
    this.headerExtra,
    this.performanceExtra,
    this.onBack,
  });

  final String appName;
  final int initialTab;
  final Widget? headerExtra;
  final Widget? performanceExtra;
  final VoidCallback? onBack;

  @override
  State<VenireDiagnosticsCenterView> createState() =>
      _VenireDiagnosticsCenterViewState();
}

class _VenireDiagnosticsCenterViewState
    extends State<VenireDiagnosticsCenterView> {
  final VenirePerformanceMonitor _perf = VenirePerformanceMonitor.instance;
  final VenireLogHub _logs = VenireLogHub.instance;
  final TextEditingController _searchCtrl = TextEditingController();

  late int _tabIndex = widget.initialTab.clamp(0, 1);
  String _filterKey = 'ALL'; // ALL, RUST, FLUTTER, RPC, ERROR
  String _query = '';
  bool _syncingRust = false;
  String? _bannerNotice;

  @override
  void initState() {
    super.initState();
    _perf.acquireLiveSampling();
    _logs.currentEntries();
    unawaited(_syncRust());
  }

  @override
  void dispose() {
    _perf.releaseLiveSampling();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _syncRust() async {
    if (_syncingRust) return;
    setState(() => _syncingRust = true);
    try {
      await _logs.syncRustLogs();
      await _perf.sampleNow();
    } finally {
      if (mounted) setState(() => _syncingRust = false);
    }
  }

  Future<void> _handleCopyLogsOnly() async {
    final res = await VenireErrorFeedback.captureAndCopyFeedback(
      title: '${widget.appName} 手动诊断日志导出',
      includeScreenshot: false,
    );
    if (!mounted) return;
    setState(() {
      _bannerNotice =
          '已复制 Rust+Flutter 统一日志与性能报告（${res.report.length} 字符）';
    });
  }

  Future<void> _handleScreenshotAndCopy() async {
    final res = await VenireErrorFeedback.captureAndCopyFeedback(
      title: '${widget.appName} 截图与诊断反馈包',
      includeScreenshot: true,
    );
    if (!mounted) return;
    final shotPath = res.screenshot?.filePath;
    setState(() {
      _bannerNotice = shotPath != null
          ? '已复制完整反馈包，截图已保存：$shotPath'
          : '已复制完整反馈包（当前环境未挂载全局截屏边界）';
    });
  }

  Future<void> _handleQuickAction(VenirePerformanceQuickAction action) async {
    switch (action) {
      case VenirePerformanceQuickAction.clearImageCache:
        final freed = await _perf.clearMemoryImageCache();
        if (!mounted) return;
        setState(() {
          _bannerNotice = '已释放图片内存缓存：${formatVenirePerfBytes(freed)}';
        });
      case VenirePerformanceQuickAction.resetSessionMetrics:
        await _perf.resetSessionMetrics();
        if (!mounted) return;
        setState(() => _bannerNotice = '已重置本次会话性能统计');
      case VenirePerformanceQuickAction.syncRustLogs:
        setState(() => _tabIndex = 1);
        await _syncRust();
    }
  }

  List<VenireLogEntry> _filteredLogs(List<VenireLogEntry> all) {
    final q = _query.trim().toLowerCase();
    return all
        .where((e) {
          final matchSource = switch (_filterKey) {
            'RUST' => e.source == VenireLogSource.rust,
            'FLUTTER' => e.source == VenireLogSource.flutter,
            'RPC' => e.source == VenireLogSource.rpc,
            'ERROR' =>
              e.level == VenireLogLevel.error || e.level == VenireLogLevel.warn,
            _ => true,
          };
          if (!matchSource) return false;
          if (q.isEmpty) return true;
          return e.message.toLowerCase().contains(q) ||
              e.tag.toLowerCase().contains(q) ||
              (e.error?.toLowerCase().contains(q) ?? false);
        })
        .toList(growable: false)
        .reversed
        .toList(growable: false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return ListView(
      key: const ValueKey('venire_diagnostics_center_view'),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 110),
      children: [
        Row(
          children: [
            if (widget.onBack != null) ...[
              IconButton.filledTonal(
                onPressed: widget.onBack,
                icon: const Icon(Icons.arrow_back_rounded, size: 18),
                tooltip: '返回',
              ),
              const SizedBox(width: 10),
            ],
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '调试与性能监控中心',
                    style: theme.textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    'Rust + Flutter 统一日志 · 实时帧率/内存监控 · Release 一键反馈',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        // 顶部一键操作栏（任何时候都可以一键复制日志 / 截图打包反馈）
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            FilledButton.icon(
              key: const ValueKey('diag_one_click_copy_logs_btn'),
              onPressed: _handleCopyLogsOnly,
              icon: const Icon(Icons.copy_all_rounded, size: 17),
              label: const Text('一键复制诊断日志'),
            ),
            FilledButton.tonalIcon(
              key: const ValueKey('diag_one_click_screenshot_btn'),
              onPressed: _handleScreenshotAndCopy,
              icon: const Icon(Icons.screenshot_monitor_rounded, size: 17),
              label: const Text('截图 + 复制反馈包'),
            ),
            OutlinedButton.icon(
              key: const ValueKey('diag_sync_rust_btn'),
              onPressed: _syncingRust ? null : _syncRust,
              icon: const Icon(Icons.refresh_rounded, size: 17),
              label: Text(_syncingRust ? '同步中...' : '刷新 / 同步 Rust'),
            ),
          ],
        ),
        if (_bannerNotice != null) ...[
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: scheme.secondaryContainer,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.check_circle_outline_rounded,
                  size: 18,
                  color: scheme.onSecondaryContainer,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SelectableText(
                    _bannerNotice!,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  onPressed: () => setState(() => _bannerNotice = null),
                  icon: const Icon(Icons.close_rounded, size: 16),
                ),
              ],
            ),
          ),
        ],
        if (widget.headerExtra != null) ...[
          const SizedBox(height: 12),
          widget.headerExtra!,
        ],
        const SizedBox(height: 14),
        SegmentedButton<int>(
          key: const ValueKey('diag_center_tab_switcher'),
          segments: const [
            ButtonSegment<int>(
              value: 0,
              icon: Icon(Icons.speed_rounded, size: 18),
              label: Text('性能监控中心'),
            ),
            ButtonSegment<int>(
              value: 1,
              icon: Icon(Icons.terminal_rounded, size: 18),
              label: Text('Rust + Flutter 日志'),
            ),
          ],
          selected: {_tabIndex},
          onSelectionChanged: (values) =>
              setState(() => _tabIndex = values.single),
        ),
        const SizedBox(height: 14),
        if (_tabIndex == 0)
          _buildPerformanceTab(context)
        else
          _buildLogsTab(context),
      ],
    );
  }

  Widget _buildPerformanceTab(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return ValueListenableBuilder<bool>(
      valueListenable: _perf.paused,
      builder: (context, isPaused, _) {
        return ValueListenableBuilder<VenirePerformanceSnapshot>(
          valueListenable: _perf.snapshot,
          builder: (context, snap, _) {
            final accent = venireSeverityAccentColor(
              scheme,
              snap.overallSeverity,
            );
            final container = venireSeverityContainerColor(
              scheme,
              snap.overallSeverity,
            );

            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // 1. 整体健康概览卡 + 4 KPI
                _SectionBox(
                  title: '实时健康概览',
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      TextButton.icon(
                        onPressed: () => _perf.setPaused(!isPaused),
                        icon: Icon(
                          isPaused
                              ? Icons.play_circle_outline_rounded
                              : Icons.pause_circle_outline_rounded,
                          size: 18,
                        ),
                        label: Text(isPaused ? '继续采样' : '暂停'),
                      ),
                      IconButton(
                        tooltip: '重置会话统计',
                        onPressed: () => _handleQuickAction(
                          VenirePerformanceQuickAction.resetSessionMetrics,
                        ),
                        icon: const Icon(Icons.restart_alt_rounded, size: 18),
                      ),
                    ],
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          VenireHealthScoreGauge(
                            score: snap.healthScore,
                            severity: snap.overallSeverity,
                            label: '健康评分',
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 6,
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: ShapeDecoration(
                                        color: container,
                                        shape: const StadiumBorder(),
                                      ),
                                      child: Text(
                                        _severityLabel(snap.overallSeverity),
                                        style: theme.textTheme.labelMedium
                                            ?.copyWith(
                                              color: accent,
                                              fontWeight: FontWeight.w700,
                                            ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: ShapeDecoration(
                                        color: scheme.surfaceContainerHighest,
                                        shape: const StadiumBorder(),
                                      ),
                                      child: Text(
                                        snap.warningOrCriticalCount > 0
                                            ? '${snap.warningOrCriticalCount} 项预警'
                                            : '无异常预警',
                                        style: theme.textTheme.labelSmall
                                            ?.copyWith(
                                              color:
                                                  snap.warningOrCriticalCount >
                                                      0
                                                  ? scheme.error
                                                  : scheme.onSurfaceVariant,
                                              fontWeight: FontWeight.w700,
                                            ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  '运行时长：${_formatDuration(snap.uptime)}',
                                  style: theme.textTheme.bodyMedium?.copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  isPaused ? '周期采样已暂停' : '每秒实时采样中（离开自动停表）',
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      LayoutBuilder(
                        builder: (ctx, c) {
                          final cols = c.maxWidth >= 500 ? 4 : 2;
                          const gap = 8.0;
                          final w = (c.maxWidth - gap * (cols - 1)) / cols;
                          return Wrap(
                            spacing: gap,
                            runSpacing: gap,
                            children: [
                              _KpiCard(
                                width: w,
                                icon: Icons.speed_rounded,
                                label: '实时 FPS',
                                value: snap.frame.hasSamples
                                    ? '${snap.frame.currentFps.toStringAsFixed(0)} FPS'
                                    : '—',
                              ),
                              _KpiCard(
                                width: w,
                                icon: Icons.memory_rounded,
                                label: '进程 RSS',
                                value: snap.memory.processRssBytes > 0
                                    ? formatVenirePerfBytes(
                                        snap.memory.processRssBytes,
                                      )
                                    : '—',
                              ),
                              _KpiCard(
                                width: w,
                                icon: Icons.image_outlined,
                                label: '图片缓存',
                                value: formatVenirePerfBytes(
                                  snap.memory.imageCacheCurrentBytes,
                                ),
                              ),
                              _KpiCard(
                                width: w,
                                icon: Icons.network_check_rounded,
                                label: 'RPC 延迟',
                                value: snap.network.totalRequests > 0
                                    ? '${snap.network.avgLatencyMs.toStringAsFixed(0)} ms'
                                    : '—',
                              ),
                            ],
                          );
                        },
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                // 2. 预警与优化建议
                _SectionBox(
                  title: '预警与优化建议',
                  child: Column(
                    children: [
                      for (final item in snap.diagnostics)
                        _DiagnosticRow(
                          item: item,
                          onAction: item.quickAction == null
                              ? null
                              : () => _handleQuickAction(item.quickAction!),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                // 3. 帧率与渲染管线
                _SectionBox(
                  title: '帧率与渲染耗时',
                  child: Column(
                    children: [
                      VenirePerformanceSparklineChart(
                        title: 'FPS 实时趋势',
                        values: snap.frame.fpsHistory,
                        unit: 'FPS',
                        lineColor: scheme.primary,
                        emptyHint: '滑动页面以采集帧样本',
                        minY: 0,
                        maxY: 125,
                        warningThreshold: 45,
                        warningLabel: '45 FPS',
                      ),
                      const SizedBox(height: 10),
                      VenirePerformanceSparklineChart(
                        title: '单帧总耗时 (Build + Raster)',
                        values: snap.frame.frameTimeHistoryMs,
                        unit: 'ms',
                        lineColor: scheme.tertiary,
                        emptyHint: '等待渲染样本',
                        minY: 0,
                        warningThreshold: 16.67,
                        warningLabel: '16.7ms',
                      ),
                      const SizedBox(height: 8),
                      _PairLine(
                        label: 'Build / Raster 平均',
                        value: snap.frame.hasSamples
                            ? '${snap.frame.avgBuildMs.toStringAsFixed(1)} ms / ${snap.frame.avgRasterMs.toStringAsFixed(1)} ms'
                            : '—',
                      ),
                      _PairLine(
                        label: 'P95 / 峰值帧耗时',
                        value: snap.frame.hasSamples
                            ? '${snap.frame.p95TotalMs.toStringAsFixed(1)} ms / ${snap.frame.worstFrameMs.toStringAsFixed(1)} ms'
                            : '—',
                      ),
                      _PairLine(
                        label: '掉帧率 · 严重掉帧',
                        value: snap.frame.hasSamples
                            ? '${(snap.frame.jankRate * 100).toStringAsFixed(1)}% (${snap.frame.jankFrameCount}) · ${snap.frame.severeJankCount}'
                            : '—',
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                // 4. 内存、图片缓存与 Rust 引擎
                _SectionBox(
                  title: '内存、图片缓存与 Rust 引擎',
                  trailing: FilledButton.tonalIcon(
                    onPressed: () => _handleQuickAction(
                      VenirePerformanceQuickAction.clearImageCache,
                    ),
                    icon: const Icon(Icons.cleaning_services_rounded, size: 15),
                    label: const Text('释放图片缓存'),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      VenirePerformanceSparklineChart(
                        title: '进程 RSS 走势',
                        values: snap.memory.rssHistoryMb,
                        unit: 'MB',
                        lineColor: scheme.secondary,
                        minY: 0,
                      ),
                      const SizedBox(height: 8),
                      _PairLine(
                        label: '进程 RSS / 峰值',
                        value:
                            '${formatVenirePerfBytes(snap.memory.processRssBytes)} / ${formatVenirePerfBytes(snap.memory.maxRssBytes)}',
                      ),
                      _PairLine(
                        label: 'Flutter ImageCache',
                        value:
                            '${formatVenirePerfBytes(snap.memory.imageCacheCurrentBytes)} / ${formatVenirePerfBytes(snap.memory.imageCacheMaxBytes)} (${snap.memory.imageCacheCount}/${snap.memory.imageCacheMaxCount})',
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(999),
                        child: LinearProgressIndicator(
                          value: snap.memory.imageCacheBytesRatio.clamp(
                            0.0,
                            1.0,
                          ),
                          minHeight: 8,
                        ),
                      ),
                      if (snap.memory.rustEngine.available &&
                          snap.memory.rustEngine.extraStats.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: [
                            for (final kv
                                in snap.memory.rustEngine.extraStats.entries)
                              Chip(
                                visualDensity: VisualDensity.compact,
                                label: Text('${kv.key}: ${kv.value}'),
                              ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                // 5. 网络与 Rust RPC 延迟
                _SectionBox(
                  title: 'Rust RPC 与网络延迟',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      VenirePerformanceSparklineChart(
                        title: '最近 RPC / 网络耗时',
                        values: snap.network.recentLatenciesMs,
                        unit: 'ms',
                        lineColor: scheme.primary,
                        emptyHint: '暂无 RPC/网络请求记录',
                        minY: 0,
                        warningThreshold: 1500,
                        warningLabel: '1500ms',
                      ),
                      const SizedBox(height: 8),
                      _PairLine(
                        label: '总调用（成功 / 失败 / 慢）',
                        value:
                            '${snap.network.totalRequests} (${snap.network.successCount} / ${snap.network.errorCount} / ${snap.network.slowRequestCount})',
                      ),
                      _PairLine(
                        label: '平均 / P95 延迟',
                        value: snap.network.totalRequests > 0
                            ? '${snap.network.avgLatencyMs.toStringAsFixed(0)} ms / ${snap.network.p95LatencyMs.toStringAsFixed(0)} ms'
                            : '—',
                      ),
                      if (snap.network.recentAnomalies.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Text(
                          '最近慢请求与报错',
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 6),
                        for (final rec in snap.network.recentAnomalies.take(6))
                          Padding(
                            padding: const EdgeInsets.only(bottom: 5),
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 6,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: rec.isError
                                        ? scheme.errorContainer
                                        : const Color(0xFFD97706)
                                            .withValues(alpha: 0.16),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Text(
                                    rec.statusLabel ??
                                        (rec.isError ? 'ERR' : 'SLOW'),
                                    style: theme.textTheme.labelSmall?.copyWith(
                                      color: rec.isError
                                          ? scheme.onErrorContainer
                                          : const Color(0xFFD97706),
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    '${rec.method} ${rec.target}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: theme.textTheme.bodySmall,
                                  ),
                                ),
                                Text(
                                  '${rec.durationMs} ms',
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ],
                  ),
                ),
                if (widget.performanceExtra != null) ...[
                  const SizedBox(height: 12),
                  widget.performanceExtra!,
                ],
              ],
            );
          },
        );
      },
    );
  }

  Widget _buildLogsTab(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return ValueListenableBuilder<List<VenireLogEntry>>(
      valueListenable: _logs.entries,
      builder: (context, allEntries, _) {
        final filtered = _filteredLogs(allEntries);
        final filters = const <(String, String)>[
          ('ALL', '全部'),
          ('RUST', 'Rust'),
          ('FLUTTER', 'Flutter'),
          ('RPC', 'RPC'),
          ('ERROR', '仅错误/警告'),
        ];

        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final f in filters)
                  FilterChip(
                    key: ValueKey('diag_log_filter_${f.$1}'),
                    selected: _filterKey == f.$1,
                    label: Text(f.$2),
                    onSelected: (_) => setState(() => _filterKey = f.$1),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    key: const ValueKey('diag_log_search_input'),
                    controller: _searchCtrl,
                    onChanged: (v) => setState(() => _query = v),
                    decoration: InputDecoration(
                      isDense: true,
                      prefixIcon: const Icon(Icons.search_rounded, size: 18),
                      hintText: '过滤关键词（如 400、bookmark、pixiv、RPC）...',
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filledTonal(
                  tooltip: '清空全部日志',
                  onPressed: () async {
                    await _logs.clearAll();
                    if (mounted) setState(() => _bannerNotice = '已清空 Rust 与 Flutter 缓冲日志');
                  },
                  icon: const Icon(Icons.delete_outline_rounded, size: 18),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '显示 ${filtered.length} / ${allEntries.length} 条（点击单条可复制）',
              style: theme.textTheme.labelSmall?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 8),
            if (filtered.isEmpty)
              Container(
                padding: const EdgeInsets.all(24),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHigh,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Text(
                  '暂无匹配日志',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              )
            else
              Container(
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
                child: Column(
                  children: [
                    for (var i = 0; i < filtered.length && i < 120; i++)
                      _LogEntryTile(
                        entry: filtered[i],
                        showDivider: i > 0,
                        onCopy: (text) async {
                          await Clipboard.setData(ClipboardData(text: text));
                          if (!mounted) return;
                          setState(() => _bannerNotice = '已复制单条日志到剪贴板');
                        },
                      ),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }

  static String _severityLabel(VenirePerformanceSeverity s) => switch (s) {
    VenirePerformanceSeverity.healthy => '状态优秀',
    VenirePerformanceSeverity.info => '运行正常',
    VenirePerformanceSeverity.warning => '轻度预警',
    VenirePerformanceSeverity.critical => '需要关注',
  };

  static String _formatDuration(Duration d) {
    final h = d.inHours;
    final m = d.inMinutes.remainder(60);
    final s = d.inSeconds.remainder(60);
    if (h > 0) return '${h}h ${m}m ${s}s';
    if (m > 0) return '${m}m ${s}s';
    return '${s}s';
  }
}

class _SectionBox extends StatelessWidget {
  const _SectionBox({
    required this.title,
    required this.child,
    this.trailing,
  });

  final String title;
  final Widget child;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: theme.textTheme.titleSmall?.copyWith(
                    color: scheme.primary,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
          const SizedBox(height: 10),
          child,
        ],
      ),
    );
  }
}

class _KpiCard extends StatelessWidget {
  const _KpiCard({
    required this.width,
    required this.icon,
    required this.label,
    required this.value,
  });

  final double width;
  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return SizedBox(
      width: width,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: scheme.surfaceContainerLowest,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, size: 15, color: scheme.primary),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DiagnosticRow extends StatelessWidget {
  const _DiagnosticRow({required this.item, this.onAction});

  final VenirePerformanceDiagnosticItem item;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final accent = venireSeverityAccentColor(scheme, item.severity);
    final container = venireSeverityContainerColor(scheme, item.severity);
    final icon = switch (item.severity) {
      VenirePerformanceSeverity.healthy => Icons.check_circle_rounded,
      VenirePerformanceSeverity.info => Icons.info_rounded,
      VenirePerformanceSeverity.warning => Icons.warning_amber_rounded,
      VenirePerformanceSeverity.critical => Icons.error_rounded,
    };

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: container,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 18, color: accent),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        item.titleZh,
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: ShapeDecoration(
                        color: container,
                        shape: const StadiumBorder(),
                      ),
                      child: Text(
                        item.metricBadge,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: accent,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  item.descriptionZh,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '建议：${item.suggestionZh}',
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontWeight: FontWeight.w500,
                  ),
                ),
                if (item.quickAction != null && onAction != null) ...[
                  const SizedBox(height: 6),
                  FilledButton.tonal(
                    onPressed: onAction,
                    child: Text(
                      switch (item.quickAction!) {
                        VenirePerformanceQuickAction.clearImageCache =>
                          '立即释放图片缓存',
                        VenirePerformanceQuickAction.resetSessionMetrics =>
                          '重置会话统计',
                        VenirePerformanceQuickAction.syncRustLogs =>
                          '查看 Rust+Flutter 日志',
                      },
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PairLine extends StatelessWidget {
  const _PairLine({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(child: Text(label, style: theme.textTheme.bodySmall)),
          Text(
            value,
            style: theme.textTheme.bodySmall?.copyWith(
              fontWeight: FontWeight.w700,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class _LogEntryTile extends StatelessWidget {
  const _LogEntryTile({
    required this.entry,
    required this.showDivider,
    required this.onCopy,
  });

  final VenireLogEntry entry;
  final bool showDivider;
  final Future<void> Function(String text) onCopy;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final badgeColor = switch (entry.level) {
      VenireLogLevel.error => scheme.error,
      VenireLogLevel.warn => const Color(0xFFD97706),
      VenireLogLevel.info => scheme.primary,
      VenireLogLevel.debug => scheme.onSurfaceVariant,
    };

    return Column(
      children: [
        if (showDivider)
          Divider(
            height: 1,
            color: scheme.outlineVariant.withValues(alpha: 0.35),
          ),
        InkWell(
          onTap: () => unawaited(onCopy(entry.toFullBlock())),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      entry.timeLabel,
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontFamily: 'monospace',
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: badgeColor.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '${entry.source.name.toUpperCase()}·${entry.level.name.toUpperCase()}',
                        style: theme.textTheme.labelSmall?.copyWith(
                          fontSize: 10,
                          color: badgeColor,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        entry.tag,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    if (entry.durationMs != null)
                      Text(
                        '${entry.durationMs}ms',
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  entry.message,
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontFamily: 'monospace',
                    fontSize: 11.5,
                  ),
                ),
                if (entry.error != null && entry.error!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    entry.error!,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontFamily: 'monospace',
                      fontSize: 11,
                      color: scheme.error,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
