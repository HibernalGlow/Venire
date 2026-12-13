import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';

import 'venire_motion_role.dart';

/// Flutter 版 FLIP（First-Last-Invert-Play）自动布局容器：
///
/// 只要将一组带 `Key` 的子组件放入 [VenireAutoLayout]（垂直或水平排列），
/// 当子组件增删、折叠、展开或顺序重排导致几何位置变化时，容器会在绘制层
/// 自动使用临界阻尼 `SpringSimulation` 将旧位置平滑补间到新位置：
/// - 业务子组件无需维护任何 `AnimationController`、`AnimatedPositioned` 或 `Duration`；
/// - 动画全程运行在 GPU `TransformLayer`，零子组件 `build`、零重复 `performLayout`；
/// - 在 `off` / `reduced` 档位下零 `Ticker` 分配，直接走原生 `Column`/`Row`。
class VenireAutoLayout extends StatefulWidget {
  const VenireAutoLayout({
    super.key,
    required this.children,
    this.direction = Axis.vertical,
    this.spacing = 0.0,
    this.crossAxisAlignment = CrossAxisAlignment.stretch,
    this.role = VenireMotionRole.surfaceBento,
  });

  final List<Widget> children;
  final Axis direction;
  final double spacing;
  final CrossAxisAlignment crossAxisAlignment;
  final VenireMotionRole role;

  @override
  State<VenireAutoLayout> createState() => _VenireAutoLayoutState();
}

class _VenireAutoLayoutState extends State<VenireAutoLayout>
    with TickerProviderStateMixin {
  final Map<Key, _FlipTrack> _tracks = <Key, _FlipTrack>{};
  final Map<Key, Offset> _lastOffsets = <Key, Offset>{};
  final _paintNotifier = _FlipPaintNotifier();

  @override
  void dispose() {
    for (final track in _tracks.values) {
      track.dispose();
    }
    _tracks.clear();
    _paintNotifier.dispose();
    super.dispose();
  }

  void _onLayoutMeasured(
    Map<Key, Offset> measuredOffsets,
    VenireMotionSpec spec,
  ) {
    if (!spec.enableSpatialTransform || spec.isInstant) {
      _lastOffsets
        ..clear()
        ..addAll(measuredOffsets);
      for (final track in _tracks.values) {
        track.controller.stop();
      }
      return;
    }

    // 清理已卸载的子项轨道
    final removedKeys = _tracks.keys
        .where((k) => !measuredOffsets.containsKey(k))
        .toList(growable: false);
    for (final key in removedKeys) {
      _tracks.remove(key)?.dispose();
      _lastOffsets.remove(key);
    }

    for (final entry in measuredOffsets.entries) {
      final key = entry.key;
      final nextOffset = entry.value;
      final prevOffset = _lastOffsets[key];
      _lastOffsets[key] = nextOffset;
      if (prevOffset == null) continue;

      final existingTrack = _tracks[key];
      final currentVisualOffset = existingTrack != null
          ? prevOffset + existingTrack.currentDelta
          : prevOffset;
      final delta = currentVisualOffset - nextOffset;
      if (delta.distance < 0.75) continue;

      final track = _tracks.putIfAbsent(
        key,
        () => _FlipTrack(vsync: this, onTick: _paintNotifier.notify),
      );
      track.start(delta: delta, spring: spec.spring);
    }
  }

  Offset _visualDeltaFor(Key key) => _tracks[key]?.currentDelta ?? Offset.zero;

  @override
  Widget build(BuildContext context) {
    final spec = VenireMotionRegistry.resolve(context, widget.role);
    if (!spec.enableSpatialTransform || spec.isInstant) {
      final spaced = <Widget>[];
      for (var i = 0; i < widget.children.length; i++) {
        if (i != 0 && widget.spacing > 0) {
          spaced.add(
            widget.direction == Axis.vertical
                ? SizedBox(height: widget.spacing)
                : SizedBox(width: widget.spacing),
          );
        }
        spaced.add(widget.children[i]);
      }
      return widget.direction == Axis.vertical
          ? Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: widget.crossAxisAlignment,
              children: spaced,
            )
          : Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: widget.crossAxisAlignment,
              children: spaced,
            );
    }

    return _VenireFlipFlex(
      direction: widget.direction,
      spacing: widget.spacing,
      crossAxisAlignment: widget.crossAxisAlignment,
      spec: spec,
      paintListenable: _paintNotifier,
      onLayoutMeasured: _onLayoutMeasured,
      visualDeltaFor: _visualDeltaFor,
      children: [
        for (final child in widget.children)
          _VenireFlipChild(motionKey: child.key, child: child),
      ],
    );
  }
}

