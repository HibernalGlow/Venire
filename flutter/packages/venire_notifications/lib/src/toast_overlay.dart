import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'notify_style.dart';
import 'toast_card.dart';

/// 一条正在显示或正在退场的提示条条目。
class VenireActiveToast {
  VenireActiveToast({
    required this.id,
    required this.title,
    required this.spec,
    this.message,
    this.tone = VenireTone.info,
    this.icon,
    this.actionLabel,
    this.onAction,
    this.onDismiss,
    this.onMuteForSession,
  });

  final int id;
  final String title;
  final String? message;
  final VenireTone tone;
  final IconData? icon;
  final String? actionLabel;
  final VoidCallback? onAction;
  final VoidCallback? onDismiss;
  final VoidCallback? onMuteForSession;
  final VenireToastOverlaySpec spec;

  bool visible = true;
  bool exiting = false;
}

/// 提示条九宫格多列堆叠浮层控制器（提取自 Rossi `ToastOverlayController`）。
class VenireToastOverlayController extends ChangeNotifier {
  VenireToastOverlayController._();

  static final VenireToastOverlayController instance =
      VenireToastOverlayController._();

  final List<VenireActiveToast> _toasts = [];
  OverlayEntry? _entry;
  OverlayState? _overlay;
  int _nextId = 1;

  List<VenireActiveToast> get toasts => List.unmodifiable(_toasts);

  void show(
    BuildContext context, {
    required String title,
    String? message,
    VenireTone tone = VenireTone.info,
    IconData? icon,
    String? actionLabel,
    VoidCallback? onAction,
    VoidCallback? onDismiss,
    VoidCallback? onMuteForSession,
    required VenireToastOverlaySpec spec,
    Duration? durationOverride,
  }) {
    final trimmedTitle = title.trim();
    final trimmedMessage = message?.trim() ?? '';
    if ((trimmedTitle.isEmpty && trimmedMessage.isEmpty) || !context.mounted) {
      return;
    }

    final overlay =
        Overlay.maybeOf(context, rootOverlay: true) ?? Overlay.maybeOf(context);
    if (overlay == null) return;
    _attach(overlay);

    final effectiveSpec = durationOverride != null
        ? spec.withDuration(durationOverride)
        : spec;
    final toast = VenireActiveToast(
      id: _nextId++,
      title: trimmedTitle.isNotEmpty ? trimmedTitle : trimmedMessage,
      message: trimmedTitle.isNotEmpty && trimmedMessage.isNotEmpty
          ? trimmedMessage
          : null,
      tone: tone,
      icon: icon,
      actionLabel: actionLabel,
      onAction: onAction,
      onDismiss: onDismiss,
      onMuteForSession: onMuteForSession,
      spec: effectiveSpec,
    );
    _toasts.add(toast);

    final active = _toasts.where((t) => !t.exiting).toList();
    final overflow = active.length - effectiveSpec.maxVisible;
    if (overflow > 0) {
      for (final stale in active.take(overflow)) {
        _beginExit(stale);
      }
    }

    _notifySafe();
  }

  void dismiss(int id) {
    for (final toast in _toasts) {
      if (toast.id == id) {
        _beginExit(toast);
        return;
      }
    }
  }

  void dismissAll() {
    for (final toast in List<VenireActiveToast>.of(_toasts)) {
      _beginExit(toast);
    }
  }

  void _beginExit(VenireActiveToast toast) {
    if (toast.exiting) return;
    toast.exiting = true;
    toast.visible = false;
    toast.onDismiss?.call();
    _notifySafe();

    final delay = toast.spec.animationDuration;
    Future<void>.delayed(
      delay == Duration.zero ? const Duration(milliseconds: 1) : delay,
      () {
        if (_toasts.remove(toast)) {
          _notifySafe();
          if (_toasts.isEmpty) {
            _scheduleDetach();
          }
        }
      },
    );
  }

  void _attach(OverlayState overlay) {
    if (identical(_overlay, overlay) && _entry != null) return;
    _releaseEntry();
    final entry = OverlayEntry(
      builder: (_) => VenireToastHostView(controller: this),
    );
    _overlay = overlay;
    _entry = entry;
    overlay.insert(entry);
  }

  void _notifySafe() {
    if (SchedulerBinding.instance.schedulerPhase ==
        SchedulerPhase.persistentCallbacks) {
      WidgetsBinding.instance.addPostFrameCallback((_) => notifyListeners());
    } else {
      notifyListeners();
    }
  }

