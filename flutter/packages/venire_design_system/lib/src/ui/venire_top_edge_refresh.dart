import 'package:easy_refresh/easy_refresh.dart';
import 'package:flutter/foundation.dart' show AsyncCallback;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:material_ui/material_ui.dart';

/// Pull-to-refresh for a vertical, non-reversed scroll view, modeled after
/// PixEz's [EasyRefresh] + [MaterialHeader] configuration:
/// - Clamping header keeps the list anchored while pulling and lets the user
///   smoothly drag back up to cancel without sticking or jumping on release.
/// - [IndicatorTriggerMode.onEdge] ensures a drag that first scrolls back to
///   the top must end before another gesture can trigger a refresh.
class VenireTopEdgeRefresh extends StatelessWidget {
  const VenireTopEdgeRefresh({
    super.key,
    this.pullDistance = 100,
    this.safeArea = true,
    required this.onRefresh,
    required this.child,
  });

  /// Effective overscroll offset required to arm a refresh, in logical pixels.
  final double pullDistance;

  /// Whether to offset the header below top safe-area insets.
  final bool safeArea;

  final AsyncCallback onRefresh;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hostBehavior = ScrollConfiguration.of(context);
    return EasyRefresh(
      header: MaterialHeader(
        triggerOffset: pullDistance,
        triggerMode: IndicatorTriggerMode.onEdge,
        position: IndicatorPosition.above,
        safeArea: safeArea,
        color: theme.colorScheme.primary,
        backgroundColor: theme.scaffoldBackgroundColor,
      ),
      notLoadFooter: const NotLoadFooter(clamping: true),
      onRefresh: onRefresh,
      // Keep host input devices and scrollbars; only inject EasyRefresh physics.
      scrollBehaviorBuilder: (physics) => _VenireRefreshScrollBehavior(
        delegate: hostBehavior,
        physics: physics,
      ),
      child: child,
    );
  }
}

class _VenireRefreshScrollBehavior extends ScrollBehavior {
  const _VenireRefreshScrollBehavior({
    required this.delegate,
    required this.physics,
  });

  final ScrollBehavior delegate;
  final ScrollPhysics? physics;

  @override
  Set<PointerDeviceKind> get dragDevices => delegate.dragDevices;

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) {
    return physics ?? delegate.getScrollPhysics(context);
  }

  @override
  Widget buildOverscrollIndicator(
    BuildContext context,
    Widget child,
    ScrollableDetails details,
  ) {
    return child;
  }

  @override
  Widget buildScrollbar(
    BuildContext context,
    Widget child,
    ScrollableDetails details,
  ) {
    return delegate.buildScrollbar(context, child, details);
  }

  @override
  bool shouldNotify(covariant _VenireRefreshScrollBehavior oldDelegate) {
    return oldDelegate.physics != physics || oldDelegate.delegate != delegate;
  }
}