class _FlipPaintNotifier extends ChangeNotifier {
  void notify() => notifyListeners();
}

class _FlipTrack {
  _FlipTrack({required TickerProvider vsync, required VoidCallback onTick})
    : controller = AnimationController.unbounded(vsync: vsync, value: 1.0) {
    controller.addListener(onTick);
  }

  final AnimationController controller;
  Offset _startDelta = Offset.zero;

  Offset get currentDelta {
    final t = controller.value.clamp(0.0, 1.0);
    if (t >= 0.999) return Offset.zero;
    return _startDelta * (1.0 - t);
  }

  void start({required Offset delta, required SpringDescription spring}) {
    _startDelta = delta;
    controller.value = 0.0;
    controller.animateWith(
      SpringSimulation(
        spring,
        0.0,
        1.0,
        0.0,
        tolerance: const Tolerance(distance: 0.002, velocity: 0.01),
      ),
    );
  }

  void dispose() => controller.dispose();
}

class _VenireFlipParentData extends ContainerBoxParentData<RenderBox> {
  Key? motionKey;
}

class _VenireFlipChild extends ParentDataWidget<_VenireFlipParentData> {
  const _VenireFlipChild({required this.motionKey, required super.child});

  final Key? motionKey;

  @override
  void applyParentData(RenderObject renderObject) {
    final parentData = renderObject.parentData! as _VenireFlipParentData;
    if (parentData.motionKey != motionKey) {
      parentData.motionKey = motionKey;
    }
  }

  @override
  Type get debugTypicalAncestorWidgetClass => _VenireFlipFlex;
}

class _VenireFlipFlex extends MultiChildRenderObjectWidget {
  const _VenireFlipFlex({
    required this.direction,
    required this.spacing,
    required this.crossAxisAlignment,
    required this.spec,
    required this.paintListenable,
    required this.onLayoutMeasured,
    required this.visualDeltaFor,
    required super.children,
  });

  final Axis direction;
  final double spacing;
  final CrossAxisAlignment crossAxisAlignment;
  final VenireMotionSpec spec;
  final Listenable paintListenable;
  final void Function(Map<Key, Offset> offsets, VenireMotionSpec spec)
  onLayoutMeasured;
  final Offset Function(Key key) visualDeltaFor;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderVenireFlipFlex(
    direction: direction,
    spacing: spacing,
    crossAxisAlignment: crossAxisAlignment,
    spec: spec,
    paintListenable: paintListenable,
    onLayoutMeasured: onLayoutMeasured,
    visualDeltaFor: visualDeltaFor,
  );

  @override
  void updateRenderObject(
    BuildContext context,
    covariant _RenderVenireFlipFlex renderObject,
  ) {
    renderObject
      ..direction = direction
      ..spacing = spacing
      ..crossAxisAlignment = crossAxisAlignment
      ..spec = spec
      ..paintListenable = paintListenable
      ..onLayoutMeasured = onLayoutMeasured
      ..visualDeltaFor = visualDeltaFor;
  }
}

