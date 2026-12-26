import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show M3EShapeClipper, M3EShapeKind;

import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';
import 'venire_connected_button_group.dart';

/// 离散档位条目模型，供 [VenireMetaphorSegmentedSlider] 渲染大字号读数、刻度与隐喻状态。
@immutable
class VenireMetaphorStop<T> {
  const VenireMetaphorStop({
    required this.value,
    required this.label,
    this.headline,
    this.subtitle,
    this.semanticLabel,
    this.metaphorIntensity,
  });

  /// 档位对应的强类型业务值。
  final T value;

  /// 滑块下方展示的短刻度标签（如 `1080P`、`1.0`）。
  final String label;

  /// 顶部大字号主读数；缺省时回退到 [label]。
  final String? headline;

  /// 紧随主读数旁的辅助说明（如 `HD`、`x`）。
  final String? subtitle;

  /// 屏幕阅读器播报标签；缺省时由 [headline]/[label] 与 [subtitle] 拼接。
  final String? semanticLabel;

  /// 0.0..1.0 的隐喻强度值；缺省时按档位索引线性归一化。
  final double? metaphorIntensity;

  String get resolvedHeadline => headline ?? label;

  String get resolvedSemanticLabel {
    if (semanticLabel != null && semanticLabel!.isNotEmpty) {
      return semanticLabel!;
    }
    if (subtitle != null && subtitle!.isNotEmpty) {
      return '$resolvedHeadline $subtitle';
    }
    return resolvedHeadline;
  }
}

/// [VenireMetaphorSegmentedSlider] 内置的隐喻可视化变体，映射 `venire.DESIGN`。
enum VenireMetaphorVariant {
  /// 点阵密度波纹（适合画质、码率、清晰度等档位）。
  dotMatrixDensity,

  /// 多边形形变残影（适合播放速度、帧率、动效节奏等档位）。
  morphTrail,

  /// 纯粗分段刻度（无额外隐喻插画，保留大字号读数与 Detent 轨道）。
  plainDetent,
}

/// 底部互斥选项条目，强制携带 Glyph 图标以满足 Connected Button Group 规范。
@immutable
class VenireMetaphorGroupOption<T> {
  const VenireMetaphorGroupOption({
    required this.value,
    required this.label,
    required this.icon,
    this.tooltip,
    this.enabled = true,
    this.key,
  });

  final T value;
  final String label;
  final Widget icon;
  final String? tooltip;
  final bool enabled;
  final Key? key;
}

/// 隐喻可视化粗分段滑块（`components.metaphor_segmented_slider`）。
///
/// 由四层垂直信息结构组成：
/// 1. 大字号当前档位读数 + 辅助单位/标签；
/// 2. 可插拔隐喻可视化插槽（内置 [VenireDotMatrixMetaphor] 与 [VenireMorphTrailMetaphor]）；
/// 3. 粗分段 Detent 轨道（超椭圆连续圆角 + 竖向胶囊滑块 + 刻度圆点 + 键盘方向键与无障碍支持）；
/// 4. 可选的底部互斥选项组（严格使用带 Glyph 图标的 [ConnectedButtonGroup]）。
class VenireMetaphorSegmentedSlider<T, G> extends StatefulWidget {
  const VenireMetaphorSegmentedSlider({
    super.key,
    required this.stops,
    required this.selectedValue,
    required this.onChanged,
    this.title,
    this.variant = VenireMetaphorVariant.dotMatrixDensity,
    this.metaphorBuilder,
    this.attachedGroupTitle,
    this.attachedOptions = const [],
    this.selectedAttachedValue,
    this.onAttachedChanged,
    this.attachedStyle = ConnectedButtonStyle.filled,
    this.enabled = true,
    this.semanticSliderLabel,
    this.surfaceColor,
    this.padding = const EdgeInsets.all(16),
  }) : assert(stops.length >= 2, 'At least two stops are required.');

  final List<VenireMetaphorStop<T>> stops;
  final T selectedValue;
  final ValueChanged<T>? onChanged;
  final String? title;
  final VenireMetaphorVariant variant;

  /// 自定义隐喻可视化插槽；提供时覆盖 [variant] 默认可视化。
  final Widget Function(
    BuildContext context,
    VenireMetaphorStop<T> currentStop,
    int selectedIndex,
    double normalizedIntensity,
  )?
  metaphorBuilder;

