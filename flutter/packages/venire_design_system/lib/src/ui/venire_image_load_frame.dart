import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show
        M3ELoadingIndicator,
        M3ELoadingIndicatorVariant,
        M3EProgressIndicator;

import '../energy/energy.dart';

/// 图片加载边框动效风格。
enum VenireImageLoadFrameStyle {
  /// 跟随当前主题：能量主题显示流光拖尾边框，Expressive 主题显示 M3E 波浪弧段边框。
  auto,

  /// 强制能量流光边框（`energy_sweep.frag` mode 2）。
  energy,

  /// 强制 M3E 波浪弧段边框。
  expressive,

  /// 仅静态圆角描边，不启动循环动画。
  staticBorder,
}

/// 图片加载进度指示器样式（叠加在图片中心或角标位置）。
enum VenireImageLoadIndicatorStyle {
  /// 默认组合：环形进度条 + 波浪进度条 + 数字百分比。
  wavyAndCircularPercent,

  /// M3E 波浪进度条（可配数字百分比）。
  wavyBar,

  /// M3E 环形进度条（可配数字百分比）。
  circularRing,

  /// 仅数字百分比胶囊。
  percentOnly,

  /// M3E 循环形状加载指示器。
  morphShape,
}

/// 图片加载边框动效配置（可经 [VenireImageLoadFrameScope] 下发到详情页子树）。
@immutable
class VenireImageLoadFrameConfig {
  const VenireImageLoadFrameConfig({
    this.enabled = true,
    this.style = VenireImageLoadFrameStyle.auto,
    this.showCenterIndicator = true,
    this.indicatorStyle = VenireImageLoadIndicatorStyle.wavyAndCircularPercent,
    this.showPercentage = true,
  });

  /// 总开关：关闭后不绘制边框动效，直接透传子组件。
  final bool enabled;

  /// 边框动效风格。
  final VenireImageLoadFrameStyle style;

  /// 是否在中心叠加加载进度指示器。
  final bool showCenterIndicator;

  /// 加载进度指示器样式（默认：波浪进度条 + 环形进度条 + 数字百分比）。
  final VenireImageLoadIndicatorStyle indicatorStyle;

  /// 是否在指示器中显示数字百分比。
  final bool showPercentage;

  VenireImageLoadFrameConfig copyWith({
    bool? enabled,
    VenireImageLoadFrameStyle? style,
    bool? showCenterIndicator,
    VenireImageLoadIndicatorStyle? indicatorStyle,
    bool? showPercentage,
  }) => VenireImageLoadFrameConfig(
    enabled: enabled ?? this.enabled,
    style: style ?? this.style,
    showCenterIndicator: showCenterIndicator ?? this.showCenterIndicator,
    indicatorStyle: indicatorStyle ?? this.indicatorStyle,
    showPercentage: showPercentage ?? this.showPercentage,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireImageLoadFrameConfig &&
          other.enabled == enabled &&
          other.style == style &&
          other.showCenterIndicator == showCenterIndicator &&
          other.indicatorStyle == indicatorStyle &&
          other.showPercentage == showPercentage;

  @override
  int get hashCode => Object.hash(
    enabled,
    style,
    showCenterIndicator,
    indicatorStyle,
    showPercentage,
  );
}

/// 向详情页或整棵应用子树提供默认 [VenireImageLoadFrameConfig]。
class VenireImageLoadFrameScope extends InheritedWidget {
  const VenireImageLoadFrameScope({
    super.key,
    required this.config,
    required super.child,
  });

  final VenireImageLoadFrameConfig config;

  static VenireImageLoadFrameConfig? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenireImageLoadFrameScope>()
      ?.config;

  static VenireImageLoadFrameConfig of(BuildContext context) =>
      maybeOf(context) ?? const VenireImageLoadFrameConfig();

