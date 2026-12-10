import 'package:flutter/widgets.dart';

/// 提示的处置口径（融合 Rossi ADR-0020 `NotifyPolicy`）。
enum VenireNotifyPolicy {
  /// 用户动作的回应（点赞、收藏、保存、手动同步）：永不静音。
  actionFeedback,

  /// 后台自己冒出来的提示（定时同步、下载完成、追更、恢复进度等）：
  /// 受总开关、会话勿扰与逐事项开关管，并按事项窗口节流。
  ambient,

  /// 开关住在调用方自己的设置块里，网关只做节流。
  selfManaged,
}

/// 应用内提示事项登记项（宿主自行登记，[id] 发布后不要改名）。
@immutable
class VenireNotifyTopic {
  const VenireNotifyTopic({
    required this.id,
    this.policy = VenireNotifyPolicy.ambient,
    this.defaultEnabled = true,
    this.throttle,
    this.label,
    this.hint,
    this.icon,
  });

  /// 稳定存储键，例如 `sync.remoteOverwrite`、`download.complete`。
  final String id;

  /// 处置策略：决定是否受总闸与逐事项开关约束。
  final VenireNotifyPolicy policy;

  /// 出厂默认值。存储层只保存偏离，未登记时回落到此值。
  final bool defaultEnabled;

  /// 同事件节流窗口；`null` 或 `<= Duration.zero` 表示不节流。
  final Duration? throttle;

  /// 供设置页展示的可读名称与说明（可由宿主按 locale 覆盖）。
  final String? label;
  final String? hint;
  final IconData? icon;

  /// 默认操作反馈事项（2 秒同文本防抖，永不静音）。
  static const action = VenireNotifyTopic(
    id: 'action',
    policy: VenireNotifyPolicy.actionFeedback,
    throttle: Duration(seconds: 2),
  );

  @override
  bool operator ==(Object other) =>
      other is VenireNotifyTopic && other.id == id;

  @override
  int get hashCode => id.hashCode;
}

/// 应用内通知个性化设置状态（总开关 + 会话勿扰 + 逐事项偏离表）。
///
/// 遵循 Rossi ADR-0020 原则：
/// - [topicOverrides] 以稳定字符串 `topic.id` 为键，仅保存与 [VenireNotifyTopic.defaultEnabled] 不同的偏离值；
/// - [sessionMuted] 表示本次应用运行期临时勿扰，不影响已保存的逐事项配置。
@immutable
class VenireNotifySettings {
  const VenireNotifySettings({
    this.enabled = true,
    this.sessionMuted = false,
    this.topicOverrides = const <String, bool>{},
  });

  final bool enabled;
  final bool sessionMuted;
  final Map<String, bool> topicOverrides;

  /// 判定某 [topic] 当前是否允许在后台弹出。
  bool allowsTopic(VenireNotifyTopic topic) {
    if (topic.policy != VenireNotifyPolicy.ambient) return true;
    if (!enabled || sessionMuted) return false;
    return topicOverrides[topic.id] ?? topic.defaultEnabled;
  }

  /// 读取某 [topic] 在忽略总闸/勿扰时的有效开关值（供设置页开关展示）。
  bool topicEnabled(VenireNotifyTopic topic) =>
      topicOverrides[topic.id] ?? topic.defaultEnabled;

  /// 写回逐事项开关：与出厂默认一致时自动移除，仅保留真实偏离。
  VenireNotifySettings setTopicEnabled(VenireNotifyTopic topic, bool value) {
    final next = Map<String, bool>.from(topicOverrides);
    if (value == topic.defaultEnabled) {
      next.remove(topic.id);
    } else {
      next[topic.id] = value;
    }
    return copyWith(topicOverrides: Map<String, bool>.unmodifiable(next));
  }

  VenireNotifySettings copyWith({
    bool? enabled,
    bool? sessionMuted,
    Map<String, bool>? topicOverrides,
  }) => VenireNotifySettings(
    enabled: enabled ?? this.enabled,
    sessionMuted: sessionMuted ?? this.sessionMuted,
    topicOverrides: topicOverrides ?? this.topicOverrides,
  );

  Map<String, Object?> toJson() => {
    'enabled': enabled,
    'topics': topicOverrides,
  };

  factory VenireNotifySettings.fromJson(Map<String, Object?> json) {
    final rawTopics = json['topics'];
    final overrides = <String, bool>{};
    if (rawTopics is Map) {
      for (final entry in rawTopics.entries) {
        final key = entry.key?.toString();
        final value = entry.value;
        if (key != null && key.isNotEmpty && value is bool) {
          overrides[key] = value;
        }
      }
    }
    return VenireNotifySettings(
      enabled: json['enabled'] is bool ? json['enabled']! as bool : true,
      topicOverrides: Map<String, bool>.unmodifiable(overrides),
    );
  }
}
