import 'package:flutter/material.dart';
import 'package:venire_shapes/venire_shapes.dart';

/// Material 3 Expressive rounded-top content sheet sitting on a
/// `surfaceContainer` surround (Pingogram `ContentSheet` pattern).
///
/// The top bar rests on [surroundColor] (`surfaceContainer`), while the main
/// scrollable content lives inside this `surface` sheet with `extraLargeIncreased`
/// (28dp) top superellipse corners so content scrolls cleanly under the sheet's
/// rounded top edge.
class VenireContentSheet extends StatelessWidget {
  const VenireContentSheet({
    super.key,
    required this.child,
    this.backgroundColor,
    this.surroundColor,
    this.topRadius = VenireShapeTokens.extraLargeIncreased,
    this.bottomRadius = 0,
    this.padding = EdgeInsets.zero,
    this.margin = EdgeInsets.zero,
  });

  final Widget child;
  final Color? backgroundColor;
  final Color? surroundColor;
  final double topRadius;
  final double bottomRadius;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry margin;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = backgroundColor ?? scheme.surface;
    final surround = surroundColor ?? scheme.surfaceContainer;
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.vertical(
        top: Radius.circular(topRadius),
        bottom: Radius.circular(bottomRadius),
      ),
    );

    return ColoredBox(
      color: surround,
      child: Padding(
        padding: margin,
        child: Material(
          color: bg,
          shape: shape,
          clipBehavior: Clip.antiAlias,
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}
