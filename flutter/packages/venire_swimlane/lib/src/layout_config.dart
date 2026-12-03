import 'panel_bar.dart';
import 'workhole.dart';

// 纯 Dart 实现（不依赖 Flutter / dart:ui / 任何具体业务 i18n），
// 从 Rossi 抽离并泛化 `elasticLaneId`，使任意模块均可指定自己的弹性主泳道。

/// 常用默认泳道 ID 常量（向后兼容 Rossi，也允许宿主传入任意自定义字符串 ID）。
class LaneId {
  static const String left = 'left';
  static const String reader = 'reader';
  static const String right = 'right';

  static const List<String> defaultOrder = [left, reader, right];
}

/// 单个泳道的几何配置。
class LaneConfig {
  final double width;
  final double? widthRatio;
  final double minWidth;
  final double maxWidth;
  final bool collapsed;
  final String title;
  final PanelBarLayout panelBar;

  const LaneConfig({
    required this.width,
    this.widthRatio,
    this.minWidth = 220.0,
    this.maxWidth = 750.0,
    this.collapsed = false,
    required this.title,
    this.panelBar = const PanelBarLayout(),
  });

  double resolveWidth(double viewportWidth) {
    final ratio = widthRatio;
    final raw = ratio != null && viewportWidth > 0
        ? viewportWidth * ratio
        : width;
    return raw.clamp(minWidth, maxWidth);
  }

  LaneConfig copyWith({
    double? width,
    double? Function()? widthRatio,
    double? minWidth,
    double? maxWidth,
    bool? collapsed,
    String? title,
    PanelBarLayout? panelBar,
  }) {
    return LaneConfig(
      width: width ?? this.width,
      widthRatio: widthRatio != null ? widthRatio() : this.widthRatio,
      minWidth: minWidth ?? this.minWidth,
      maxWidth: maxWidth ?? this.maxWidth,
      collapsed: collapsed ?? this.collapsed,
      title: title ?? this.title,
      panelBar: panelBar ?? this.panelBar,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'width': width,
    if (widthRatio != null) 'widthRatio': widthRatio,
    'minWidth': minWidth,
    'maxWidth': maxWidth,
    'collapsed': collapsed,
    'title': title,
    'panelBar': panelBar.toJson(),
  };

  factory LaneConfig.fromJson(
    Map<String, Object?> json, {
    required LaneConfig fallback,
  }) {
    return LaneConfig(
      width: json['width'] is num
          ? (json['width']! as num).toDouble()
          : fallback.width,
      widthRatio: json['widthRatio'] is num
          ? (json['widthRatio']! as num).toDouble()
          : fallback.widthRatio,
      minWidth: json['minWidth'] is num
          ? (json['minWidth']! as num).toDouble()
          : fallback.minWidth,
      maxWidth: json['maxWidth'] is num
          ? (json['maxWidth']! as num).toDouble()
          : fallback.maxWidth,
      collapsed: json['collapsed'] is bool
          ? json['collapsed']! as bool
          : fallback.collapsed,
      title: json['title'] is String
          ? json['title']! as String
          : fallback.title,
      panelBar: json['panelBar'] is Map
          ? PanelBarLayout.fromJson(
              (json['panelBar']! as Map).cast<String, Object?>(),
            )
          : fallback.panelBar,
    );
  }
}

double? _positiveWidth(Object? value) =>
    value is num && value.isFinite && value.toDouble() > 0
    ? value.toDouble()
    : null;

/// 工作区整体布局配置（支持任意 `elasticLaneId`，不再写死 `LaneId.reader`）。
class WorkspaceLayoutConfig {
  static const double collapsedLaneWidth = 44.0;

  final List<String> laneOrder;
  final Map<String, LaneConfig> lanes;

  /// 吸收视口富余宽度与亚像素差值的弹性主泳道 ID（默认 `LaneId.reader`；
  /// Ptilo 可设为 `'detail'`，Fushi 可设为 `'player'`，为 `null` 时不启用弹性吸收）。
  final String? elasticLaneId;

