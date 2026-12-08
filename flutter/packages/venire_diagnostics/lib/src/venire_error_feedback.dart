import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'venire_log_hub.dart';
import 'venire_performance_monitor.dart';
import 'venire_screenshot_host.dart';

/// 报错时的一键日志复制 + 截屏反馈工具（Release 构建下开箱即用）。
abstract final class VenireErrorFeedback {
  /// 记录异常并弹出带「复制/截图」按钮的 SnackBar，点击即可一键复制日志或截屏打包反馈。
  static void showErrorSnackBar(
    BuildContext context, {
    required String title,
    required Object error,
    StackTrace? stackTrace,
    String tag = 'ui.error',
    Duration duration = const Duration(seconds: 7),
  }) {
    VenireLogHub.instance.recordError(
      error,
      stackTrace,
      message: title,
      tag: tag,
    );
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    final cleanError = VenireLogSanitizer.sanitize(
      error.toString(),
      maxLength: 220,
    );
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        duration: duration,
        behavior: SnackBarBehavior.floating,
        content: Text('$title：$cleanError', maxLines: 3, overflow: TextOverflow.ellipsis),
        action: SnackBarAction(
          label: '日志/截图',
          onPressed: () {
            if (!context.mounted) return;
            unawaited(
              showFeedbackSheet(
                context,
                title: title,
                error: error,
                stackTrace: stackTrace,
              ),
            );
          },
        ),
      ),
    );
  }

  /// 一键同步 Rust 日志 + 截屏保存 + 复制完整 Markdown 诊断包到剪贴板。
  static Future<({String report, VenireScreenshotCapture? screenshot})>
  captureAndCopyFeedback({
    String? title,
    Object? error,
    StackTrace? stackTrace,
    bool includeScreenshot = true,
    Map<String, String>? extraContext,
  }) async {
    VenireScreenshotCapture? shot;
    if (includeScreenshot) {
      shot = await VenireScreenshotHost.captureAndSave(
        prefix: '${VenireLogHub.instance.appName.toLowerCase()}_bug',
      );
    }
    await VenireLogHub.instance.syncRustLogs();
    await VenirePerformanceMonitor.instance.sampleNow();
    final report = VenireLogHub.instance.buildFeedbackBundle(
      title: title,
      error: error,
      stackTrace: stackTrace,
      perfSnapshot: VenirePerformanceMonitor.instance.snapshot.value,
      screenshotPath: shot?.filePath,
      extraContext: extraContext,
    );
    await Clipboard.setData(ClipboardData(text: report));
    return (report: report, screenshot: shot);
  }

  /// 弹出报错反馈面板：自动在打开前先截取错误现场画面，提供一键复制错误+日志、一键保存截图+反馈包。
  static Future<void> showFeedbackSheet(
    BuildContext context, {
    required String title,
    Object? error,
    StackTrace? stackTrace,
  }) async {
    // 弹窗盖住页面前先截取干净的错误现场画面。
    final preCapture = await VenireScreenshotHost.captureAndSave(
      prefix: '${VenireLogHub.instance.appName.toLowerCase()}_err',
    );
    await VenireLogHub.instance.syncRustLogs();
    if (!context.mounted) return;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (sheetCtx) => _VenireErrorFeedbackSheet(
        title: title,
        error: error,
        stackTrace: stackTrace,
        initialScreenshot: preCapture,
      ),
    );
  }
}

class _VenireErrorFeedbackSheet extends StatefulWidget {
  const _VenireErrorFeedbackSheet({
    required this.title,
    this.error,
    this.stackTrace,
    this.initialScreenshot,
  });

  final String title;
  final Object? error;
  final StackTrace? stackTrace;
  final VenireScreenshotCapture? initialScreenshot;

  @override
  State<_VenireErrorFeedbackSheet> createState() =>
      _VenireErrorFeedbackSheetState();
}

class _VenireErrorFeedbackSheetState extends State<_VenireErrorFeedbackSheet> {
  VenireScreenshotCapture? _screenshot;
  String? _statusHint;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _screenshot = widget.initialScreenshot;
  }

  Future<void> _copyReport({required bool withScreenshot}) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await VenireLogHub.instance.syncRustLogs();
      await VenirePerformanceMonitor.instance.sampleNow();
      final shot = withScreenshot ? _screenshot : null;
      final report = VenireLogHub.instance.buildFeedbackBundle(
        title: widget.title,
        error: widget.error,
        stackTrace: widget.stackTrace,
        perfSnapshot: VenirePerformanceMonitor.instance.snapshot.value,
        screenshotPath: shot?.filePath,
      );
      await Clipboard.setData(ClipboardData(text: report));
      if (!mounted) return;
      setState(() {
        _statusHint = withScreenshot && shot?.filePath != null
            ? '已复制完整 Rust+Flutter 日志，截图已保存：${shot!.filePath}'
            : '已一键复制报错详情与最近 Rust+Flutter 诊断日志到剪贴板';
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final recentLogs = VenireLogHub.instance.entries.value;
    final previewLogs = recentLogs.length > 14
        ? recentLogs.sublist(recentLogs.length - 14)
        : recentLogs;

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * 0.78,
        ),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: scheme.errorContainer,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(
                      Icons.bug_report_rounded,
                      color: scheme.onErrorContainer,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.title,
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          'Release 一键报错反馈 · 已自动脱敏 Token/Cookie',
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if (widget.error != null) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: scheme.errorContainer.withValues(alpha: 0.45),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: SelectableText(
                    VenireLogSanitizer.sanitize(widget.error.toString()),
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontFamily: 'monospace',
                      color: scheme.onErrorContainer,
                    ),
                  ),
                ),
              ],
              const SizedBox(height: 14),
              Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  FilledButton.icon(
                    key: const ValueKey('venire_feedback_copy_logs_btn'),
                    onPressed: _busy ? null : () => _copyReport(withScreenshot: false),
                    icon: const Icon(Icons.copy_all_rounded, size: 18),
                    label: const Text('一键复制错误 + 日志'),
                  ),
                  FilledButton.tonalIcon(
                    key: const ValueKey('venire_feedback_copy_with_shot_btn'),
                    onPressed: _busy ? null : () => _copyReport(withScreenshot: true),
                    icon: const Icon(Icons.screenshot_monitor_rounded, size: 18),
                    label: Text(
                      _screenshot?.filePath != null
                          ? '复制反馈包（含截图路径）'
                          : '截图 + 复制反馈包',
                    ),
                  ),
                ],
              ),
              if (_statusHint != null) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: scheme.primaryContainer,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: SelectableText(
                    _statusHint!,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
              if (_screenshot != null) ...[
                const SizedBox(height: 14),
                Text(
                  '已自动捕获错误现场截图 (${_screenshot!.width}×${_screenshot!.height})',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    constraints: const BoxConstraints(maxHeight: 200),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest,
                      border: Border.all(color: scheme.outlineVariant),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Image.memory(_screenshot!.bytes, fit: BoxFit.contain),
                  ),
                ),
                if (_screenshot!.filePath != null) ...[
                  const SizedBox(height: 4),
                  SelectableText(
                    '路径：${_screenshot!.filePath}',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                      fontFamily: 'monospace',
                    ),
                  ),
                ],
              ],
              const SizedBox(height: 14),
              Text(
                '最近关联日志（Rust + Flutter，共 ${previewLogs.length} 条）',
                style: theme.textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: SelectableText(
                  previewLogs.isEmpty
                      ? '(暂无日志)'
                      : previewLogs.map((e) => e.toCompactLine()).join('\n'),
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontFamily: 'monospace',
                    fontSize: 11,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
