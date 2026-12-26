import 'package:flutter/widgets.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'notify_style.dart';
import 'notify_topic.dart';
import 'toast_overlay.dart';

/// 一条待处置的应用内提示事件（不可变）。
@immutable
class VenireNotifyEvent {
  const VenireNotifyEvent({
    required this.topic,
    required this.title,
    this.message,
    this.tone = VenireTone.info,
    this.icon,
    this.actionLabel,
    this.onAction,
    this.onDismiss,
    this.onMuteForSession,
    this.duration,
    this.userInitiated = false,
    this.context,
    this.merged = 0,
  });

  final VenireNotifyTopic topic;
  final String title;
  final String? message;
  final VenireTone tone;
  final IconData? icon;
  final String? actionLabel;
  final VoidCallback? onAction;
  final VoidCallback? onDismiss;
  final VoidCallback? onMuteForSession;

  /// `null` 表示跟随当前样式配置中的默认停留时长；`Duration.zero` 表示常驻。
  final Duration? duration;

  /// 用户这一次主动触发的结果：绕过总开关、逐事项开关与会话勿扰，但不绕过同文本节流合并。
  final bool userInitiated;
  final BuildContext? context;

  /// 节流窗口内被压掉、累计到这一条上的条数。
  final int merged;

  String get dedupKey => '${topic.id}|$title|${message ?? ''}';

  VenireNotifyEvent withMerged(int count) => VenireNotifyEvent(
    topic: topic,
    title: title,
    message: message,
    tone: tone,
    icon: icon,
    actionLabel: actionLabel,
    onAction: onAction,
    onDismiss: onDismiss,
    onMuteForSession: onMuteForSession,
    duration: duration,
    userInitiated: userInitiated,
    context: context,
    merged: count,
  );
}

typedef VenireNotifyRenderer = void Function(VenireNotifyEvent event);
typedef VenireNotifyAllows = bool Function(VenireNotifyTopic topic);
typedef VenireToastStyleResolver = VenireToastOverlaySpec Function();

/// 应用内提示的唯一判定口：门禁 → 节流 → 渲染（提取自 Rossi ADR-0020 `NotifyGateway`）。
///
/// 同步判定、无事件总线延迟：提交即处置，避免延迟订阅吞掉首条。
class VenireNotifyGateway {
  VenireNotifyGateway({
    VenireNotifyAllows? allows,
    bool Function()? isSessionMuted,
    VenireToastStyleResolver? styleResolver,
    VoidCallback? onMuteForSession,
    DateTime Function()? clock,
    VenireNotifyRenderer? renderer,
    this.rootContext,
    this.mergedSuffix,
  }) : _allowsAmbient = allows ?? ((_) => true),
       _isSessionMuted = isSessionMuted ?? (() => false),
       _styleResolver =
           styleResolver ??
           (() => resolveVenireToastOverlaySpec(const VenireToastStyleConfig())),
       _defaultOnMuteForSession = onMuteForSession,
       _now = clock ?? DateTime.now {
    _renderer = renderer ?? _renderOnToastOverlay;
  }

  static final VenireNotifyGateway instance = VenireNotifyGateway();

  VenireNotifyAllows _allowsAmbient;
  bool Function() _isSessionMuted;
  VenireToastStyleResolver _styleResolver;
  VoidCallback? _defaultOnMuteForSession;
  final DateTime Function() _now;
  late VenireNotifyRenderer _renderer;

  /// 调用点没有可用上下文时回落到的根上下文（通常是根 Navigator 的 overlay context）。
  BuildContext? Function()? rootContext;

  /// 「另有 N 次同类提示」文案，由宿主 i18n 提供；为空时不拼接。
  String Function(int count)? mergedSuffix;

  final Map<String, DateTime> _lastShownAt = {};
  final Map<String, int> _suppressed = {};

  /// 绑定宿主设置真源（门禁、会话勿扰、样式解析与快捷静音回调）。
  void configure({
    VenireNotifyAllows? allows,
    bool Function()? isSessionMuted,
    VenireToastStyleResolver? styleResolver,
    VoidCallback? onMuteForSession,
  }) {
    if (allows != null) _allowsAmbient = allows;
    if (isSessionMuted != null) _isSessionMuted = isSessionMuted;
    if (styleResolver != null) _styleResolver = styleResolver;
    if (onMuteForSession != null) _defaultOnMuteForSession = onMuteForSession;
  }

  /// 替换渲染出口（测试可替换为 recorder）；传 `null` 恢复默认九宫格 ToastOverlay。
  void attach(VenireNotifyRenderer? renderer) {
    _renderer = renderer ?? _renderOnToastOverlay;
  }