  @override
  bool updateShouldNotify(covariant VenireImageLoadFrameScope oldWidget) =>
      oldWidget.config != config;
}

/// 图片加载边框动效（与图片库无关）。
///
/// - 能量主题 / [VenireImageLoadFrameStyle.energy]：`energy_sweep.frag` mode 2，光头沿圆角边框环绕 + 羽化拖尾；
/// - Expressive 主题 / [VenireImageLoadFrameStyle.expressive]：primary 色波浪弧段沿圆角路径环绕（M3E 风格）；
/// - [VenireImageLoadFrameStyle.staticBorder] 或减少动效 / [animate] = false：仅静态描边，不启动 ticker；
/// - [progress] 为 null → 不确定循环；0..1 → 已加载段常亮并按进度推进；
/// - 未显式指定 [enabled] / [style] / [showCenterIndicator] / [indicatorStyle] / [showPercentage] 时自动继承 [VenireImageLoadFrameScope]。
class VenireImageLoadFrame extends StatefulWidget {
  const VenireImageLoadFrame({
    super.key,
    this.child,
    this.progress,
    this.borderRadius = 24,
    this.animate = true,
    this.enabled,
    this.style,
    this.showCenterIndicator,
    this.indicatorStyle,
    this.showPercentage,
    this.period = const Duration(milliseconds: 1600),
  });

  final Widget? child;
  final double? progress;
  final double borderRadius;
  final bool animate;

  /// 为 null 时继承 [VenireImageLoadFrameScope.of(context).enabled]。
  final bool? enabled;

  /// 为 null 时继承 [VenireImageLoadFrameScope.of(context).style]。
  final VenireImageLoadFrameStyle? style;

  /// 是否在中心叠加加载进度指示器；为 null 时继承 scope。
  final bool? showCenterIndicator;

  /// 进度指示器样式；为 null 时继承 scope。
  final VenireImageLoadIndicatorStyle? indicatorStyle;

  /// 是否显示数字百分比；为 null 时继承 scope。
  final bool? showPercentage;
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

  VenireImageLoadFrameConfig _resolvedConfig(BuildContext context) {
    final scoped = VenireImageLoadFrameScope.of(context);
    return VenireImageLoadFrameConfig(
      enabled: widget.enabled ?? scoped.enabled,
      style: widget.style ?? scoped.style,
      showCenterIndicator:
          widget.showCenterIndicator ?? scoped.showCenterIndicator,
      indicatorStyle: widget.indicatorStyle ?? scoped.indicatorStyle,
      showPercentage: widget.showPercentage ?? scoped.showPercentage,
    );
  }

  bool _shouldRun(BuildContext context, VenireImageLoadFrameConfig config) =>
      config.enabled &&
      config.style != VenireImageLoadFrameStyle.staticBorder &&
      widget.animate &&
      !MediaQuery.disableAnimationsOf(context);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncTicker(_resolvedConfig(context));
  }