  void _scheduleDetach() {
    final entry = _entry;
    if (entry == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_toasts.isNotEmpty || !identical(_entry, entry)) return;
      _releaseEntry();
    });
  }

  void _releaseEntry() {
    final entry = _entry;
    _overlay = null;
    _entry = null;
    if (entry == null) return;
    try {
      if (entry.mounted) entry.remove();
      entry.dispose();
    } catch (_) {}
  }

  @visibleForTesting
  void resetForTest() {
    _toasts.clear();
    _releaseEntry();
  }
}

/// 九宫格浮层本体：按对齐分组，各自堆叠并支持手势划掉。
class VenireToastHostView extends StatelessWidget {
  const VenireToastHostView({super.key, required this.controller});

  final VenireToastOverlayController controller;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final groups = <Alignment, List<VenireActiveToast>>{};
        for (final toast in controller.toasts) {
          groups.putIfAbsent(toast.spec.alignment, () => []).add(toast);
        }
        if (groups.isEmpty) return const SizedBox.shrink();

        return SafeArea(
          child: Stack(
            fit: StackFit.expand,
            children: [
              for (final group in groups.entries)
                _VenireToastGroup(
                  alignment: group.key,
                  toasts: group.value,
                  controller: controller,
                ),
            ],
          ),
        );
      },
    );
  }
}

class _VenireToastGroup extends StatelessWidget {
  const _VenireToastGroup({
    required this.alignment,
    required this.toasts,
    required this.controller,
  });

  final Alignment alignment;
  final List<VenireActiveToast> toasts;
  final VenireToastOverlayController controller;

  @override
  Widget build(BuildContext context) {
    final latest = toasts.last.spec;
    final topExtra = alignment.y < 0 ? latest.topInsetOffset : 0.0;
    final padding = EdgeInsets.fromLTRB(
      latest.edgePadding,
      latest.edgePadding + topExtra,
      latest.edgePadding,
      latest.edgePadding,
    );
    final ordered = alignment.y >= 0 ? toasts.reversed.toList() : toasts;
    final crossAxis = alignment.x < 0
        ? CrossAxisAlignment.start
        : (alignment.x > 0
              ? CrossAxisAlignment.end
              : CrossAxisAlignment.center);

    return Padding(
      padding: padding,
      child: Align(
        alignment: alignment,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: crossAxis,
          children: [
            for (final toast in ordered)
              _VenireToastSlot(
                key: ValueKey(toast.id),
                toast: toast,
                controller: controller,
              ),
          ],
        ),
      ),
    );
  }
}

class _VenireToastSlot extends StatefulWidget {
  const _VenireToastSlot({
    super.key,
    required this.toast,
    required this.controller,
  });

  final VenireActiveToast toast;
  final VenireToastOverlayController controller;

  @override
  State<_VenireToastSlot> createState() => _VenireToastSlotState();
}

class _VenireToastSlotState extends State<_VenireToastSlot> {
  bool _entered = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) setState(() => _entered = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final toast = widget.toast;
    final spec = toast.spec;
    final reduceMotion = VenireMotionScope.isOff(context);
    final animDuration = reduceMotion ? Duration.zero : spec.animationDuration;
    final shown = toast.visible && _entered;
    final offset = Offset(
      spec.alignment.x == 0 ? 0 : (spec.alignment.x > 0 ? 0.08 : -0.08),
      spec.alignment.y == 0 ? 0 : (spec.alignment.y > 0 ? 0.22 : -0.22),
    );

    return AnimatedSlide(
      offset: shown ? Offset.zero : offset,
      duration: animDuration,
      curve: VenireMotion.standardSpatialCurve,
      child: AnimatedOpacity(
        opacity: shown ? 1 : 0,
        duration: animDuration,
        child: Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Dismissible(
            key: ValueKey('venire_toast_dismiss_${toast.id}'),
            direction: DismissDirection.horizontal,
            onDismissed: (_) => widget.controller.dismiss(toast.id),
            child: VenireToastCard(
              title: toast.title,
              message: toast.message,
              tone: toast.tone,
              icon: toast.icon,
              spec: spec,
              actionLabel: toast.actionLabel,
              onAction: toast.onAction,
              onMuteForSession: toast.onMuteForSession,
              onDismiss: () => widget.controller.dismiss(toast.id),
            ),
          ),
        ),
      ),
    );
  }
}