  final String? attachedGroupTitle;
  final List<VenireMetaphorGroupOption<G>> attachedOptions;
  final G? selectedAttachedValue;
  final ValueChanged<G>? onAttachedChanged;
  final ConnectedButtonStyle attachedStyle;

  final bool enabled;
  final String? semanticSliderLabel;
  final Color? surfaceColor;
  final EdgeInsetsGeometry padding;

  @override
  State<VenireMetaphorSegmentedSlider<T, G>> createState() =>
      _VenireMetaphorSegmentedSliderState<T, G>();
}

class _VenireMetaphorSegmentedSliderState<T, G>
    extends State<VenireMetaphorSegmentedSlider<T, G>> {
  int get _selectedIndex {
    final idx = widget.stops.indexWhere((s) => s.value == widget.selectedValue);
    return idx >= 0 ? idx : 0;
  }

  double _intensityFor(int index) {
    final stop = widget.stops[index];
    if (stop.metaphorIntensity != null) {
      return stop.metaphorIntensity!.clamp(0.0, 1.0);
    }
    if (widget.stops.length <= 1) return 1.0;
    return index / (widget.stops.length - 1);
  }

  void _selectIndex(int index) {
    if (!widget.enabled || widget.onChanged == null) return;
    final clamped = index.clamp(0, widget.stops.length - 1);
    if (clamped == _selectedIndex) return;
    HapticFeedback.selectionClick();
    widget.onChanged!(widget.stops[clamped].value);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final selectedIndex = _selectedIndex;
    final currentStop = widget.stops[selectedIndex];
    final intensity = _intensityFor(selectedIndex);
    final motion = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.microEffect,
    );

    final Widget? metaphorVisual = widget.metaphorBuilder != null
        ? widget.metaphorBuilder!(context, currentStop, selectedIndex, intensity)
        : switch (widget.variant) {
            VenireMetaphorVariant.dotMatrixDensity => VenireDotMatrixMetaphor(
              intensity: intensity,
              selectedIndex: selectedIndex,
              stopCount: widget.stops.length,
              duration: motion.duration,
              curve: motion.curve,
            ),
            VenireMetaphorVariant.morphTrail => VenireMorphTrailMetaphor(
              intensity: intensity,
              selectedIndex: selectedIndex,
              duration: motion.duration,
              curve: motion.curve,
            ),
            VenireMetaphorVariant.plainDetent => null,
          };

    final containerBg = widget.surfaceColor ?? scheme.surfaceContainer;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DecoratedBox(
          decoration: ShapeDecoration(
            color: containerBg,
            shape: RoundedSuperellipseBorder(
              borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
              side: BorderSide(
                color: scheme.outlineVariant.withValues(alpha: 0.45),
              ),
            ),
          ),
          child: Padding(
            padding: widget.padding,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (widget.title != null && widget.title!.isNotEmpty) ...[
                  Text(
                    widget.title!,
                    style: theme.textTheme.labelLarge?.copyWith(
                      color: scheme.onSurfaceVariant,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                ],
                Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    AnimatedSwitcher(
                      duration: motion.duration,
                      switchInCurve: motion.curve,
                      switchOutCurve: motion.curve,
                      child: Text(
                        currentStop.resolvedHeadline,
                        key: ValueKey<String>(currentStop.resolvedHeadline),
                        style: theme.textTheme.headlineLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: scheme.onSurface,
                          letterSpacing: -0.5,
                        ),
                      ),
                    ),
                    if (currentStop.subtitle != null &&
                        currentStop.subtitle!.isNotEmpty) ...[
                      const SizedBox(width: 8),
                      Text(
                        currentStop.subtitle!,
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ],
                ),
                if (metaphorVisual != null) ...[
                  const SizedBox(height: 12),
                  metaphorVisual,
                ],
                const SizedBox(height: 14),
                _ChunkyDetentTrack(
                  stops: widget.stops,
                  selectedIndex: selectedIndex,
                  enabled: widget.enabled && widget.onChanged != null,
                  semanticLabel:
                      widget.semanticSliderLabel ??
                      widget.title ??
                      currentStop.resolvedSemanticLabel,
                  duration: motion.duration,
                  curve: motion.curve,
                  onSelectIndex: _selectIndex,
                ),
              ],
            ),
          ),
        ),
        if (widget.attachedOptions.isNotEmpty) ...[
          const SizedBox(height: 14),
          if (widget.attachedGroupTitle != null &&
              widget.attachedGroupTitle!.isNotEmpty) ...[
            Padding(
              padding: const EdgeInsets.only(left: 4, bottom: 8),
              child: Text(
                widget.attachedGroupTitle!,
                style: theme.textTheme.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
          ConnectedButtonGroup.singleSelect<G>(
            style: widget.attachedStyle,
            equalWidth: true,
            size: ConnectedButtonSize.m,
            selected: widget.selectedAttachedValue,
            onChanged: (value) {
              if (!widget.enabled) return;
              widget.onAttachedChanged?.call(value);
            },
            options: [
              for (final opt in widget.attachedOptions)
                ConnectedButtonOption<G>(
                  key: opt.key,
                  value: opt.value,
                  label: Text(opt.label),
                  icon: opt.icon,
                  tooltip: opt.tooltip ?? opt.label,
                  enabled: widget.enabled && opt.enabled,
                ),
            ],
          ),
        ],
      ],
    );
  }
}