  @override
  void didUpdateWidget(covariant VenireImageLoadFrame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.period != widget.period) _loop.duration = widget.period;
    _syncTicker(_resolvedConfig(context));
  }

  void _syncTicker(VenireImageLoadFrameConfig config) {
    if (_shouldRun(context, config)) {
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
    final config = _resolvedConfig(context);
    if (!config.enabled) {
      return widget.child ?? const SizedBox.shrink();
    }

    final hasEnergyTheme =
        Theme.of(context).extension<VenireEnergyTheme>() != null;
    final useEnergy = switch (config.style) {
      VenireImageLoadFrameStyle.auto => hasEnergyTheme,
      VenireImageLoadFrameStyle.energy => true,
      VenireImageLoadFrameStyle.expressive => false,
      VenireImageLoadFrameStyle.staticBorder => false,
    };
    final running = _shouldRun(context, config);
    final progress = widget.progress?.clamp(0.0, 1.0);
    final scheme = Theme.of(context).colorScheme;

    final Widget frame;
    if (config.style == VenireImageLoadFrameStyle.staticBorder) {
      final color = hasEnergyTheme
          ? VenireEnergyScope.of(context).ignitionEdge.withValues(alpha: 0.6)
          : scheme.primary.withValues(alpha: 0.55);
      frame = CustomPaint(
        painter: _StaticBorderPainter(
          color: color,
          radius: widget.borderRadius,
        ),
      );
    } else if (useEnergy) {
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
                  alpha: Theme.of(context).brightness == Brightness.light
                      ? 1.0
                      : 0.95,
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
        if (config.showCenterIndicator)
          Positioned.fill(
            child: IgnorePointer(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: _VenireImageLoadProgressOverlay(
                      progress: progress,
                      indicatorStyle: config.indicatorStyle,
                      showPercentage: config.showPercentage,
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

String _formatImageLoadPercent(double? progress) {
  if (progress == null || !progress.isFinite) return '--%';
  return '${(progress.clamp(0.0, 1.0) * 100).round()}%';
}

/// 紧凑型图片加载角标（在边框动画关闭时替代纯循环形状角标，默认展示环形进度条 + 波浪进度条 + 数字百分比）。
class VenireImageLoadProgressBadge extends StatelessWidget {
  const VenireImageLoadProgressBadge({
    super.key,
    this.progress,
    this.indicatorStyle,
    this.showPercentage,
  });

  final double? progress;
  final VenireImageLoadIndicatorStyle? indicatorStyle;
  final bool? showPercentage;

  @override
  Widget build(BuildContext context) {
    final scoped = VenireImageLoadFrameScope.of(context);
    final resolvedStyle = indicatorStyle ?? scoped.indicatorStyle;
    final resolvedPercent = showPercentage ?? scoped.showPercentage;
    return _VenireImageLoadProgressOverlay(
      progress: progress?.clamp(0.0, 1.0),
      indicatorStyle: resolvedStyle,
      showPercentage: resolvedPercent,
      compact: true,
    );
  }
}

class _VenireImageLoadProgressOverlay extends StatelessWidget {
  const _VenireImageLoadProgressOverlay({
    required this.progress,
    required this.indicatorStyle,
    required this.showPercentage,
    this.compact = false,
  });

  final double? progress;
  final VenireImageLoadIndicatorStyle indicatorStyle;
  final bool showPercentage;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final percentText = _formatImageLoadPercent(progress);
    final bgColor = compact
        ? Colors.black.withValues(alpha: 0.62)
        : scheme.surfaceContainerHighest.withValues(alpha: 0.88);
    final fgColor = compact ? Colors.white : scheme.onSurface;
    final activeColor = compact ? Colors.white : scheme.primary;
    final trackColor = compact
        ? Colors.white.withValues(alpha: 0.24)
        : scheme.outlineVariant.withValues(alpha: 0.38);
    final borderColor = compact
        ? Colors.white.withValues(alpha: 0.16)
        : scheme.outlineVariant.withValues(alpha: 0.45);
    final percentStyle = (compact ? tt.labelSmall : tt.labelMedium)?.copyWith(
      color: fgColor,
      fontWeight: FontWeight.w700,
      fontFeatures: const [ui.FontFeature.tabularFigures()],
    );

    Widget buildPercentLabel() => Text(
      percentText,
      key: const ValueKey('venire_image_load_percent_text'),
      style: percentStyle,
    );

    Widget buildPill({required Widget child, double radius = 18}) => Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 10 : 12,
        vertical: compact ? 6 : 8,
      ),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: borderColor, width: 1),
      ),
      child: child,
    );

    final ringSize = compact ? 16.0 : 22.0;
    final ringStroke = compact ? 2.2 : 2.8;
    final wavyWidth = compact ? 76.0 : 112.0;

    return switch (indicatorStyle) {
      VenireImageLoadIndicatorStyle.wavyAndCircularPercent => buildPill(
        radius: compact ? 14 : 18,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                M3EProgressIndicator.circular(
                  key: const ValueKey('venire_image_load_circular_indicator'),
                  value: progress,
                  size: ringSize,
                  strokeWidth: ringStroke,
                  color: activeColor,
                  trackColor: trackColor,
                ),
                if (showPercentage) ...[
                  const SizedBox(width: 8),
                  buildPercentLabel(),
                ],
              ],
            ),
            SizedBox(height: compact ? 6 : 8),
            SizedBox(
              width: wavyWidth,
              child: M3EProgressIndicator.linearWavy(
                key: const ValueKey('venire_image_load_wavy_indicator'),
                value: progress,
                color: activeColor,
                trackColor: trackColor,
              ),
            ),
          ],
        ),
      ),
      VenireImageLoadIndicatorStyle.wavyBar => buildPill(
        radius: compact ? 14 : 18,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (showPercentage) ...[
              buildPercentLabel(),
              SizedBox(height: compact ? 5 : 6),
            ],
            SizedBox(
              width: wavyWidth,
              child: M3EProgressIndicator.linearWavy(
                key: const ValueKey('venire_image_load_wavy_indicator'),
                value: progress,
                color: activeColor,
                trackColor: trackColor,
              ),
            ),
          ],
        ),
      ),
      VenireImageLoadIndicatorStyle.circularRing => buildPill(
        radius: 999,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            M3EProgressIndicator.circular(
              key: const ValueKey('venire_image_load_circular_indicator'),
              value: progress,
              size: ringSize,
              strokeWidth: ringStroke,
              color: activeColor,
              trackColor: trackColor,
            ),
            if (showPercentage) ...[
              const SizedBox(width: 8),
              buildPercentLabel(),
            ],
          ],
        ),
      ),
      VenireImageLoadIndicatorStyle.percentOnly => buildPill(
        radius: 999,
        child: buildPercentLabel(),
      ),
      VenireImageLoadIndicatorStyle.morphShape =>
        compact
            ? buildPill(
                radius: 999,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 16,
                      height: 16,
                      child: M3ELoadingIndicator(
                        color: activeColor,
                        size: 16,
                      ),
                    ),
                    if (showPercentage) ...[
                      const SizedBox(width: 6),
                      buildPercentLabel(),
                    ],
                  ],
                ),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const M3ELoadingIndicator(
                    variant: M3ELoadingIndicatorVariant.contained,
                  ),
                  if (showPercentage) ...[
                    const SizedBox(height: 6),
                    buildPill(radius: 999, child: buildPercentLabel()),
                  ],
                ],
              ),
    };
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
    this.alpha = 0.95,
  });

  final double alpha;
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
      ..setFloat(10, alpha)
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

