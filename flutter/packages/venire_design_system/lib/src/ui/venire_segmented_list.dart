import 'package:flutter/material.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../expressive_motion.dart';
import '../motion/venire_motion_theme.dart';

/// Position of a row inside a Material 3 Expressive segmented list group.
enum VenireSegmentedListPosition {
  single,
  first,
  middle,
  last;

  static VenireSegmentedListPosition fromIndex(int index, int count) {
    if (count <= 1) return single;
    if (index <= 0) return first;
    if (index >= count - 1) return last;
    return middle;
  }

  RoundedSuperellipseBorder toShape() => switch (this) {
    VenireSegmentedListPosition.single => VenireShapeTokens.singleListItemShape,
    VenireSegmentedListPosition.first => VenireShapeTokens.topListItemShape,
    VenireSegmentedListPosition.middle => VenireShapeTokens.middleListItemShape,
    VenireSegmentedListPosition.last => VenireShapeTokens.bottomListItemShape,
  };
}

/// Material 3 Expressive segmented list row (Pingogram `SegmentedListItem` /
/// pinned & search group row pattern).
///
/// Outer corners of a group use `large` (16dp) superellipse radii while inner
/// corners use `extraSmall` (4dp), separated by [gap] (2dp). Selected rows
/// morph all four corners to `large` on `secondaryContainer`.
class VenireSegmentedListTile extends StatelessWidget {
  const VenireSegmentedListTile({
    super.key,
    required this.child,
    this.position = VenireSegmentedListPosition.single,
    this.selected = false,
    this.onTap,
    this.onLongPress,
    this.backgroundColor,
    this.selectedBackgroundColor,
    this.padding = const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
    this.margin,
    this.gap = 2.0,
  });

  final Widget child;
  final VenireSegmentedListPosition position;
  final bool selected;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final Color? backgroundColor;
  final Color? selectedBackgroundColor;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final double gap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final motion = VenireMotionTheme.of(context);
    final shape = selected
        ? VenireShapeTokens.singleListItemShape
        : position.toShape();
    final color = selected
        ? (selectedBackgroundColor ?? scheme.secondaryContainer)
        : (backgroundColor ?? scheme.surfaceContainer);

    final bottomGap =
        position == VenireSegmentedListPosition.first ||
            position == VenireSegmentedListPosition.middle
        ? gap
        : 0.0;

    Widget content = AnimatedContainer(
      duration: motion.effectiveSpatial(context),
      curve: VenireMotion.standardSpatialCurve,
      decoration: ShapeDecoration(color: color, shape: shape),
      child: Material(
        type: MaterialType.transparency,
        shape: shape,
        clipBehavior: Clip.antiAlias,
        child: (onTap != null || onLongPress != null)
            ? InkWell(
                onTap: onTap,
                onLongPress: onLongPress,
                customBorder: shape,
                child: Padding(padding: padding, child: child),
              )
            : Padding(padding: padding, child: child),
      ),
    );

    final effectiveMargin =
        margin ?? EdgeInsets.only(bottom: bottomGap);
    if (effectiveMargin != EdgeInsets.zero) {
      content = Padding(padding: effectiveMargin, child: content);
    }
    return content;
  }
}
