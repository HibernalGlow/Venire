import 'dart:ui' show PathMetric;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 真开关的迷你原位开关指示标。
class VenirePreviewTogglePipBadge extends StatelessWidget {
  const VenirePreviewTogglePipBadge({super.key, required this.value});

  final bool value;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final duration = context
        .venireMotionRole(VenireMotionRole.surfaceBento)
        .duration;
    return AnimatedContainer(
      duration: duration,
      width: 18,
      height: 11,
      padding: const EdgeInsets.all(1.5),
      decoration: BoxDecoration(
        color: value ? scheme.primary : scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          width: 1,
          color: value ? scheme.primary : scheme.outline,
        ),
      ),
      child: AnimatedAlign(
        duration: duration,
        alignment: value ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          width: 6,
          height: 6,
          decoration: BoxDecoration(
            color: value ? scheme.onPrimary : scheme.outline,
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }
}

/// 可切换项（点击切换 · 长按详述）的迷你循环指示标。
class VenirePreviewCyclePipBadge extends StatelessWidget {
  const VenirePreviewCyclePipBadge({super.key, required this.active});

  final bool active;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      height: 15,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        color: active ? scheme.tertiary : scheme.tertiaryContainer,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          width: 1,
          color: scheme.tertiary.withValues(alpha: active ? 1 : 0.65),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.sync_rounded,
            size: 10,
            color: active ? scheme.onTertiary : scheme.onTertiaryContainer,
          ),
        ],
      ),
    );
  }
}

/// 基于当前主题 ColorScheme 派生 6 个和谐的 Expressive 透色基准：
/// 主色、点缀色、暖肤/桃色、青碧色、辅色、珊瑚玫瑰色。
List<Color> venireExpressiveAccentPalette(ColorScheme scheme) {
  final isDark = scheme.brightness == Brightness.dark;
  Color shift(double hueDelta, {double satFactor = 1.0}) {
    final base = HSLColor.fromColor(scheme.primary);
    final hue = (base.hue + hueDelta) % 360.0;
    final sat = (base.saturation * satFactor).clamp(0.42, 0.78);
    final light = isDark ? 0.72 : 0.46;
    return HSLColor.fromAHSL(1.0, hue, sat, light).toColor();
  }

  bool tooClose(Color a, Color b) {
    final ha = HSLColor.fromColor(a);
    final hb = HSLColor.fromColor(b);
    if (ha.saturation < 0.12 || hb.saturation < 0.12) return true;
    final diff = (ha.hue - hb.hue).abs();
    return (diff > 180 ? 360 - diff : diff) < 26;
  }

  final primary = scheme.primary;
  final tertiary = tooClose(scheme.tertiary, primary)
      ? shift(48)
      : scheme.tertiary;
  final peach = isDark
      ? const Color(0xFFF2B8A2) // 柔和暖肤/桃色
      : const Color(0xFFD07A5B);
  final teal = shift(-72, satFactor: 1.05);
  final secondary =
      tooClose(scheme.secondary, primary) ||
          tooClose(scheme.secondary, tertiary)
      ? shift(155)
      : scheme.secondary;
  final rose = Color.lerp(scheme.error, primary, 0.25) ?? scheme.error;
  return [primary, tertiary, peach, teal, secondary, rose];
}

Color venireContrastOn(Color bg) =>
    ThemeData.estimateBrightnessForColor(bg) == Brightness.dark
    ? Colors.white
    : const Color(0xFF1A1C1E);

/// 实时预览引线几何端点与强调色。
@immutable
class VenirePreviewLead {
  const VenirePreviewLead({
    required this.id,
    required this.from,
    required this.to,
    required this.color,
    required this.isOrphan,
    this.isVertical = false,
    this.railX,
  });

  final String id;
  final Offset from;
  final Offset to;
  final Color color;
  final bool isOrphan;

  /// 为 true 时表示连接舞台底部与下方 Bento 网格卡片，采用纵向平滑 S 曲线。
  final bool isVertical;
  final double? railX;

  Path path() {
    final path = Path()..moveTo(from.dx, from.dy);
    if (railX case final x?) {
      // Keep the chamfers entirely inside the gutter, including short runs.
      final direction = (to.dy - from.dy).sign;
      final bend = [
        (x - from.dx).abs() / 2,
        (x - to.dx).abs() / 2,
        (to.dy - from.dy).abs() / 2,
        5.0,
      ].reduce((a, b) => a < b ? a : b);
      return path
        ..lineTo(x + (from.dx - x).sign * bend, from.dy)
        ..lineTo(x, from.dy + direction * bend)
        ..lineTo(x, to.dy - direction * bend)
        ..lineTo(x + (to.dx - x).sign * bend, to.dy)
        ..lineTo(to.dx, to.dy);
    }
    final delta = (to - from) / 2;
    final control = isVertical ? Offset(0, delta.dy) : Offset(delta.dx, 0);
    final a = from + control;
    final b = to - control;
    return path..cubicTo(a.dx, a.dy, b.dx, b.dy, to.dx, to.dy);
  }

