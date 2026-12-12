import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../expressive_motion.dart';

/// 是否处于支持鼠标悬停放大镜的桌面端平台。
bool get isVenireDesktopPlatform =>
    defaultTargetPlatform == TargetPlatform.macOS ||
    defaultTargetPlatform == TargetPlatform.windows ||
    defaultTargetPlatform == TargetPlatform.linux;

/// 磁力引力波浪场在单个邻近卡片上的采样结果。
@immutable
class VenireMagneticWaveSample {
  const VenireMagneticWaveSample({
    required this.displacement,
    required this.scale,
    required this.tiltX,
    required this.tiltY,
    required this.intensity,
  });

  static const identity = VenireMagneticWaveSample(
    displacement: Offset.zero,
    scale: 1.0,
    tiltX: 0.0,
    tiltY: 0.0,
    intensity: 0.0,
  );

  final Offset displacement;
  final double scale;
  final double tiltX;
  final double tiltY;
  final double intensity;
}

/// 计算引力波浪场对邻近卡片的径向推开、波峰波谷缩放与轻微 3D 倾角。
///
/// - 紧邻焦点卡片的区域形成轻度下沉与向外排开，为放大镜留出呼吸通道；
/// - 外环形成轻微波峰抬升，随距离按升余弦平滑衰减至 0。
VenireMagneticWaveSample computeVenireMagneticWave({
  required Offset itemCenter,
  required Offset focalCenter,
  double influenceRadius = 380.0,
  double maxRepulsion = 16.0,
}) {
  if (influenceRadius <= 0) return VenireMagneticWaveSample.identity;
  final delta = itemCenter - focalCenter;
  final dist = delta.distance;
  if (dist <= 0.5 || dist >= influenceRadius) {
    return VenireMagneticWaveSample.identity;
  }
  final u = (dist / influenceRadius).clamp(0.0, 1.0);
  final envelope = 0.5 * (1.0 + math.cos(math.pi * u));
  final waveSin = math.sin(math.pi * u);
  final push = maxRepulsion * waveSin * math.pow(envelope, 0.55).toDouble();
  final unit = delta / dist;
  final displacement = unit * push;

  final trough = math.exp(-math.pow((u - 0.24) / 0.18, 2));
  final crest = math.exp(-math.pow((u - 0.60) / 0.22, 2));
  final scale = (1.0 - 0.042 * trough + 0.024 * crest).clamp(0.92, 1.06);

  final tiltStrength = 0.036 * waveSin * envelope;
  return VenireMagneticWaveSample(
    displacement: displacement,
    scale: scale,
    tiltX: unit.dy * tiltStrength,
    tiltY: -unit.dx * tiltStrength,
    intensity: envelope,
  );
}

/// 计算悬浮放大镜在视口内的目标锚点与宽度，避免边缘卡片被裁切出屏幕。
@immutable
class VenireLensPlacement {
  const VenireLensPlacement({
    required this.left,
    required this.top,
    required this.width,
    required this.maxHeight,
    required this.originCenterOffset,
  });

  final double left;
  final double top;
  final double width;
  final double maxHeight;
  final Offset originCenterOffset;
}

VenireLensPlacement computeVenireLensPlacement({
  required Rect originRect,
  required Size viewportSize,
  double focalScale = 1.28,
  double minWidth = 276.0,
  double maxWidth = 420.0,
  double margin = 16.0,
  double extraInfoHeightEstimate = 132.0,
  Offset pointerDeltaFromCenter = Offset.zero,
}) {
  final safeViewportWidth = math.max(160.0, viewportSize.width - margin * 2);
  final safeViewportHeight = math.max(200.0, viewportSize.height - margin * 2);
  final scaledWidth = originRect.width * focalScale;
  final targetWidth = scaledWidth
      .clamp(
        math.min(minWidth, safeViewportWidth),
        math.min(maxWidth, safeViewportWidth),
      )
      .toDouble();

  final scaleRatio = originRect.width > 0
      ? targetWidth / originRect.width
      : focalScale;
  final estimatedHeight = math.min(
    safeViewportHeight,
    originRect.height * scaleRatio + extraInfoHeightEstimate,
  );

  final parallaxX = (pointerDeltaFromCenter.dx * 0.055).clamp(-12.0, 12.0);
  final parallaxY = (pointerDeltaFromCenter.dy * 0.055).clamp(-10.0, 10.0);

  final idealLeft = originRect.center.dx - targetWidth / 2 + parallaxX;
  final idealTop =
      originRect.center.dy - (originRect.height * scaleRatio) / 2 + parallaxY;

  final maxLeft = math.max(margin, viewportSize.width - margin - targetWidth);
  final maxTop = math.max(
    margin,
    viewportSize.height - margin - estimatedHeight,
  );
  final left = idealLeft.clamp(margin, maxLeft).toDouble();
  final top = idealTop.clamp(margin, maxTop).toDouble();

  final originCenterOffset = Offset(
    originRect.center.dx - (left + targetWidth / 2),
    originRect.center.dy - (top + (originRect.height * scaleRatio) / 2),
  );

  return VenireLensPlacement(
    left: left,
    top: top,
    width: targetWidth,
    maxHeight: safeViewportHeight,
    originCenterOffset: originCenterOffset,
  );
}