  /// 当前独占（Solo）的泳道 ID，为空表示常规多栏并排。
  final String? soloLaneId;

  final bool edgeLeftOpen;
  final bool edgeRightOpen;
  final bool edgeTopOpen;
  final bool edgeBottomOpen;
  final WorkspaceWorkholeSize edgeLeftSize;
  final WorkspaceWorkholeSize edgeRightSize;
  final double? edgeLeftWidth;
  final double? edgeRightWidth;

  const WorkspaceLayoutConfig({
    required this.laneOrder,
    required this.lanes,
    this.elasticLaneId = LaneId.reader,
    this.soloLaneId,
    this.edgeLeftOpen = false,
    this.edgeRightOpen = false,
    this.edgeTopOpen = false,
    this.edgeBottomOpen = false,
    this.edgeLeftSize = WorkspaceWorkholeSize.workbench,
    this.edgeRightSize = WorkspaceWorkholeSize.workbench,
    this.edgeLeftWidth,
    this.edgeRightWidth,
  });

  factory WorkspaceLayoutConfig.defaults({
    String leftTitle = 'Bookshelf',
    String readerTitle = 'Reader',
    String rightTitle = 'Discover & Tools',
    String elasticLaneId = LaneId.reader,
  }) {
    return WorkspaceLayoutConfig(
      laneOrder: LaneId.defaultOrder,
      elasticLaneId: elasticLaneId,
      lanes: {
        LaneId.left: LaneConfig(
          width: 380.0,
          minWidth: 300.0,
          maxWidth: 700.0,
          title: leftTitle,
        ),
        LaneId.reader: LaneConfig(
          width: 650.0,
          widthRatio: 0.5,
          minWidth: 400.0,
          maxWidth: 2000.0,
          title: readerTitle,
        ),
        LaneId.right: LaneConfig(
          width: 360.0,
          minWidth: 280.0,
          maxWidth: 620.0,
          title: rightTitle,
        ),
      },
    );
  }

  WorkspaceLayoutConfig copyWith({
    List<String>? laneOrder,
    Map<String, LaneConfig>? lanes,
    String? Function()? elasticLaneId,
    String? Function()? soloLaneId,
    bool? edgeLeftOpen,
    bool? edgeRightOpen,
    bool? edgeTopOpen,
    bool? edgeBottomOpen,
    WorkspaceWorkholeSize? edgeLeftSize,
    WorkspaceWorkholeSize? edgeRightSize,
    double? Function()? edgeLeftWidth,
    double? Function()? edgeRightWidth,
  }) {
    return WorkspaceLayoutConfig(
      laneOrder: laneOrder ?? this.laneOrder,
      lanes: lanes ?? this.lanes,
      elasticLaneId: elasticLaneId != null
          ? elasticLaneId()
          : this.elasticLaneId,
      soloLaneId: soloLaneId != null ? soloLaneId() : this.soloLaneId,
      edgeLeftOpen: edgeLeftOpen ?? this.edgeLeftOpen,
      edgeRightOpen: edgeRightOpen ?? this.edgeRightOpen,
      edgeTopOpen: edgeTopOpen ?? this.edgeTopOpen,
      edgeBottomOpen: edgeBottomOpen ?? this.edgeBottomOpen,
      edgeLeftSize: edgeLeftSize ?? this.edgeLeftSize,
      edgeRightSize: edgeRightSize ?? this.edgeRightSize,
      edgeLeftWidth: edgeLeftWidth != null
          ? edgeLeftWidth()
          : this.edgeLeftWidth,
      edgeRightWidth: edgeRightWidth != null
          ? edgeRightWidth()
          : this.edgeRightWidth,
    );
  }

