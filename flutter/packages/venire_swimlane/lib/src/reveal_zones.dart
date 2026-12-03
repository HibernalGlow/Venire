import 'dart:math' as math;

/// 视口边缘唤出区枚举。
enum RevealEdge {
  left,
  right,
  top,
  bottom;

  static RevealEdge? tryParse(Object? value) {
    for (final edge in RevealEdge.values) {
      if (edge.name == value) return edge;
    }
    return null;
  }
}

/// 矩形四角缩放手柄。
enum RevealCorner {
  nw,
  ne,
  sw,
  se;

  bool get isNorth => this == nw || this == ne;
  bool get isWest => this == nw || this == sw;
}

double clampRevealPercent(double value) {
  if (value.isNaN) return 0;
  return (math.min(RevealZoneLimits.maxOrigin, math.max(0, value)) * 10)
          .round() /
      10;
}

abstract final class RevealZoneLimits {
  static const double minExtent = 1;
  static const double maxOrigin = 99;
  static const double maxExtent = 100;
}

class WorkspaceRevealZone {
  final double x;
  final double y;
  final double width;
  final double height;

  const WorkspaceRevealZone({
    required this.x,
    required this.y,
    required this.width,
    required this.height,
  });

  double get right => x + width;
  double get bottom => y + height;

  WorkspaceRevealZone copyWith({
    double? x,
    double? y,
    double? width,
    double? height,
  }) {
    return WorkspaceRevealZone(
      x: x ?? this.x,
      y: y ?? this.y,
      width: width ?? this.width,
      height: height ?? this.height,
    );
  }

  WorkspaceRevealZone clamped() {
    final nx = clampRevealPercent(x);
    final ny = clampRevealPercent(y);
    return WorkspaceRevealZone(
      x: nx,
      y: ny,
      width: clampRevealPercent(
        math.min(
          RevealZoneLimits.maxExtent - nx,
          math.max(RevealZoneLimits.minExtent, width),
        ),
      ),
      height: clampRevealPercent(
        math.min(
          RevealZoneLimits.maxExtent - ny,
          math.max(RevealZoneLimits.minExtent, height),
        ),
      ),
    );
  }

  bool contains(double xPercent, double yPercent) =>
      xPercent >= x && xPercent <= right && yPercent >= y && yPercent <= bottom;

  WorkspaceRevealZone mirrored({required bool horizontal}) {
    return horizontal
        ? copyWith(x: math.max(0, 100 - x - width)).clamped()
        : copyWith(y: math.max(0, 100 - y - height)).clamped();
  }

  ({double left, double top, double width, double height}) toPixels({
    required double viewportWidth,
    required double viewportHeight,
  }) {
    return (
      left: x / 100 * viewportWidth,
      top: y / 100 * viewportHeight,
      width: width / 100 * viewportWidth,
      height: height / 100 * viewportHeight,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'x': x,
    'y': y,
    'width': width,
    'height': height,
  };

  factory WorkspaceRevealZone.fromJson(
    Object? json, {
    required WorkspaceRevealZone fallback,
  }) {
    if (json is! Map) return fallback;
    final raw = json.cast<String, Object?>();
    return WorkspaceRevealZone(
      x: _percent(raw['x'], fallback.x),
      y: _percent(raw['y'], fallback.y),
      width: _percent(raw['width'], fallback.width),
      height: _percent(raw['height'], fallback.height),
    ).clamped();
  }

  static double _percent(Object? value, double fallback) {
    if (value is! num) return fallback;
    if (!value.isFinite) return fallback;
    return value.toDouble();
  }

  @override
  bool operator ==(Object other) =>
      other is WorkspaceRevealZone &&
      other.x == x &&
      other.y == y &&
      other.width == width &&
      other.height == height;

  @override
  int get hashCode => Object.hash(x, y, width, height);

  @override
  String toString() =>
      'WorkspaceRevealZone(x: $x, y: $y, w: $width, h: $height)';
}

WorkspaceRevealZone drawnRevealZone({
  required double fromX,
  required double fromY,
  required double toX,
  required double toY,
}) {
  final x = math.min(fromX, toX);
  final y = math.min(fromY, toY);
  return WorkspaceRevealZone(
    x: x,
    y: y,
    width: math.max(RevealZoneLimits.minExtent, (toX - fromX).abs()),
    height: math.max(RevealZoneLimits.minExtent, (toY - fromY).abs()),
  ).clamped();
}

WorkspaceRevealZone resizedRevealZone({
  required WorkspaceRevealZone zone,
  required RevealCorner corner,
  required double xPercent,
  required double yPercent,
}) {
  final right = zone.right;
  final bottom = zone.bottom;
  final x = corner.isWest ? math.min(xPercent, right - 1) : zone.x;
  final y = corner.isNorth ? math.min(yPercent, bottom - 1) : zone.y;
  final nextRight = corner.isWest ? right : math.max(xPercent, x + 1);
  final nextBottom = corner.isNorth ? bottom : math.max(yPercent, y + 1);
  return WorkspaceRevealZone(
    x: clampRevealPercent(x),
    y: clampRevealPercent(y),
    width: math.max(
      RevealZoneLimits.minExtent,
      math.min(100 - x, nextRight - x),
    ),
    height: math.max(
      RevealZoneLimits.minExtent,
      math.min(100 - y, nextBottom - y),
    ),
  ).clamped();
}

WorkspaceRevealZones updateRevealZonesWithLink({
  required WorkspaceRevealZones zones,
  required RevealEdge edge,
  required WorkspaceRevealZone zone,
  required bool horizontalLinked,
  required bool verticalLinked,
}) {
  final next = zones.withZone(edge, zone);
  final horizontal = edge == RevealEdge.left || edge == RevealEdge.right;
  if (horizontal && horizontalLinked) {
    final mirrorEdge = edge == RevealEdge.left
        ? RevealEdge.right
        : RevealEdge.left;
    return next.withZone(mirrorEdge, next[edge].mirrored(horizontal: true));
  }
  if (!horizontal && verticalLinked) {
    final mirrorEdge = edge == RevealEdge.top
        ? RevealEdge.bottom
        : RevealEdge.top;
    return next.withZone(mirrorEdge, next[edge].mirrored(horizontal: false));
  }
  return next;
}

class WorkspaceRevealZones {
  final WorkspaceRevealZone left;
  final WorkspaceRevealZone right;
  final WorkspaceRevealZone top;
  final WorkspaceRevealZone bottom;