  /// 恢复默认渲染出口并清空节流记账。
  void detach() {
    _renderer = _renderOnToastOverlay;
    _lastShownAt.clear();
    _suppressed.clear();
  }

  /// 提交一条提示，返回是否通过门禁与节流并已渲染。
  bool submit(VenireNotifyEvent event) {
    if (event.title.trim().isEmpty && (event.message?.trim().isEmpty ?? true)) {
      return false;
    }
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
    _renderer = _renderOnToastOverlay;
    _allowsAmbient = (_) => true;
    _isSessionMuted = () => false;
    _styleResolver = () =>
        resolveVenireToastOverlaySpec(const VenireToastStyleConfig());
    _defaultOnMuteForSession = null;
  }

  bool _allows(VenireNotifyEvent event) {
    if (event.userInitiated) return true;
    return switch (event.topic.policy) {
      VenireNotifyPolicy.actionFeedback || VenireNotifyPolicy.selfManaged =>
        true,
      VenireNotifyPolicy.ambient =>
        !_isSessionMuted() && _allowsAmbient(event.topic),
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

  void _renderOnToastOverlay(VenireNotifyEvent event) {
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
    final muteCallback =
        event.onMuteForSession ??
        (event.topic.policy == VenireNotifyPolicy.ambient
            ? _defaultOnMuteForSession
            : null);
    VenireToastOverlayController.instance.show(
      context,
      title: event.title,
      message: description.isEmpty ? null : description,
      tone: event.tone,
      icon: event.icon,
      actionLabel: event.actionLabel,
      onAction: event.onAction,
      onDismiss: event.onDismiss,
      onMuteForSession: muteCallback,
      spec: _styleResolver(),
      durationOverride: event.duration,
    );
  }
}

/// 后台自动提示便捷入口（必须提供登记事项，以便逐事项开关与节流生效）。
bool venireNotifyAmbient(
  VenireNotifyTopic topic,
  String title, {
  String? message,
  VenireTone tone = VenireTone.info,
  IconData? icon,
  String? actionLabel,
  VoidCallback? onAction,
  Duration? duration,
  BuildContext? context,
  bool userInitiated = false,
}) => VenireNotifyGateway.instance.submit(
  VenireNotifyEvent(
    topic: topic,
    title: title,
    message: message,
    tone: tone,
    icon: icon,
    actionLabel: actionLabel,
    onAction: onAction,
    duration: duration,
    context: context,
    userInitiated: userInitiated,
  ),
);

/// 操作反馈便捷入口（永不被静音，2 秒同文本防抖）。
bool venireShowInfoToast(
  String title, {
  String? message,
  Duration? duration,
  BuildContext? context,
  String? actionLabel,
  VoidCallback? onAction,
}) => VenireNotifyGateway.instance.submit(
  VenireNotifyEvent(
    topic: VenireNotifyTopic.action,
    title: title,
    message: message,
    tone: VenireTone.info,
    duration: duration,
    context: context,
    actionLabel: actionLabel,
    onAction: onAction,
  ),
);

bool venireShowSuccessToast(
  String title, {
  String? message,
  Duration? duration,
  BuildContext? context,
  String? actionLabel,
  VoidCallback? onAction,
}) => VenireNotifyGateway.instance.submit(
  VenireNotifyEvent(
    topic: VenireNotifyTopic.action,
    title: title,
    message: message,
    tone: VenireTone.success,
    duration: duration,
    context: context,
    actionLabel: actionLabel,
    onAction: onAction,
  ),
);

bool venireShowWarningToast(
  String title, {
  String? message,
  Duration? duration,
  BuildContext? context,
  String? actionLabel,
  VoidCallback? onAction,
}) => VenireNotifyGateway.instance.submit(
  VenireNotifyEvent(
    topic: VenireNotifyTopic.action,
    title: title,
    message: message,
    tone: VenireTone.warning,
    duration: duration,
    context: context,
    actionLabel: actionLabel,
    onAction: onAction,
  ),
);

bool venireShowErrorToast(
  String title, {
  String? message,
  Duration? duration,
  BuildContext? context,
  String? actionLabel,
  VoidCallback? onAction,
}) => VenireNotifyGateway.instance.submit(
  VenireNotifyEvent(
    topic: VenireNotifyTopic.action,
    title: title,
    message: message,
    tone: VenireTone.error,
    duration: duration,
    context: context,
    actionLabel: actionLabel,
    onAction: onAction,
  ),
);
