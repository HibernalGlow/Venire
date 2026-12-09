import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import 'venire_shape_config.dart';
import 'venire_shape_tokens.dart';

/// 接入全局形状系统的通用容器：
/// - 当全局 [VenireShapeConfig] 启用对应 [surface] 时，自动裁切为 Expressive 几何形状；
/// - 否则严格回退到超椭圆（[RoundedSuperellipseBorder]），杜绝普通圆角矩形。
class VenireShapedBox extends StatelessWidget {
  const VenireShapedBox({
    super.key,
    required this.child,
    this.surface = VenireShapeSurface.badge,
    this.salt = 0,
    this.overrideKind,
    this.width,
    this.height,
    this.color,
    this.fallbackRadius = VenireShapeTokens.medium,
    this.side = BorderSide.none,
  });

  final Widget child;
  final VenireShapeSurface surface;
  final int salt;
  final M3EShapeKind? overrideKind;
  final double? width;
  final double? height;
  final Color? color;
  final double fallbackRadius;
  final BorderSide side;

  @override
  Widget build(BuildContext context) {
    final kind = VenireShapeConfig.of(
      context,
    ).resolveKind(surface, salt: salt, overrideKind: overrideKind);
    if (kind != null) {
      return M3EShapeContainer(
        kind: kind,
        width: width,
        height: height,
        color: color,
        child: Center(child: child),
      );
    }
    return Container(
      width: width,
      height: height,
      decoration: ShapeDecoration(
        color: color,
        shape: VenireShapeTokens.all(fallbackRadius, side: side),
      ),
      alignment: Alignment.center,
      child: child,
    );
  }
}

/// 接入全局形状系统的 Expressive 交互按钮（如阅读器返回按钮、主操作 FAB、主题调色板按钮）：
/// - 启用全局几何形变时按 [VenireShapeConfig] 动态裁切（默认十二瓣饼干/四叶草/暖阳等），并带水波纹与阴影；
/// - 关闭形变时回退为连续超椭圆（[RoundedSuperellipseBorder]），绝不退化为普通圆角矩形。
class VenireShapedButton extends StatelessWidget {
  const VenireShapedButton({
    super.key,
    required this.icon,
    required this.onPressed,
    this.tooltip,
    this.surface = VenireShapeSurface.hero,
    this.salt = 0,
    this.overrideKind,
    this.size = 48.0,
    this.backgroundColor,
    this.foregroundColor,
    this.shadowColor,
    this.fallbackRadius = VenireShapeTokens.large,
  });

  final Widget icon;
  final VoidCallback? onPressed;
  final String? tooltip;
  final VenireShapeSurface surface;
  final int salt;
  final M3EShapeKind? overrideKind;
  final double size;
  final Color? backgroundColor;
  final Color? foregroundColor;
  final Color? shadowColor;
  final double fallbackRadius;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = backgroundColor ?? scheme.primary;
    final fg = foregroundColor ?? scheme.onPrimary;
    final kind = VenireShapeConfig.of(
      context,
    ).resolveKind(surface, salt: salt, overrideKind: overrideKind);

    final Widget body;
    if (kind != null) {
      body = SizedBox(
        width: size,
        height: size,
        child: CustomPaint(
          painter: _ShapedShadowPainter(
            kind: kind,
            color: (shadowColor ?? scheme.shadow).withValues(alpha: 0.22),
          ),
          child: ClipPath(
            clipper: M3EShapeClipper(kind),
            clipBehavior: Clip.antiAlias,
            child: Material(
              color: bg,
              child: InkWell(
                onTap: onPressed,
                child: IconTheme(
                  data: IconThemeData(color: fg, size: size * 0.44),
                  child: Center(child: icon),
                ),
              ),
            ),
          ),
        ),
      );
    } else {
      final shape = VenireShapeTokens.all(fallbackRadius);
      body = SizedBox(
        width: size,
        height: size,
        child: Material(
          color: bg,
          elevation: 6,
          shadowColor: (shadowColor ?? scheme.shadow).withValues(alpha: 0.24),
          shape: shape,
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            customBorder: shape,
            onTap: onPressed,
            child: IconTheme(
              data: IconThemeData(color: fg, size: size * 0.44),
              child: Center(child: icon),
            ),
          ),
        ),
      );
    }

    if (tooltip != null && tooltip!.isNotEmpty) {
      return Tooltip(message: tooltip!, child: body);
    }
    return body;
  }
}

class _ShapedShadowPainter extends CustomPainter {
  const _ShapedShadowPainter({required this.kind, required this.color});

  final M3EShapeKind kind;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = M3EShapeClipper(kind).getClip(size);
    canvas.drawShadow(path, color, 6.0, false);
  }

  @override
  bool shouldRepaint(covariant _ShapedShadowPainter oldDelegate) =>
      oldDelegate.kind != kind || oldDelegate.color != color;
}
