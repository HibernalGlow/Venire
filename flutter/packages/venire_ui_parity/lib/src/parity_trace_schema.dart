import 'dart:convert';

/// 归一化矩形（相对视口宽高 [0.0, 1.0]，消除不同 DPI 与平台像素差异）。
class NormalizedRect {
  const NormalizedRect({
    required this.left,
    required this.top,
    required this.width,
    required this.height,
  });

  final double left;
  final double top;
  final double width;
  final double height;

  double get right => left + width;
  double get bottom => top + height;
  double get centerX => left + width / 2;
  double get centerY => top + height / 2;

  Map<String, Object?> toJson() => {
    'left': _round4(left),
    'top': _round4(top),
    'width': _round4(width),
    'height': _round4(height),
  };

  factory NormalizedRect.fromJson(Map<String, dynamic> json) {
    return NormalizedRect(
      left: (json['left'] as num).toDouble(),
      top: (json['top'] as num).toDouble(),
      width: (json['width'] as num).toDouble(),
      height: (json['height'] as num).toDouble(),
    );
  }
}

/// 单个关键语义/交互节点在某虚拟时间点的布局与视觉快照。
class NodeGeometrySnapshot {
  const NodeGeometrySnapshot({
    required this.id,
    required this.visible,
    this.bounds,
    this.opacity = 1.0,
    this.cornerRadius,
    this.semanticLabel,
  });

  final String id;
  final bool visible;
  final NormalizedRect? bounds;
  final double opacity;
  final double? cornerRadius;
  final String? semanticLabel;

  Map<String, Object?> toJson() => {
    'id': id,
    'visible': visible,
    if (bounds != null) 'bounds': bounds!.toJson(),
    'opacity': _round4(opacity),
    if (cornerRadius != null) 'corner_radius': _round4(cornerRadius!),
    if (semanticLabel != null) 'semantic_label': semanticLabel,
  };

  factory NodeGeometrySnapshot.fromJson(Map<String, dynamic> json) {
    return NodeGeometrySnapshot(
      id: json['id'] as String,
      visible: json['visible'] as bool,
      bounds: json['bounds'] == null
          ? null
          : NormalizedRect.fromJson(json['bounds'] as Map<String, dynamic>),
      opacity: (json['opacity'] as num?)?.toDouble() ?? 1.0,
      cornerRadius: (json['corner_radius'] as num?)?.toDouble(),
      semanticLabel: json['semantic_label'] as String?,
    );
  }
}

/// 交互动作记录（Interaction Trace）。
class ParityAction {
  const ParityAction({
    required this.type,
    this.target,
    this.durationMs,
    this.from,
    this.to,
    this.metadata = const {},
  });

  /// 如 `tap`, `long_press`, `drag`, `drag_and_reverse`, `wait`, `theme_switch`, `back`
  final String type;
  final String? target;
  final int? durationMs;
  final List<double>? from;
  final List<double>? to;
  final Map<String, Object?> metadata;

  Map<String, Object?> toJson() => {
    'type': type,
    if (target != null) 'target': target,
    if (durationMs != null) 'duration_ms': durationMs,
    if (from != null) 'from': from!.map(_round4).toList(),
    if (to != null) 'to': to!.map(_round4).toList(),
    if (metadata.isNotEmpty) 'metadata': metadata,
  };

  factory ParityAction.fromJson(Map<String, dynamic> json) {
    return ParityAction(
      type: json['type'] as String,
      target: json['target'] as String?,
      durationMs: (json['duration_ms'] as num?)?.toInt(),
      from: (json['from'] as List?)?.map((e) => (e as num).toDouble()).toList(),
      to: (json['to'] as List?)?.map((e) => (e as num).toDouble()).toList(),
      metadata:
          (json['metadata'] as Map?)?.cast<String, Object?>() ?? const {},
    );
  }
}

/// 虚拟时钟采样检查点（融合 State / Layout / Animation / Visual 四层轨迹）。
class ParityCheckpoint {
  const ParityCheckpoint({
    required this.timeMs,
    required this.state,
    this.progress,
    this.overshootDetected = false,
    this.nodes = const [],
    this.presentNodes = const [],
    this.absentNodes = const [],
    this.metrics = const {},
    this.visualHash,
    this.screenshotPath,
  });

  final int timeMs;
  final String state;

  /// 动画归一化进度（0.0, 0.25, 0.5, 0.75, 1.0）。
  final double? progress;

  /// 是否检测到弹簧过冲（违背原版 Ptilo `DampingRatioNoBouncy = 1.0f` 约束）。
  final bool overshootDetected;