class _RenderVenireFlipFlex extends RenderBox
    with
        ContainerRenderObjectMixin<RenderBox, _VenireFlipParentData>,
        RenderBoxContainerDefaultsMixin<RenderBox, _VenireFlipParentData> {
  _RenderVenireFlipFlex({
    required Axis direction,
    required double spacing,
    required CrossAxisAlignment crossAxisAlignment,
    required VenireMotionSpec spec,
    required Listenable paintListenable,
    required this.onLayoutMeasured,
    required this.visualDeltaFor,
  }) : _direction = direction,
       _spacing = spacing,
       _crossAxisAlignment = crossAxisAlignment,
       _spec = spec,
       _paintListenable = paintListenable;

  Axis _direction;
  set direction(Axis value) {
    if (_direction == value) return;
    _direction = value;
    markNeedsLayout();
  }

  double _spacing;
  set spacing(double value) {
    if (_spacing == value) return;
    _spacing = value;
    markNeedsLayout();
  }

  CrossAxisAlignment _crossAxisAlignment;
  set crossAxisAlignment(CrossAxisAlignment value) {
    if (_crossAxisAlignment == value) return;
    _crossAxisAlignment = value;
    markNeedsLayout();
  }

  VenireMotionSpec _spec;
  set spec(VenireMotionSpec value) {
    _spec = value;
  }

  Listenable _paintListenable;
  set paintListenable(Listenable value) {
    if (_paintListenable == value) return;
    if (attached) {
      _paintListenable.removeListener(markNeedsPaint);
      value.addListener(markNeedsPaint);
    }
    _paintListenable = value;
  }

  void Function(Map<Key, Offset> offsets, VenireMotionSpec spec)
  onLayoutMeasured;
  Offset Function(Key key) visualDeltaFor;

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _paintListenable.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    _paintListenable.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _VenireFlipParentData) {
      child.parentData = _VenireFlipParentData();
    }
  }

  @override
  void performLayout() {
    final isVertical = _direction == Axis.vertical;
    final stretch = _crossAxisAlignment == CrossAxisAlignment.stretch;
    final childConstraints = isVertical
        ? BoxConstraints(
            minWidth: stretch && constraints.hasBoundedWidth
                ? constraints.maxWidth
                : 0.0,
            maxWidth: constraints.maxWidth,
          )
        : BoxConstraints(
            minHeight: stretch && constraints.hasBoundedHeight
                ? constraints.maxHeight
                : 0.0,
            maxHeight: constraints.maxHeight,
          );

    double mainAxisPos = 0.0;
    double maxCrossAxis = 0.0;
    final measured = <Key, Offset>{};

    var child = firstChild;
    var index = 0;
    while (child != null) {
      if (index > 0) mainAxisPos += _spacing;
      child.layout(childConstraints, parentUsesSize: true);
      final pd = child.parentData! as _VenireFlipParentData;
      final mainSize = isVertical ? child.size.height : child.size.width;
      final crossSize = isVertical ? child.size.width : child.size.height;
      if (crossSize > maxCrossAxis) maxCrossAxis = crossSize;
      pd.offset = isVertical ? Offset(0, mainAxisPos) : Offset(mainAxisPos, 0);
      mainAxisPos += mainSize;
      index++;
      child = pd.nextSibling;
    }

    final resolvedWidth = isVertical
        ? (stretch && constraints.hasBoundedWidth
              ? constraints.maxWidth
              : maxCrossAxis)
        : mainAxisPos;
    final resolvedHeight = isVertical
        ? mainAxisPos
        : (stretch && constraints.hasBoundedHeight
              ? constraints.maxHeight
              : maxCrossAxis);
    size = constraints.constrain(Size(resolvedWidth, resolvedHeight));

    // 二次对齐非 stretch 交叉轴位置并采集最终 Key -> Offset
    child = firstChild;
    while (child != null) {
      final pd = child.parentData! as _VenireFlipParentData;
      if (!stretch) {
        final crossExtra = isVertical
            ? (size.width - child.size.width)
            : (size.height - child.size.height);
        final crossPos = switch (_crossAxisAlignment) {
          CrossAxisAlignment.center => crossExtra * 0.5,
          CrossAxisAlignment.end => crossExtra,
          _ => 0.0,
        };
        pd.offset = isVertical
            ? Offset(crossPos, pd.offset.dy)
            : Offset(pd.offset.dx, crossPos);
      }
      final key = pd.motionKey;
      if (key != null) {
        measured[key] = pd.offset;
      }
      child = pd.nextSibling;
    }

    onLayoutMeasured(measured, _spec);
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    var child = firstChild;
    while (child != null) {
      final pd = child.parentData! as _VenireFlipParentData;
      final key = pd.motionKey;
      final delta = key != null ? visualDeltaFor(key) : Offset.zero;
      context.paintChild(child, offset + pd.offset + delta);
      child = pd.nextSibling;
    }
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      defaultHitTestChildren(result, position: position);
}

/// 语义角色驱动的零样板尺寸平滑形变容器：
/// 在 `off` / `reduced` 档位直接零开销透传 [child]，不创建 `Ticker`。
class VenireAutoSize extends StatelessWidget {
  const VenireAutoSize({
    super.key,
    required this.child,
    this.role = VenireMotionRole.surfaceBento,
    this.alignment = Alignment.topCenter,
    this.clipBehavior = Clip.hardEdge,
  });

  final Widget child;
  final VenireMotionRole role;
  final AlignmentGeometry alignment;
  final Clip clipBehavior;

  @override
  Widget build(BuildContext context) {
    final spec = VenireMotionRegistry.resolve(context, role);
    if (!spec.enableSpatialTransform || spec.isInstant) {
      return child;
    }
    return AnimatedSize(
      duration: spec.duration,
      curve: spec.curve,
      alignment: alignment,
      clipBehavior: clipBehavior,
      child: child,
    );
  }
}