/// 放大镜悬浮层构建器：接收当前上下文与放大后的目标宽度。
typedef VenireMagneticLensBuilder =
    Widget Function(BuildContext context, double lensWidth);

class _MagneticItemRegistration {
  _MagneticItemRegistration({
    required this.itemKey,
    required this.context,
    required this.lensBuilder,
    required this.isActiveInTree,
  });

  final Object itemKey;
  final BuildContext context;
  VenireMagneticLensBuilder lensBuilder;
  bool isActiveInTree;

  Rect? resolveGlobalRect() {
    if (!isActiveInTree || !context.mounted) return null;
    final renderObject = context.findRenderObject();
    if (renderObject is! RenderBox ||
        !renderObject.attached ||
        !renderObject.hasSize) {
      return null;
    }
    final size = renderObject.size;
    if (size.width <= 0 || size.height <= 0) return null;
    final topLeft = renderObject.localToGlobal(Offset.zero);
    return topLeft & size;
  }
}

@immutable
class _ActiveLensSnapshot {
  const _ActiveLensSnapshot({
    required this.itemKey,
    required this.originRect,
    required this.lensBuilder,
  });

  final Object itemKey;
  final Rect originRect;
  final VenireMagneticLensBuilder lensBuilder;
}

class _VenireMagneticLensController {
  _VenireMagneticLensController({
    required this.influenceRadius,
    required this.maxRepulsion,
    required this.focalScale,
  });

  static const Duration _exitGraceDuration = Duration(milliseconds: 48);

  double influenceRadius;
  double maxRepulsion;
  double focalScale;

  final Map<Object, _MagneticItemRegistration> _items = {};
  final ValueNotifier<Offset?> pointerNotifier = ValueNotifier<Offset?>(null);
  final ValueNotifier<_ActiveLensSnapshot?> activeLensNotifier =
      ValueNotifier<_ActiveLensSnapshot?>(null);

  Object? _hoveredItemKey;
  bool _isPointerInsideOverlay = false;
  bool _disposed = false;
  Timer? _dismissTimer;

  bool get _isInBuildPhase =>
      SchedulerBinding.instance.schedulerPhase ==
      SchedulerPhase.persistentCallbacks;

