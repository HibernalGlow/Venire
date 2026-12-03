import 'dart:math' as math;

// 纯 Dart 实现（不依赖 Flutter / dart:ui），可直接通过 `dart run` 验证几何与持久化。

/// 面板操作栏的停靠模式。
enum PanelBarMode {
  pinned,
  floating;

  static PanelBarMode parse(Object? value) =>
      value == 'floating' ? PanelBarMode.floating : PanelBarMode.pinned;

  String get wireName => name;
}

/// 面板操作栏钉在泳道的哪条边。
enum PanelBarDock {
  left,
  right,
  top,
  bottom;

  bool get isHorizontal => this == top || this == bottom;

  static PanelBarDock parse(Object? value, {required PanelBarDock fallback}) {
    for (final dock in PanelBarDock.values) {
      if (dock.name == value) return dock;
    }
    return fallback;
  }

  static PanelBarDock defaultDock() => PanelBarDock.top;
}

/// 纯 Dart 矩形（避免引入 `dart:ui`）。
class PanelBarBounds {
  final double left;
  final double top;
  final double width;
  final double height;

  const PanelBarBounds({
    required this.left,
    required this.top,
    required this.width,
    required this.height,
  });

  double get right => left + width;
  double get bottom => top + height;

  bool containsPoint(double x, double y) =>
      x >= left && x <= right && y >= top && y <= bottom;
}

/// 面板操作栏布局记账。
class PanelBarLayout {
  final PanelBarMode mode;
  final PanelBarDock dock;
  final double positionX;
  final double positionY;
  final bool constrained;

  const PanelBarLayout({
    this.mode = PanelBarMode.pinned,
    PanelBarDock? dock,
    this.positionX = 50,
    this.positionY = 50,
    this.constrained = true,
  }) : dock = dock ?? PanelBarDock.top;

  PanelBarLayout copyWith({
    PanelBarMode? mode,
    PanelBarDock? dock,
    double? positionX,
    double? positionY,
    bool? constrained,
  }) {
    return PanelBarLayout(
      mode: mode ?? this.mode,
      dock: dock ?? this.dock,
      positionX: positionX ?? this.positionX,
      positionY: positionY ?? this.positionY,
      constrained: constrained ?? this.constrained,
    );
  }

  bool get isTitleMounted =>
      mode == PanelBarMode.pinned && dock == PanelBarDock.top;

  Map<String, Object?> toJson() => <String, Object?>{
    'mode': mode.wireName,
    'dock': dock.name,
    'positionX': positionX,
    'positionY': positionY,
    'constrained': constrained,
  };

  factory PanelBarLayout.fromJson(Map<String, Object?> json) {
    return PanelBarLayout(
      mode: PanelBarMode.parse(json['mode']),
      dock: PanelBarDock.parse(
        json['dock'],
        fallback: PanelBarDock.defaultDock(),
      ),
      positionX: _clampPercent(json['positionX'], 50),
      positionY: _clampPercent(json['positionY'], 50),
      constrained: json['constrained'] is bool
          ? json['constrained']! as bool
          : true,
    );
  }

  static double _clampPercent(Object? value, double fallback) {
    if (value is! num) return fallback;
    return value.toDouble().clamp(0, 100).toDouble();
  }

  @override
  bool operator ==(Object other) =>
      other is PanelBarLayout &&
      other.mode == mode &&
      other.dock == dock &&
      other.positionX == positionX &&
      other.positionY == positionY &&
      other.constrained == constrained;

  @override
  int get hashCode =>
      Object.hash(mode, dock, positionX, positionY, constrained);
}

const double panelBarDockThreshold = 64;

PanelBarDock? panelBarDockCandidate({
  required PanelBarBounds lane,
  required double x,
  required double y,
  double threshold = panelBarDockThreshold,
}) {
  if (!lane.containsPoint(x, y)) return null;
  final distances = <PanelBarDock, double>{
    PanelBarDock.left: x - lane.left,
    PanelBarDock.right: lane.right - x,
    PanelBarDock.top: y - lane.top,
    PanelBarDock.bottom: lane.bottom - y,
  };
  var best = PanelBarDock.left;
  var bestDistance = double.infinity;
  for (final dock in PanelBarDock.values) {
    final distance = distances[dock]!;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = dock;
    }
  }
  return bestDistance <= threshold ? best : null;
}

({double left, double top}) panelBarFloatingOffset({
  required PanelBarBounds bounds,
  required double positionX,
  required double positionY,
  required double barWidth,
  required double barHeight,
}) {
  final centerX = bounds.left + bounds.width * positionX / 100;
  final centerY = bounds.top + bounds.height * positionY / 100;
  final maxLeft = math.max(bounds.left, bounds.right - barWidth);
  final maxTop = math.max(bounds.top, bounds.bottom - barHeight);
  return (
    left: (centerX - barWidth / 2).clamp(bounds.left, maxLeft).toDouble(),
    top: (centerY - barHeight / 2).clamp(bounds.top, maxTop).toDouble(),
  );
}

({double x, double y}) panelBarPercentFromOffset({
  required PanelBarBounds bounds,
  required double left,
  required double top,
  required double barWidth,
  required double barHeight,
}) {
  double percent(double value, double total) {
    if (total <= 0) return 50;
    return (value / total * 100).clamp(0, 100).toDouble();
  }

  return (
    x: percent(left + barWidth / 2 - bounds.left, bounds.width),
    y: percent(top + barHeight / 2 - bounds.top, bounds.height),
  );
}
