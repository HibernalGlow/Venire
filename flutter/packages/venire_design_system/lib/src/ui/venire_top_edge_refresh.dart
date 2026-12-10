import 'package:easy_refresh/easy_refresh.dart';
import 'package:flutter/foundation.dart' show AsyncCallback;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/material.dart';

import 'venire_refresh_indicators.dart';
import 'venire_refresh_style.dart';

/// Pull-to-refresh for a vertical, non-reversed scroll view, with strict
/// vertical-axis isolation so nested horizontal scrollables (carousels,
/// ranking strips, filter bars) never trigger or render a left-edge indicator:
/// 1. [_VerticalOnlyRefreshPhysics] wraps EasyRefresh's injected physics and
///    delegates any non-vertical `ScrollMetrics` directly to the host physics.
/// 2. `EasyRefresh(triggerAxis: Axis.vertical)` rejects horizontal scroll
///    notifications at the notifier layer.
/// 3. The custom [BuilderHeader] returns `SizedBox.shrink()` if
///    `state.axis != Axis.vertical`.
///
/// Visual presentation follows [style] when explicitly provided, otherwise
/// [VenireRefreshStyleScope] / [VenireRefreshTheme] (defaulting to
/// [VenireRefreshStyle.auto], which pairs Material 3 Expressive with
/// [VenireRefreshStyle.expressiveMorph] and EnergyUI with
/// [VenireRefreshStyle.energyHalo]).
class VenireTopEdgeRefresh extends StatelessWidget {
  const VenireTopEdgeRefresh({
    super.key,
    this.pullDistance = 100,
    this.safeArea = true,
    this.style,
    required this.onRefresh,
    required this.child,
  });

  /// Effective overscroll offset required to arm a refresh, in logical pixels.
  final double pullDistance;

  /// Whether to offset the header below top safe-area insets.
  final bool safeArea;

  /// Optional per-instance style override. When `null`, reads from
  /// [VenireRefreshStyleScope] / [VenireRefreshTheme].
  final VenireRefreshStyle? style;

  final AsyncCallback onRefresh;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final hostBehavior = ScrollConfiguration.of(context);
    final configuredStyle = style ?? context.venireRefreshStyle;
    final resolvedStyle = configuredStyle.resolve(context);
    final processedDuration = resolvedStyle == VenireRefreshStyle.energyHalo
        ? const Duration(milliseconds: 480)
        : const Duration(milliseconds: 280);

