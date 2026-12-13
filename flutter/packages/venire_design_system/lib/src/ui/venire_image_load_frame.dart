import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/semantics.dart' show SemanticsProperties;
import 'package:material_ui/material_ui.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show
        M3ELoadingIndicator,
        M3EProgressIndicator;

import '../energy/energy.dart';
import '../motion/venire_motion_theme.dart';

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
  /// M3E 环形波浪，百分比居中。
  wavyRing,

  /// 旧版双行组合，保留已保存的用户选择。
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
    this.indicatorStyle = VenireImageLoadIndicatorStyle.wavyRing,
    this.showPercentage = true,
  });

  /// 总开关：关闭后不绘制边框动效，直接透传子组件。
  final bool enabled;

  /// 边框动效风格。
  final VenireImageLoadFrameStyle style;

  /// 是否在中心叠加加载进度指示器。
  final bool showCenterIndicator;

  /// 中心和右下角共用的加载指示器样式。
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
    this.showBadgeWhenDisabled = false,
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

  /// 详情原图关闭边框后仍在右下角显示同款进度。
  final bool showBadgeWhenDisabled;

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
      !VenireMotionTheme.of(context).tier.isOff;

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
    final progress = _normalizedProgress(widget.progress);
    if (!config.enabled) {
      if (!widget.showBadgeWhenDisabled) {
        return widget.child ?? const SizedBox.shrink();
      }
      return Stack(
        fit: StackFit.passthrough,
        children: [
          ?widget.child,
          Positioned.fill(
            child: IgnorePointer(
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Align(
                  alignment: Alignment.bottomRight,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: VenireImageLoadProgressBadge(
                      progress: progress,
                      indicatorStyle: config.indicatorStyle,
                      showPercentage: config.showPercentage,
                      animate: widget.animate,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      );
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
                      animate: widget.animate,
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

double? _normalizedProgress(double? value) =>
    value != null && value.isFinite ? value.clamp(0.0, 1.0) : null;

/// Uses the same progress and typography as the centered detail overlay.
class VenireImageLoadProgressBadge extends StatelessWidget {
  const VenireImageLoadProgressBadge({
    super.key,
    this.progress,
    this.indicatorStyle,
    this.showPercentage,
    this.animate = true,
  });

  final double? progress;
  final VenireImageLoadIndicatorStyle? indicatorStyle;
  final bool? showPercentage;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    final scoped = VenireImageLoadFrameScope.of(context);
    return _VenireImageLoadProgressOverlay(
      progress: _normalizedProgress(progress),
      indicatorStyle: indicatorStyle ?? scoped.indicatorStyle,
      showPercentage: showPercentage ?? scoped.showPercentage,
      animate: animate,
      compact: true,
    );
  }
}

class _VenireImageLoadProgressOverlay extends StatelessWidget {
  const _VenireImageLoadProgressOverlay({
    required this.progress,
    required this.indicatorStyle,
    required this.showPercentage,
    required this.animate,
    this.compact = false,
  });

  final double? progress;
  final VenireImageLoadIndicatorStyle indicatorStyle;
  final bool showPercentage;
  final bool compact;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final motion = VenireMotionTheme.of(context);
    final moving = animate && !motion.tier.isOff;
    final background = compact
        ? scheme.scrim.withValues(alpha: 0.78)
        : scheme.surfaceContainerHighest.withValues(alpha: 0.96);
    final active = compact ? scheme.primaryFixed : scheme.primary;
    final track = active.withValues(alpha: 0.22);
    final number = compact ? Colors.white : scheme.onSurface;
    final accent = compact ? scheme.tertiaryFixed : scheme.tertiary;
    final value = progress;
    final onlyDigits = indicatorStyle == VenireImageLoadIndicatorStyle.percentOnly;
    final percent = value == null ? null : (value * 100).round();
    final digits = percent != null && (showPercentage || onlyDigits)
        ? _LoadPercentage(
            percent: percent,
            compact: compact,
            color: number,
            accent: accent,
            animate: moving,
          )
        : null;

    Widget pill(Widget child) => DecoratedBox(
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 10 : 14,
          vertical: compact ? 6 : 8,
        ),
        child: child,
      ),
    );

    Widget ring({required bool wavy}) {
      final diameter = compact ? 56.0 : 76.0;
      final stroke = compact ? 3.5 : 4.5;
      return DecoratedBox(
        decoration: BoxDecoration(color: background, shape: BoxShape.circle),
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: Stack(
            alignment: Alignment.center,
            children: [
              if (wavy)
                M3EProgressIndicator.circularWavy(
                  key: const ValueKey('venire_image_load_wavy_ring'),
                  value: value,
                  size: diameter,
                  strokeWidth: stroke,
                  trackStrokeWidth: stroke - 1,
                  wavelength: compact ? 17 : 21,
                  color: active,
                  trackColor: track,
                )
              else
                M3EProgressIndicator.circular(
                  key: const ValueKey('venire_image_load_circular_indicator'),
                  value: value,
                  size: diameter,
                  strokeWidth: stroke,
                  trackStrokeWidth: stroke - 1,
                  color: active,
                  trackColor: track,
                ),
              if (digits != null)
                SizedBox(
                  width: diameter * 0.63,
                  height: diameter * 0.4,
                  child: FittedBox(fit: BoxFit.scaleDown, child: digits),
                ),
            ],
          ),
        ),
      );
    }

    Widget bar({required bool includeRing}) => pill(
      Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (includeRing || digits != null) ...[
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (includeRing)
                  M3EProgressIndicator.circular(
                    key: const ValueKey('venire_image_load_circular_indicator'),
                    value: value,
                    size: compact ? 16 : 22,
                    strokeWidth: compact ? 2.2 : 2.8,
                    color: active,
                    trackColor: track,
                  ),
                if (includeRing && digits != null) const SizedBox(width: 8),
                ?digits,
              ],
            ),
            const SizedBox(height: 6),
          ],
          SizedBox(
            width: compact ? 76 : 112,
            child: M3EProgressIndicator.linearWavy(
              key: const ValueKey('venire_image_load_wavy_indicator'),
              value: value,
              color: active,
              trackColor: track,
            ),
          ),
        ],
      ),
    );

    Widget morph() => M3ELoadingIndicator(
      size: compact ? 26 : 36,
      color: active,
    );

    final indicator = switch (indicatorStyle) {
      VenireImageLoadIndicatorStyle.wavyRing => ring(wavy: true),
      VenireImageLoadIndicatorStyle.circularRing => ring(wavy: false),
      VenireImageLoadIndicatorStyle.wavyAndCircularPercent =>
        bar(includeRing: true),
      VenireImageLoadIndicatorStyle.wavyBar => bar(includeRing: false),
      VenireImageLoadIndicatorStyle.percentOnly => pill(digits ?? morph()),
      VenireImageLoadIndicatorStyle.morphShape => pill(
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            morph(),
            if (digits != null) ...[const SizedBox(width: 6), digits],
          ],
        ),
      ),
    };

    return Semantics.fromProperties(
      container: true,
      excludeSemantics: true,
      properties: percent == null
          ? const SemanticsProperties()
          : SemanticsProperties(
              role: ui.SemanticsRole.progressBar,
              minValue: '0',
              maxValue: '100',
              value: '$percent%',
            ),
      child: TickerMode(enabled: moving, child: indicator),
    );
  }
}

