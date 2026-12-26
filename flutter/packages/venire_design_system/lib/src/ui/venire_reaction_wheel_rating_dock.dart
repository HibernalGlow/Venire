// VenireTheme and its hosts still use Flutter SDK ThemeData.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'venire_rating_bar.dart';
import 'venire_reaction_wheel_models.dart';

/// Checks whether [globalPosition] hits the wheel's side rating clear slot.
bool hitTestReactionWheelRatingClear({
  required Offset globalPosition,
  required VenireReactionWheelLayout layout,
  required bool canClear,
}) {
  final clearRect = layout.ratingClearRect;
  if (!canClear || clearRect == null) return false;
  return clearRect.inflate(10.0).contains(globalPosition);
}

/// Checks whether [globalPosition] hits the wheel's side vertical rating bar.
///
/// The edge facing the wheel uses a tight slop (4dp) so dragging onto edge
/// sectors does not accidentally steal into the rating column.
double? hitTestReactionWheelRatingBar({
  required Offset globalPosition,
  required VenireReactionWheelLayout layout,
  required bool wheelSlotHit,
}) {
  final barRect = layout.ratingBarRect;
  if (barRect == null) return null;
  final leftPad = layout.ratingOnLeft ? 16.0 : 4.0;
  final rightPad = layout.ratingOnLeft ? 4.0 : 16.0;
  final expanded = Rect.fromLTRB(
    barRect.left - leftPad,
    barRect.top - 6.0,
    barRect.right + rightPad,
    barRect.bottom + 6.0,
  );
  if (!expanded.contains(globalPosition)) return null;
  if (wheelSlotHit && !barRect.contains(globalPosition)) return null;
  return venireRatingAtVertical(
    globalPosition.dy - barRect.top,
    barRect.height,
  );
}

/// Side-docked vertical rating bar rendered beside the radial reaction wheel.
class VenireReactionWheelRatingDock extends StatelessWidget {
  const VenireReactionWheelRatingDock({
    super.key,
    required this.layout,
    required this.spec,
    required this.sticky,
    required this.currentRating,
    required this.draftRating,
    required this.overClear,
    required this.hapticsEnabled,
    required this.onStickyCommit,
    required this.onStickyClear,
  });

  final VenireReactionWheelLayout layout;
  final VenireReactionWheelRatingSpec spec;
  final bool sticky;
  final double? currentRating;
  final double? draftRating;
  final bool overClear;
  final bool hapticsEnabled;
  final ValueChanged<double> onStickyCommit;
  final VoidCallback onStickyClear;

  @override
  Widget build(BuildContext context) {
    final barRect = layout.ratingBarRect;
    if (barRect == null) return const SizedBox.shrink();
    final clearRect = layout.ratingClearRect;
    final clearSize = clearRect?.width ?? 40.0;
    final clearGap = clearRect != null ? clearRect.top - barRect.bottom : 8.0;
    final shownRating = sticky ? currentRating : (draftRating ?? currentRating);
    final totalHeight = barRect.height + clearGap + clearSize;

    return Positioned(
      left: barRect.left,
      top: barRect.top,
      width: barRect.width,
      height: totalHeight,
      child: IgnorePointer(
        ignoring: !sticky,
        child: VenireVerticalRatingColumn(
          key: const ValueKey('venire_reaction_wheel_rating_column'),
          rating: shownRating,
          width: barRect.width,
          height: barRect.height,
          clearSize: clearSize,
          clearGap: clearGap,
          showClearSlot: spec.onClearRating != null,
          readOnlyPreview: !sticky,
          overClearPreview: overClear,
          hapticsEnabled: hapticsEnabled,
          semanticLabel: spec.ratingLabel,
          clearLabel: spec.clearLabel,
          unratedLabel: spec.unratedLabel,
          onCommit: onStickyCommit,
          onClear: spec.onClearRating == null ? null : onStickyClear,
        ),
      ),
    );
  }
}