  @override
  bool operator ==(Object other) =>
      other is VenirePreviewLead &&
      other.id == id &&
      other.from == from &&
      other.to == to &&
      other.color == color &&
      other.isOrphan == isOrphan &&
      other.railX == railX &&
      other.isVertical == isVertical;

  @override
  int get hashCode =>
      Object.hash(id, from, to, color, isOrphan, isVertical, railX);
}

/// 透色贝塞尔引线画笔（舞台内实线 + 轻晕光，画面外彩色虚线；支持横向与纵向 S 曲线）。
class VenirePreviewLeadPainter extends CustomPainter {
  VenirePreviewLeadPainter({required this.leads, required this.highlight});

  final List<VenirePreviewLead> leads;
  final String? highlight;

  @override
  void paint(Canvas canvas, Size size) {
    final hasHighlight = highlight != null;
    for (final l in leads) {
      final hi = l.id == highlight;
      final lineAlpha = hi ? 0.95 : (hasHighlight ? 0.22 : 0.64);
      final haloAlpha = hi ? 0.20 : (hasHighlight ? 0.04 : 0.10);
      final strokeColor = l.color.withValues(alpha: lineAlpha);
      final path = l.path();

      if (l.isOrphan) {
        final dashPaint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = hi ? 2.2 : 1.5
          ..strokeJoin = StrokeJoin.round
          ..strokeCap = StrokeCap.round
          ..color = strokeColor;
        for (final PathMetric m in path.computeMetrics()) {
          for (double d = 0; d < m.length; d += 9) {
            canvas.drawPath(m.extractPath(d, d + 5), dashPaint);
          }
        }
      } else {
        final haloPaint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = hi ? 5.5 : 3.8
          ..strokeJoin = StrokeJoin.round
          ..strokeCap = StrokeCap.round
          ..color = l.color.withValues(alpha: haloAlpha);
        canvas.drawPath(path, haloPaint);

        final linePaint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = hi ? 2.5 : 1.75
          ..strokeJoin = StrokeJoin.round
          ..strokeCap = StrokeCap.round
          ..color = strokeColor;
        canvas.drawPath(path, linePaint);
      }

      canvas.drawCircle(l.from, hi ? 4.2 : 3.5, Paint()..color = strokeColor);
      canvas.drawCircle(l.to, hi ? 3.0 : 2.2, Paint()..color = strokeColor);
    }
  }

  @override
  bool shouldRepaint(VenirePreviewLeadPainter old) =>
      !listEquals(old.leads, leads) || old.highlight != highlight;
}

/// 原地气泡防裁切定位代理。
class VenirePreviewPopoverLayout extends SingleChildLayoutDelegate {
  VenirePreviewPopoverLayout({required this.anchor, required this.gap});

  final Rect anchor;
  final double gap;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) =>
      constraints.loosen();

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final fitsBelow = anchor.bottom + gap + childSize.height <= size.height;
    final fitsAbove = anchor.top - gap - childSize.height >= 0;
    final below = fitsBelow || !fitsAbove;
    final top = below
        ? anchor.bottom + gap
        : anchor.top - gap - childSize.height;
    final maxLeft = size.width - childSize.width - 8;
    final left = (anchor.center.dx - childSize.width / 2).clamp(
      8.0,
      maxLeft < 8 ? 8.0 : maxLeft,
    );
    return Offset(left, top);
  }

  @override
  bool shouldRelayout(VenirePreviewPopoverLayout old) =>
      old.anchor != anchor || old.gap != gap;
}

/// 预览锚点虚线命中框画笔。
class VenirePreviewDashedBorderPainter extends CustomPainter {
  VenirePreviewDashedBorderPainter({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round
      ..color = color;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(10)),
      );
    for (final PathMetric m in path.computeMetrics()) {
      for (double d = 0; d < m.length; d += 8) {
        canvas.drawPath(m.extractPath(d, d + 4.5), paint);
      }
    }
  }

  @override
  bool shouldRepaint(VenirePreviewDashedBorderPainter old) =>
      old.color != color;
}
