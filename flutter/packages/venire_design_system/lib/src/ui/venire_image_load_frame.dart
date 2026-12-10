import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show M3ELoadingIndicator, M3ELoadingIndicatorVariant;

import '../energy/energy.dart';

/// 图片加载边框动效（与图片库无关）。
///
/// - 能量主题：`energy_sweep.frag` mode 2，光头沿圆角边框环绕 + 羽化拖尾；
/// - Expressive 主题：primary 色弧段沿圆角路径环绕（M3E 风格）；
/// - [progress] 为 null → 不确定循环；0..1 → 已加载段常亮并按进度推进；
/// - 减少动效 / [animate] = false → 仅静态描边，不启动 ticker。
class VenireImageLoadFrame extends StatefulWidget {
  const VenireImageLoadFrame({
    super.key,
    this.child,
    this.progress,
    this.borderRadius = 24,
    this.animate = true,
    this.showCenterIndicator = false,
    this.period = const Duration(milliseconds: 1600),
  });

  final Widget? child;
  final double? progress;
  final double borderRadius;
  final bool animate;

  /// Expressive 主题下在中心叠加 contained M3ELoadingIndicator。
  final bool showCenterIndicator;
  final Duration period;

  @override
  State<VenireImageLoadFrame> createState() => _VenireImageLoadFrameState();
}

class _VenireImageLoadFrameState extends State<VenireImageLoadFrame>
    with SingleTickerProviderStateMixin {
  late final AnimationController _loop = AnimationController(
    vsync: this,
    duration: widget.period,
  );

  bool _shouldRun(BuildContext context) =>
      widget.animate && !MediaQuery.disableAnimationsOf(context);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncTicker();
  }

  @override
  void didUpdateWidget(covariant VenireImageLoadFrame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.period != widget.period) _loop.duration = widget.period;
    _syncTicker();
  }

  void _syncTicker() {
    if (_shouldRun(context)) {
      if (!_loop.isAnimating) _loop.repeat();
    } else if (_loop.isAnimating) {
      _loop.stop();
    }
  }

  @override
  void dispose() {
    _loop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    final running = _shouldRun(context);
    final progress = widget.progress?.clamp(0.0, 1.0);
    final scheme = Theme.of(context).colorScheme;

    final Widget frame;
    if (isEnergy) {
      final family = VenireEnergyScope.of(context);
      final program = VenireEnergyShaderBridge.I.sweepProgram;
      frame = program == null
          ? CustomPaint(
              painter: _StaticBorderPainter(
                color: family.ignitionEdge.withValues(alpha: 0.55),
                radius: widget.borderRadius,
              ),
            )
          : AnimatedBuilder(
              animation: _loop,
              builder: (_, _) => CustomPaint(
                painter: _EnergyBorderPainter(
                  program: program,
                  t: running ? _loop.value : 0.0,
                  progress: progress,
                  radius: widget.borderRadius,
                  core: family.ignitionCore,
                  edge: family.ignitionEdge,
                ),
              ),
            );
    } else {
      frame = AnimatedBuilder(
        animation: _loop,
        builder: (_, _) => CustomPaint(
          painter: _ExpressiveBorderPainter(
            t: running ? _loop.value : 0.0,
            progress: progress,
            radius: widget.borderRadius,
            track: scheme.outlineVariant.withValues(alpha: 0.35),
            active: scheme.primary,
            animated: running,
          ),
        ),
      );
    }

    return Stack(
      fit: StackFit.passthrough,
      children: [
        ?widget.child,
        Positioned.fill(child: IgnorePointer(child: frame)),
        if (!isEnergy && widget.showCenterIndicator)
          const Positioned.fill(
            child: IgnorePointer(
              child: Center(
                child: M3ELoadingIndicator(
                  variant: M3ELoadingIndicatorVariant.contained,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

RRect _frameRRect(Size size, double radius, double inset) => RRect.fromRectAndRadius(
  (Offset.zero & size).deflate(inset),
  Radius.circular(math.max(radius - inset, 0)),
);

class _StaticBorderPainter extends CustomPainter {
  const _StaticBorderPainter({required this.color, required this.radius});
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    canvas.drawRRect(
      _frameRRect(size, radius, 1),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..color = color,
    );
  }

  @override
  bool shouldRepaint(covariant _StaticBorderPainter old) =>
      old.color != color || old.radius != radius;
}

/// `energy_sweep.frag` mode 2（索引 11 = u_radius，12 = u_progress）。
class _EnergyBorderPainter extends CustomPainter {
  const _EnergyBorderPainter({
    required this.program,
    required this.t,
    required this.progress,
    required this.radius,
    required this.core,
    required this.edge,
  });

  final ui.FragmentProgram program;
  final double t;
  final double? progress;
  final double radius;
  final Color core;
  final Color edge;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final shader = program.fragmentShader()
      ..setFloat(0, size.width)
      ..setFloat(1, size.height)
      ..setFloat(2, t)
      ..setFloat(3, 2.0)
      ..setFloat(4, core.r)
      ..setFloat(5, core.g)
      ..setFloat(6, core.b)
      ..setFloat(7, edge.r)
      ..setFloat(8, edge.g)
      ..setFloat(9, edge.b)
      ..setFloat(10, 0.95)
      ..setFloat(11, radius)
      ..setFloat(12, progress ?? -1.0);
    canvas.drawRect(Offset.zero & size, Paint()..shader = shader);
  }

  @override
  bool shouldRepaint(covariant _EnergyBorderPainter old) =>
      old.t != t ||
      old.progress != progress ||
      old.radius != radius ||
      old.core != core ||
      old.edge != edge ||
      !identical(old.program, program);
}

class _ExpressiveBorderPainter extends CustomPainter {
  const _ExpressiveBorderPainter({
    required this.t,
    required this.progress,
    required this.radius,
    required this.track,
    required this.active,
    required this.animated,
  });

  final double t;
  final double? progress;
  final double radius;
  final Color track;
  final Color active;
  final bool animated;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    const stroke = 3.0;
    final rrect = _frameRRect(size, radius, stroke / 2);
    canvas.drawRRect(
      rrect,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..color = track,
    );
    final metric = (Path()..addRRect(rrect)).computeMetrics().first;
    final len = metric.length;
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..color = active;
    final p = progress;
    if (p != null) {
      if (p > 0) canvas.drawPath(metric.extractPath(0, len * p), paint);
      return;
    }
    if (!animated) return;
    // M3E 风格：弧长随周期呼吸（0.12 ↔ 0.34 周长），头部匀速前进。
    final seg = len * (0.12 + 0.22 * (0.5 - 0.5 * math.cos(t * 2 * math.pi)));
    final start = len * t;
    final end = start + seg;
    canvas.drawPath(metric.extractPath(start, math.min(end, len)), paint);
    if (end > len) canvas.drawPath(metric.extractPath(0, end - len), paint);
  }

  @override
  bool shouldRepaint(covariant _ExpressiveBorderPainter old) =>
      old.t != t ||
      old.progress != progress ||
      old.radius != radius ||
      old.track != track ||
      old.active != active ||
      old.animated != animated;
}
