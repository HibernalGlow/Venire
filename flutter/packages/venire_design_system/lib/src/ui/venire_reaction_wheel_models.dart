import 'dart:math' as math;

import 'package:flutter/foundation.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

/// Single reaction entry displayed in [VenireReactionWheelOverlay] or [VenireReactionPillStrip].
@immutable
class VenireReactionSlotItem {
  const VenireReactionSlotItem({
    required this.id,
    required this.glyph,
    required this.label,
    this.imageWidget,
    this.selected = false,
  });

  final String id;
  final String glyph;
  final String label;
  final Widget? imageWidget;
  final bool selected;
}

/// Persistent user configuration for the fixed-angle muscle-memory reaction wheel.
@immutable
class VenireReactionWheelConfig {
  const VenireReactionWheelConfig({
    this.innerSlotIds = defaultInnerSlotIds,
    this.secondRingEnabled = false,
    this.outerSlotIds = defaultOuterSlotIds,
    this.innerRadius = 78.0,
    this.outerRingOffset = 54.0,
    this.slotSize = 44.0,
    this.deadzoneRadius = 26.0,
    this.longPressDelayMs = 160,
    this.hapticsEnabled = true,
    this.showSlotLabels = true,
    this.useTwitterEmojiFont = true,
  });

  static const int minSlotsPerRing = 4;
  static const int maxSlotsPerRing = 8;

  static const List<String> defaultInnerSlotIds = [
    'heart',
    'fire',
    'style',
    'comp',
    'pin',
    'later',
  ];

  static const List<String> defaultOuterSlotIds = [
    'color',
    'dark',
    'laugh',
    'touch',
    'world',
    'story',
  ];

  static const defaults = VenireReactionWheelConfig();

  final List<String> innerSlotIds;
  final bool secondRingEnabled;
  final List<String> outerSlotIds;
  final double innerRadius;
  final double outerRingOffset;
  final double slotSize;
  final double deadzoneRadius;
  final int longPressDelayMs;
  final bool hapticsEnabled;

  /// Whether each radial wheel slot renders its label/meaning below the icon (default ON).
  final bool showSlotLabels;

  /// Whether reaction emoji glyphs default to Freya's shared Twitter Emoji (Twemoji) font (default ON).
  final bool useTwitterEmojiFont;

  double get outerRadius => innerRadius + outerRingOffset;
  double get outerThresholdRadius => innerRadius + outerRingOffset * 0.45;
  Duration get longPressDelay => Duration(milliseconds: longPressDelayMs);

  VenireReactionWheelConfig copyWith({
    List<String>? innerSlotIds,
    bool? secondRingEnabled,
    List<String>? outerSlotIds,
    double? innerRadius,
    double? outerRingOffset,
    double? slotSize,
    double? deadzoneRadius,
    int? longPressDelayMs,
    bool? hapticsEnabled,
    bool? showSlotLabels,
    bool? useTwitterEmojiFont,
  }) => VenireReactionWheelConfig(
    innerSlotIds: _normalizeSlots(
      innerSlotIds ?? this.innerSlotIds,
      defaultInnerSlotIds,
    ),
    secondRingEnabled: secondRingEnabled ?? this.secondRingEnabled,
    outerSlotIds: _normalizeSlots(
      outerSlotIds ?? this.outerSlotIds,
      defaultOuterSlotIds,
    ),
    innerRadius: (innerRadius ?? this.innerRadius).clamp(58.0, 120.0),
    outerRingOffset: (outerRingOffset ?? this.outerRingOffset).clamp(
      44.0,
      84.0,
    ),
    slotSize: (slotSize ?? this.slotSize).clamp(40.0, 60.0),
    deadzoneRadius: (deadzoneRadius ?? this.deadzoneRadius).clamp(18.0, 42.0),
    longPressDelayMs: (longPressDelayMs ?? this.longPressDelayMs).clamp(
      80,
      400,
    ),
    hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
    showSlotLabels: showSlotLabels ?? this.showSlotLabels,
    useTwitterEmojiFont: useTwitterEmojiFont ?? this.useTwitterEmojiFont,
  );

  Map<String, Object?> toJson() => {
    'innerSlotIds': innerSlotIds,
    'secondRingEnabled': secondRingEnabled,
    'outerSlotIds': outerSlotIds,
    'innerRadius': innerRadius,
    'outerRingOffset': outerRingOffset,
    'slotSize': slotSize,
    'deadzoneRadius': deadzoneRadius,
    'longPressDelayMs': longPressDelayMs,
    'hapticsEnabled': hapticsEnabled,
    'showSlotLabels': showSlotLabels,
    'useTwitterEmojiFont': useTwitterEmojiFont,
  };

