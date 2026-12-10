import 'dart:async';

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 预置应用内持续态通知通道标识（对齐原版 Ptilo `PtiloNotificationChannel`）。
abstract final class VenireNotificationChannels {
  static const String resumeProgress = 'resume_progress';
  static const String syncStatus = 'sync_status';
  static const String downloadProgress = 'download_progress';
}

/// 顶部独立浮层位置档位（对齐原版 Ptilo `TopNotificationPosition`）。
enum VenireTopNotificationPosition {
  topBarOverlay('TOP_BAR_OVERLAY'),
  belowTopBar('BELOW_TOP_BAR'),
  topEnd('TOP_END');

  const VenireTopNotificationPosition(this.storageValue);

  final String storageValue;

  static VenireTopNotificationPosition fromStorage(String? raw) =>
      switch (raw?.toUpperCase()) {
        'BELOW_TOP_BAR' => VenireTopNotificationPosition.belowTopBar,
        'TOP_END' => VenireTopNotificationPosition.topEnd,
        _ => VenireTopNotificationPosition.topBarOverlay,
      };
}

/// 应用内持续态通知载体（供独立顶栏浮层与脉搏中枢等可选宿主共享消费）。
@immutable
class VenireAppNotification {
  const VenireAppNotification({
    required this.id,
    required this.channel,
    required this.title,
    required this.compactLabel,
    required this.detailText,
    this.actionLabel,
    this.icon = Icons.notifications_active_rounded,
    this.tone = VenireTone.primary,
    this.isOngoing = false,
    this.onPrimaryAction,
    this.onDismiss,
    this.onMuteForSession,
  });

  final String id;
  final String channel;
  final String title;
  final String compactLabel;
  final String detailText;
  final String? actionLabel;
  final IconData icon;
  final VenireTone tone;
  final bool isOngoing;
  final VoidCallback? onPrimaryAction;
  final VoidCallback? onDismiss;
  final VoidCallback? onMuteForSession;
}

/// 独立应用内通知中心（抽取自原版 Ptilo `PtiloNotificationCenter.kt`）：
/// - 单一事实源：集中管理各通道活跃通知，不耦合具体侧栏、底栏或脉搏中枢；
/// - 生命周期自动认领（Claim/Release）：只有当前真正可见并挂载的宿主才能认领通道，
///   宿主隐藏或销毁后自动释放，独立浮层立即接管渲染，防止重复弹窗或静默丢通知；
/// - 内置进程级会话勿扰状态，支持与外部设置存储同步。
class VenireNotificationCenter extends ChangeNotifier {
  VenireNotificationCenter({
    bool enabled = true,
    bool sessionMuted = false,
    bool suppressDuplicateWhenClaimed = true,
    VenireTopNotificationPosition topPosition =
        VenireTopNotificationPosition.topBarOverlay,
    int durationSeconds = 0,
    Set<String> disabledChannels = const {},
  }) : _enabled = enabled,
       _sessionMuted = sessionMuted,
       _suppressDuplicateWhenClaimed = suppressDuplicateWhenClaimed,
       _topPosition = topPosition,
       _durationSeconds = durationSeconds,
       _disabledChannels = Set<String>.from(disabledChannels);

  bool _enabled;
  bool _sessionMuted;
  bool _suppressDuplicateWhenClaimed;
  VenireTopNotificationPosition _topPosition;
  int _durationSeconds;
  Set<String> _disabledChannels;

  final Map<String, VenireAppNotification> _activeByChannel = {};
  final Map<String, Set<String>> _claims = {};

  bool get enabled => _enabled;
  bool get sessionMuted => _sessionMuted;
  bool get suppressDuplicateWhenClaimed => _suppressDuplicateWhenClaimed;
  VenireTopNotificationPosition get topPosition => _topPosition;
  int get durationSeconds => _durationSeconds;