  void _runSafeNotification(VoidCallback fn) {
    if (_disposed) return;
    if (_isInBuildPhase) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!_disposed) fn();
      });
      return;
    }
    fn();
  }

  void register(_MagneticItemRegistration registration) {
    _items[registration.itemKey] = registration;
    final current = activeLensNotifier.value;
    if (current != null && current.itemKey == registration.itemKey) {
      if (!registration.isActiveInTree) {
        clearPointer();
      } else if (!identical(current.lensBuilder, registration.lensBuilder)) {
        final itemKey = registration.itemKey;
        final nextBuilder = registration.lensBuilder;
        _runSafeNotification(() {
          final live = activeLensNotifier.value;
          if (live != null && live.itemKey == itemKey) {
            activeLensNotifier.value = _ActiveLensSnapshot(
              itemKey: live.itemKey,
              originRect: live.originRect,
              lensBuilder: nextBuilder,
            );
          }
        });
      }
    }
  }

  void unregister(Object itemKey, BuildContext context) {
    final existing = _items[itemKey];
    if (existing != null && identical(existing.context, context)) {
      _items.remove(itemKey);
      if (_hoveredItemKey == itemKey) {
        _hoveredItemKey = null;
      }
      if (activeLensNotifier.value?.itemKey == itemKey) {
        clearPointer();
      }
    }
  }

  void onItemDeactivated(Object itemKey) {
    final existing = _items[itemKey];
    if (existing != null) {
      existing.isActiveInTree = false;
    }
    if (_hoveredItemKey == itemKey) {
      _hoveredItemKey = null;
    }
    if (activeLensNotifier.value?.itemKey == itemKey) {
      clearPointer();
    }
  }

  /// 仅由真实命中测试（[MouseRegion]）触发，彻底避免 Offstage / 后台 Tab /
  /// 被遮挡层级的卡片跨层误触发。
  void onItemPointerHover(Object itemKey, Offset globalPosition) {
    final reg = _items[itemKey];
    if (reg == null || !reg.isActiveInTree) return;
    final rect = reg.resolveGlobalRect();
    if (rect == null) return;

    _cancelDismissTimer();
    _hoveredItemKey = itemKey;
    pointerNotifier.value = globalPosition;

    final current = activeLensNotifier.value;
    if (current != null && current.itemKey == itemKey) {
      if (current.originRect != rect ||
          !identical(current.lensBuilder, reg.lensBuilder)) {
        activeLensNotifier.value = _ActiveLensSnapshot(
          itemKey: itemKey,
          originRect: rect,
          lensBuilder: reg.lensBuilder,
        );
      }
      return;
    }

    activeLensNotifier.value = _ActiveLensSnapshot(
      itemKey: itemKey,
      originRect: rect,
      lensBuilder: reg.lensBuilder,
    );
  }

  void onItemPointerExit(Object itemKey) {
    if (_hoveredItemKey == itemKey) {
      _hoveredItemKey = null;
    }
    _scheduleDismissIfIdle();
  }

  void onOverlayPointerEnter(Offset globalPosition) {
    _cancelDismissTimer();
    _isPointerInsideOverlay = true;
    pointerNotifier.value = globalPosition;
  }

  void onOverlayPointerHover(Offset globalPosition) {
    _cancelDismissTimer();
    _isPointerInsideOverlay = true;
    pointerNotifier.value = globalPosition;
  }

  void onOverlayPointerExit() {
    _isPointerInsideOverlay = false;
    _scheduleDismissIfIdle();
  }

  void _cancelDismissTimer() {
    _dismissTimer?.cancel();
    _dismissTimer = null;
  }

  void _scheduleDismissIfIdle() {
    if (_hoveredItemKey != null || _isPointerInsideOverlay) return;
    _dismissTimer?.cancel();
    _dismissTimer = Timer(_exitGraceDuration, () {
      _dismissTimer = null;
      if (_hoveredItemKey == null && !_isPointerInsideOverlay) {
        clearPointer();
      }
    });
  }

  void clearPointer() {
    _cancelDismissTimer();
    _hoveredItemKey = null;
    _isPointerInsideOverlay = false;
    _runSafeNotification(() {
      if (pointerNotifier.value != null) {
        pointerNotifier.value = null;
      }
      if (activeLensNotifier.value != null) {
        activeLensNotifier.value = null;
      }
    });
  }

  void dismissLensOnly() {
    clearPointer();
  }

  void dismissForScroll() {
    clearPointer();
  }

  void dispose() {
    _disposed = true;
    _cancelDismissTimer();
    _items.clear();
    pointerNotifier.dispose();
    activeLensNotifier.dispose();
  }
}

class _VenireMagneticLensInherited extends InheritedWidget {
  const _VenireMagneticLensInherited({
    required this.controller,
    required super.child,
  });

  final _VenireMagneticLensController controller;

  @override
  bool updateShouldNotify(_VenireMagneticLensInherited oldWidget) =>
      !identical(oldWidget.controller, controller);
}

/// 桌面端瀑布流磁力引力放大镜作用域。
///
/// 开启后：
/// - 鼠标在瀑布流上移动时，焦点卡片通过 Overlay 悬浮放大并展示更多信息；
/// - 周围可见卡片随指针距离产生平滑的径向推开与引力波浪起伏；
/// - 关闭或处于移动端时直接透传 [child]，零额外开销。
class VenireMagneticLensScope extends StatefulWidget {
  const VenireMagneticLensScope({
    super.key,
    required this.enabled,
    required this.child,
    this.influenceRadius = 380.0,
    this.maxRepulsion = 16.0,
    this.focalScale = 1.28,
  });

  final bool enabled;
  final Widget child;
  final double influenceRadius;
  final double maxRepulsion;
  final double focalScale;

