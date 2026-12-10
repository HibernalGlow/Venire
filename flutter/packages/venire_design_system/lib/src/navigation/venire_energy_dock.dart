import 'dart:math' as math;
import 'dart:ui' as ui show FragmentProgram, FragmentShader;
import 'dart:ui' show lerpDouble;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';

import '../energy/venire_energy_shader_bridge.dart';
import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_shapes.dart';
import 'venire_dock.dart';

part 'venire_energy_dock_item.dart';

/// EnergyUI 专属光学悬浮底栏（双 GLSL `.frag` 着色器驱动）：
/// - 外胶囊遵循 Radical Muted Grayscale（深色 `#0E1015` 极简黑曜石发丝框 / 浅色纯白胶囊），
///   由 `energy_dock_aura.frag` 仅在当前激活胶囊位置局域点亮锐利棱镜轮廓与指数羽化底晕，
///   彻底摒弃低质全宽彩虹滚动条与无限空转循环；
/// - 选中胶囊由 `energy_dock_pill.frag` 驱动：
///   - 深色模式对齐 Google AI Era `Create` 黑曜石光学玻璃胶囊 + 内部 Borealis 极光地平线
///     与底部锐利前沿光脊；
///   - 浅色模式呈丝绸级 Hue-Shifting 内部光场与 1+1=3 珍珠微光弧；
/// - 切换与液态拖拽时触发单次定向锐利前沿光波扫掠，落位后平滑收敛归零。
class VenireEnergyFloatingDock extends StatefulWidget {
  const VenireEnergyFloatingDock({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onSelected,
    required this.labelMode,
    required this.reduceMotion,
    this.hub,
    this.hubAnchor = VenireDockAnchor.bottomCenter,
  });

  final List<VenireDockDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onSelected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final Widget? hub;
  final VenireDockAnchor hubAnchor;

  @override
  State<VenireEnergyFloatingDock> createState() =>
      _VenireEnergyFloatingDockState();
}