  /// 从宿主设置存储同步配置。
  void updateConfig({
    bool? enabled,
    bool? sessionMuted,
    bool? suppressDuplicateWhenClaimed,
    VenireTopNotificationPosition? topPosition,
    int? durationSeconds,
    Set<String>? disabledChannels,
  }) {
    var changed = false;
    if (enabled != null && _enabled != enabled) {
      _enabled = enabled;
      changed = true;
    }
    if (sessionMuted != null && _sessionMuted != sessionMuted) {
      _sessionMuted = sessionMuted;
      changed = true;
    }
    if (suppressDuplicateWhenClaimed != null &&
        _suppressDuplicateWhenClaimed != suppressDuplicateWhenClaimed) {
      _suppressDuplicateWhenClaimed = suppressDuplicateWhenClaimed;
      changed = true;
    }
    if (topPosition != null && _topPosition != topPosition) {
      _topPosition = topPosition;
      changed = true;
    }
    if (durationSeconds != null && _durationSeconds != durationSeconds) {
      _durationSeconds = durationSeconds;
      changed = true;
    }
    if (disabledChannels != null &&
        !_setEquals(_disabledChannels, disabledChannels)) {
      _disabledChannels = Set<String>.from(disabledChannels);
      changed = true;
    }
    if (changed) notifyListeners();
  }

  void muteForSession() {
    if (_sessionMuted) return;
    _sessionMuted = true;
    notifyListeners();
  }

  void unmuteForSession() {
    if (!_sessionMuted) return;
    _sessionMuted = false;
    notifyListeners();
  }

  /// 发布或更新某通道上的活跃通知。
  void publish(VenireAppNotification notification) {
    final prev = _activeByChannel[notification.channel];
    if (prev != null &&
        prev.id == notification.id &&
        prev.title == notification.title &&
        prev.detailText == notification.detailText &&
        prev.isOngoing == notification.isOngoing) {
      return;
    }
    _activeByChannel[notification.channel] = notification;
    notifyListeners();
  }

  /// 清除某通道上的活跃通知。
  void clear(String channel) {
    if (_activeByChannel.remove(channel) != null) {
      notifyListeners();
    }
  }

  /// 可选宿主声明认领一组通道（例如桌面侧栏脉搏中枢可见时）。
  void claim(String hostId, Set<String> channels) {
    if (channels.isEmpty) {
      release(hostId);
      return;
    }
    final prev = _claims[hostId];
    if (prev != null && _setEquals(prev, channels)) return;
    _claims[hostId] = Set<String>.unmodifiable(channels);
    notifyListeners();
  }

  /// 宿主销毁或不可见时释放认领。
  void release(String hostId) {
    if (_claims.remove(hostId) != null) {
      notifyListeners();
    }
  }

  bool isClaimed(String channel) =>
      _claims.values.any((claimed) => claimed.contains(channel));

  /// 读取某通道当前允许展示的通知（受总开关、会话勿扰、通道开关约束）。
  VenireAppNotification? activeFor(String channel) {
    if (!_enabled || _sessionMuted) return null;
    if (_disabledChannels.contains(channel)) return null;
    return _activeByChannel[channel];
  }

  /// 当前所有活跃且未被静音的通知。
  List<VenireAppNotification> get activeNotifications {
    if (!_enabled || _sessionMuted) return const [];
    return [
      for (final entry in _activeByChannel.entries)
        if (!_disabledChannels.contains(entry.key)) entry.value,
    ];
  }

  /// 独立顶部浮层应该渲染的通知（排除已被可见宿主认领且启用去重的通道）。
  List<VenireAppNotification> get standaloneOverlayNotifications {
    final result = <VenireAppNotification>[];
    for (final item in activeNotifications) {
      if (_suppressDuplicateWhenClaimed && isClaimed(item.channel)) {
        continue;
      }
      result.add(item);
    }
    return result;
  }

  bool shouldShowStandaloneOverlay(String channel) {
    final item = activeFor(channel);
    if (item == null) return false;
    if (_suppressDuplicateWhenClaimed && isClaimed(channel)) return false;
    return true;
  }

  static bool _setEquals(Set<String> a, Set<String> b) =>
      a.length == b.length && a.containsAll(b);
}