  /// 立即收起当前悬浮放大镜（例如点击进入详情页前调用）。
  static void dismiss(BuildContext context) {
    final inherited = context
        .getInheritedWidgetOfExactType<_VenireMagneticLensInherited>();
    inherited?.controller.dismissLensOnly();
  }

  @override
  State<VenireMagneticLensScope> createState() =>
      _VenireMagneticLensScopeState();
}

class _VenireMagneticLensScopeState extends State<VenireMagneticLensScope> {
  late final _VenireMagneticLensController _controller;
  OverlayEntry? _overlayEntry;
  bool _overlaySyncScheduled = false;

  bool get _isActive => widget.enabled && isVenireDesktopPlatform;

  @override
  void initState() {
    super.initState();
    _controller = _VenireMagneticLensController(
      influenceRadius: widget.influenceRadius,
      maxRepulsion: widget.maxRepulsion,
      focalScale: widget.focalScale,
    );
    _controller.activeLensNotifier.addListener(_handleActiveLensChanged);
  }

  @override
  void didUpdateWidget(VenireMagneticLensScope oldWidget) {
    super.didUpdateWidget(oldWidget);
    _controller
      ..influenceRadius = widget.influenceRadius
      ..maxRepulsion = widget.maxRepulsion
      ..focalScale = widget.focalScale;
    if (!_isActive) {
      _controller.clearPointer();
      _scheduleOrRunOverlaySync();
    }
  }

  @override
  void deactivate() {
    _controller.clearPointer();
    _removeOverlayEntry();
    super.deactivate();
  }

  @override
  void dispose() {
    _controller.activeLensNotifier.removeListener(_handleActiveLensChanged);
    _removeOverlayEntry();
    _controller.dispose();
    super.dispose();
  }

  void _handleActiveLensChanged() {
    _scheduleOrRunOverlaySync();
  }

  void _scheduleOrRunOverlaySync() {
    if (!mounted) return;
    if (SchedulerBinding.instance.schedulerPhase ==
        SchedulerPhase.persistentCallbacks) {
      if (_overlaySyncScheduled) return;
      _overlaySyncScheduled = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _overlaySyncScheduled = false;
        if (mounted) _syncOverlayEntry();
      });
      return;
    }
    _syncOverlayEntry();
  }

  void _syncOverlayEntry() {
    if (!mounted) return;
    final active = _controller.activeLensNotifier.value;
    if (!_isActive || active == null) {
      _removeOverlayEntry();
      return;
    }
    if (_overlayEntry != null) {
      _overlayEntry!.markNeedsBuild();
      return;
    }
    final overlay = Overlay.maybeOf(context);
    if (overlay == null) return;
    _overlayEntry = OverlayEntry(
      builder: (overlayContext) => _VenireMagneticLensInherited(
        controller: _controller,
        child: _VenireMagneticLensOverlayHost(controller: _controller),
      ),
    );
    overlay.insert(_overlayEntry!);
  }

  void _removeOverlayEntry() {
    final entry = _overlayEntry;
    _overlayEntry = null;
    if (entry != null && entry.mounted) {
      entry.remove();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_isActive) return widget.child;
    return _VenireMagneticLensInherited(
      controller: _controller,
      child: NotificationListener<ScrollNotification>(
        onNotification: (notification) {
          if (notification is ScrollStartNotification ||
              (notification is ScrollUpdateNotification &&
                  (notification.scrollDelta?.abs() ?? 0) > 1.5)) {
            _controller.dismissForScroll();
          }
          return false;
        },
        child: Listener(
          behavior: HitTestBehavior.translucent,
          onPointerSignal: (event) {
            if (event is PointerScrollEvent) {
              _controller.dismissForScroll();
            }
          },
          onPointerDown: (event) {
            if ((event.buttons & kSecondaryMouseButton) != 0) {
              _controller.dismissLensOnly();
            }
          },
          child: widget.child,
        ),
      ),
    );
  }
}

/// 瀑布流卡片磁力波浪与悬停放大镜接入容器。
///
/// 未处于启用的 [VenireMagneticLensScope] 内时直接返回 [child]，零开销。
class VenireMagneticLensItem extends StatefulWidget {
  const VenireMagneticLensItem({
    super.key,
    required this.itemKey,
    required this.lensBuilder,
    required this.child,
    this.enabled = true,
  });

  final Object itemKey;
  final VenireMagneticLensBuilder lensBuilder;
  final Widget child;
  final bool enabled;