class _ChunkyDetentTrack<T> extends StatefulWidget {
  const _ChunkyDetentTrack({
    required this.stops,
    required this.selectedIndex,
    required this.enabled,
    required this.semanticLabel,
    required this.duration,
    required this.curve,
    required this.onSelectIndex,
  });

  final List<VenireMetaphorStop<T>> stops;
  final int selectedIndex;
  final bool enabled;
  final String semanticLabel;
  final Duration duration;
  final Curve curve;
  final ValueChanged<int> onSelectIndex;

  @override
  State<_ChunkyDetentTrack<T>> createState() => _ChunkyDetentTrackState<T>();
}

class _ChunkyDetentTrackState<T> extends State<_ChunkyDetentTrack<T>> {
  bool _focused = false;

  int _indexForLocalDx(double dx, double width) {
    final count = widget.stops.length;
    if (count <= 1 || width <= 0) return 0;
    final padding = 18.0;
    final usable = (width - padding * 2).clamp(1.0, double.infinity);
    final t = ((dx - padding) / usable).clamp(0.0, 1.0);
    return (t * (count - 1)).round().clamp(0, count - 1);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final count = widget.stops.length;
    final current = widget.stops[widget.selectedIndex];
    final canDecrease = widget.enabled && widget.selectedIndex > 0;
    final canIncrease = widget.enabled && widget.selectedIndex < count - 1;

    return FocusableActionDetector(
      enabled: widget.enabled,
      onShowFocusHighlight: (focused) => setState(() => _focused = focused),
      shortcuts: const <ShortcutActivator, Intent>{
        SingleActivator(LogicalKeyboardKey.arrowLeft): _StepSliderIntent(-1),
        SingleActivator(LogicalKeyboardKey.arrowDown): _StepSliderIntent(-1),
        SingleActivator(LogicalKeyboardKey.arrowRight): _StepSliderIntent(1),
        SingleActivator(LogicalKeyboardKey.arrowUp): _StepSliderIntent(1),
        SingleActivator(LogicalKeyboardKey.home): _JumpSliderIntent(0),
        SingleActivator(LogicalKeyboardKey.end): _JumpSliderIntent(-1),
      },
      actions: <Type, Action<Intent>>{
        _StepSliderIntent: CallbackAction<_StepSliderIntent>(
          onInvoke: (intent) {
            widget.onSelectIndex(widget.selectedIndex + intent.delta);
            return null;
          },
        ),
        _JumpSliderIntent: CallbackAction<_JumpSliderIntent>(
          onInvoke: (intent) {
            final target = intent.targetIndex < 0
                ? count - 1
                : intent.targetIndex;
            widget.onSelectIndex(target);
            return null;
          },
        ),
      },
      child: Semantics(
        slider: true,
        enabled: widget.enabled,
        label: widget.semanticLabel,
        value: current.resolvedSemanticLabel,
        decreasedValue: canDecrease
            ? widget.stops[widget.selectedIndex - 1].resolvedSemanticLabel
            : null,
        increasedValue: canIncrease
            ? widget.stops[widget.selectedIndex + 1].resolvedSemanticLabel
            : null,
        onDecrease: canDecrease
            ? () => widget.onSelectIndex(widget.selectedIndex - 1)
            : null,
        onIncrease: canIncrease
            ? () => widget.onSelectIndex(widget.selectedIndex + 1)
            : null,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            LayoutBuilder(
              builder: (context, constraints) {
                final trackWidth = constraints.maxWidth.isFinite
                    ? constraints.maxWidth
                    : 280.0;
                final fraction = count <= 1
                    ? 1.0
                    : widget.selectedIndex / (count - 1);
                return GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTapDown: widget.enabled
                      ? (details) => widget.onSelectIndex(
                          _indexForLocalDx(
                            details.localPosition.dx,
                            trackWidth,
                          ),
                        )
                      : null,
                  onHorizontalDragUpdate: widget.enabled
                      ? (details) => widget.onSelectIndex(
                          _indexForLocalDx(
                            details.localPosition.dx,
                            trackWidth,
                          ),
                        )
                      : null,
                  child: MouseRegion(
                    cursor: widget.enabled
                        ? SystemMouseCursors.click
                        : SystemMouseCursors.basic,
                    child: SizedBox(
                      height: 52,
                      child: TweenAnimationBuilder<double>(
                        tween: Tween<double>(end: fraction),
                        duration: widget.duration,
                        curve: widget.curve,
                        builder: (context, animatedFraction, _) {
                          return CustomPaint(
                            size: Size(trackWidth, 52),
                            painter: _ChunkyDetentTrackPainter(
                              fraction: animatedFraction,
                              stopCount: count,
                              activeColor: widget.enabled
                                  ? scheme.primary
                                  : scheme.onSurface.withValues(alpha: 0.24),
                              inactiveColor: scheme.surfaceContainerHighest,
                              thumbColor: widget.enabled
                                  ? scheme.primary
                                  : scheme.onSurface.withValues(alpha: 0.38),
                              activeDotColor: scheme.onPrimary.withValues(
                                alpha: 0.72,
                              ),
                              inactiveDotColor: scheme.onSurfaceVariant
                                  .withValues(alpha: 0.55),
                              focusRingColor: _focused ? scheme.primary : null,
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                );
              },
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                for (var i = 0; i < count; i++)
                  Expanded(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: widget.enabled
                          ? () => widget.onSelectIndex(i)
                          : null,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 2),
                        child: Text(
                          widget.stops[i].label,
                          textAlign: i == 0
                              ? TextAlign.start
                              : i == count - 1
                              ? TextAlign.end
                              : TextAlign.center,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: i == widget.selectedIndex
                                ? scheme.primary
                                : scheme.onSurfaceVariant,
                            fontWeight: i == widget.selectedIndex
                                ? FontWeight.w700
                                : FontWeight.w500,
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _StepSliderIntent extends Intent {
  const _StepSliderIntent(this.delta);
  final int delta;
}

class _JumpSliderIntent extends Intent {
  const _JumpSliderIntent(this.targetIndex);
  final int targetIndex;
}

class _ChunkyDetentTrackPainter extends CustomPainter {
  const _ChunkyDetentTrackPainter({
    required this.fraction,
    required this.stopCount,
    required this.activeColor,
    required this.inactiveColor,
    required this.thumbColor,
    required this.activeDotColor,
    required this.inactiveDotColor,
    this.focusRingColor,
  });

  final double fraction;
  final int stopCount;
  final Color activeColor;
  final Color inactiveColor;
  final Color thumbColor;
  final Color activeDotColor;
  final Color inactiveDotColor;
  final Color? focusRingColor;

  @override
  void paint(Canvas canvas, Size size) {
    const trackHeight = 44.0;
    const thumbWidth = 4.0;
    const thumbGap = 5.0;
    const trackInset = 18.0;

    final trackTop = (size.height - trackHeight) / 2;
    final usable = (size.width - trackInset * 2).clamp(1.0, double.infinity);
    final thumbX = (trackInset + usable * fraction).clamp(
      thumbWidth / 2,
      size.width - thumbWidth / 2,
    );

    final activeRight = (thumbX - thumbWidth / 2 - thumbGap).clamp(
      0.0,
      size.width,
    );
    final inactiveLeft = (thumbX + thumbWidth / 2 + thumbGap).clamp(
      0.0,
      size.width,
    );

    if (activeRight > 6) {
      final activeRect = Rect.fromLTWH(0, trackTop, activeRight, trackHeight);
      final activeShape = RoundedSuperellipseBorder(
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(VenireShapes.large),
          bottomLeft: Radius.circular(VenireShapes.large),
          topRight: Radius.circular(VenireShapes.extraSmall),
          bottomRight: Radius.circular(VenireShapes.extraSmall),
        ),
      );
      canvas.drawPath(
        activeShape.getOuterPath(activeRect),
        Paint()..color = activeColor,
      );
    }

    if (size.width - inactiveLeft > 6) {
      final inactiveRect = Rect.fromLTWH(
        inactiveLeft,
        trackTop,
        size.width - inactiveLeft,
        trackHeight,
      );
      final inactiveShape = RoundedSuperellipseBorder(
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(VenireShapes.extraSmall),
          bottomLeft: Radius.circular(VenireShapes.extraSmall),
          topRight: Radius.circular(VenireShapes.large),
          bottomRight: Radius.circular(VenireShapes.large),
        ),
      );
      canvas.drawPath(
        inactiveShape.getOuterPath(inactiveRect),
        Paint()..color = inactiveColor,
      );
    }

    final centerY = size.height / 2;
    for (var i = 0; i < stopCount; i++) {
      final stopT = stopCount <= 1 ? 0.0 : i / (stopCount - 1);
      final dotX = trackInset + usable * stopT;
      if ((dotX - thumbX).abs() < thumbWidth / 2 + thumbGap + 3) continue;
      final isActiveSide = dotX < thumbX;
      canvas.drawCircle(
        Offset(dotX, centerY),
        2.4,
        Paint()..color = isActiveSide ? activeDotColor : inactiveDotColor,
      );
    }

    final thumbRect = Rect.fromCenter(
      center: Offset(thumbX, centerY),
      width: thumbWidth,
      height: size.height,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(thumbRect, const Radius.circular(thumbWidth)),
      Paint()..color = thumbColor,
    );

    if (focusRingColor != null) {
      final ringRect = Rect.fromLTWH(0, trackTop, size.width, trackHeight)
          .inflate(2);
      final ringShape = RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(VenireShapes.large + 2),
      );
      canvas.drawPath(
        ringShape.getOuterPath(ringRect),
        Paint()
          ..color = focusRingColor!
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _ChunkyDetentTrackPainter oldDelegate) {
    return oldDelegate.fraction != fraction ||
        oldDelegate.stopCount != stopCount ||
        oldDelegate.activeColor != activeColor ||
        oldDelegate.inactiveColor != inactiveColor ||
        oldDelegate.thumbColor != thumbColor ||
        oldDelegate.focusRingColor != focusRingColor;
  }
}

/// 点阵密度波纹隐喻（类似画质/码率分布矩阵），随当前档位实时更新亮起高度与高亮峰位。
class VenireDotMatrixMetaphor extends StatelessWidget {
  const VenireDotMatrixMetaphor({
    super.key,
    required this.intensity,
    required this.selectedIndex,
    required this.stopCount,
    required this.duration,
    required this.curve,
    this.columns = 24,
    this.rows = 6,
    this.height = 68,
  });

  final double intensity;
  final int selectedIndex;
  final int stopCount;
  final Duration duration;
  final Curve curve;
  final int columns;
  final int rows;
  final double height;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SizedBox(
      height: height,
      child: TweenAnimationBuilder<double>(
        tween: Tween<double>(end: intensity.clamp(0.0, 1.0)),
        duration: duration,
        curve: curve,
        builder: (context, animatedIntensity, _) {
          return CustomPaint(
            painter: _DotMatrixPainter(
              intensity: animatedIntensity,
              columns: columns,
              rows: rows,
              activeColor: scheme.primary,
              secondaryColor: scheme.secondaryContainer,
              inactiveColor: scheme.onSurface.withValues(alpha: 0.12),
            ),
          );
        },
      ),
    );
  }
}

class _DotMatrixPainter extends CustomPainter {
  const _DotMatrixPainter({
    required this.intensity,
    required this.columns,
    required this.rows,
    required this.activeColor,
    required this.secondaryColor,
    required this.inactiveColor,
  });

  final double intensity;
  final int columns;
  final int rows;
  final Color activeColor;
  final Color secondaryColor;
  final Color inactiveColor;

  @override
  void paint(Canvas canvas, Size size) {
    const gap = 3.0;
    final cellW = (size.width - gap * (columns - 1)) / columns;
    final cellH = (size.height - gap * (rows - 1)) / rows;
    final dotSize = math.min(cellW, cellH).clamp(4.0, 12.0);
    final totalW = dotSize * columns + gap * (columns - 1);
    final totalH = dotSize * rows + gap * (rows - 1);
    final startX = (size.width - totalW) / 2;
    final startY = (size.height - totalH) / 2;

    final peakCol = (0.15 + 0.72 * intensity) * (columns - 1);
    final baseFillRows = 1.2 + intensity * 1.4;

    for (var col = 0; col < columns; col++) {
      final dist = (col - peakCol).abs();
      final bell = math.exp(-(dist * dist) / 7.5);
      final litHeight = (baseFillRows + bell * (rows - baseFillRows)).clamp(
        1.0,
        rows.toDouble(),
      );
      for (var row = 0; row < rows; row++) {
        final fromBottom = rows - 1 - row;
        final isPeak = dist < 2.2 && fromBottom < litHeight;
        final isLit = fromBottom < litHeight;
        final Color color;
        if (isPeak) {
          color = activeColor;
        } else if (isLit) {
          color = Color.lerp(secondaryColor, activeColor, 0.35)!;
        } else {
          color = inactiveColor;
        }
        final rect = Rect.fromLTWH(
          startX + col * (dotSize + gap),
          startY + row * (dotSize + gap),
          dotSize,
          dotSize,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(rect, Radius.circular(dotSize * 0.32)),
          Paint()..color = color,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DotMatrixPainter oldDelegate) {
    return oldDelegate.intensity != intensity ||
        oldDelegate.activeColor != activeColor ||
        oldDelegate.secondaryColor != secondaryColor ||
        oldDelegate.inactiveColor != inactiveColor;
  }
}

/// 多边形形变残影隐喻（类似倍速/节奏的动态拖尾视觉）。
class VenireMorphTrailMetaphor extends StatelessWidget {
  const VenireMorphTrailMetaphor({
    super.key,
    required this.intensity,
    required this.selectedIndex,
    required this.duration,
    required this.curve,
    this.height = 56,
  });

  final double intensity;
  final int selectedIndex;
  final Duration duration;
  final Curve curve;
  final double height;

  static const List<M3EShapeKind> _kinds = [
    M3EShapeKind.bun,
    M3EShapeKind.cookie9Sided,
    M3EShapeKind.clover4Leaf,
    M3EShapeKind.pentagon,
    M3EShapeKind.gem,
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final palette = [
      scheme.tertiary,
      scheme.primary,
      scheme.secondary,
      scheme.primaryContainer,
      scheme.secondaryContainer,
    ];

    return SizedBox(
      height: height,
      child: TweenAnimationBuilder<double>(
        tween: Tween<double>(end: intensity.clamp(0.0, 1.0)),
        duration: duration,
        curve: curve,
        builder: (context, animatedIntensity, _) {
          final activeIdx = (animatedIntensity * (_kinds.length - 1))
              .round()
              .clamp(0, _kinds.length - 1);
          final trailSpread = 2.5 + animatedIntensity * 8.0;
          return Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              for (var i = 0; i < _kinds.length; i++)
                Flexible(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: _MorphTrailBadge(
                      kind: _kinds[i],
                      color: palette[i],
                      active: i == activeIdx,
                      trailSpread: trailSpread,
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _MorphTrailBadge extends StatelessWidget {
  const _MorphTrailBadge({
    required this.kind,
    required this.color,
    required this.active,
    required this.trailSpread,
  });

  final M3EShapeKind kind;
  final Color color;
  final bool active;
  final double trailSpread;

  @override
  Widget build(BuildContext context) {
    final size = active ? 42.0 : 34.0;
    return SizedBox(
      width: 52,
      height: 46,
      child: Stack(
        alignment: Alignment.center,
        children: [
          for (var ghost = 2; ghost >= 1; ghost--)
            Transform.translate(
              offset: Offset(-ghost * (trailSpread * 0.45), 0),
              child: ClipPath(
                clipper: M3EShapeClipper(kind),
                child: Container(
                  width: size,
                  height: size,
                  color: color.withValues(alpha: ghost == 2 ? 0.16 : 0.34),
                ),
              ),
            ),
          ClipPath(
            clipper: M3EShapeClipper(kind),
            child: Container(
              width: size,
              height: size,
              color: active ? color : color.withValues(alpha: 0.72),
            ),
          ),
        ],
      ),
    );
  }
}
