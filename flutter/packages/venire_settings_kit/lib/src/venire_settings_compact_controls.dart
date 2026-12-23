import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Material 3 Expressive 紧凑视觉切换胶囊（提取自 Ptilo 设置，供 Ptilo 与 Rossi 共享）。
///
/// 替代冗长的垂直 `SwitchListTile` 瀑布，多个开关可在 `Wrap` 内紧凑平铺。
class VenireExpressiveToggleChip extends StatelessWidget {
  const VenireExpressiveToggleChip({
    super.key,
    this.label,
    required this.selected,
    required this.onTap,
    this.leading,
    this.glyph,
    this.icon,
    this.activeColor,
    this.accentColor,
    this.enabled = true,
  });

  final String? label;
  final bool selected;
  final VoidCallback? onTap;
  final Widget? leading;
  final Glyph? glyph;
  final IconData? icon;
  final Color? activeColor;
  final Color? accentColor;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final accent = activeColor ?? accentColor ?? scheme.primary;
    final hasLabel = label != null && label!.isNotEmpty;
    final iconColor = selected ? accent : scheme.onSurfaceVariant;
    final effectiveLeading =
        leading ??
        (glyph != null
            ? GlyphIcon(glyph!, size: 14, color: iconColor)
            : (icon != null
                  ? VenireAutoGlyphIcon.fromIconData(
                      icon!,
                      size: 14,
                      color: iconColor,
                    )
                  : null));
    final bg = selected
        ? accent.withValues(alpha: 0.18)
        : scheme.surfaceContainerHighest.withValues(alpha: 0.52);
    final border = selected
        ? accent.withValues(alpha: 0.72)
        : scheme.outlineVariant.withValues(alpha: 0.42);
    final radius = selected ? 13.0 : 999.0;