  factory VenireReactionWheelConfig.fromJson(Map<String, dynamic> map) {
    final rawInner = (map['innerSlotIds'] as List?)
        ?.map((e) => '$e'.trim())
        .where((e) => e.isNotEmpty)
        .toList();
    final rawOuter = (map['outerSlotIds'] as List?)
        ?.map((e) => '$e'.trim())
        .where((e) => e.isNotEmpty)
        .toList();
    return VenireReactionWheelConfig(
      innerSlotIds: _normalizeSlots(
        rawInner ?? defaultInnerSlotIds,
        defaultInnerSlotIds,
      ),
      secondRingEnabled: map['secondRingEnabled'] == true,
      outerSlotIds: _normalizeSlots(
        rawOuter ?? defaultOuterSlotIds,
        defaultOuterSlotIds,
      ),
      innerRadius: ((map['innerRadius'] as num?)?.toDouble() ?? 78.0).clamp(
        58.0,
        120.0,
      ),
      outerRingOffset: ((map['outerRingOffset'] as num?)?.toDouble() ?? 54.0)
          .clamp(44.0, 84.0),
      slotSize: ((map['slotSize'] as num?)?.toDouble() ?? 44.0).clamp(
        40.0,
        60.0,
      ),
      deadzoneRadius: ((map['deadzoneRadius'] as num?)?.toDouble() ?? 26.0)
          .clamp(18.0, 42.0),
      longPressDelayMs: ((map['longPressDelayMs'] as num?)?.toInt() ?? 160)
          .clamp(80, 400),
      hapticsEnabled: (map['hapticsEnabled'] as bool?) ?? true,
      showSlotLabels: (map['showSlotLabels'] as bool?) ?? true,
      useTwitterEmojiFont: (map['useTwitterEmojiFont'] as bool?) ?? true,
    );
  }

  static List<String> _normalizeSlots(
    List<String> input,
    List<String> fallback,
  ) {
    final cleaned = <String>[];
    final seen = <String>{};
    for (final raw in input) {
      final id = raw.trim();
      if (id.isNotEmpty && seen.add(id)) {
        cleaned.add(id);
      }
      if (cleaned.length >= maxSlotsPerRing) break;
    }
    if (cleaned.length < minSlotsPerRing) {
      for (final fb in fallback) {
        if (seen.add(fb)) {
          cleaned.add(fb);
        }
        if (cleaned.length >= minSlotsPerRing) break;
      }
    }
    return List<String>.unmodifiable(cleaned);
  }

  @override
  bool operator ==(Object other) =>
      other is VenireReactionWheelConfig &&
      listEquals(innerSlotIds, other.innerSlotIds) &&
      secondRingEnabled == other.secondRingEnabled &&
      listEquals(outerSlotIds, other.outerSlotIds) &&
      innerRadius == other.innerRadius &&
      outerRingOffset == other.outerRingOffset &&
      slotSize == other.slotSize &&
      deadzoneRadius == other.deadzoneRadius &&
      longPressDelayMs == other.longPressDelayMs &&
      hapticsEnabled == other.hapticsEnabled &&
      showSlotLabels == other.showSlotLabels &&
      useTwitterEmojiFont == other.useTwitterEmojiFont;

  @override
  int get hashCode => Object.hash(
    Object.hashAll(innerSlotIds),
    secondRingEnabled,
    Object.hashAll(outerSlotIds),
    innerRadius,
    outerRingOffset,
    slotSize,
    deadzoneRadius,
    longPressDelayMs,
    hapticsEnabled,
    showSlotLabels,
    useTwitterEmojiFont,
  );
}

@immutable
class VenireReactionWheelSlotLayout {
  const VenireReactionWheelSlotLayout({
    required this.ring,
    required this.index,
    required this.angleRad,
    required this.center,
    required this.sweepRad,
    required this.startRadius,
    required this.endRadius,
  });

  final int ring;
  final int index;
  final double angleRad;
  final Offset center;
  final double sweepRad;
  final double startRadius;
  final double endRadius;

  // Conic control points returned by Path.getBounds can lie outside the
  // circle, especially for wide sectors. Keep the bounds within its diameter.
  Rect bounds(Path sector, Offset origin) => sector.getBounds().intersect(
    Rect.fromCircle(center: origin, radius: endRadius),
  );

  Path path(Offset origin) {
    final start = angleRad - sweepRad / 2;
    final outer = Rect.fromCircle(center: origin, radius: endRadius);
    final inner = Rect.fromCircle(center: origin, radius: startRadius);
    if (sweepRad >= 2 * math.pi) {
      return Path()
        ..fillType = PathFillType.evenOdd
        ..addOval(outer)
        ..addOval(inner);
    }
    return Path()
      ..arcTo(outer, start, sweepRad, true)
      ..arcTo(inner, start + sweepRad, -sweepRad, false)
      ..close();
  }
}

