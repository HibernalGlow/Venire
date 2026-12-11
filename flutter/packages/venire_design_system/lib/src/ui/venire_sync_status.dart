import 'dart:async';

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show M3ELoadingIndicator;

import 'package:venire_design_system/icons.dart';
/// 通用同步阶段：任何数据同步（采集、云同步、备份…）映射到这里即可复用指示器。
enum VenireSyncPhase { idle, running, paused, partial, done, error }

/// 领域无关的同步状态契约。
@immutable
class VenireSyncStatus {
  const VenireSyncStatus({
    required this.phase,
    this.processed = 0,
    this.total,
    this.pages,
    this.retryAt,
    this.reason,
    this.lastSyncedAt,
  });

  const VenireSyncStatus.idle() : this(phase: VenireSyncPhase.idle);

  final VenireSyncPhase phase;

  /// 本轮已处理条目数。
  final int processed;

  /// 已知总量（未知时为 null，指示器显示不定进度）。
  final int? total;
  final int? pages;

  /// 暂停后自动恢复时间点（断流 / 限流退避）。
  final DateTime? retryAt;

  /// 宿主已本地化的原因说明。
  final String? reason;
  final DateTime? lastSyncedAt;

  bool get isActive => phase == VenireSyncPhase.running;
  bool get canResume =>
      phase == VenireSyncPhase.paused || phase == VenireSyncPhase.partial;
}

/// 指示器文案（英文默认；宿主经 [VenireSyncStringsScope] 注入 slang 翻译）。
@immutable
class VenireSyncStrings {
  const VenireSyncStrings({
    this.idle = 'Not synced',
    this.running = 'Syncing',
    this.paused = 'Paused',
    this.partial = 'Partially synced',
    this.done = 'Synced',
    this.error = 'Sync failed',
    this.processed = '{count} items',
    this.pages = '{count} pages',
    this.retryIn = 'Retry in {time}',
    this.pause = 'Pause',
    this.resume = 'Resume',
    this.cancel = 'Cancel',
    this.retry = 'Retry',
  });

  final String idle, running, paused, partial, done, error;

  /// `{count}` / `{time}` 占位符由组件替换。
  final String processed, pages, retryIn;
  final String pause, resume, cancel, retry;

  String phaseLabel(VenireSyncPhase p) => switch (p) {
    VenireSyncPhase.idle => idle,
    VenireSyncPhase.running => running,
    VenireSyncPhase.paused => paused,
    VenireSyncPhase.partial => partial,
    VenireSyncPhase.done => done,
    VenireSyncPhase.error => error,
  };
}

class VenireSyncStringsScope extends InheritedWidget {
  const VenireSyncStringsScope({
    super.key,
    required this.strings,
    required super.child,
  });

  final VenireSyncStrings strings;

  static VenireSyncStrings of(BuildContext context) =>
      context
          .dependOnInheritedWidgetOfExactType<VenireSyncStringsScope>()
          ?.strings ??
      const VenireSyncStrings();

  @override
  bool updateShouldNotify(VenireSyncStringsScope old) => old.strings != strings;
}

/// 通用同步状态指示器（Material 3 Expressive）。
class VenireSyncIndicator extends StatefulWidget {
  const VenireSyncIndicator({
    super.key,
    required this.status,
    this.onPause,
    this.onResume,
    this.onCancel,
    this.onRetry,
    this.compact = false,
  });

  final VenireSyncStatus status;
  final VoidCallback? onPause, onResume, onCancel, onRetry;

  /// 紧凑模式只显示图标 + 状态文字（适合标题栏 / 列表行）。
  final bool compact;

  @override
  State<VenireSyncIndicator> createState() => _VenireSyncIndicatorState();
}