    return Opacity(
      opacity: enabled ? 1.0 : 0.48,
      child: Semantics(
        toggled: selected,
        enabled: enabled,
        label: label,
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: BorderRadius.circular(radius),
            onTap: enabled && onTap != null
                ? () {
                    HapticFeedback.selectionClick();
                    onTap!();
                  }
                : null,
            child: AnimatedContainer(
              duration: VenireMotion.defaultEffects,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(radius),
                border: Border.all(color: border, width: selected ? 1.3 : 1),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (effectiveLeading != null) ...[
                    effectiveLeading,
                    if (hasLabel) const SizedBox(width: 5),
                  ],
                  if (hasLabel)
                    Flexible(
                      child: Text(
                        label!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: tt.labelMedium?.copyWith(
                          fontWeight: selected
                              ? FontWeight.w700
                              : FontWeight.w500,
                          color: selected
                              ? scheme.onSurface
                              : scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  if (selected) ...[
                    const SizedBox(width: 5),
                    GlyphIcon(AppGlyphs.check, size: 13, color: accent),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Material 3 Expressive 触感直拖数值胶囊（提取自 Ptilo 设置，供全仓共享）。
///
/// 整条 36dp 单行胶囊即是进度填充容器，支持点击定位与左右滑动调节，
/// 替代 96dp 高的「大形状图标 + 标题行 + 独立滑块」老版堆砌式卡片。
class VenireExpressiveScrubPill extends StatefulWidget {
  const VenireExpressiveScrubPill({
    super.key,
    required this.label,
    required this.valueText,
    required this.value,
    required this.min,
    required this.max,
    required this.divisions,
    required this.onChanged,
    this.leading,
    this.accentColor,
    this.height = 36,
    this.enabled = true,
  });

  final String label;
  final String valueText;
  final double value;
  final double min;
  final double max;
  final int divisions;
  final ValueChanged<double> onChanged;
  final Widget? leading;
  final Color? accentColor;
  final double height;
  final bool enabled;

  @override
  State<VenireExpressiveScrubPill> createState() =>
      _VenireExpressiveScrubPillState();
}

class _VenireExpressiveScrubPillState extends State<VenireExpressiveScrubPill> {
  bool _dragging = false;

  double get _range => widget.max - widget.min;

  double get _normalized => _range <= 0
      ? 0.0
      : ((widget.value - widget.min) / _range).clamp(0.0, 1.0);

  void _updateFromDx(double dx, double width) {
    if (!widget.enabled || width <= 0 || _range <= 0) return;
    final raw = (dx / width).clamp(0.0, 1.0);
    final snapped = widget.divisions > 0
        ? (raw * widget.divisions).round() / widget.divisions
        : raw;
    final next = widget.min + snapped * _range;
    if ((next - widget.value).abs() > 1e-6) {
      HapticFeedback.selectionClick();
      widget.onChanged(next);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final accent = widget.enabled
        ? (widget.accentColor ?? scheme.primary)
        : scheme.onSurfaceVariant;
    final radius = _dragging ? 14.0 : 11.0;
    final fraction = _normalized;

    return Opacity(
      opacity: widget.enabled ? 1.0 : 0.48,
      child: Semantics(
        slider: true,
        enabled: widget.enabled,
        label: widget.label,
        value: widget.valueText,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final fillWidth = (width * fraction).clamp(0.0, width);
            return MouseRegion(
              cursor: widget.enabled
                  ? SystemMouseCursors.resizeLeftRight
                  : SystemMouseCursors.basic,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTapDown: widget.enabled
                    ? (d) {
                        setState(() => _dragging = true);
                        _updateFromDx(d.localPosition.dx, width);
                      }
                    : null,
                onTapUp: widget.enabled
                    ? (_) => setState(() => _dragging = false)
                    : null,
                onTapCancel: widget.enabled
                    ? () => setState(() => _dragging = false)
                    : null,
                onHorizontalDragStart: widget.enabled
                    ? (d) {
                        setState(() => _dragging = true);
                        _updateFromDx(d.localPosition.dx, width);
                      }
                    : null,
                onHorizontalDragUpdate: widget.enabled
                    ? (d) => _updateFromDx(d.localPosition.dx, width)
                    : null,
                onHorizontalDragEnd: widget.enabled
                    ? (_) => setState(() => _dragging = false)
                    : null,
                onHorizontalDragCancel: widget.enabled
                    ? () => setState(() => _dragging = false)
                    : null,
                child: AnimatedContainer(
                  duration: _dragging
                      ? Duration.zero
                      : VenireMotion.defaultEffects,
                  height: widget.height,
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHighest.withValues(
                      alpha: 0.54,
                    ),
                    borderRadius: BorderRadius.circular(radius),
                    border: Border.all(
                      color: _dragging
                          ? accent.withValues(alpha: 0.85)
                          : scheme.outlineVariant.withValues(alpha: 0.40),
                      width: _dragging ? 1.4 : 1.0,
                    ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      if (widget.divisions > 0 && widget.divisions <= 14)
                        Positioned(
                          left: 10,
                          right: 10,
                          bottom: 3,
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: List.generate(widget.divisions + 1, (i) {
                              final t = i / widget.divisions;
                              final activeDot = t <= fraction + 0.001;
                              return Container(
                                width: 2.2,
                                height: 2.2,
                                decoration: BoxDecoration(
                                  color: activeDot
                                      ? accent.withValues(alpha: 0.55)
                                      : scheme.onSurfaceVariant.withValues(
                                          alpha: 0.24,
                                        ),
                                  shape: BoxShape.circle,
                                ),
                              );
                            }),
                          ),
                        ),
                      Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: AnimatedContainer(
                          duration: _dragging
                              ? Duration.zero
                              : VenireMotion.defaultEffects,
                          width: fillWidth,
                          height: widget.height,
                          decoration: BoxDecoration(
                            color: accent.withValues(
                              alpha: _dragging ? 0.30 : 0.20,
                            ),
                          ),
                        ),
                      ),
                      AnimatedPositioned(
                        duration: _dragging
                            ? Duration.zero
                            : VenireMotion.defaultEffects,
                        left: (fillWidth - 4).clamp(
                          3.0,
                          (width - 7).clamp(3.0, double.infinity),
                        ),
                        top: 7,
                        bottom: 7,
                        child: Container(
                          width: 3,
                          decoration: BoxDecoration(
                            color: accent.withValues(
                              alpha:
                                  fillWidth > 8 && fillWidth < 30 && !_dragging
                                  ? 0.28
                                  : (fraction > 0.001 || _dragging
                                        ? 0.90
                                        : 0.38),
                            ),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Row(
                          children: [
                            if (widget.leading != null) ...[
                              widget.leading!,
                              const SizedBox(width: 6),
                            ],
                            Expanded(
                              child: Text(
                                widget.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: tt.labelMedium?.copyWith(
                                  fontWeight: FontWeight.w600,
                                  color: scheme.onSurface,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 1.5,
                              ),
                              decoration: BoxDecoration(
                                color: scheme.surface.withValues(alpha: 0.78),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                widget.valueText,
                                style: tt.labelSmall?.copyWith(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  fontFeatures: const [
                                    FontFeature.tabularFigures(),
                                  ],
                                  color: accent,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

/// 宽屏双列、窄屏单列的紧凑 Bento 并排容器。
class VenireCompactBentoRow extends StatelessWidget {
  const VenireCompactBentoRow({
    super.key,
    required this.left,
    required this.right,
    this.breakpoint = 560,
    this.spacing = 10,
  });

  final Widget left;
  final Widget right;
  final double breakpoint;
  final double spacing;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= breakpoint) {
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: left),
              SizedBox(width: spacing),
              Expanded(child: right),
            ],
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            left,
            SizedBox(height: spacing),
            right,
          ],
        );
      },
    );
  }
}