  @override
  State<VenireMagneticLensItem> createState() => _VenireMagneticLensItemState();
}

class _VenireMagneticLensItemState extends State<VenireMagneticLensItem>
    with SingleTickerProviderStateMixin {
  _VenireMagneticLensController? _controller;
  late final Ticker _ticker;
  Duration _lastElapsed = Duration.zero;

  Offset _currentOffset = Offset.zero;
  double _currentScale = 1.0;
  double _currentTiltX = 0.0;
  double _currentTiltY = 0.0;

  Offset _targetOffset = Offset.zero;
  double _targetScale = 1.0;
  double _targetTiltX = 0.0;
  double _targetTiltY = 0.0;

  bool _isFocal = false;
  bool _isActiveInTree = true;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_onTick);
  }

  bool _resolveTreeActive(BuildContext context) {
    if (!TickerMode.valuesOf(context).enabled) return false;
    final route = ModalRoute.of(context);
    if (route != null && !route.isCurrent) return false;
    return true;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final nextTreeActive = _resolveTreeActive(context);
    final nextController = widget.enabled
        ? context
              .dependOnInheritedWidgetOfExactType<
                _VenireMagneticLensInherited
              >()
              ?.controller
        : null;

    if (!identical(nextController, _controller)) {
      _detachController();
      _controller = nextController;
      _isActiveInTree = nextTreeActive;
      _attachController();
      return;
    }

    if (_isActiveInTree != nextTreeActive) {
      _isActiveInTree = nextTreeActive;
      if (!_isActiveInTree) {
        _resetImmediate();
        _controller?.onItemDeactivated(widget.itemKey);
      }
    }

    if (_controller != null && widget.enabled) {
      _controller!.register(
        _MagneticItemRegistration(
          itemKey: widget.itemKey,
          context: context,
          lensBuilder: widget.lensBuilder,
          isActiveInTree: _isActiveInTree,
        ),
      );
    }
  }

  @override
  void didUpdateWidget(VenireMagneticLensItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.enabled) {
      _detachController();
      _controller = null;
      _resetImmediate();
      return;
    }
    if (oldWidget.itemKey != widget.itemKey && _controller != null) {
      _controller!.unregister(oldWidget.itemKey, context);
      _controller!.register(
        _MagneticItemRegistration(
          itemKey: widget.itemKey,
          context: context,
          lensBuilder: widget.lensBuilder,
          isActiveInTree: _isActiveInTree,
        ),
      );
    } else if (_controller != null) {
      _controller!.register(
        _MagneticItemRegistration(
          itemKey: widget.itemKey,
          context: context,
          lensBuilder: widget.lensBuilder,
          isActiveInTree: _isActiveInTree,
        ),
      );
    }
  }

  @override
  void deactivate() {
    _controller?.onItemDeactivated(widget.itemKey);
    super.deactivate();
  }

  void _attachController() {
    final c = _controller;
    if (c == null) return;
    c.register(
      _MagneticItemRegistration(
        itemKey: widget.itemKey,
        context: context,
        lensBuilder: widget.lensBuilder,
        isActiveInTree: _isActiveInTree,
      ),
    );
    c.pointerNotifier.addListener(_recomputeWaveTarget);
    c.activeLensNotifier.addListener(_recomputeWaveTarget);
    _recomputeWaveTarget();
  }

  void _detachController() {
    final c = _controller;
    if (c == null) return;
    c.pointerNotifier.removeListener(_recomputeWaveTarget);
    c.activeLensNotifier.removeListener(_recomputeWaveTarget);
    c.unregister(widget.itemKey, context);
  }

  void _resetImmediate() {
    _ticker.stop();
    _currentOffset = Offset.zero;
    _currentScale = 1.0;
    _currentTiltX = 0.0;
    _currentTiltY = 0.0;
    _targetOffset = Offset.zero;
    _targetScale = 1.0;
    _targetTiltX = 0.0;
    _targetTiltY = 0.0;
    _isFocal = false;
  }

  @override
  void dispose() {
    _detachController();
    _ticker.dispose();
    super.dispose();
  }

  void _handlePointer(PointerDeviceKind kind, Offset globalPosition) {
    if (!_isActiveInTree) return;
    if (kind != PointerDeviceKind.mouse &&
        kind != PointerDeviceKind.trackpad) {
      return;
    }
    _controller?.onItemPointerHover(widget.itemKey, globalPosition);
  }

  void _recomputeWaveTarget() {
    if (!mounted || !_isActiveInTree) return;
    final c = _controller;
    if (c == null) return;

    final active = c.activeLensNotifier.value;
    final isFocal = active != null && active.itemKey == widget.itemKey;
    final pointer = c.pointerNotifier.value;
    final focalCenter = active?.originRect.center ?? pointer;

    var nextOffset = Offset.zero;
    var nextScale = 1.0;
    var nextTiltX = 0.0;
    var nextTiltY = 0.0;

    if (!isFocal && focalCenter != null && active != null) {
      final renderObject = context.findRenderObject();
      if (renderObject is RenderBox &&
          renderObject.attached &&
          renderObject.hasSize) {
        final center = renderObject.localToGlobal(
          renderObject.size.center(Offset.zero),
        );
        final sample = computeVenireMagneticWave(
          itemCenter: center,
          focalCenter: focalCenter,
          influenceRadius: c.influenceRadius,
          maxRepulsion: c.maxRepulsion,
        );
        nextOffset = sample.displacement;
        nextScale = sample.scale;
        nextTiltX = sample.tiltX;
        nextTiltY = sample.tiltY;
      }
    }

    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final focalChanged = isFocal != _isFocal;
    _isFocal = isFocal;
    _targetOffset = nextOffset;
    _targetScale = nextScale;
    _targetTiltX = nextTiltX;
    _targetTiltY = nextTiltY;

    if (reduceMotion) {
      _currentOffset = _targetOffset;
      _currentScale = _targetScale;
      _currentTiltX = _targetTiltX;
      _currentTiltY = _targetTiltY;
      setState(() {});
      return;
    }

    if (focalChanged) {
      setState(() {});
    }
    if (!_isSettled && !_ticker.isActive) {
      _lastElapsed = Duration.zero;
      _ticker.start();
    }
  }

  bool get _isSettled =>
      (_currentOffset - _targetOffset).distance < 0.15 &&
      (_currentScale - _targetScale).abs() < 0.001 &&
      (_currentTiltX - _targetTiltX).abs() < 0.0005 &&
      (_currentTiltY - _targetTiltY).abs() < 0.0005;

  void _onTick(Duration elapsed) {
    final dt = _lastElapsed == Duration.zero
        ? 1 / 60
        : ((elapsed - _lastElapsed).inMicroseconds / 1e6).clamp(0.001, 0.05);
    _lastElapsed = elapsed;

    // 临界阻尼指数平滑，快速扫过瀑布流时形成丝滑的液体波浪滞后感。
    final alpha = 1.0 - math.exp(-dt * 16.0);
    _currentOffset = Offset.lerp(_currentOffset, _targetOffset, alpha)!;
    _currentScale = _currentScale + (_targetScale - _currentScale) * alpha;
    _currentTiltX = _currentTiltX + (_targetTiltX - _currentTiltX) * alpha;
    _currentTiltY = _currentTiltY + (_targetTiltY - _currentTiltY) * alpha;

    if (_isSettled) {
      _currentOffset = _targetOffset;
      _currentScale = _targetScale;
      _currentTiltX = _targetTiltX;
      _currentTiltY = _targetTiltY;
      _ticker.stop();
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    if (_controller == null || !widget.enabled) {
      return widget.child;
    }

    final isIdentity =
        _currentOffset == Offset.zero &&
        _currentScale == 1.0 &&
        _currentTiltX == 0.0 &&
        _currentTiltY == 0.0;

    final matrix = isIdentity
        ? Matrix4.identity()
        : (Matrix4.identity()
            ..setEntry(3, 2, 0.00075)
            ..translateByDouble(_currentOffset.dx, _currentOffset.dy, 0, 1)
            ..rotateX(_currentTiltX)
            ..rotateY(_currentTiltY)
            ..scaleByDouble(_currentScale, _currentScale, 1, 1));

    // 保持恒定子树拓扑（MouseRegion -> Transform -> Opacity -> child），
    // 防止进出波浪或焦点态时卸载重建子卡片导致图片闪烁重载。
    return MouseRegion(
      opaque: false,
      onEnter: (event) => _handlePointer(event.kind, event.position),
      onHover: (event) => _handlePointer(event.kind, event.position),
      onExit: (_) => _controller?.onItemPointerExit(widget.itemKey),
      child: Transform(
        alignment: Alignment.center,
        transform: matrix,
        child: Opacity(
          opacity: _isFocal ? 0.14 : 1.0,
          alwaysIncludeSemantics: true,
          child: widget.child,
        ),
      ),
    );
  }
}

