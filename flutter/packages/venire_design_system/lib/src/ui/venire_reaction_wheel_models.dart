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
  });

  final int ring;
  final int index;
  final double angleRad;
  final Offset center;
}

@immutable
class VenireReactionWheelLayout {
  const VenireReactionWheelLayout({
    required this.origin,
    required this.isInwardFan,
    required this.innerSlots,
    required this.outerSlots,
  });

  final Offset origin;
  final bool isInwardFan;
  final List<VenireReactionWheelSlotLayout> innerSlots;
  final List<VenireReactionWheelSlotLayout> outerSlots;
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

/// Computes fixed-angle clock positions when away from viewport borders, and switches
/// smoothly to an inward fan directed into the open viewport area when near edges.
VenireReactionWheelLayout computeVenireReactionWheelLayout({
  required Offset anchorCenter,
  required Size viewportSize,
  required int innerCount,
  int outerCount = 0,
  required double innerRadius,
  required double outerRadius,
  required double slotSize,
  double edgePadding = 12.0,
}) {
  final halfSlot = slotSize / 2;
  final minX = edgePadding + halfSlot;
  final maxX = math.max(minX, viewportSize.width - edgePadding - halfSlot);
  final minY = edgePadding + halfSlot;
  final maxY = math.max(minY, viewportSize.height - edgePadding - halfSlot);

  final clampedOrigin = Offset(
    anchorCenter.dx.clamp(minX, maxX),
    anchorCenter.dy.clamp(minY, maxY),
  );
  final activeMaxRadius = outerCount > 0 ? outerRadius : innerRadius;
  final requiredClearance = activeMaxRadius + halfSlot + edgePadding;

  final clippedLeft = clampedOrigin.dx < requiredClearance;
  final clippedRight =
      (viewportSize.width - clampedOrigin.dx) < requiredClearance;
  final clippedTop = clampedOrigin.dy < requiredClearance;
  final clippedBottom =
      (viewportSize.height - clampedOrigin.dy) < requiredClearance;
  final useInwardFan =
      clippedLeft || clippedRight || clippedTop || clippedBottom;

  List<double> anglesForRing(int count, int ring) {
    if (count <= 0) return const [];
    if (!useInwardFan) {
      final step = (2 * math.pi) / count;
      return List<double>.generate(
        count,
        (i) => -math.pi / 2 + i * step,
        growable: false,
      );
    }
    final viewportCenter = Offset(
      viewportSize.width / 2,
      viewportSize.height / 2,
    );
    final inwardVec = viewportCenter - clampedOrigin;
    final baseAngle = inwardVec.distanceSquared < 1.0
        ? -math.pi / 2
        : math.atan2(inwardVec.dy, inwardVec.dx);
    final horizontalBlocked = clippedLeft || clippedRight;
    final verticalBlocked = clippedTop || clippedBottom;
    final spanRad = (horizontalBlocked && verticalBlocked)
        ? math.pi * 0.62
        : math.pi * 0.96;
    if (count == 1) return [baseAngle];
    final ringBias = ring == 1 && count > 1 ? 0.0 : 0.0;
    final start = baseAngle - spanRad / 2 + ringBias;
    return List<double>.generate(
      count,
      (i) => start + (spanRad * i) / (count - 1),
      growable: false,
    );
  }

  List<VenireReactionWheelSlotLayout> placeRing(
    int count,
    double radius,
    int ring,
  ) {
    final angles = anglesForRing(count, ring);
    return List<VenireReactionWheelSlotLayout>.generate(angles.length, (i) {
      final a = angles[i];
      final raw = clampedOrigin + Offset(math.cos(a), math.sin(a)) * radius;
      final clamped = Offset(raw.dx.clamp(minX, maxX), raw.dy.clamp(minY, maxY));
      return VenireReactionWheelSlotLayout(
        ring: ring,
        index: i,
        angleRad: a,
        center: clamped,
      );
    }, growable: false);
  }

  return VenireReactionWheelLayout(
    origin: clampedOrigin,
    isInwardFan: useInwardFan,
    innerSlots: placeRing(innerCount, innerRadius, 0),
    outerSlots: placeRing(outerCount, outerRadius, 1),
  );
}

/// Resolves pointer offset relative to wheel center into a ring + slot index,
/// returning `null` inside [deadzoneRadius].
VenireReactionWheelHit? hitTestVenireReactionWheel({
  required Offset pointerOffsetFromCenter,
  required VenireReactionWheelLayout layout,
  required double deadzoneRadius,
  required double outerThresholdRadius,
  required bool secondRingEnabled,
}) {
  final dist = pointerOffsetFromCenter.distance;
  if (dist < deadzoneRadius) return null;

  final useOuter =
      secondRingEnabled &&
      layout.outerSlots.isNotEmpty &&
      dist >= outerThresholdRadius;
  final candidates = useOuter ? layout.outerSlots : layout.innerSlots;
  if (candidates.isEmpty) return null;

  final pointerAngle = math.atan2(
    pointerOffsetFromCenter.dy,
    pointerOffsetFromCenter.dx,
  );
  var bestIndex = 0;
  var bestDelta = double.infinity;
  for (var i = 0; i < candidates.length; i++) {
    final slotDelta = candidates[i].center - layout.origin;
    final slotAngle = slotDelta.distanceSquared < 1.0
        ? candidates[i].angleRad
        : math.atan2(slotDelta.dy, slotDelta.dx);
    var diff = (pointerAngle - slotAngle).abs();
    if (diff > math.pi) diff = 2 * math.pi - diff;
    if (diff < bestDelta) {
      bestDelta = diff;
      bestIndex = i;
    }
  }
  return VenireReactionWheelHit(ring: useOuter ? 1 : 0, index: bestIndex);
}
