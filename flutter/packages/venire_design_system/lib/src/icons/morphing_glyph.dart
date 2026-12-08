// 提炼自 Rossi（`vendor/rossi/lib/icons/morphing_glyph.dart`）。
// 把「进度 → glyph」的连续变化口径接到状态开关上，支持形状插值（[builder]）与
// 同图标绕心旋转（[turns]）两种过渡模式。
import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:prism_ui/icons/glyph.dart';
import 'package:prism_ui/icons/glyph_icon.dart';

const _morphDuration = Duration(milliseconds: 350);

class MorphingGlyph extends StatefulWidget {
  const MorphingGlyph({
    super.key,
    required this.on,
    this.builder,
    this.glyph,
    this.turns = 0.0,
    this.size,
    this.color,
  }) : assert(
         builder != null || glyph != null,
         'builder 与 glyph 至少给一个：前者插值两端的形状，后者配 turns 做旋转',
       );

  /// 状态。`false → 0`，`true → 1`，变化时用 [duration] 走过去。
  final bool on;

  /// 按进度产出形状（0 与 1 就是两端的静态图标）。
  final Glyph Function(double progress)? builder;

  /// 固定形状，配 [turns] 做旋转过渡；与 [builder] 二选一或同时给（则优先 builder）。
  final Glyph? glyph;

  /// 转到 `turns` 圈（0.25 = 90°）。0 表示不转。
  final double turns;

  final double? size;
  final Color? color;

  static const duration = _morphDuration;

  @override
  State<MorphingGlyph> createState() => _MorphingGlyphState();
}

class _MorphingGlyphState extends State<MorphingGlyph>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: MorphingGlyph.duration,
    value: widget.on ? 1 : 0,
  );
  late final CurvedAnimation _progress = CurvedAnimation(
    parent: _controller,
    curve: Curves.easeInOutCubic,
  );

  @override
  void didUpdateWidget(covariant MorphingGlyph oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.on == widget.on) {
      return;
    }
    if (widget.on) {
      _controller.forward();
    } else {
      _controller.reverse();
    }
  }

  @override
  void dispose() {
    _progress.dispose();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _progress,
      builder: (context, _) {
        final progress = _progress.value;
        final rendered = widget.builder?.call(progress) ?? widget.glyph!;
        final icon = GlyphIcon(
          rendered,
          size: widget.size,
          color: widget.color,
        );
        if (widget.turns == 0.0) {
          return icon;
        }
        final mirrored =
            rendered.matchTextDirection &&
            Directionality.of(context) == TextDirection.rtl;
        final sign = mirrored ? -1.0 : 1.0;
        return Transform.rotate(
          angle: sign * widget.turns * progress * 2 * math.pi,
          child: icon,
        );
      },
    );
  }
}