class _VenireMagneticLensOverlayHost extends StatelessWidget {
  const _VenireMagneticLensOverlayHost({required this.controller});

  final _VenireMagneticLensController controller;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final viewportSize = MediaQuery.sizeOf(context);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return ValueListenableBuilder<_ActiveLensSnapshot?>(
      valueListenable: controller.activeLensNotifier,
      builder: (context, active, _) {
        if (active == null) return const SizedBox.shrink();

        // 基准锚点与内容卡片仅在焦点卡片变化时构建，不随每像素鼠标移动重建图片。
        final basePlacement = computeVenireLensPlacement(
          originRect: active.originRect,
          viewportSize: viewportSize,
          focalScale: controller.focalScale,
        );

        final cardContent = MouseRegion(
          onEnter: (event) => controller.onOverlayPointerEnter(event.position),
          onHover: (event) => controller.onOverlayPointerHover(event.position),
          onExit: (_) => controller.onOverlayPointerExit(),
          child: Listener(
            behavior: HitTestBehavior.translucent,
            onPointerSignal: (event) {
              if (event is PointerScrollEvent) {
                controller.dismissForScroll();
              }
            },
            child: ConstrainedBox(
              constraints: BoxConstraints(maxHeight: basePlacement.maxHeight),
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(22),
                  boxShadow: [
                    BoxShadow(
                      color: scheme.primary.withValues(alpha: 0.24),
                      blurRadius: 28,
                      spreadRadius: 2,
                      offset: const Offset(0, 6),
                    ),
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.30),
                      blurRadius: 22,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: DecoratedBox(
                  position: DecorationPosition.foreground,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(22),
                    border: Border.all(
                      color: scheme.primary.withValues(alpha: 0.42),
                      width: 1.4,
                    ),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(22),
                    child: Material(
                      color: scheme.surfaceContainerHigh,
                      child: SingleChildScrollView(
                        physics: const NeverScrollableScrollPhysics(),
                        child: active.lensBuilder(context, basePlacement.width),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );

        return Stack(
          fit: StackFit.expand,
          children: [
            AnimatedPositioned(
              duration: reduceMotion
                  ? Duration.zero
                  : const Duration(milliseconds: 170),
              curve: VenireMotion.fastSpatialCurve,
              left: basePlacement.left,
              top: basePlacement.top,
              width: basePlacement.width,
              child: TweenAnimationBuilder<double>(
                key: ValueKey<Object>(active.itemKey),
                tween: Tween<double>(begin: 0.90, end: 1.0),
                duration: reduceMotion
                    ? Duration.zero
                    : const Duration(milliseconds: 210),
                curve: VenireMotion.fastSpatialCurve,
                builder: (context, t, child) {
                  final opacity = t.clamp(0.0, 1.0);
                  return Opacity(
                    opacity: opacity,
                    child: Transform.scale(scale: t, child: child),
                  );
                },
                child: ValueListenableBuilder<Offset?>(
                  valueListenable: controller.pointerNotifier,
                  child: cardContent,
                  builder: (context, pointer, child) {
                    if (reduceMotion || pointer == null) {
                      return child!;
                    }
                    final pointerDelta = pointer - active.originRect.center;
                    final parallaxX = (pointerDelta.dx * 0.045).clamp(
                      -10.0,
                      10.0,
                    );
                    final parallaxY = (pointerDelta.dy * 0.045).clamp(
                      -8.0,
                      8.0,
                    );
                    final normX = active.originRect.width > 0
                        ? (pointerDelta.dx / (active.originRect.width * 0.5))
                              .clamp(-1.0, 1.0)
                        : 0.0;
                    final normY = active.originRect.height > 0
                        ? (pointerDelta.dy / (active.originRect.height * 0.5))
                              .clamp(-1.0, 1.0)
                        : 0.0;

                    final tiltMatrix = Matrix4.identity()
                      ..setEntry(3, 2, 0.00065)
                      ..translateByDouble(parallaxX, parallaxY, 0, 1)
                      ..rotateX(-normY * 0.024)
                      ..rotateY(normX * 0.024);

                    return Transform(
                      alignment: Alignment.center,
                      transform: tiltMatrix,
                      child: child,
                    );
                  },
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