class _VenireSyncIndicatorState extends State<VenireSyncIndicator> {
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    _syncTicker();
  }

  @override
  void didUpdateWidget(VenireSyncIndicator old) {
    super.didUpdateWidget(old);
    _syncTicker();
  }

  void _syncTicker() {
    final needs = widget.status.retryAt?.isAfter(DateTime.now()) ?? false;
    if (needs && _tick == null) {
      _tick = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted) return;
        setState(() {});
        if (!(widget.status.retryAt?.isAfter(DateTime.now()) ?? false)) {
          _tick?.cancel();
          _tick = null;
        }
      });
    } else if (!needs) {
      _tick?.cancel();
      _tick = null;
    }
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  static String _fmt(Duration d) {
    final m = d.inMinutes, s = d.inSeconds % 60;
    return m > 0 ? '${m}m ${s.toString().padLeft(2, '0')}s' : '${s}s';
  }

  (Color, Color, IconData) _tone(ColorScheme c) => switch (widget.status.phase) {
    VenireSyncPhase.running => (c.primaryContainer, c.onPrimaryContainer, Icons.sync_rounded),
    VenireSyncPhase.paused => (c.tertiaryContainer, c.onTertiaryContainer, Icons.pause_circle_rounded),
    VenireSyncPhase.partial => (c.secondaryContainer, c.onSecondaryContainer, Icons.timelapse_rounded),
    VenireSyncPhase.done => (c.secondaryContainer, c.onSecondaryContainer, Icons.cloud_done_rounded),
    VenireSyncPhase.error => (c.errorContainer, c.onErrorContainer, Icons.sync_problem_rounded),
    VenireSyncPhase.idle => (c.surfaceContainerHigh, c.onSurfaceVariant, Icons.cloud_off_rounded),
  };

  @override
  Widget build(BuildContext context) {
    final s = widget.status;
    final str = VenireSyncStringsScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final (bg, fg, icon) = _tone(scheme);

    final details = <String>[
      if (s.processed > 0) str.processed.replaceAll('{count}', '${s.processed}'),
      if ((s.pages ?? 0) > 0) str.pages.replaceAll('{count}', '${s.pages}'),
      if (s.retryAt != null && s.retryAt!.isAfter(DateTime.now()))
        str.retryIn.replaceAll('{time}', _fmt(s.retryAt!.difference(DateTime.now()))),
      if (s.reason != null && s.reason!.isNotEmpty) s.reason!,
    ];
    final progress = (s.total ?? 0) > 0
        ? (s.processed / s.total!).clamp(0.0, 1.0)
        : null;

    final leading = s.isActive
        ? SizedBox(
            width: 24,
            height: 24,
            child: FittedBox(child: M3ELoadingIndicator(color: fg, size: 24)),
          )
        : VenireAutoGlyphIcon.fromIconData(icon, size: 20, color: fg);

    final label = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        leading,
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            str.phaseLabel(s.phase),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: tt.labelLarge?.copyWith(color: fg, fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );

    if (widget.compact) {
      return Semantics(
        liveRegion: true,
        label: [str.phaseLabel(s.phase), ...details].join(', '),
        child: ExcludeSemantics(
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 240),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: ShapeDecoration(color: bg, shape: const StadiumBorder()),
            child: label,
          ),
        ),
      );
    }

    final actions = <Widget>[
      if (s.isActive && widget.onPause != null)
        IconButton.filledTonal(tooltip: str.pause, onPressed: widget.onPause, icon: const GlyphIcon(AppGlyphs.pause)),
      if (s.canResume && widget.onResume != null)
        IconButton.filledTonal(tooltip: str.resume, onPressed: widget.onResume, icon: const GlyphIcon(AppGlyphs.play, fill: 1.0)),
      if (s.phase == VenireSyncPhase.error && widget.onRetry != null)
        IconButton.filledTonal(tooltip: str.retry, onPressed: widget.onRetry, icon: const GlyphIcon(AppGlyphs.refresh)),
      if ((s.isActive || s.canResume) && widget.onCancel != null)
        IconButton(tooltip: str.cancel, onPressed: widget.onCancel, icon: const GlyphIcon(AppGlyphs.close)),
    ];

    return Semantics(
      liveRegion: true,
      container: true,
      label: [str.phaseLabel(s.phase), ...details].join(', '),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 240),
        padding: const EdgeInsets.fromLTRB(14, 10, 8, 10),
        decoration: ShapeDecoration(
          color: bg,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ExcludeSemantics(child: label),
                      if (details.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        ExcludeSemantics(
                          child: Text(
                            details.join(' · '),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: tt.bodySmall?.copyWith(color: fg.withValues(alpha: 0.8)),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                ...actions,
              ],
            ),
            if (s.isActive || progress != null) ...[
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: progress,
                  minHeight: 4,
                  color: fg,
                  backgroundColor: fg.withValues(alpha: 0.15),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
