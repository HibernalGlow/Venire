import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'calm_button.dart';
import 'theme/calm_metrics.dart';
import 'theme/calm_theme.dart';

enum CalmTone { info, success, warning, danger }

/// 页面内语义横幅（低干扰柔和底色 + 左侧图标 + 可选右侧操作）。
class CalmStatusBanner extends StatelessWidget {
  const CalmStatusBanner({
    super.key,
    required this.title,
    this.tone = CalmTone.info,
    this.trailing,
  });

  final String title;
  final CalmTone tone;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final (bg, fg, icon) = switch (tone) {
      CalmTone.info => (c.accentSoft, c.accent, Icons.info_outline_rounded),
      CalmTone.success => (
        c.successSoft,
        c.success,
        Icons.check_circle_outline_rounded,
      ),
      CalmTone.warning => (
        c.warningSoft,
        c.warning,
        Icons.warning_amber_rounded,
      ),
      CalmTone.danger => (c.dangerSoft, c.danger, Icons.error_outline_rounded),
    };

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 13,
        vertical: m.isPhone ? 11 : 9,
      ),
      decoration: ShapeDecoration(color: bg, shape: VenireShapes.allShape(13)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Icon(
            icon,
            size: m.isPhone
                ? 19
                : (m.mode == CalmLayoutMode.tablet ? 17.5 : 16),
            color: fg,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              title,
              style: TextStyle(
                fontSize: m.bodyCompact,
                fontWeight: FontWeight.w500,
                color: fg,
              ),
            ),
          ),
          if (trailing != null) ...[const SizedBox(width: 8), trailing!],
        ],
      ),
    );
  }
}

/// 顶部通知 Toast 卡片：严格垂直居中 + 内收圆头 3px 左侧色条 + 标题与详细内容。
class CalmToastCard extends StatelessWidget {
  const CalmToastCard({
    super.key,
    required this.title,
    this.description,
    this.tone = CalmTone.info,
    this.actionLabel,
    this.onAction,
    this.onDismiss,
  });

  final String title;
  final String? description;
  final CalmTone tone;
  final String? actionLabel;
  final VoidCallback? onAction;
  final VoidCallback? onDismiss;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final iconBoxSize = m.isPhone
        ? 36.0
        : (m.mode == CalmLayoutMode.tablet ? 34.0 : 32.0);
    final (accent, soft, icon) = switch (tone) {
      CalmTone.info => (c.accent, c.accentSoft, Icons.info_outline_rounded),
      CalmTone.success => (
        c.success,
        c.successSoft,
        Icons.check_circle_outline_rounded,
      ),
      CalmTone.warning => (
        c.warning,
        c.warningSoft,
        Icons.warning_amber_rounded,
      ),
      CalmTone.danger => (c.danger, c.dangerSoft, Icons.highlight_off_rounded),
    };