/// One retargetable tween keeps fast chunk updates from stacking old labels.
class _LoadPercentage extends StatelessWidget {
  const _LoadPercentage({
    required this.percent,
    required this.compact,
    required this.color,
    required this.accent,
    required this.animate,
  });

  final int percent;
  final bool compact;
  final Color color;
  final Color accent;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionTheme.of(context);
    final style = Theme.of(context).textTheme.titleLarge!.copyWith(
      fontSize: compact ? 17 : 24,
      fontWeight: FontWeight.w900,
      fontFeatures: const [ui.FontFeature.tabularFigures()],
      color: color,
      letterSpacing: 0,
      height: 1,
    );

    Widget label(int amount) => Text.rich(
      TextSpan(
        text: '$amount',
        children: [
          TextSpan(
            text: '%',
            style: TextStyle(
              fontSize: compact ? 11 : 15,
              fontWeight: FontWeight.w800,
              color: accent,
            ),
          ),
        ],
      ),
      key: const ValueKey('venire_image_load_percent_text'),
      style: style,
      maxLines: 1,
      textDirection: TextDirection.ltr,
    );

    if (!animate || percent == 100 || percent == 0) return label(percent);
    return TweenAnimationBuilder<double>(
      tween: Tween(end: percent.toDouble()),
      duration: motion.effectiveEffects(context),
      curve: motion.effectsCurve,
      builder: (_, value, _) => label(value.round()),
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