  const WorkspaceRevealZones({
    required this.left,
    required this.right,
    required this.top,
    required this.bottom,
  });

  static const WorkspaceRevealZones defaults = WorkspaceRevealZones(
    left: WorkspaceRevealZone(x: 0, y: 10, width: 1, height: 80),
    right: WorkspaceRevealZone(x: 99, y: 10, width: 1, height: 80),
    top: WorkspaceRevealZone(x: 10, y: 0, width: 80, height: 1),
    bottom: WorkspaceRevealZone(x: 10, y: 99, width: 80, height: 1),
  );

  WorkspaceRevealZone operator [](RevealEdge edge) => switch (edge) {
    RevealEdge.left => left,
    RevealEdge.right => right,
    RevealEdge.top => top,
    RevealEdge.bottom => bottom,
  };

  bool isAuthored(RevealEdge edge) => this[edge] != defaults[edge];

  WorkspaceRevealZones withZone(RevealEdge edge, WorkspaceRevealZone zone) {
    final clamped = zone.clamped();
    return switch (edge) {
      RevealEdge.left => copyWith(left: clamped),
      RevealEdge.right => copyWith(right: clamped),
      RevealEdge.top => copyWith(top: clamped),
      RevealEdge.bottom => copyWith(bottom: clamped),
    };
  }

  WorkspaceRevealZones copyWith({
    WorkspaceRevealZone? left,
    WorkspaceRevealZone? right,
    WorkspaceRevealZone? top,
    WorkspaceRevealZone? bottom,
  }) {
    return WorkspaceRevealZones(
      left: left ?? this.left,
      right: right ?? this.right,
      top: top ?? this.top,
      bottom: bottom ?? this.bottom,
    );
  }

  RevealEdge? edgeAt({required double xPercent, required double yPercent}) {
    for (final edge in const [
      RevealEdge.left,
      RevealEdge.right,
      RevealEdge.top,
      RevealEdge.bottom,
    ]) {
      if (this[edge].contains(xPercent, yPercent)) return edge;
    }
    return null;
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'left': left.toJson(),
    'right': right.toJson(),
    'top': top.toJson(),
    'bottom': bottom.toJson(),
  };

  factory WorkspaceRevealZones.fromJson(Object? json) {
    if (json is! Map) return defaults;
    final raw = json.cast<String, Object?>();
    return WorkspaceRevealZones(
      left: WorkspaceRevealZone.fromJson(raw['left'], fallback: defaults.left),
      right: WorkspaceRevealZone.fromJson(
        raw['right'],
        fallback: defaults.right,
      ),
      top: WorkspaceRevealZone.fromJson(raw['top'], fallback: defaults.top),
      bottom: WorkspaceRevealZone.fromJson(
        raw['bottom'],
        fallback: defaults.bottom,
      ),
    );
  }

  @override
  bool operator ==(Object other) =>
      other is WorkspaceRevealZones &&
      other.left == left &&
      other.right == right &&
      other.top == top &&
      other.bottom == bottom;

  @override
  int get hashCode => Object.hash(left, right, top, bottom);
}