/// Optional vertical rating column mounted beside [VenireReactionWheelOverlay].
@immutable
class VenireReactionWheelRatingSpec {
  const VenireReactionWheelRatingSpec({
    this.initialRating,
    required this.onCommitRating,
    this.onClearRating,
    this.ratingLabel = 'Rating',
    this.clearLabel = 'Clear rating',
    this.unratedLabel = 'Unrated',
  });

  final double? initialRating;
  final ValueChanged<double> onCommitRating;
  final VoidCallback? onClearRating;
  final String ratingLabel;
  final String clearLabel;
  final String unratedLabel;
}

@immutable
class VenireReactionWheelLayout {
  const VenireReactionWheelLayout({
    required this.origin,
    required this.isInwardFan,
    required this.innerSlots,
    required this.outerSlots,
    this.shortcutSlots = const [],
    this.ratingBarRect,
    this.ratingClearRect,
    this.ratingOnLeft = false,
  });

  final Offset origin;
  final bool isInwardFan;
  final List<VenireReactionWheelSlotLayout> innerSlots;
  final List<VenireReactionWheelSlotLayout> outerSlots;
  final List<VenireReactionWheelSlotLayout> shortcutSlots;
  final Rect? ratingBarRect;
  final Rect? ratingClearRect;
  final bool ratingOnLeft;

  Iterable<VenireReactionWheelSlotLayout> get slots sync* {
    yield* innerSlots;
    yield* outerSlots;
    yield* shortcutSlots;
  }
}

@immutable
class VenireReactionWheelHit {
  const VenireReactionWheelHit({required this.ring, required this.index});

  final int ring;
  final int index;

  @override
  bool operator ==(Object other) =>
      other is VenireReactionWheelHit &&
      ring == other.ring &&
      index == other.index;

  @override
  int get hashCode => Object.hash(ring, index);
}

