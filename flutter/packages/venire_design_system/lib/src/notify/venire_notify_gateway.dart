import 'package:flutter/widgets.dart';

import '../calm/calm_feedback.dart';

/// 提示的处置口径（提取自 Rossi `NotifyPolicy`）。
enum VenireNotifyPolicy {
  /// 用户动作的回应：永不静音。
  actionFeedback,

  /// 后台自己冒出来的提示：归总开关与逐事项开关管，并按事项窗口节流。
  ambient,

  /// 开关住在调用方自己的设置块里，网关只做节流。
  selfManaged,
}

/// 提示事项。宿主自行登记（如 `sync.remoteOverwrite`），[id] 发布后不要改名。
@immutable
class VenireNotifyTopic {
  const VenireNotifyTopic({
    required this.id,
    this.policy = VenireNotifyPolicy.ambient,
    this.throttle,
  });

  final String id;
  final VenireNotifyPolicy policy;
  final Duration? throttle;

  static const action = VenireNotifyTopic(
    id: 'action',
    policy: VenireNotifyPolicy.actionFeedback,
    throttle: Duration(seconds: 2),
  );

  @override
  bool operator ==(Object other) => other is VenireNotifyTopic && other.id == id;

  @override
  int get hashCode => id.hashCode;
}

/// 一条待处置的应用内提示（不可变）。
@immutable
class VenireNotifyEvent {
  const VenireNotifyEvent({
    required this.topic,
    required this.title,
    this.message,
    this.tone = CalmTone.info,
    this.actionLabel,
    this.onAction,
    this.duration,
    this.userInitiated = false,
    this.context,
    this.merged = 0,
  });

  final VenireNotifyTopic topic;
  final String title;
  final String? message;
  final CalmTone tone;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Duration? duration;

  /// 用户这一次主动要的结果：绕过开关，但不绕过同文本合并。
  final bool userInitiated;
  final BuildContext? context;

  /// 节流窗口内被压掉、挂到这一条上的条数。
  final int merged;

  String get dedupKey => '${topic.id}|$title|${message ?? ''}';

  VenireNotifyEvent withMerged(int count) => VenireNotifyEvent(
    topic: topic,
    title: title,
    message: message,
    tone: tone,
    actionLabel: actionLabel,
    onAction: onAction,
    duration: duration,
    userInitiated: userInitiated,
    context: context,
    merged: count,
  );
}

typedef VenireNotifyRenderer = void Function(VenireNotifyEvent event);

/// 后台提示是否放行：总开关 + 逐事项开关，由宿主从自己的设置真源读取。
typedef VenireNotifyAllows = bool Function(VenireNotifyTopic topic);

/// 应用内提示的唯一判定口：门禁 → 节流 → 渲染（提取自 Rossi `NotifyGateway`）。
///
/// 同步判定、无事件总线：提交即处置，避免延迟订阅吞掉第一条。
class VenireNotifyGateway {
  VenireNotifyGateway({
    VenireNotifyAllows? allows,
    DateTime Function()? clock,
    VenireNotifyRenderer? renderer,
    this.rootContext,
    this.mergedSuffix,
  }) : _allowsAmbient = allows ?? ((_) => true),
       _now = clock ?? DateTime.now {
    _renderer = renderer ?? _renderOnCalmToast;
  }

  static final VenireNotifyGateway instance = VenireNotifyGateway();

  VenireNotifyAllows _allowsAmbient;
  final DateTime Function() _now;
  late VenireNotifyRenderer _renderer;

  /// 调用点没有可用上下文时回落到的根上下文（通常是根 Navigator 的 context）。
  BuildContext? Function()? rootContext;

  /// 「另有 N 次同类提示」文案，由宿主 i18n 提供；为空时不拼接。
  String Function(int count)? mergedSuffix;

  final Map<String, DateTime> _lastShownAt = {};
  final Map<String, int> _suppressed = {};

  void configure({VenireNotifyAllows? allows}) {
    if (allows != null) _allowsAmbient = allows;
  }

  /// 换出口（测试换成 recorder）；传 null 恢复 CalmToast。
  void attach(VenireNotifyRenderer? renderer) {
    _renderer = renderer ?? _renderOnCalmToast;
  }

  /// 返回是否真的渲染了。
  bool submit(VenireNotifyEvent event) {
    if (event.title.trim().isEmpty) return false;
    if (!_allows(event)) return false;
    final admitted = _admit(event);
    if (admitted == null) return false;
    _renderer(admitted);
    return true;
  }

  @visibleForTesting
  void resetForTest() {
    _lastShownAt.clear();
    _suppressed.clear();
    _renderer = _renderOnCalmToast;
    _allowsAmbient = (_) => true;
  }

  bool _allows(VenireNotifyEvent event) {
    if (event.userInitiated) return true;
    return switch (event.topic.policy) {
      VenireNotifyPolicy.actionFeedback || VenireNotifyPolicy.selfManaged =>
        true,
      VenireNotifyPolicy.ambient => _allowsAmbient(event.topic),
    };
  }

  VenireNotifyEvent? _admit(VenireNotifyEvent event) {
    final window = event.topic.throttle;
    if (window == null || window <= Duration.zero) return event;
    final key = event.dedupKey;
    final last = _lastShownAt[key];
    if (last != null && _now().difference(last) < window) {
      _suppressed[key] = (_suppressed[key] ?? 0) + 1;
      return null;
    }
    _lastShownAt[key] = _now();
    final merged = _suppressed.remove(key) ?? 0;
    return merged == 0 ? event : event.withMerged(merged);
  }

  void _renderOnCalmToast(VenireNotifyEvent event) {
    final preferred = event.context;
    final context = (preferred != null && preferred.mounted)
        ? preferred
        : rootContext?.call();
    if (context == null || !context.mounted) return;
    final suffix = event.merged > 0 ? mergedSuffix?.call(event.merged) : null;
    final description = [
      if (event.message?.isNotEmpty ?? false) event.message!,
      ?suffix,
    ].join();
    CalmToast.show(
      context,
      title: event.title,
      description: description.isEmpty ? null : description,
      tone: event.tone,
      actionLabel: event.actionLabel,
      onAction: event.onAction,
      duration: event.duration ?? const Duration(seconds: 4),
    );
  }
}
