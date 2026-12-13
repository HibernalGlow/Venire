import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

import 'venire_motion_role.dart';

/// 已捕获的共享元素全局屏幕几何快照。
@immutable
final class VenireSharedOriginSnapshot {
  const VenireSharedOriginSnapshot({
    required this.globalRect,
    required this.borderRadius,
    this.aspectRatio,
  });

  final Rect globalRect;
  final BorderRadius borderRadius;
  final double? aspectRatio;
}

/// 跨栏 / 同屏共享元素起点注册表：
/// 解决原生 Flutter `Hero` 仅支持跨路由跳转、无法在停靠侧栏 `Row` 或
/// 详情页内部推荐卡片中执行“卡片飞入画布”过渡的局限。
///
/// 静止状态下零 `AnimationController`、零额外渲染层，仅在点击切图的瞬间
/// 按需查询一次 `RenderBox.localToGlobal`。
class VenireSharedOriginRegistry {
  final Map<Object, List<_SharedOriginEntry>> _entries =
      <Object, List<_SharedOriginEntry>>{};

  void register(Object tag, _SharedOriginEntry entry) {
    final list = _entries.putIfAbsent(tag, () => <_SharedOriginEntry>[]);
    list.removeWhere((e) => identical(e, entry));
    list.add(entry);
  }

  void unregister(Object tag, _SharedOriginEntry entry) {
    final list = _entries[tag];
    if (list == null) return;
    list.removeWhere((e) => identical(e, entry));
    if (list.isEmpty) {
      _entries.remove(tag);
    }
  }

  /// 测量目标 [tag] 当前可见且在屏幕范围内的最新全局几何快照。
  /// 若同一作品同时出现在 Feed 与推荐栏中，优先返回最近挂载且尺寸合法的可见锚点。
  VenireSharedOriginSnapshot? measure(Object tag, {Rect? excludeRect}) {
    final list = _entries[tag];
    if (list == null || list.isEmpty) return null;
    for (var i = list.length - 1; i >= 0; i--) {
      final snapshot = list[i].measure();
      if (snapshot == null) continue;
      if (excludeRect != null &&
          (snapshot.globalRect.center - excludeRect.center).distance < 24.0 &&
          (snapshot.globalRect.width - excludeRect.width).abs() < 24.0) {
        continue;
      }
      return snapshot;
    }
    return null;
  }
}

class _SharedOriginEntry {
  _SharedOriginEntry({
    required this.contextGetter,
    required this.borderRadiusGetter,
    required this.aspectRatioGetter,
  });

  final BuildContext? Function() contextGetter;
  final BorderRadius Function() borderRadiusGetter;
  final double? Function() aspectRatioGetter;

  VenireSharedOriginSnapshot? measure() {
    final ctx = contextGetter();
    if (ctx == null || !ctx.mounted) return null;
    final renderObject = ctx.findRenderObject();
    if (renderObject is! RenderBox ||
        !renderObject.attached ||
        !renderObject.hasSize) {
      return null;
    }
    final size = renderObject.size;
    if (size.width < 12.0 || size.height < 12.0) return null;
    final topLeft = renderObject.localToGlobal(Offset.zero);
    if (!topLeft.dx.isFinite || !topLeft.dy.isFinite) return null;
    final rect = topLeft & size;
    return VenireSharedOriginSnapshot(
      globalRect: rect,
      borderRadius: borderRadiusGetter(),
      aspectRatio: aspectRatioGetter(),
    );
  }
}

/// 在工作台或应用根部挂载共享起点注册表。
class VenireSharedOriginScope extends StatefulWidget {
  const VenireSharedOriginScope({
    super.key,
    this.registry,
    required this.child,
  });

  final VenireSharedOriginRegistry? registry;
  final Widget child;

  static VenireSharedOriginRegistry? maybeOf(BuildContext context) =>
      context
          .getInheritedWidgetOfExactType<_VenireSharedOriginInherited>()
          ?.registry;

  @override
  State<VenireSharedOriginScope> createState() =>
      _VenireSharedOriginScopeState();
}

class _VenireSharedOriginScopeState extends State<VenireSharedOriginScope> {
  late final VenireSharedOriginRegistry _ownedRegistry =
      VenireSharedOriginRegistry();

  @override
  Widget build(BuildContext context) {
    return _VenireSharedOriginInherited(
      registry: widget.registry ?? _ownedRegistry,
      child: widget.child,
    );
  }
}

class _VenireSharedOriginInherited extends InheritedWidget {
  const _VenireSharedOriginInherited({
    required this.registry,
    required super.child,
  });

  final VenireSharedOriginRegistry registry;

  @override
  bool updateShouldNotify(covariant _VenireSharedOriginInherited oldWidget) =>
      !identical(registry, oldWidget.registry);
}

/// 包裹任意列表卡片或推荐缩略图，零开销向最近的 [VenireSharedOriginScope] 注册几何起点。
class VenireSharedOriginAnchor extends StatefulWidget {
  const VenireSharedOriginAnchor({
    super.key,
    required this.tag,
    this.borderRadius = const BorderRadius.all(Radius.circular(18)),
    this.aspectRatio,
    required this.child,
  });

  final Object tag;
  final BorderRadius borderRadius;
  final double? aspectRatio;
  final Widget child;

  @override
  State<VenireSharedOriginAnchor> createState() =>
      _VenireSharedOriginAnchorState();
}