  WorkspaceLayoutConfig reorderLane(String draggedLaneId, String targetLaneId) {
    if (draggedLaneId == targetLaneId) return this;
    final order = List<String>.from(laneOrder);
    final from = order.indexOf(draggedLaneId);
    final to = order.indexOf(targetLaneId);
    if (from < 0 || to < 0) return this;
    order.removeAt(from);
    order.insert(to, draggedLaneId);
    return copyWith(laneOrder: order);
  }

  WorkspaceLayoutConfig? moveLane(String laneId, int direction) {
    final currentIndex = laneOrder.indexOf(laneId);
    if (currentIndex < 0) return null;
    final destinationIndex = currentIndex + direction;
    if (destinationIndex < 0 || destinationIndex >= laneOrder.length) {
      return null;
    }
    final next = List<String>.from(laneOrder);
    final moved = next[currentIndex];
    next[currentIndex] = next[destinationIndex];
    next[destinationIndex] = moved;
    return copyWith(laneOrder: next);
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'laneOrder': laneOrder,
    'lanes': <String, Object?>{
      for (final entry in lanes.entries) entry.key: entry.value.toJson(),
    },
    'elasticLaneId': elasticLaneId,
    'soloLaneId': soloLaneId,
    'edgeLeftOpen': edgeLeftOpen,
    'edgeRightOpen': edgeRightOpen,
    'edgeTopOpen': edgeTopOpen,
    'edgeBottomOpen': edgeBottomOpen,
    'edgeLeftSize': edgeLeftSize.name,
    'edgeRightSize': edgeRightSize.name,
    if (edgeLeftWidth != null) 'edgeLeftWidth': edgeLeftWidth,
    if (edgeRightWidth != null) 'edgeRightWidth': edgeRightWidth,
  };

  factory WorkspaceLayoutConfig.fromJson(
    Map<String, Object?> json, {
    WorkspaceLayoutConfig? fallback,
  }) {
    final defaults = fallback ?? WorkspaceLayoutConfig.defaults();

    final rawOrder = json['laneOrder'];
    final persisted = <String>[
      if (rawOrder is List)
        for (final value in rawOrder)
          if (value is String) value,
    ];
    final laneOrder = <String>[
      for (final id in persisted)
        if (defaults.lanes.containsKey(id)) id,
      for (final id in defaults.laneOrder)
        if (!persisted.contains(id)) id,
    ];

    final rawLanes = json['lanes'];
    final lanes = <String, LaneConfig>{};
    for (final id in defaults.lanes.keys) {
      final laneFallback = defaults.lanes[id]!;
      final raw = rawLanes is Map ? rawLanes[id] : null;
      lanes[id] = raw is Map
          ? LaneConfig.fromJson(
              raw.cast<String, Object?>(),
              fallback: laneFallback,
            )
          : laneFallback;
    }

    final rawElastic = json['elasticLaneId'];
    final elasticLaneId = rawElastic is String && lanes.containsKey(rawElastic)
        ? rawElastic
        : defaults.elasticLaneId;

    final rawSolo = json['soloLaneId'];
    final soloLaneId = rawSolo is String && lanes.containsKey(rawSolo)
        ? rawSolo
        : null;

    bool flag(String key) => json[key] is bool ? json[key]! as bool : false;

    return WorkspaceLayoutConfig(
      laneOrder: laneOrder,
      lanes: lanes,
      elasticLaneId: elasticLaneId,
      soloLaneId: soloLaneId,
      edgeLeftOpen: flag('edgeLeftOpen'),
      edgeRightOpen: flag('edgeRightOpen'),
      edgeTopOpen: flag('edgeTopOpen'),
      edgeBottomOpen: flag('edgeBottomOpen'),
      edgeLeftSize: WorkspaceWorkholeSize.fromJson(json['edgeLeftSize']),
      edgeRightSize: WorkspaceWorkholeSize.fromJson(json['edgeRightSize']),
      edgeLeftWidth: _positiveWidth(json['edgeLeftWidth']),
      edgeRightWidth: _positiveWidth(json['edgeRightWidth']),
    );
  }
}