    return EasyRefresh(
      triggerAxis: Axis.vertical,
      header: BuilderHeader(
        triggerOffset: pullDistance,
        clamping: true,
        triggerMode: IndicatorTriggerMode.onEdge,
        position: IndicatorPosition.above,
        safeArea: safeArea,
        processedDuration: processedDuration,
        spring: kMaterialSpring,
        readySpringBuilder: kMaterialReadySpringBuilder,
        springRebound: false,
        frictionFactor: kMaterialFrictionFactor,
        builder: (headerContext, state) {
          if (state.axis != Axis.vertical ||
              state.mode == IndicatorMode.inactive ||
              state.offset <= 0.5) {
            return const SizedBox.shrink();
          }
          final trigger = state.actualTriggerOffset > 0
              ? state.actualTriggerOffset
              : pullDistance;
          final progress = (state.offset / trigger).clamp(0.0, 1.5);
          final phase = _mapPhase(state.mode);
          final topInset = state.safeOffset;
          final travel = (state.offset - topInset).clamp(
            0.0,
            pullDistance * 1.15,
          );
          final revealOpacity = (progress / 0.22).clamp(0.0, 1.0);

          return IgnorePointer(
            child: SizedBox(
              width: double.infinity,
              height: state.offset,
              child: Align(
                alignment: Alignment.topCenter,
                child: Padding(
                  padding: EdgeInsets.only(
                    top: topInset + (travel * 0.42).clamp(6.0, 48.0),
                  ),
                  child: Opacity(
                    opacity: state.mode == IndicatorMode.done
                        ? (progress * 1.4).clamp(0.0, 1.0)
                        : revealOpacity,
                    child: VenireRefreshIndicatorVisual(
                      style: resolvedStyle,
                      progress: progress,
                      phase: phase,
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
      notLoadFooter: const NotLoadFooter(clamping: true),
      onRefresh: onRefresh,
      // Keep host input devices and scrollbars; only apply EasyRefresh physics
      // to vertical scrollables.
      scrollBehaviorBuilder: (physics) => _VenireRefreshScrollBehavior(
        delegate: hostBehavior,
        physics: physics,
      ),
      child: child,
    );
  }

  static VenireRefreshVisualPhase _mapPhase(IndicatorMode mode) {
    return switch (mode) {
      IndicatorMode.inactive => VenireRefreshVisualPhase.idle,
      IndicatorMode.drag => VenireRefreshVisualPhase.dragging,
      IndicatorMode.armed ||
      IndicatorMode.ready => VenireRefreshVisualPhase.armed,
      IndicatorMode.processing => VenireRefreshVisualPhase.refreshing,
      IndicatorMode.processed ||
      IndicatorMode.done => VenireRefreshVisualPhase.completed,
      _ => VenireRefreshVisualPhase.dragging,
    };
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
    final hostPhysics = delegate.getScrollPhysics(context);
    final refreshPhysics = physics;
    if (refreshPhysics == null) {
      return hostPhysics;
    }
    return _VerticalOnlyRefreshPhysics(
      verticalPhysics: refreshPhysics,
      horizontalPhysics: hostPhysics,
    );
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

/// Delegates vertical [ScrollMetrics] to EasyRefresh's physics while keeping
/// horizontal scrollables completely isolated on the host's original physics.
class _VerticalOnlyRefreshPhysics extends ScrollPhysics {
  const _VerticalOnlyRefreshPhysics({
    required this.verticalPhysics,
    required this.horizontalPhysics,
    super.parent,
  });

  final ScrollPhysics verticalPhysics;
  final ScrollPhysics horizontalPhysics;

  ScrollPhysics _delegateFor(ScrollMetrics position) =>
      position.axis == Axis.vertical ? verticalPhysics : horizontalPhysics;

  @override
  _VerticalOnlyRefreshPhysics applyTo(ScrollPhysics? ancestor) {
    return _VerticalOnlyRefreshPhysics(
      verticalPhysics: verticalPhysics.applyTo(ancestor),
      horizontalPhysics: horizontalPhysics.applyTo(ancestor),
      parent: buildParent(ancestor),
    );
  }

  @override
  double applyPhysicsToUserOffset(ScrollMetrics position, double offset) =>
      _delegateFor(position).applyPhysicsToUserOffset(position, offset);

  @override
  bool shouldAcceptUserOffset(ScrollMetrics position) =>
      _delegateFor(position).shouldAcceptUserOffset(position);

  @override
  double applyBoundaryConditions(ScrollMetrics position, double value) =>
      _delegateFor(position).applyBoundaryConditions(position, value);

  @override
  Simulation? createBallisticSimulation(
    ScrollMetrics position,
    double velocity,
  ) => _delegateFor(position).createBallisticSimulation(position, velocity);

  @override
  double adjustPositionForNewDimensions({
    required ScrollMetrics oldPosition,
    required ScrollMetrics newPosition,
    required bool isScrolling,
    required double velocity,
  }) => _delegateFor(newPosition).adjustPositionForNewDimensions(
    oldPosition: oldPosition,
    newPosition: newPosition,
    isScrolling: isScrolling,
    velocity: velocity,
  );

  @override
  Tolerance toleranceFor(ScrollMetrics metrics) =>
      _delegateFor(metrics).toleranceFor(metrics);

  @override
  bool get allowImplicitScrolling => verticalPhysics.allowImplicitScrolling;
}