/// 将 [VenireNotificationCenter] 注入子树。
class VenireNotificationScope
    extends InheritedNotifier<VenireNotificationCenter> {
  const VenireNotificationScope({
    super.key,
    required VenireNotificationCenter center,
    required super.child,
  }) : super(notifier: center);

  static VenireNotificationCenter? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenireNotificationScope>()
      ?.notifier;

  static VenireNotificationCenter of(BuildContext context) {
    final center = maybeOf(context);
    assert(center != null, 'No VenireNotificationScope found in context');
    return center!;
  }
}

/// 声明式通道认领组件（对齐原版 `ClaimNotificationChannelEffect`）：
/// 仅在 [enabled] 为 true 且组件存活于树上时认领，离开屏幕或关闭时自动释放。
class VenireClaimNotificationChannel extends StatefulWidget {
  const VenireClaimNotificationChannel({
    super.key,
    required this.hostId,
    required this.channels,
    required this.child,
    this.center,
    this.enabled = true,
  });

  final VenireNotificationCenter? center;
  final String hostId;
  final Set<String> channels;
  final bool enabled;
  final Widget child;

  @override
  State<VenireClaimNotificationChannel> createState() =>
      _VenireClaimNotificationChannelState();
}

class _VenireClaimNotificationChannelState
    extends State<VenireClaimNotificationChannel> {
  VenireNotificationCenter? _boundCenter;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncClaim();
  }

  @override
  void didUpdateWidget(covariant VenireClaimNotificationChannel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.hostId != widget.hostId) {
      _boundCenter?.release(oldWidget.hostId);
    }
    _syncClaim();
  }

  void _syncClaim() {
    final nextCenter =
        widget.center ?? VenireNotificationScope.maybeOf(context);
    if (!identical(_boundCenter, nextCenter)) {
      _boundCenter?.release(widget.hostId);
      _boundCenter = nextCenter;
    }
    if (nextCenter == null) return;
    if (widget.enabled && widget.channels.isNotEmpty) {
      nextCenter.claim(widget.hostId, widget.channels);
    } else {
      nextCenter.release(widget.hostId);
    }
  }

  @override
  void dispose() {
    _boundCenter?.release(widget.hostId);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// 独立顶部悬浮通知宿主（对齐原版 `PtiloTopNotificationOverlayHost`）：
/// - 监听 [VenireNotificationCenter.standaloneOverlayNotifications]；
/// - 响应 `topPosition`（覆盖顶栏 / 顶栏下方 / 右上角）与 `durationSeconds`（0 = 常驻）；
/// - 支持主操作、会话勿扰与关闭按钮。
class VenireFloatingNotificationHost extends StatefulWidget {
  const VenireFloatingNotificationHost({
    super.key,
    required this.center,
    this.startInset = 0,
    this.onMuteForSession,
  });

  final VenireNotificationCenter center;
  final double startInset;
  final VoidCallback? onMuteForSession;

  @override
  State<VenireFloatingNotificationHost> createState() =>
      _VenireFloatingNotificationHostState();
}

class _VenireFloatingNotificationHostState
    extends State<VenireFloatingNotificationHost> {
  Timer? _autoDismissTimer;
  String? _timerTargetId;

  @override
  void initState() {
    super.initState();
    widget.center.addListener(_onCenterChanged);
    _scheduleAutoDismiss();
  }

  @override
  void didUpdateWidget(covariant VenireFloatingNotificationHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!identical(oldWidget.center, widget.center)) {
      oldWidget.center.removeListener(_onCenterChanged);
      widget.center.addListener(_onCenterChanged);
      _scheduleAutoDismiss();
    }
  }

  @override
  void dispose() {
    _autoDismissTimer?.cancel();
    widget.center.removeListener(_onCenterChanged);
    super.dispose();
  }

  void _onCenterChanged() {
    _scheduleAutoDismiss();
  }

  void _scheduleAutoDismiss() {
    final items = widget.center.standaloneOverlayNotifications;
    final top = items.isNotEmpty ? items.first : null;
    final sec = widget.center.durationSeconds;
    if (top == null || top.isOngoing || sec <= 0) {
      _autoDismissTimer?.cancel();
      _autoDismissTimer = null;
      _timerTargetId = null;
      return;
    }
    if (_timerTargetId == top.id && _autoDismissTimer?.isActive == true) {
      return;
    }
    _autoDismissTimer?.cancel();
    _timerTargetId = top.id;
    _autoDismissTimer = Timer(Duration(seconds: sec.clamp(3, 30)), () {
      if (!mounted) return;
      final current = widget.center.activeFor(top.channel);
      if (current?.id == top.id && !current!.isOngoing) {
        if (current.onDismiss != null) {
          current.onDismiss!();
        } else {
          widget.center.clear(top.channel);
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.center,
      builder: (context, _) {
        final items = widget.center.standaloneOverlayNotifications;
        if (items.isEmpty) return const SizedBox.shrink();
        final active = items.first;
        final (alignment, topOffset, endOffset) = switch (widget
            .center
            .topPosition) {
          VenireTopNotificationPosition.topBarOverlay => (
            Alignment.topCenter,
            10.0,
            12.0,
          ),
          VenireTopNotificationPosition.belowTopBar => (
            Alignment.topCenter,
            60.0,
            12.0,
          ),
          VenireTopNotificationPosition.topEnd => (
            Alignment.topRight,
            10.0,
            12.0,
          ),
        };
        final scheme = Theme.of(context).colorScheme;
        final colors = resolveVenireToneColors(scheme, active.tone);
        final card = Material(
          key: const ValueKey('venire_floating_notification_pill'),
          color: colors.container,
          elevation: 4,
          shadowColor: scheme.shadow.withValues(alpha: 0.22),
          shape: RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(VenireShapes.full),
            side: BorderSide(color: colors.accent.withValues(alpha: 0.24)),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(active.icon, size: 17, color: colors.onContainer),
                const SizedBox(width: 8),
                Flexible(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        active.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: colors.onContainer,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      if (active.detailText.isNotEmpty &&
                          active.detailText != active.title)
                        Text(
                          active.detailText,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(
                                color: colors.onContainer.withValues(
                                  alpha: 0.82,
                                ),
                              ),
                        ),
                    ],
                  ),
                ),
                if (active.actionLabel != null &&
                    active.onPrimaryAction != null) ...[
                  const SizedBox(width: 8),
                  FilledButton.tonal(
                    style: FilledButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      minimumSize: Size.zero,
                      shape: const StadiumBorder(),
                    ),
                    onPressed: active.onPrimaryAction,
                    child: Text(active.actionLabel!),
                  ),
                ],
                if (active.onMuteForSession != null ||
                    widget.onMuteForSession != null) ...[
                  const SizedBox(width: 4),
                  IconButton(
                    tooltip: '本次运行静音',
                    visualDensity: VisualDensity.compact,
                    constraints: const BoxConstraints.tightFor(
                      width: 28,
                      height: 28,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () {
                      (active.onMuteForSession ?? widget.onMuteForSession)!();
                      widget.center.muteForSession();
                    },
                    icon: Icon(
                      Icons.notifications_off_outlined,
                      size: 16,
                      color: colors.onContainer,
                    ),
                  ),
                ],
                if (!active.isOngoing) ...[
                  const SizedBox(width: 2),
                  IconButton(
                    tooltip: '关闭',
                    visualDensity: VisualDensity.compact,
                    constraints: const BoxConstraints.tightFor(
                      width: 28,
                      height: 28,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () {
                      if (active.onDismiss != null) {
                        active.onDismiss!();
                      } else {
                        widget.center.clear(active.channel);
                      }
                    },
                    icon: Icon(
                      Icons.close_rounded,
                      size: 16,
                      color: colors.onContainer,
                    ),
                  ),
                ],
              ],
            ),
          ),
        );

        return Positioned.fill(
          child: IgnorePointer(
            ignoring: false,
            child: SafeArea(
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  widget.startInset + 12,
                  topOffset,
                  endOffset,
                  0,
                ),
                child: Align(
                  alignment: alignment,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 440),
                    child: VenireMotionScope.isOff(context)
                        ? card
                        : FadeScaleEnterBox(child: card),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