/// 从路径上找到最接近 [target] 的弧长位置（用于把起点对齐顶部中点）。
double _offsetNearest(ui.PathMetric m, Offset target) {
  var best = 0.0;
  var bestD = double.infinity;
  for (var i = 0; i < 128; i++) {
    final o = m.length * i / 128;
    final tg = m.getTangentForOffset(o);
    if (tg == null) continue;
    final dd = (tg.position - target).distanceSquared;
    if (dd < bestD) {
      bestD = dd;
      best = o;
    }
  }
  return best;
}

/// 沿路径生成两端收尖的波浪描边（M3E wavy）。
Path _wavy(ui.PathMetric m, double from, double to, double amp, double wl, double phase) {
  final path = Path();
  final len = m.length;
  final span = math.max(to - from, 1e-3);
  var first = true;
  for (var dist = from; dist <= to; dist += 1.5) {
    final tg = m.getTangentForOffset(dist % len);
    if (tg == null) continue;
    final n = Offset(-tg.vector.dy, tg.vector.dx);
    final taper = math.sin(math.pi * ((dist - from) / span).clamp(0.0, 1.0));
    final o = tg.position + n * (amp * taper * math.sin(dist / wl * 2 * math.pi - phase));
    if (first) {
      path.moveTo(o.dx, o.dy);
      first = false;
    } else {
      path.lineTo(o.dx, o.dy);
    }
  }
  return path;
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
    const amp = 3.0;
    const inset = 6.0;
    final rrect = _frameRRect(size, radius, inset);
    canvas.drawRRect(
      rrect,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..color = track,
    );
    final metric = (Path()..addRRect(rrect)).computeMetrics().first;
    final len = metric.length;
    final origin = _offsetNearest(metric, Offset(size.width / 2, inset));
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..color = active;
    final phase = t * 2 * math.pi * 4;
    final p = progress;
    if (p != null) {
      if (p > 0) {
        canvas.drawPath(_wavy(metric, origin, origin + len * p, amp, 22, phase), paint);
      }
      return;
    }
    if (!animated) return;
    final seg = len * (0.14 + 0.24 * (0.5 - 0.5 * math.cos(t * 2 * math.pi)));
    final start = origin + len * t;
    canvas.drawPath(_wavy(metric, start, start + seg, amp, 22, phase), paint);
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
