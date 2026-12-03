/// 纯 Dart 值对象：只保存泳道选择与定位偏好，不定义键位映射。
class WorkspaceLaneInteraction {
  final bool inputTargetOnHover;
  final bool autoReveal;
  final int? hoverDelayMs;

  const WorkspaceLaneInteraction({
    this.inputTargetOnHover = true,
    this.autoReveal = true,
    this.hoverDelayMs,
  }) : assert(hoverDelayMs == null || hoverDelayMs > 0);

  WorkspaceLaneInteraction copyWith({
    bool? inputTargetOnHover,
    bool? autoReveal,
    int? Function()? hoverDelayMs,
  }) => WorkspaceLaneInteraction(
    inputTargetOnHover: inputTargetOnHover ?? this.inputTargetOnHover,
    autoReveal: autoReveal ?? this.autoReveal,
    hoverDelayMs: hoverDelayMs != null ? hoverDelayMs() : this.hoverDelayMs,
  );

  Map<String, Object?> toJson() => {
    'inputTargetOnHover': inputTargetOnHover,
    'autoReveal': autoReveal,
    'hoverDelayMs': hoverDelayMs,
  };

  factory WorkspaceLaneInteraction.fromJson(
    Map<String, Object?> json, {
    bool defaultAutoReveal = true,
  }) {
    final delay = json['hoverDelayMs'];
    return WorkspaceLaneInteraction(
      inputTargetOnHover: json['inputTargetOnHover'] is bool
          ? json['inputTargetOnHover']! as bool
          : true,
      autoReveal: json['autoReveal'] is bool
          ? json['autoReveal']! as bool
          : defaultAutoReveal,
      hoverDelayMs: delay is int && delay > 0 ? delay : null,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is WorkspaceLaneInteraction &&
      other.inputTargetOnHover == inputTargetOnHover &&
      other.autoReveal == autoReveal &&
      other.hoverDelayMs == hoverDelayMs;

  @override
  int get hashCode => Object.hash(inputTargetOnHover, autoReveal, hoverDelayMs);
}