class _VenireSharedOriginAnchorState extends State<VenireSharedOriginAnchor> {
  VenireSharedOriginRegistry? _registry;
  late final _SharedOriginEntry _entry = _SharedOriginEntry(
    contextGetter: () => mounted ? context : null,
    borderRadiusGetter: () => widget.borderRadius,
    aspectRatioGetter: () => widget.aspectRatio,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final nextRegistry = VenireSharedOriginScope.maybeOf(context);
    if (!identical(nextRegistry, _registry)) {
      _registry?.unregister(widget.tag, _entry);
      _registry = nextRegistry;
      _registry?.register(widget.tag, _entry);
    }
  }

  @override
  void didUpdateWidget(covariant VenireSharedOriginAnchor oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.tag != widget.tag) {
      _registry?.unregister(oldWidget.tag, _entry);
      _registry?.register(widget.tag, _entry);
    }
  }

  @override
  void dispose() {
    _registry?.unregister(widget.tag, _entry);
    _registry = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// 在顶层 `Overlay` 中执行一次性的跨栏共享元素弧线飞行过渡（仅 `rich` 档位启用）。
///
/// 返回一个可随时中断并清理的句柄；若目标 `Overlay` 不可用或当前动效档位未启用共享飞行，
/// 直接返回 `null`，调用方无缝回退到原位视差切换。
final class VenireSharedFlightHandle {
  VenireSharedFlightHandle._(this._cancel);

  final VoidCallback _cancel;
  bool _disposed = false;

  void cancel() {
    if (_disposed) return;
    _disposed = true;
    _cancel();
  }
}

abstract final class VenireSharedFlightOverlay {
  static VenireSharedFlightHandle? launch({
    required BuildContext context,
    required Rect sourceRect,
    required Rect targetRect,
    required BorderRadius sourceRadius,
    required BorderRadius targetRadius,
    required Widget shuttle,
    VoidCallback? onArrived,
  }) {
    final spec = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.mediaStage,
    );
    if (!spec.enableSharedFlight || spec.isInstant) {
      return null;
    }
    if ((sourceRect.center - targetRect.center).distance < 18.0 &&
        (sourceRect.width - targetRect.width).abs() < 18.0) {
      return null;
    }
    final overlay = Overlay.maybeOf(context, rootOverlay: true);
    if (overlay == null) return null;

    OverlayEntry? entry;
    var removed = false;
    void removeEntry() {
      if (removed) return;
      removed = true;
      entry?.remove();
      entry = null;
    }

    entry = OverlayEntry(
      builder: (_) => _VenireSharedFlightActor(
        sourceRect: sourceRect,
        targetRect: targetRect,
        sourceRadius: sourceRadius,
        targetRadius: targetRadius,
        spring: VenireMotionRegistry.sharedFlightSpring,
        shuttle: shuttle,
        onComplete: () {
          removeEntry();
          onArrived?.call();
        },
      ),
    );
    overlay.insert(entry!);
    return VenireSharedFlightHandle._(removeEntry);
  }
}

class _VenireSharedFlightActor extends StatefulWidget {
  const _VenireSharedFlightActor({
    required this.sourceRect,
    required this.targetRect,
    required this.sourceRadius,
    required this.targetRadius,
    required this.spring,
    required this.shuttle,
    required this.onComplete,
  });

  final Rect sourceRect;
  final Rect targetRect;
  final BorderRadius sourceRadius;
  final BorderRadius targetRadius;
  final SpringDescription spring;
  final Widget shuttle;
  final VoidCallback onComplete;

  @override
  State<_VenireSharedFlightActor> createState() =>
      _VenireSharedFlightActorState();
}

class _VenireSharedFlightActorState extends State<_VenireSharedFlightActor>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController.unbounded(vsync: this, value: 0.0)
      ..addStatusListener((status) {
        if (status == AnimationStatus.completed && mounted) {
          widget.onComplete();
        }
      });
    _controller.animateWith(
      SpringSimulation(
        widget.spring,
        0.0,
        1.0,
        0.0,
        tolerance: const Tolerance(distance: 0.004, velocity: 0.02),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          final t = _controller.value.clamp(0.0, 1.0);
          final rect = Rect.lerp(widget.sourceRect, widget.targetRect, t)!;
          // 柔和的弧线抬升，避免水平直穿显得生硬
          final arcLift = -14.0 * 4.0 * t * (1.0 - t);
          final radius =
              BorderRadius.lerp(widget.sourceRadius, widget.targetRadius, t) ??
              widget.targetRadius;
          // 落位最后 18% 平滑融出，把画面无闪烁交还给目标高清画布
          final opacity = t > 0.82 ? ((1.0 - t) / 0.18).clamp(0.0, 1.0) : 1.0;
          final shadowAlpha = lerpDouble(0.22, 0.04, t) ?? 0.08;

          return Stack(
            children: [
              Positioned(
                left: rect.left,
                top: rect.top + arcLift,
                width: rect.width.clamp(1.0, double.infinity),
                height: rect.height.clamp(1.0, double.infinity),
                child: Opacity(
                  opacity: opacity,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: radius,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: shadowAlpha),
                          blurRadius: lerpDouble(18.0, 4.0, t) ?? 8.0,
                          offset: Offset(0, lerpDouble(8.0, 2.0, t) ?? 4.0),
                        ),
                      ],
                    ),
                    child: ClipRRect(borderRadius: radius, child: child),
                  ),
                ),
              ),
            ],
          );
        },
        child: widget.shuttle,
      ),
    );
  }
}