    return Material(
      color: Colors.transparent,
      child: Container(
        decoration: ShapeDecoration(
          color: c.surface,
          shape: VenireShapes.allShape(VenireShapes.large).copyWith(
            side: BorderSide(color: c.borderStrong),
          ),
          shadows: c.shadowMd,
        ),
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // 严格内收且垂直对称的 3px 圆头色条，永远不会被圆角裁切
              Padding(
                padding: const EdgeInsets.only(left: 6, top: 12, bottom: 12),
                child: Container(
                  width: 3,
                  constraints: const BoxConstraints(minHeight: 24),
                  decoration: ShapeDecoration(
                    color: accent,
                    shape: VenireShapes.pillShape,
                  ),
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(10, 11, 10, 11),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: iconBoxSize,
                        height: iconBoxSize,
                        decoration: ShapeDecoration(
                          color: soft,
                          shape: VenireShapes.allShape(10),
                        ),
                        alignment: Alignment.center,
                        child: Icon(
                          icon,
                          size: iconBoxSize * 0.53,
                          color: accent,
                        ),
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              title,
                              style: TextStyle(
                                fontSize: m.bodyLarge,
                                fontWeight: FontWeight.w600,
                                color: c.text,
                                height: 1.3,
                              ),
                            ),
                            if (description != null &&
                                description!.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                description!,
                                style: TextStyle(
                                  fontSize: m.label,
                                  color: c.text2,
                                  height: 1.35,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                      if (actionLabel != null && onAction != null) ...[
                        const SizedBox(width: 8),
                        CalmButton(
                          label: actionLabel!,
                          variant: CalmButtonVariant.tonal,
                          size: CalmButtonSize.xs,
                          onPressed: () {
                            onAction!();
                            onDismiss?.call();
                          },
                        ),
                      ],
                      if (onDismiss != null) ...[
                        const SizedBox(width: 4),
                        MouseRegion(
                          cursor: SystemMouseCursors.click,
                          child: GestureDetector(
                            onTap: onDismiss,
                            child: Container(
                              width: m.isPhone ? 30 : 26,
                              height: m.isPhone ? 30 : 26,
                              decoration: ShapeDecoration(
                                shape: VenireShapes.allShape(
                                  m.isPhone ? 15 : 13,
                                ),
                              ),
                              alignment: Alignment.center,
                              child: Icon(
                                Icons.close_rounded,
                                size: m.isPhone ? 17 : 15,
                                color: c.text3,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 顶部悬浮 Toast 工具：桌面右上角 / 手机顶部居中平滑滑入与渐隐退出。
///
/// 支持多条通知纵向堆叠展示（最多同时显示 4 条，超出时旧通知平滑退场），
/// 并支持左右或向上滑动手动划掉通知，悬停或拖拽时自动暂停倒计时。
class CalmToast {
  CalmToast._();

  static const int _maxVisibleToasts = 4;

  static final List<_CalmToastItem> _items = [];
  static OverlayEntry? _hostEntry;
  static OverlayState? _hostOverlay;
  static GlobalKey<_CalmToastHostState>? _hostKey;
  static int _nextId = 0;

  static void show(
    BuildContext context, {
    required String title,
    String? description,
    CalmTone tone = CalmTone.info,
    String? actionLabel,
    VoidCallback? onAction,
    Duration duration = const Duration(seconds: 4),
  }) {
    final overlay = Overlay.of(context);
    if (_hostOverlay != null &&
        (!_hostOverlay!.mounted || _hostOverlay != overlay)) {
      _resetHost(removeEntry: true);
    }

    final item = _CalmToastItem(
      id: ++_nextId,
      title: title,
      description: description,
      tone: tone,
      actionLabel: actionLabel,
      onAction: onAction,
      duration: duration,
    );
    _items.add(item);

    // 限制同时可见的活跃通知数量，超出时先优雅退场最早的一条。
    final active = _items.where((e) => !e.dismissing).toList();
    if (active.length > _maxVisibleToasts) {
      final overflow = active.length - _maxVisibleToasts;
      for (var i = 0; i < overflow; i++) {
        final oldest = active[i];
        final state = oldest.key.currentState;
        if (state != null && state.mounted) {
          state.dismiss();
        } else {
          _items.remove(oldest);
        }
      }
    }

    // 防止极端高频连续触发时已退场列表无限堆积。
    if (_items.length > _maxVisibleToasts + 4) {
      _items.removeRange(0, _items.length - (_maxVisibleToasts + 4));
    }

    if (_hostEntry == null || _hostOverlay != overlay) {
      _removeHostEntry();
      final key = GlobalKey<_CalmToastHostState>();
      final entry = OverlayEntry(builder: (_) => _CalmToastHost(key: key));
      _hostKey = key;
      _hostEntry = entry;
      _hostOverlay = overlay;
      overlay.insert(entry);
    } else {
      _hostKey?.currentState?._refresh();
    }
  }

  static void dismiss({bool immediate = false}) {
    if (immediate) {
      _resetHost(removeEntry: true);
      return;
    }

    for (final item in List<_CalmToastItem>.of(_items)) {
      final state = item.key.currentState;
      if (state != null && state.mounted) {
        state.dismiss();
      } else {
        _items.remove(item);
      }
    }
    if (_items.isEmpty) {
      _removeHostEntry();
    } else {
      _hostKey?.currentState?._refresh();
    }
  }

  static void _removeItem(_CalmToastItem item) {
    _items.remove(item);
    if (_items.isEmpty) {
      _removeHostEntry();
    } else {
      _hostKey?.currentState?._refresh();
    }
  }

  static void _removeHostEntry() {
    final entry = _hostEntry;
    _hostEntry = null;
    _hostOverlay = null;
    _hostKey = null;
    if (entry != null && entry.mounted) {
      entry.remove();
    }
  }

  static void _resetHost({required bool removeEntry}) {
    _items.clear();
    if (removeEntry) {
      _removeHostEntry();
    } else {
      _hostEntry = null;
      _hostOverlay = null;
      _hostKey = null;
    }
  }
}

class _CalmToastItem {
  _CalmToastItem({
    required this.id,
    required this.title,
    this.description,
    required this.tone,
    this.actionLabel,
    this.onAction,
    required this.duration,
  });

  final int id;
  final String title;
  final String? description;
  final CalmTone tone;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Duration duration;
  bool dismissing = false;
  final GlobalKey<_CalmToastItemViewState> key = GlobalKey();
}

class _CalmToastHost extends StatefulWidget {
  const _CalmToastHost({super.key});

  @override
  State<_CalmToastHost> createState() => _CalmToastHostState();
}

class _CalmToastHostState extends State<_CalmToastHost> {
  void _refresh() {
    if (!mounted) return;
    if (SchedulerBinding.instance.schedulerPhase ==
        SchedulerPhase.persistentCallbacks) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() {});
      });
    } else {
      setState(() {});
    }
  }

  @override
  void dispose() {
    if (CalmToast._hostKey == widget.key) {
      CalmToast._resetHost(removeEntry: false);
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final isWide = MediaQuery.sizeOf(context).width >= 600;
    final items = List<_CalmToastItem>.of(CalmToast._items);

    return Positioned(
      top: topInset + (isWide ? 56 : 12),
      right: isWide ? 16 : 12,
      left: isWide ? null : 12,
      child: Align(
        alignment: isWide ? Alignment.topRight : Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 368),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < items.length; i++)
                _CalmToastItemView(
                  key: items[i].key,
                  item: items[i],
                  slideFromRight: isWide,
                  bottomSpacing: i < items.length - 1 ? 8 : 0,
                  onDismissed: () => CalmToast._removeItem(items[i]),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CalmToastItemView extends StatefulWidget {
  const _CalmToastItemView({
    super.key,
    required this.item,
    required this.slideFromRight,
    required this.bottomSpacing,
    required this.onDismissed,
  });

  final _CalmToastItem item;
  final bool slideFromRight;
  final double bottomSpacing;
  final VoidCallback onDismissed;

  @override
  State<_CalmToastItemView> createState() => _CalmToastItemViewState();
}

class _CalmToastItemViewState extends State<_CalmToastItemView>
    with TickerProviderStateMixin {
  late final AnimationController _enterCtrl = AnimationController(
    vsync: this,
    duration: VenireMotion.sidebarTransition,
    reverseDuration: VenireMotion.defaultEffects,
  );
  late final AnimationController _dragCtrl = AnimationController(
    vsync: this,
    duration: VenireMotion.defaultEffects,
  );
  late final AnimationController _collapseCtrl = AnimationController(
    vsync: this,
    value: 1.0,
    duration: VenireMotion.fastEffects,
  );

  Timer? _timer;
  late Duration _remaining = widget.item.duration;
  DateTime? _timerStartedAt;

  bool _hovered = false;
  bool _dragging = false;
  bool _dismissing = false;
  bool _useDragAnim = false;

  Offset _dragOffset = Offset.zero;
  Offset _dragAnimBegin = Offset.zero;
  Offset _dragAnimEnd = Offset.zero;
  double _dragFadeBegin = 1.0;
  double _dragFadeEnd = 1.0;
  double _cardWidth = 340.0;
  double _cardHeight = 72.0;

  @override
  void initState() {
    super.initState();
    _enterCtrl.forward();
    _startTimer();
  }

  void _startTimer() {
    if (_dismissing || _hovered || _dragging) return;
    _timer?.cancel();
    if (_remaining <= Duration.zero) {
      dismiss();
      return;
    }
    _timerStartedAt = DateTime.now();
    _timer = Timer(_remaining, dismiss);
  }

  void _pauseTimer() {
    _timer?.cancel();
    _timer = null;
    if (_timerStartedAt != null) {
      final elapsed = DateTime.now().difference(_timerStartedAt!);
      final next = _remaining - elapsed;
      _remaining = next.isNegative ? Duration.zero : next;
      _timerStartedAt = null;
    }
  }

  void _measureCardSize() {
    final box = context.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      _cardWidth = box.size.width;
      _cardHeight = math.max(48.0, box.size.height - widget.bottomSpacing);
    }
  }

  double _currentDragOpacity() {
    final hFade = (_dragOffset.dx.abs() / (_cardWidth * 0.85)).clamp(0.0, 0.8);
    final vFade = _dragOffset.dy < 0
        ? ((-_dragOffset.dy) / 96.0).clamp(0.0, 0.8)
        : 0.0;
    return (1.0 - math.max(hFade, vFade)).clamp(0.2, 1.0);
  }

  void _onDragStart(DragStartDetails _) {
    if (_dismissing) return;
    _measureCardSize();
    _pauseTimer();
    if (_useDragAnim) {
      final t = VenireMotion.standardSpatialCurve.transform(_dragCtrl.value);
      _dragOffset = Offset.lerp(_dragAnimBegin, _dragAnimEnd, t)!;
      _useDragAnim = false;
      _dragCtrl.stop();
    }
    _dragging = true;
  }

  void _onHorizontalDragUpdate(DragUpdateDetails details) {
    if (_dismissing) return;
    setState(() {
      _dragOffset = Offset(_dragOffset.dx + details.delta.dx, _dragOffset.dy);
    });
  }

  void _onVerticalDragUpdate(DragUpdateDetails details) {
    if (_dismissing) return;
    final dy = _dragOffset.dy;
    final delta = details.delta.dy;
    final double nextDy;
    if (dy + delta <= 0) {
      nextDy = dy + delta;
    } else if (delta > 0 && dy >= 0) {
      // 向下拖动时给轻量阻尼回弹，仅支持向上或左右划掉。
      nextDy = (dy + delta * 0.2).clamp(0.0, 12.0);
    } else {
      nextDy = (dy + delta).clamp(0.0, 12.0);
    }
    setState(() {
      _dragOffset = Offset(_dragOffset.dx, nextDy);
    });
  }

  void _onHorizontalDragEnd(DragEndDetails details) {
    if (_dismissing) return;
    final vx = details.velocity.pixelsPerSecond.dx;
    final threshold = math.min(_cardWidth * 0.28, 84.0);
    final fastFlick = vx.abs() > 320 && _dragOffset.dx * vx >= 0;
    if (_dragOffset.dx.abs() >= threshold || fastFlick) {
      final dir = _dragOffset.dx != 0
          ? _dragOffset.dx.sign
          : (vx != 0 ? vx.sign : 1.0);
      _dismissBySwipe(Offset(dir * (_cardWidth + 32), _dragOffset.dy));
    } else {
      _snapBack();
    }
  }

  void _onVerticalDragEnd(DragEndDetails details) {
    if (_dismissing) return;
    final vy = details.velocity.pixelsPerSecond.dy;
    final fastUpFlick = vy < -280 && _dragOffset.dy <= 0;
    if (_dragOffset.dy <= -28 || fastUpFlick) {
      _dismissBySwipe(Offset(_dragOffset.dx, -(_cardHeight + 28)));
    } else {
      _snapBack();
    }
  }

  void _onDragCancel() {
    if (_dismissing) return;
    _snapBack();
  }

  Future<void> _snapBack() async {
    _dragging = false;
    if (_dismissing || !mounted) return;
    setState(() {
      _useDragAnim = true;
      _dragAnimBegin = _dragOffset;
      _dragAnimEnd = Offset.zero;
      _dragFadeBegin = _currentDragOpacity();
      _dragFadeEnd = 1.0;
    });
    _dragCtrl.duration = VenireMotion.defaultEffects;
    try {
      await _dragCtrl.forward(from: 0.0);
    } catch (_) {
      return;
    }
    if (mounted && !_dismissing) {
      setState(() {
        _useDragAnim = false;
        _dragOffset = Offset.zero;
      });
      if (_remaining < const Duration(milliseconds: 600)) {
        _remaining = const Duration(milliseconds: 600);
      }
      _startTimer();
    }
  }

  Future<void> _dismissBySwipe(Offset targetOffset) async {
    if (_dismissing || !mounted) return;
    _dismissing = true;
    widget.item.dismissing = true;
    _dragging = false;
    _timer?.cancel();
    _timer = null;

    setState(() {
      _useDragAnim = true;
      _dragAnimBegin = _dragOffset;
      _dragAnimEnd = targetOffset;
      _dragFadeBegin = _currentDragOpacity();
      _dragFadeEnd = 0.0;
    });

    _dragCtrl.duration = VenireMotion.fastEffects;
    try {
      await _dragCtrl.forward(from: 0.0);
      if (!mounted) return;
      await _collapseCtrl.animateTo(
        0.0,
        curve: VenireMotion.standardSpatialCurve,
      );
    } catch (_) {
      // 控制器在动画中途释放时安全忽略。
    }
    if (mounted) {
      widget.onDismissed();
    }
  }

  Future<void> dismiss() async {
    if (_dismissing || !mounted) return;
    _dismissing = true;
    widget.item.dismissing = true;
    _timer?.cancel();
    _timer = null;
    try {
      await _enterCtrl.reverse();
      if (!mounted) return;
      await _collapseCtrl.animateTo(
        0.0,
        curve: VenireMotion.standardSpatialCurve,
      );
    } catch (_) {
      // 控制器在动画中途释放时安全忽略。
    }
    if (mounted) {
      widget.onDismissed();
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _enterCtrl.dispose();
    _dragCtrl.dispose();
    _collapseCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final content = Padding(
      padding: EdgeInsets.only(bottom: widget.bottomSpacing),
      child: MouseRegion(
        onEnter: (_) {
          _hovered = true;
          _pauseTimer();
        },
        onExit: (_) {
          _hovered = false;
          if (!_dragging && !_dismissing) {
            if (_remaining < const Duration(milliseconds: 600)) {
              _remaining = const Duration(milliseconds: 600);
            }
            _startTimer();
          }
        },
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          onHorizontalDragStart: _onDragStart,
          onHorizontalDragUpdate: _onHorizontalDragUpdate,
          onHorizontalDragEnd: _onHorizontalDragEnd,
          onHorizontalDragCancel: _onDragCancel,
          onVerticalDragStart: _onDragStart,
          onVerticalDragUpdate: _onVerticalDragUpdate,
          onVerticalDragEnd: _onVerticalDragEnd,
          onVerticalDragCancel: _onDragCancel,
          child: AnimatedBuilder(
            animation: _dragCtrl,
            builder: (context, child) {
              final Offset offset;
              final double dragOpacity;
              if (_useDragAnim) {
                final t = VenireMotion.standardSpatialCurve.transform(
                  _dragCtrl.value,
                );
                offset = Offset.lerp(_dragAnimBegin, _dragAnimEnd, t)!;
                dragOpacity =
                    _dragFadeBegin + (_dragFadeEnd - _dragFadeBegin) * t;
              } else {
                offset = _dragOffset;
                dragOpacity = _currentDragOpacity();
              }
              return Transform.translate(
                offset: offset,
                child: Opacity(opacity: dragOpacity, child: child),
              );
            },
            child: _ToastSlideIn(
              controller: _enterCtrl,
              slideFromRight: widget.slideFromRight,
              child: CalmToastCard(
                title: widget.item.title,
                description: widget.item.description,
                tone: widget.item.tone,
                actionLabel: widget.item.actionLabel,
                onAction: widget.item.onAction,
                onDismiss: dismiss,
              ),
            ),
          ),
        ),
      ),
    );

    return AnimatedBuilder(
      animation: _collapseCtrl,
      builder: (context, child) {
        // 仅在退场折叠阶段裁剪，避免正常展示时裁切卡片阴影。
        if (_collapseCtrl.value >= 1.0) {
          return child!;
        }
        return ClipRect(
          child: Align(
            alignment: Alignment.topCenter,
            heightFactor: _collapseCtrl.value,
            child: child,
          ),
        );
      },
      child: content,
    );
  }
}

class _ToastSlideIn extends StatelessWidget {
  const _ToastSlideIn({
    required this.controller,
    required this.child,
    required this.slideFromRight,
  });

  final AnimationController controller;
  final Widget child;
  final bool slideFromRight;

  @override
  Widget build(BuildContext context) {
    final curve = CurvedAnimation(
      parent: controller,
      curve: VenireMotion.standardSpatialCurve,
      reverseCurve: Curves.easeInCubic,
    );
    final beginOffset = slideFromRight
        ? const Offset(0.28, 0)
        : const Offset(0, -0.55);
    return FadeTransition(
      opacity: curve,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: beginOffset,
          end: Offset.zero,
        ).animate(curve),
        child: ScaleTransition(
          scale: Tween<double>(begin: 0.94, end: 1.0).animate(curve),
          alignment: slideFromRight ? Alignment.topRight : Alignment.topCenter,
          child: child,
        ),
      ),
    );
  }
}
