import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import '../expressive_motion.dart';

/// Swipe sensitivity and multi-page distance-paging configuration for
/// weighted expressive carousels.
@immutable
class VenireCarouselSwipeConfig {
  const VenireCarouselSwipeConfig({
    this.distancePaging = false,
    this.distancePerPageFraction = defaultDistancePerPageFraction,
  });

  /// Default fraction of viewport width required per page when
  /// [distancePaging] is enabled.
  static const double defaultDistancePerPageFraction = 0.35;
  static const double minDistancePerPageFraction = 0.10;
  static const double maxDistancePerPageFraction = 1.00;

  static const int defaultDistanceThresholdPercent = 35;
  static const int minDistanceThresholdPercent = 10;
  static const int maxDistanceThresholdPercent = 100;

  /// When `false` (default), one viewport-width drag maps to 1 item and each
  /// touch swipe/flick advances at most 1 page.
  ///
  /// When `true`, dragging continuously advances multiple pages according to
  /// [distancePerPageFraction].
  final bool distancePaging;

  /// Fraction of viewport width (`0.10`–`1.00`) required to advance 1 page
  /// when [distancePaging] is enabled.
  final double distancePerPageFraction;

  double get clampedDistancePerPageFraction => distancePerPageFraction.clamp(
    minDistancePerPageFraction,
    maxDistancePerPageFraction,
  );

  int get distanceThresholdPercent => (clampedDistancePerPageFraction * 100)
      .round()
      .clamp(minDistanceThresholdPercent, maxDistanceThresholdPercent);

  VenireCarouselSwipeConfig copyWith({
    bool? distancePaging,
    double? distancePerPageFraction,
  }) => VenireCarouselSwipeConfig(
    distancePaging: distancePaging ?? this.distancePaging,
    distancePerPageFraction:
        distancePerPageFraction ?? this.distancePerPageFraction,
  );

  int get _fractionMillis =>
      (clampedDistancePerPageFraction * 1000).round();

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireCarouselSwipeConfig &&
          runtimeType == other.runtimeType &&
          distancePaging == other.distancePaging &&
          _fractionMillis == other._fractionMillis;

  @override
  int get hashCode => Object.hash(distancePaging, _fractionMillis);
}

/// Mutable per-drag session tracking the starting carousel item index so a
/// single swipe in default mode cannot advance more than 1 page.
class VenireCarouselDragSession {
  int? dragStartItem;

  void captureIfNeeded(double pixels, double scrollUnit) {
    if (dragStartItem != null || scrollUnit <= 0) return;
    dragStartItem = (math.max(0.0, pixels) / scrollUnit).round();
  }

  int? consume() {
    final start = dragStartItem;
    dragStartItem = null;
    return start;
  }

  void reset() {
    dragStartItem = null;
  }
}

/// Normalized scroll physics for weighted expressive carousels.
///
/// Weighted carousels advance 1 item every `firstWeightFraction * viewport`
/// logical pixels (e.g. `0.1 * viewport` for `[1, 8, 1]`). This physics
/// normalizes drag deltas and ballistic velocities so that:
/// - In default mode (`distancePaging == false`), dragging 1 viewport width
///   advances 1 item and a single swipe/flick moves at most 1 page.
/// - In distance mode (`distancePaging == true`), dragging
///   `distancePerPageFraction * viewport` advances 1 item.
/// - Settling uses [VenireMotion.defaultSpatial] (critically damped, zero
///   overshoot) with velocity capped to prevent spring overshoot.
class VenireCarouselScrollPhysics extends ScrollPhysics {
  const VenireCarouselScrollPhysics({
    required this.firstWeightFraction,
    this.swipeConfig = const VenireCarouselSwipeConfig(),
    this.session,
    super.parent,
  });

  final double firstWeightFraction;
  final VenireCarouselSwipeConfig swipeConfig;
  final VenireCarouselDragSession? session;

  double get _safeWeightFraction => firstWeightFraction.clamp(0.01, 1.0);

  double get dragScale {
    if (!swipeConfig.distancePaging) return _safeWeightFraction;
    return _safeWeightFraction / swipeConfig.clampedDistancePerPageFraction;
  }

  double _scrollUnit(ScrollMetrics position) =>
      position.viewportDimension * _safeWeightFraction;