class _VenireEnergyFloatingDockState extends State<VenireEnergyFloatingDock>
    with TickerProviderStateMixin {
  static const Duration _slideDuration = Duration(milliseconds: 360);
  static const double _dockInset = 6.0;

  late final AnimationController _slideController = AnimationController(
    vsync: this,
    duration: _slideDuration,
    value: 1.0,
  );

  int? _fromIndex;
  int? _toIndex;

  // ── Liquid drag-to-follow state ──────────────────────────────────────────
  /// Fractional slot position of the capsule while dragging / settling.
  late final AnimationController _posController = AnimationController.unbounded(
    vsync: this,
  );

  /// 0 → resting, 1 → capsule "lifted" under the finger.
  late final AnimationController _liftController = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 180),
    reverseDuration: const Duration(milliseconds: 280),
  );

  final GlobalKey _hostKey = GlobalKey();
  bool _dragging = false;
  bool _settling = false;
  int? _settleTarget;
  int _hoverIndex = -1;

  ui.FragmentProgram? _pillProgram;
  ui.FragmentProgram? _auraProgram;

  static final SpringDescription _snapSpring = SpringDescription(
    mass: 1,
    stiffness: 420,
    damping: 30, // slightly under-damped → soft liquid overshoot
  );

  _RenderEnergySlidingIndicator? get _host =>
      _hostKey.currentContext?.findRenderObject()
          as _RenderEnergySlidingIndicator?;

  int get _lastIndex => widget.destinations.length - 1;

  void _syncShaders() {
    final pill = VenireEnergyShaderBridge.I.dockPillProgram;
    final aura = VenireEnergyShaderBridge.I.dockAuraProgram;
    if (identical(pill, _pillProgram) && identical(aura, _auraProgram)) {
      return;
    }
    _pillProgram = pill;
    _auraProgram = aura;
    if (mounted) {
      setState(() {});
    }
  }

  Future<void> _warmUpShaders() async {
    await VenireEnergyShaderBridge.I.warmUp();
    if (mounted) {
      _syncShaders();
    }
  }

  void _onDragStart(DragStartDetails details) {
    final host = _host;
    if (host == null || widget.destinations.isEmpty) return;
    _posController.stop();
    _posController.value = host.fractionForDx(details.localPosition.dx);
    _hoverIndex = _posController.value.round().clamp(0, _lastIndex);
    setState(() {
      _dragging = true;
      _settling = false;
    });
    if (!widget.reduceMotion) _liftController.forward();
    HapticFeedback.selectionClick();
  }

  void _onDragUpdate(DragUpdateDetails details) {
    final host = _host;
    if (host == null || !_dragging) return;
    final p = host.fractionForDx(details.localPosition.dx);
    _posController.value = p;
    final hover = p.round().clamp(0, _lastIndex);
    if (hover != _hoverIndex) {
      HapticFeedback.selectionClick();
      setState(() => _hoverIndex = hover);
    }
  }

  void _onDragEnd(DragEndDetails details) =>
      _finishDrag(details.velocity.pixelsPerSecond.dx);

  void _onDragCancel() => _finishDrag(0);

  void _finishDrag(double velocityPx) {
    if (!_dragging) return;
    final slotWidth = _host?.averageSlotWidth ?? 64.0;
    final velocitySlots = velocityPx / slotWidth;
    // Project the fling a little so a flick carries to the next slot.
    final projected = _posController.value + velocitySlots * 0.08;
    final target = projected.round().clamp(0, _lastIndex);

    _dragging = false;
    _settling = true;
    _settleTarget = target;
    _fromIndex = target;
    _toIndex = target;
    _slideController.value = 1.0;
    _liftController.reverse();

    if (widget.reduceMotion) {
      _posController.value = target.toDouble();
      _settling = false;
    } else {
      _posController
          .animateWith(
            SpringSimulation(
              _snapSpring,
              _posController.value,
              target.toDouble(),
              velocitySlots,
            ),
          )
          .whenComplete(() {
            if (!mounted || _dragging) return;
            setState(() => _settling = false);
          });
    }
    if (target != widget.selectedIndex) widget.onSelected(target);
    setState(() {});
  }

  @override
  void initState() {
    super.initState();
    _fromIndex = widget.selectedIndex;
    _toIndex = widget.selectedIndex;
    _syncShaders();
    if (_pillProgram == null || _auraProgram == null) {
      _warmUpShaders();
    }
  }

  @override
  void didUpdateWidget(covariant VenireEnergyFloatingDock oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_pillProgram == null || _auraProgram == null) {
      _syncShaders();
    }
    // The drag gesture owns the capsule while active / settling to its target.
    if (_dragging || (_settling && widget.selectedIndex == _settleTarget)) {
      _fromIndex = widget.selectedIndex;
      _toIndex = widget.selectedIndex;
      _slideController.value = 1.0;
      return;
    }
    if (_settling) {
      // A tap (or external change) interrupted the snap → hand back to slide.
      _posController.stop();
      _settling = false;
    }
    if (oldWidget.selectedIndex != widget.selectedIndex) {
      if (widget.reduceMotion) {
        _fromIndex = widget.selectedIndex;
        _toIndex = widget.selectedIndex;
        _slideController.value = 1.0;
      } else {
        _fromIndex = oldWidget.selectedIndex ?? widget.selectedIndex;
        _toIndex = widget.selectedIndex;
        _slideController.forward(from: 0.0);
      }
    } else if (widget.reduceMotion && _slideController.value != 1.0) {
      _fromIndex = widget.selectedIndex;
      _toIndex = widget.selectedIndex;
      _slideController.value = 1.0;
    }
  }

  @override
  void dispose() {
    _slideController.dispose();
    _posController.dispose();
    _liftController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final energy = context.venireEnergy;
    final isDark = energy.brightness == Brightness.dark;
    // Radical Muted Grayscale outer dock body: clean matte obsidian in Dark
    // Mode, crisp pure white in Light Mode (Google AI Mode pill language).
    final dockBg = isDark ? const Color(0xFF121318) : Colors.white;
    final dockBorder = isDark
        ? const Color(0xFF22252C)
        : const Color(0xFFE2E6EE);

    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Center(
          heightFactor: 1,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              RepaintBoundary(
                child: Padding(
                  padding: const EdgeInsets.all(_dockInset),
                  child: _EnergyDockDragArea(
                    onStart: _onDragStart,
                    onUpdate: _onDragUpdate,
                    onEnd: _onDragEnd,
                    onCancel: _onDragCancel,
                    child: _EnergySlidingIndicatorHost(
                      key: _hostKey,
                      dragPosition: _posController,
                      dragActive: _dragging || _settling,
                      lift: _liftController,
                      fromIndex: _fromIndex,
                      toIndex: _toIndex,
                      animation: _slideController,
                      isDark: isDark,
                      dockInset: _dockInset,
                      dockBg: dockBg,
                      dockBorder: dockBorder,
                      pillProgram: _pillProgram,
                      auraProgram: _auraProgram,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          for (final (index, destination)
                              in widget.destinations.indexed)
                            _EnergyDockItem(
                              index: index,
                              destination: destination,
                              selected: widget.selectedIndex == index,
                              labelMode: widget.labelMode,
                              reduceMotion: widget.reduceMotion,
                              brightness: energy.brightness,
                              unselectedNeutral: energy.onSurfaceVariant,
                              labelStyle: textTheme.labelLarge,
                              onTap: () => widget.onSelected(index),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              if (widget.hub != null &&
                  widget.hubAnchor == VenireDockAnchor.floatingBeside) ...[
                const SizedBox(width: 10),
                widget.hub!,
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Horizontal drag surface for the liquid drag-to-follow capsule. Taps still
/// reach the item InkWells; the drag only wins once horizontal slop is passed.
class _EnergyDockDragArea extends StatelessWidget {
  const _EnergyDockDragArea({
    required this.onStart,
    required this.onUpdate,
    required this.onEnd,
    required this.onCancel,
    required this.child,
  });

  final GestureDragStartCallback onStart;
  final GestureDragUpdateCallback onUpdate;
  final GestureDragEndCallback onEnd;
  final VoidCallback onCancel;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      dragStartBehavior: DragStartBehavior.down,
      onHorizontalDragStart: onStart,
      onHorizontalDragUpdate: onUpdate,
      onHorizontalDragEnd: onEnd,
      onHorizontalDragCancel: onCancel,
      child: child,
    );
  }
}

class _EnergySlidingIndicatorHost extends SingleChildRenderObjectWidget {
  const _EnergySlidingIndicatorHost({
    super.key,
    required this.fromIndex,
    required this.toIndex,
    required this.animation,
    required this.isDark,
    required this.dockInset,
    required this.dockBg,
    required this.dockBorder,
    required this.dragPosition,
    required this.dragActive,
    required this.lift,
    required this.pillProgram,
    required this.auraProgram,
    required super.child,
  });

  final int? fromIndex;
  final int? toIndex;
  final Animation<double> animation;
  final bool isDark;
  final double dockInset;
  final Color dockBg;
  final Color dockBorder;
  final Animation<double> dragPosition;
  final bool dragActive;
  final Animation<double> lift;
  final ui.FragmentProgram? pillProgram;
  final ui.FragmentProgram? auraProgram;

  @override
  _RenderEnergySlidingIndicator createRenderObject(BuildContext context) {
    return _RenderEnergySlidingIndicator(
      fromIndex: fromIndex,
      toIndex: toIndex,
      animation: animation,
      isDark: isDark,
      dockInset: dockInset,
      dockBg: dockBg,
      dockBorder: dockBorder,
      dragPosition: dragPosition,
      dragActive: dragActive,
      lift: lift,
      pillProgram: pillProgram,
      auraProgram: auraProgram,
    );
  }

  @override
  void updateRenderObject(
    BuildContext context,
    _RenderEnergySlidingIndicator renderObject,
  ) {
    renderObject
      ..fromIndex = fromIndex
      ..toIndex = toIndex
      ..animation = animation
      ..isDark = isDark
      ..dockInset = dockInset
      ..dockBg = dockBg
      ..dockBorder = dockBorder
      ..dragPosition = dragPosition
      ..dragActive = dragActive
      ..lift = lift
      ..pillProgram = pillProgram
      ..auraProgram = auraProgram;
  }
}

/// Resolved frame state for the active capsule, used to paint the outer aura
/// and inner optical pill atomically in one `paint()` pass with zero lag.
class _ResolvedPillFrame {
  const _ResolvedPillFrame({
    required this.localRect,
    required this.topColor,
    required this.midColor,
    required this.coreColor,
    required this.glowColor,
    required this.pulse,
    required this.dir,
  });

  final Rect localRect;
  final Color topColor;
  final Color midColor;
  final Color coreColor;
  final Color glowColor;
  final double pulse;
  final double dir;
}

class _RenderEnergySlidingIndicator extends RenderProxyBox {
  _RenderEnergySlidingIndicator({
    required int? fromIndex,
    required int? toIndex,
    required Animation<double> animation,
    required bool isDark,
    required double dockInset,
    required Color dockBg,
    required Color dockBorder,
    required Animation<double> dragPosition,
    required bool dragActive,
    required Animation<double> lift,
    required ui.FragmentProgram? pillProgram,
    required ui.FragmentProgram? auraProgram,
  }) : _fromIndex = fromIndex,
       _toIndex = toIndex,
       _animation = animation,
       _isDark = isDark,
       _dockInset = dockInset,
       _dockBg = dockBg,
       _dockBorder = dockBorder,
       _dragPosition = dragPosition,
       _dragActive = dragActive,
       _lift = lift,
       _pillProgram = pillProgram,
       _auraProgram = auraProgram {
    _pillShader = pillProgram?.fragmentShader();
    _auraShader = auraProgram?.fragmentShader();
  }

  static const double _auraPadX = 24.0;
  static const double _auraPadY = 20.0;

  int? _fromIndex;
  int? _toIndex;
  Animation<double> _animation;
  bool _isDark;
  double _dockInset;
  Color _dockBg;
  Color _dockBorder;
  Animation<double> _dragPosition;
  bool _dragActive;
  Animation<double> _lift;
  ui.FragmentProgram? _pillProgram;
  ui.FragmentShader? _pillShader;
  ui.FragmentProgram? _auraProgram;
  ui.FragmentShader? _auraShader;
  double _lastDragPos = 0.0;

  set fromIndex(int? value) {
    if (_fromIndex == value) return;
    _fromIndex = value;
    markNeedsPaint();
  }

  set toIndex(int? value) {
    if (_toIndex == value) return;
    _toIndex = value;
    markNeedsPaint();
  }

  set animation(Animation<double> value) {
    if (identical(_animation, value)) return;
    if (attached) _animation.removeListener(markNeedsPaint);
    _animation = value;
    if (attached) _animation.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  set isDark(bool value) {
    if (_isDark == value) return;
    _isDark = value;
    markNeedsPaint();
  }

  set dockInset(double value) {
    if (_dockInset == value) return;
    _dockInset = value;
    markNeedsPaint();
  }

  set dockBg(Color value) {
    if (_dockBg == value) return;
    _dockBg = value;
    markNeedsPaint();
  }

  set dockBorder(Color value) {
    if (_dockBorder == value) return;
    _dockBorder = value;
    markNeedsPaint();
  }

  set dragPosition(Animation<double> value) {
    if (identical(_dragPosition, value)) return;
    if (attached) _dragPosition.removeListener(markNeedsPaint);
    _dragPosition = value;
    if (attached) _dragPosition.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  set dragActive(bool value) {
    if (_dragActive == value) return;
    _dragActive = value;
    markNeedsPaint();
  }

  set lift(Animation<double> value) {
    if (identical(_lift, value)) return;
    if (attached) _lift.removeListener(markNeedsPaint);
    _lift = value;
    if (attached) _lift.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  set pillProgram(ui.FragmentProgram? value) {
    if (identical(_pillProgram, value)) return;
    _pillShader?.dispose();
    _pillProgram = value;
    _pillShader = value?.fragmentShader();
    markNeedsPaint();
  }

  set auraProgram(ui.FragmentProgram? value) {
    if (identical(_auraProgram, value)) return;
    _auraShader?.dispose();
    _auraProgram = value;
    _auraShader = value?.fragmentShader();
    markNeedsPaint();
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _animation.addListener(markNeedsPaint);
    _dragPosition.addListener(markNeedsPaint);
    _lift.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    _animation.removeListener(markNeedsPaint);
    _dragPosition.removeListener(markNeedsPaint);
    _lift.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void dispose() {
    _pillShader?.dispose();
    _pillShader = null;
    _auraShader?.dispose();
    _auraShader = null;
    super.dispose();
  }

  List<Rect> _slotRects() {
    final flex = child;
    if (flex is! RenderFlex) return const [];
    final rects = <Rect>[];
    var current = flex.firstChild;
    while (current != null) {
      final parentData = current.parentData! as FlexParentData;
      rects.add(parentData.offset & current.size);
      current = parentData.nextSibling;
    }
    return rects;
  }

  double get averageSlotWidth {
    final rects = _slotRects();
    if (rects.isEmpty) return 64.0;
    return rects.fold<double>(0, (s, r) => s + r.width) / rects.length;
  }

  /// Maps a local x into a fractional slot index (centre-to-centre), with a
  /// soft rubber-band of up to ±0.35 slot past either end.
  double fractionForDx(double dx) {
    final rects = _slotRects();
    if (rects.isEmpty) return 0;
    final first = rects.first.center.dx;
    final last = rects.last.center.dx;
    final lastIndex = rects.length - 1;
    if (dx <= first) {
      final over = (first - dx) / rects.first.width;
      return -0.35 * (1 - 1 / (1 + over * 1.6));
    }
    if (dx >= last) {
      final over = (dx - last) / rects.last.width;
      return lastIndex + 0.35 * (1 - 1 / (1 + over * 1.6));
    }
    for (var i = 0; i < lastIndex; i++) {
      final a = rects[i].center.dx;
      final b = rects[i + 1].center.dx;
      if (dx <= b) return i + (b == a ? 0 : (dx - a) / (b - a));
    }
    return lastIndex.toDouble();
  }

  (Rect? fromRect, Rect? toRect, int count) _resolveSlotRects(
    int? from,
    int to,
  ) {
    final flex = child;
    if (flex is! RenderFlex) return (null, null, 0);
    Rect? fromRect;
    Rect? toRect;
    var index = 0;
    var current = flex.firstChild;
    while (current != null) {
      final parentData = current.parentData! as FlexParentData;
      if (index == from) {
        fromRect = parentData.offset & current.size;
      }
      if (index == to) {
        toRect = parentData.offset & current.size;
      }
      current = parentData.nextSibling;
      index++;
    }
    return (fromRect, toRect, index);
  }

  _ResolvedPillFrame? _resolveActivePillFrame() {
    if (_dragActive) {
      final rects = _slotRects();
      if (rects.isEmpty) return null;
      final lastIndex = rects.length - 1;
      final p = _dragPosition.value;
      final dir = (p - _lastDragPos).abs() > 0.001
          ? (p > _lastDragPos ? 1.0 : -1.0)
          : 0.0;
      _lastDragPos = p;

      int a;
      int b;
      double f;
      Rect base;
      if (p <= 0) {
        a = b = 0;
        f = 0;
        base = rects.first.shift(Offset(p * rects.first.width * 0.5, 0));
      } else if (p >= lastIndex) {
        a = b = lastIndex;
        f = 0;
        base = rects[lastIndex].shift(
          Offset((p - lastIndex) * rects[lastIndex].width * 0.5, 0),
        );
      } else {
        a = p.floor();
        b = a + 1;
        f = p - a;
        base = Rect.lerp(rects[a], rects[b], f)!;
      }
      final liftT = Curves.easeOutCubic.transform(_lift.value.clamp(0.0, 1.0));
      final between = math.sin(f * math.pi);
      final grow = liftT * 2.5;
      final stretch = between * 6.5;
      final localRect = Rect.fromLTRB(
        base.left - grow - stretch,
        base.top - grow + between * 1.2,
        base.right + grow + stretch,
        base.bottom + grow - between * 1.2,
      );
      return _buildPillFrame(
        localRect: localRect,
        fromFamily: VenireEnergyAccentFamily.forIndex(a),
        toFamily: VenireEnergyAccentFamily.forIndex(b),
        colorT: Curves.easeInOutCubic.transform(f),
        pulse: math.max(liftT, between * 0.65),
        dir: dir,
      );
    }

    final to = _toIndex;
    if (to == null || to < 0) return null;
    final (rawFromRect, toRect, count) = _resolveSlotRects(_fromIndex, to);
    if (toRect == null) return null;
    final from = (_fromIndex != null && _fromIndex! >= 0 && _fromIndex! < count)
        ? _fromIndex!
        : to;
    final fromRect = rawFromRect ?? toRect;
    final t = _animation.value.clamp(0.0, 1.0);

    // Elastic leading/trailing stretch: leading edge rushes ahead while
    // trailing edge glides smoothly — always staying a true full-radius
    // stadium pill (never a rounded rectangle!).
    final leadT = Curves.easeOutCubic.transform((t / 0.62).clamp(0.0, 1.0));
    final trailT = Curves.easeInOutCubic.transform(
      ((t - 0.18) / 0.82).clamp(0.0, 1.0),
    );
    final movingRight = toRect.left >= fromRect.left;
    final left = movingRight
        ? lerpDouble(fromRect.left, toRect.left, trailT)!
        : lerpDouble(fromRect.left, toRect.left, leadT)!;
    final right = movingRight
        ? lerpDouble(fromRect.right, toRect.right, leadT)!
        : lerpDouble(fromRect.right, toRect.right, trailT)!;
    final top = lerpDouble(fromRect.top, toRect.top, t)!;
    final height = lerpDouble(fromRect.height, toRect.height, t)!;

    return _buildPillFrame(
      localRect: Rect.fromLTRB(left, top, right, top + height),
      fromFamily: VenireEnergyAccentFamily.forIndex(from),
      toFamily: VenireEnergyAccentFamily.forIndex(to),
      colorT: Curves.easeInOutCubic.transform(t),
      pulse: from == to ? 0.0 : math.sin(t * math.pi),
      dir: from == to ? 0.0 : (movingRight ? 1.0 : -1.0),
    );
  }

  _ResolvedPillFrame _buildPillFrame({
    required Rect localRect,
    required VenireEnergyAccentFamily fromFamily,
    required VenireEnergyAccentFamily toFamily,
    required double colorT,
    required double pulse,
    required double dir,
  }) {
    // Both Dark and Light modes use bright, high-energy Hue-Shifting stops
    // (pillStartColor/midColor -> pillEndColor -> ignitionCore), keeping
    // white foreground glyphs crisp (especially on Yellow/Cyan).
    final topColor = Color.lerp(
      _isDark ? fromFamily.midColor : fromFamily.pillStartColor,
      _isDark ? toFamily.midColor : toFamily.pillStartColor,
      colorT,
    )!;
    final midColor = Color.lerp(
      fromFamily.pillEndColor,
      toFamily.pillEndColor,
      colorT,
    )!;
    final coreColor = Color.lerp(
      fromFamily.ignitionCore,
      toFamily.ignitionCore,
      colorT,
    )!;
    final glowColor = Color.lerp(
      fromFamily.ambientGlow,
      toFamily.ambientGlow,
      colorT,
    )!;
    return _ResolvedPillFrame(
      localRect: localRect,
      topColor: topColor,
      midColor: midColor,
      coreColor: coreColor,
      glowColor: glowColor,
      pulse: pulse.clamp(0.0, 1.0),
      dir: dir.clamp(-1.0, 1.0),
    );
  }

  void _paintOuterAura(
    Canvas canvas,
    Rect outerRect,
    _ResolvedPillFrame pill,
    Offset offset,
  ) {
    final auraRect = Rect.fromLTRB(
      outerRect.left - _auraPadX,
      outerRect.top - _auraPadY,
      outerRect.right + _auraPadX,
      outerRect.bottom + _auraPadY,
    );
    final pillCenterX = offset.dx + pill.localRect.center.dx;
    final focusX = ((pillCenterX - outerRect.left) / math.max(outerRect.width, 1.0))
        .clamp(0.0, 1.0);
    final focusW = (pill.localRect.width / math.max(outerRect.width, 1.0))
        .clamp(0.12, 0.85);

    final shader = _auraShader;
    if (shader != null) {
      shader
        ..setFloat(0, auraRect.width)
        ..setFloat(1, auraRect.height)
        ..setFloat(2, _auraPadX)
        ..setFloat(3, _auraPadY)
        ..setFloat(4, focusX)
        ..setFloat(5, focusW)
        ..setFloat(6, _isDark ? 1.0 : 0.0)
        ..setFloat(7, pill.pulse)
        ..setFloat(8, pill.glowColor.r)
        ..setFloat(9, pill.glowColor.g)
        ..setFloat(10, pill.glowColor.b)
        ..setFloat(11, pill.coreColor.r)
        ..setFloat(12, pill.coreColor.g)
        ..setFloat(13, pill.coreColor.b);

      canvas.save();
      canvas.translate(auraRect.left, auraRect.top);
      canvas.drawRect(Offset.zero & auraRect.size, Paint()..shader = shader);
      canvas.restore();
      return;
    }

    // Graceful Canvas 2D Fallback (localized feather beneath focusX).
    final cx = outerRect.left + outerRect.width * focusX;
    final cy = outerRect.top + outerRect.height * (_isDark ? 0.56 : 0.68);
    final glowW = math.max(outerRect.height * 1.4, outerRect.width * focusW * 1.5);
    final glowRect = Rect.fromCenter(
      center: Offset(cx, cy),
      width: glowW,
      height: outerRect.height * 1.08,
    );
    final alpha = (_isDark ? 0.28 : 0.22) + pill.pulse * 0.12;
    canvas.drawRRect(
      RRect.fromRectAndRadius(glowRect, Radius.circular(glowRect.height / 2)),
      Paint()
        ..color = pill.glowColor.withValues(alpha: alpha.clamp(0.0, 1.0))
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, _isDark ? 16.0 : 18.0),
    );
  }

  void _paintOuterDockChrome(Canvas canvas, Rect outerRect, RRect outerRRect) {
    // 1. Subtle neutral ambient elevation shadow
    canvas.drawRRect(
      outerRRect.shift(Offset(0, _isDark ? 6.0 : 4.0)),
      Paint()
        ..color = _isDark ? const Color(0x66000000) : const Color(0x140B1220)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, _isDark ? 12.0 : 10.0),
    );
    // 2. Pure neutral grayscale dock body
    canvas.drawRRect(outerRRect, Paint()..color = _dockBg);
    // 3. Crisp 1px neutral hairline border
    canvas.drawRRect(
      outerRRect.deflate(0.5),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0
        ..color = _dockBorder,
    );
  }

  void _paintActivePill(Canvas canvas, Rect pillRect, _ResolvedPillFrame pill) {
    if (pillRect.width <= 0 || pillRect.height <= 0) return;

    final pillRRect = RRect.fromRectAndRadius(
      pillRect,
      Radius.circular(pillRect.height / 2),
    );

    // 1. Subtle grounded wake right under the capsule inside the dock tray
    canvas.drawRRect(
      pillRRect.shift(const Offset(0, 1.5)),
      Paint()
        ..color = pill.glowColor.withValues(
          alpha: ((_isDark ? 0.26 : 0.20) + pill.pulse * 0.14).clamp(0.0, 1.0),
        )
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 9.0),
    );

    // 2. GLSL `.frag` Optical Energy Capsule (Obsidian Borealis / Light Silk)
    final shader = _pillShader;
    if (shader != null) {
      shader
        ..setFloat(0, pillRect.width)
        ..setFloat(1, pillRect.height)
        ..setFloat(2, _isDark ? 1.0 : 0.0)
        ..setFloat(3, pill.pulse)
        ..setFloat(4, pill.dir)
        ..setFloat(5, pill.topColor.r)
        ..setFloat(6, pill.topColor.g)
        ..setFloat(7, pill.topColor.b)
        ..setFloat(8, pill.midColor.r)
        ..setFloat(9, pill.midColor.g)
        ..setFloat(10, pill.midColor.b)
        ..setFloat(11, pill.coreColor.r)
        ..setFloat(12, pill.coreColor.g)
        ..setFloat(13, pill.coreColor.b)
        // u_free_shape: 0 = shader stadium SDF owns the outline (no host clip path yet).
        ..setFloat(14, 0.0);

      canvas.save();
      canvas.translate(pillRect.left, pillRect.top);
      canvas.drawRect(Offset.zero & pillRect.size, Paint()..shader = shader);
      canvas.restore();
      return;
    }

    // 3. Graceful Canvas 2D Fallback (mirrors Obsidian Borealis / Silk optics)
    _paintFallbackCapsule(canvas, pillRect, pillRRect, pill);
  }

  void _paintFallbackCapsule(
    Canvas canvas,
    Rect pillRect,
    RRect pillRRect,
    _ResolvedPillFrame pill,
  ) {
    canvas.drawRRect(
      pillRRect,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(0.18, 0.65),
          radius: 1.35,
          stops: const [0.0, 0.52, 1.0],
          colors: [
            Color.lerp(pill.midColor, pill.coreColor, 0.48 + pill.pulse * 0.20)!,
            pill.midColor,
            pill.topColor,
          ],
        ).createShader(pillRect),
    );
    canvas.drawRRect(
      pillRRect.deflate(0.6),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.8
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.white.withValues(alpha: _isDark ? 0.24 : 0.34),
            pill.coreColor.withValues(alpha: 0.42),
          ],
        ).createShader(pillRect),
    );
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final canvas = context.canvas;
    final innerRect = offset & size;
    final outerRect = innerRect.inflate(_dockInset);
    final outerRRect = RRect.fromRectAndRadius(
      outerRect,
      Radius.circular(outerRect.height / 2),
    );
    final pill = _resolveActivePillFrame();

    // Layer 1: Localized GLSL outer contour & exponential under-glow aura.
    if (pill != null) {
      _paintOuterAura(canvas, outerRect, pill, offset);
    }

    // Layer 2: Neutral grayscale outer dock container.
    _paintOuterDockChrome(canvas, outerRect, outerRRect);

    // Layer 3: GLSL active optical capsule clipped cleanly to the dock tray.
    if (pill != null) {
      canvas.save();
      canvas.clipRRect(outerRRect);
      _paintActivePill(canvas, pill.localRect.shift(offset), pill);
      canvas.restore();
    }

    // Layer 4: Foreground icons, labels & badges.
    super.paint(context, offset);
  }
}