/// Fixed rings share an origin. Near edges, rotate and fit each complete fan
/// instead of clamping individual buttons (which would collapse their angles).
VenireReactionWheelLayout computeVenireReactionWheelLayout({
  required Offset anchorCenter,
  required Size viewportSize,
  required int innerCount,
  int outerCount = 0,
  int shortcutCount = 0,
  required double innerRadius,
  required double outerRadius,
  required double slotSize,
  double deadzoneRadius = 26,
  double edgePadding = 8,
  EdgeInsets insets = EdgeInsets.zero,
  bool hasRatingBar = false,
}) {
  final safe = insets
      .deflateRect(Offset.zero & viewportSize)
      .deflate(edgePadding);
  final hub = math.max(24.0, deadzoneRadius);
  final band = math.max(48.0, slotSize + 4);
  final ringLimit = math.max(hub + 64, safe.shortestSide / 2);
  final innerEnd = (innerRadius + band / 2)
      .clamp(
        hub + 64,
        math.max(hub + 64, ringLimit - (outerCount > 0 ? band : 0.0)),
      )
      .toDouble();
  final fixedEnd = outerCount > 0
      ? math.max(innerEnd + band, math.min(outerRadius + band / 2, ringLimit))
      : innerEnd;
  final dx = anchorCenter.dx - safe.center.dx;
  final dy = anchorCenter.dy - safe.center.dy;
  final nearX = safe.width / 2 - dx.abs() < fixedEnd;
  final nearY = safe.height / 2 - dy.abs() < fixedEnd;
  final fan = nearX || nearY;
  final inward = Offset(nearX ? -dx.sign : 0, nearY ? -dy.sign : 0).direction;
  final fanSpan = nearX && nearY ? math.pi / 2 : math.pi;

  // Align the shortcuts with an edge fan. Around a full wheel, use the
  // longer screen axis without rotating any of the user's fixed slots.
  final portrait = safe.height >= safe.width;
  final extraDirection = fan
      ? inward
      : portrait
      ? (dy < 0 ? math.pi / 2 : -math.pi / 2)
      : (dx < 0 ? 0.0 : math.pi);

  var bounds = Rect.fromCircle(center: Offset.zero, radius: hub);
  List<VenireReactionWheelSlotLayout> place(
    int ring,
    int count,
    double start,
    double end,
  ) {
    if (count == 0) return const [];
    final radius = ring == 0 ? end - band / 2 : (start + end) / 2;
    final minStep = 2 * math.asin(math.min(1.0, 24 / radius));
    final fullStep = 2 * math.pi / count;
    final step = ring == 2
        ? math.min(fullStep, minStep)
        : fan
        ? math.min(fullStep, math.max(minStep, fanSpan / count))
        : fullStep;
    final first = ring == 2
        ? extraDirection - step * (count - 1) / 2
        : fan
        ? inward - step * (count - 1) / 2
        : -math.pi / 2;
    return List.generate(count, (i) {
      final angle = first + step * i;
      final slot = VenireReactionWheelSlotLayout(
        ring: ring,
        index: i,
        angleRad: angle,
        center: Offset.fromDirection(angle, radius),
        startRadius: start,
        endRadius: end,
        sweepRad: step,
      );
      bounds = bounds.expandToInclude(
        slot.bounds(slot.path(Offset.zero), Offset.zero),
      );
      return slot;
    }, growable: false);
  }

  final inner = place(0, innerCount, hub, innerEnd);
  final outer = place(1, outerCount, innerEnd, fixedEnd);
  final shortcuts = place(2, shortcutCount, fixedEnd, fixedEnd + band);

  Rect? relRatingBar;
  Rect? relRatingClear;
  var ratingOnLeft = false;
  if (hasRatingBar) {
    var barWidth = 48.0;
    var gap = 14.0;
    const clearSize = 40.0;
    const clearGap = 8.0;
    final barHeight = (safe.height - 64.0).clamp(124.0, 176.0).toDouble();
    if (bounds.width + gap + barWidth > safe.width) {
      gap = 8.0;
      barWidth = 40.0;
    }
    if (nearX && dx > 0) {
      ratingOnLeft = true;
    } else if (nearX && dx < 0) {
      ratingOnLeft = false;
    } else {
      final fitsRight =
          anchorCenter.dx + bounds.right + gap + barWidth <= safe.right;
      final fitsLeft =
          anchorCenter.dx + bounds.left - gap - barWidth >= safe.left;
      ratingOnLeft = !fitsRight && fitsLeft;
    }
    final totalHeight = barHeight + clearGap + clearSize;
    final top = bounds.center.dy - totalHeight / 2;
    final barLeft = ratingOnLeft
        ? bounds.left - gap - barWidth
        : bounds.right + gap;
    relRatingBar = Rect.fromLTWH(barLeft, top, barWidth, barHeight);
    relRatingClear = Rect.fromLTWH(
      barLeft + (barWidth - clearSize) / 2,
      top + barHeight + clearGap,
      clearSize,
      clearSize,
    );
    bounds = bounds
        .expandToInclude(relRatingBar)
        .expandToInclude(relRatingClear);
  }

  double fit(double value, double min, double max) =>
      min > max ? (min + max) / 2 : value.clamp(min, max);
  final origin = Offset(
    fit(anchorCenter.dx, safe.left - bounds.left, safe.right - bounds.right),
    fit(anchorCenter.dy, safe.top - bounds.top, safe.bottom - bounds.bottom),
  );

  List<VenireReactionWheelSlotLayout> translate(
    List<VenireReactionWheelSlotLayout> slots,
  ) => [
    for (final slot in slots)
      VenireReactionWheelSlotLayout(
        ring: slot.ring,
        index: slot.index,
        angleRad: slot.angleRad,
        sweepRad: slot.sweepRad,
        startRadius: slot.startRadius,
        endRadius: slot.endRadius,
        center: origin + slot.center,
      ),
  ];
  return VenireReactionWheelLayout(
    origin: origin,
    isInwardFan: fan,
    innerSlots: translate(inner),
    outerSlots: translate(outer),
    shortcutSlots: translate(shortcuts),
    ratingBarRect: relRatingBar?.shift(origin),
    ratingClearRect: relRatingClear?.shift(origin),
    ratingOnLeft: ratingOnLeft,
  );
}

/// A gap behind a fan or beside the shortcut arc must never select its endpoint.
VenireReactionWheelHit? hitTestVenireReactionWheel({
  required Offset pointerOffsetFromCenter,
  required VenireReactionWheelLayout layout,
  required double deadzoneRadius,
  required double outerThresholdRadius,
  required bool secondRingEnabled,
}) {
  final distance = pointerOffsetFromCenter.distance;
  if (distance < deadzoneRadius || distance < 24) return null;
  final lastBand = layout.shortcutSlots.isNotEmpty
      ? layout.shortcutSlots
      : layout.outerSlots.isNotEmpty
      ? layout.outerSlots
      : layout.innerSlots;
  if (lastBand.isEmpty || distance > lastBand.first.endRadius) return null;
  final angle = pointerOffsetFromCenter.direction;
  final candidates =
      layout.shortcutSlots.isNotEmpty &&
          distance >= layout.shortcutSlots.first.startRadius
      ? layout.shortcutSlots
      : secondRingEnabled &&
            layout.outerSlots.isNotEmpty &&
            distance >= outerThresholdRadius
      ? layout.outerSlots
      : layout.innerSlots;
  for (final slot in candidates) {
    final delta = (angle - slot.angleRad + math.pi) % (2 * math.pi) - math.pi;
    if (delta.abs() <= slot.sweepRad / 2) {
      return VenireReactionWheelHit(ring: slot.ring, index: slot.index);
    }
  }
  return null;
}