  @override
  VenireCarouselScrollPhysics applyTo(ScrollPhysics? ancestor) {
    // Deduplicate when Scrollable combines CarouselView's ScrollConfiguration
    // physics with the inherited ScrollConfiguration.
    if (ancestor is VenireCarouselScrollPhysics) {
      return VenireCarouselScrollPhysics(
        firstWeightFraction: firstWeightFraction,
        swipeConfig: swipeConfig,
        session: session,
        parent: parent ?? ancestor.parent,
      );
    }
    return VenireCarouselScrollPhysics(
      firstWeightFraction: firstWeightFraction,
      swipeConfig: swipeConfig,
      session: session,
      parent: buildParent(ancestor),
    );
  }

  @override
  bool shouldUpdate(covariant VenireCarouselScrollPhysics oldPhysics) {
    return (firstWeightFraction - oldPhysics.firstWeightFraction).abs() >
            1e-6 ||
        swipeConfig != oldPhysics.swipeConfig ||
        !identical(session, oldPhysics.session) ||
        super.shouldUpdate(oldPhysics);
  }

  @override
  SpringDescription get spring => VenireMotion.defaultSpatial;

  @override
  bool get allowImplicitScrolling => true;

  @override
  double carriedMomentum(double existingVelocity) => 0.0;

  @override
  double applyPhysicsToUserOffset(ScrollMetrics position, double offset) {
    session?.captureIfNeeded(position.pixels, _scrollUnit(position));
    return super.applyPhysicsToUserOffset(position, offset) * dragScale;
  }

  double _targetPixels(
    ScrollMetrics position,
    Tolerance tolerance,
    double velocity,
    int? dragStartItem,
  ) {
    final unit = _scrollUnit(position);
    if (unit <= 0) return position.pixels;

    final maxItem = math.max(
      0,
      (math.max(0.0, position.maxScrollExtent) / unit).round(),
    );
    final raw = math.max(0.0, position.pixels) / unit;
    final rounded = raw.roundToDouble();
    final current = (raw - rounded).abs() < precisionErrorTolerance
        ? rounded
        : raw;

    final flickThreshold = math.max(tolerance.velocity, minFlingVelocity);
    int targetItem;
    if (velocity > flickThreshold) {
      if (dragStartItem != null &&
          (current - dragStartItem).abs() < precisionErrorTolerance) {
        targetItem = dragStartItem + 1;
      } else {
        targetItem = (current - precisionErrorTolerance).ceil();
      }
    } else if (velocity < -flickThreshold) {
      if (dragStartItem != null &&
          (current - dragStartItem).abs() < precisionErrorTolerance) {
        targetItem = dragStartItem - 1;
      } else {
        targetItem = (current + precisionErrorTolerance).floor();
      }
    } else {
      targetItem = current.round();
    }

    if (!swipeConfig.distancePaging && dragStartItem != null) {
      targetItem = targetItem.clamp(dragStartItem - 1, dragStartItem + 1);
    }
    targetItem = targetItem.clamp(0, maxItem);

    return (targetItem * unit).clamp(
      position.minScrollExtent,
      position.maxScrollExtent,
    );
  }

  @override
  Simulation? createBallisticSimulation(
    ScrollMetrics position,
    double velocity,
  ) {
    final dragStartItem = session?.consume();
    final scaledVelocity = velocity * dragScale;

    if (position.outOfRange ||
        (velocity <= 0.0 && position.pixels <= position.minScrollExtent) ||
        (velocity >= 0.0 && position.pixels >= position.maxScrollExtent)) {
      return super.createBallisticSimulation(position, scaledVelocity);
    }

    final tolerance = toleranceFor(position);
    final target = _targetPixels(position, tolerance, velocity, dragStartItem);
    if ((target - position.pixels).abs() < precisionErrorTolerance) {
      return null;
    }

    // Critically damped spring guarantees zero overshoot iff |v0| <= omega * |x0|.
    final omega = math.sqrt(spring.stiffness / spring.mass);
    final maxVel = omega * (target - position.pixels).abs();
    final clampedVelocity = scaledVelocity.clamp(-maxVel, maxVel);
    return ScrollSpringSimulation(
      spring,
      position.pixels,
      target,
      clampedVelocity,
      tolerance: tolerance,
    );
  }
}