  /// 关键组件在当前时刻的归一化几何与视觉属性。
  final List<NodeGeometrySnapshot> nodes;

  /// 当前必须可见/存在的逻辑节点 ID 列表。
  final List<String> presentNodes;

  /// 当前必须隐藏/不存在的逻辑节点 ID 列表。
  final List<String> absentNodes;

  /// 额外可比较的数值指标（如 `sidebar_width_dp`、`sheet_top_norm`、`card_index`）。
  final Map<String, double> metrics;

  /// 可选关键帧视觉指纹（用于辅助 Visual Trace 对比）。
  final String? visualHash;
  final String? screenshotPath;

  Map<String, Object?> toJson() => {
    'time_ms': timeMs,
    'state': state,
    if (progress != null) 'progress': _round4(progress!),
    if (overshootDetected) 'overshoot_detected': true,
    if (nodes.isNotEmpty) 'nodes': nodes.map((n) => n.toJson()).toList(),
    if (presentNodes.isNotEmpty) 'present_nodes': presentNodes,
    if (absentNodes.isNotEmpty) 'absent_nodes': absentNodes,
    if (metrics.isNotEmpty)
      'metrics': metrics.map((k, v) => MapEntry(k, _round4(v))),
    if (visualHash != null) 'visual_hash': visualHash,
    if (screenshotPath != null) 'screenshot_path': screenshotPath,
  };

  factory ParityCheckpoint.fromJson(Map<String, dynamic> json) {
    return ParityCheckpoint(
      timeMs: (json['time_ms'] as num).toInt(),
      state: json['state'] as String,
      progress: (json['progress'] as num?)?.toDouble(),
      overshootDetected: (json['overshoot_detected'] as bool?) ?? false,
      nodes: (json['nodes'] as List? ?? const [])
          .map((e) => NodeGeometrySnapshot.fromJson(e as Map<String, dynamic>))
          .toList(),
      presentNodes: (json['present_nodes'] as List? ?? const [])
          .map((e) => e.toString())
          .toList(),
      absentNodes: (json['absent_nodes'] as List? ?? const [])
          .map((e) => e.toString())
          .toList(),
      metrics: (json['metrics'] as Map? ?? const {}).map(
        (k, v) => MapEntry(k.toString(), (v as num).toDouble()),
      ),
      visualHash: json['visual_hash'] as String?,
      screenshotPath: json['screenshot_path'] as String?,
    );
  }
}

/// 框架无关的完整场景行为轨迹（Action -> State Transition -> Layout -> Animation -> Render）。
class ParityTrace {
  const ParityTrace({
    required this.scenario,
    required this.framework,
    required this.viewportWidth,
    required this.viewportHeight,
    required this.actions,
    required this.checkpoints,
    this.exploratory = false,
    this.schemaVersion = 1,
    this.notes,
  });

  final int schemaVersion;
  final String scenario;

  /// 框架标识，如 `cmp`, `flutter`, `android_native`, `qt`。
  final String framework;
  final double viewportWidth;
  final double viewportHeight;
  final bool exploratory;
  final List<ParityAction> actions;
  final List<ParityCheckpoint> checkpoints;
  final String? notes;

  Map<String, Object?> toJson() => {
    'schema_version': schemaVersion,
    'scenario': scenario,
    'framework': framework,
    'viewport': {
      'width': _round4(viewportWidth),
      'height': _round4(viewportHeight),
    },
    'exploratory': exploratory,
    if (notes != null) 'notes': notes,
    'actions': actions.map((a) => a.toJson()).toList(),
    'checkpoints': checkpoints.map((c) => c.toJson()).toList(),
  };

  String toPrettyJson() => const JsonEncoder.withIndent('  ').convert(toJson());

  factory ParityTrace.fromJson(Map<String, dynamic> json) {
    final vp = (json['viewport'] as Map?)?.cast<String, dynamic>() ?? const {};
    return ParityTrace(
      schemaVersion: (json['schema_version'] as num?)?.toInt() ?? 1,
      scenario: json['scenario'] as String,
      framework: json['framework'] as String,
      viewportWidth: (vp['width'] as num?)?.toDouble() ?? 1280,
      viewportHeight: (vp['height'] as num?)?.toDouble() ?? 800,
      exploratory: (json['exploratory'] as bool?) ?? false,
      notes: json['notes'] as String?,
      actions: (json['actions'] as List? ?? const [])
          .map((e) => ParityAction.fromJson(e as Map<String, dynamic>))
          .toList(),
      checkpoints: (json['checkpoints'] as List? ?? const [])
          .map((e) => ParityCheckpoint.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

double _round4(double value) => (value * 10000).roundToDouble() / 10000;
