import 'dart:math' as math;
import 'dart:ui' as ui show FragmentProgram, FragmentShader;
import 'dart:ui' show lerpDouble;

import 'package:flutter/foundation.dart' show listEquals;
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
import 'venire_navigation_layers.dart';

part 'venire_energy_dock_item.dart';
part 'venire_energy_dock_indicator.dart';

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
    final families = [
      for (final (index, destination) in widget.destinations.indexed)
        destination.energyFamily ?? VenireEnergyAccentFamily.forIndex(index),
    ];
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
                      families: families,
                      layers: [for (final item in widget.destinations) item.layers],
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
                              drag: _dragging || _settling
                                  ? (position: _posController, index: index)
                                  : null,
                              family: families[index],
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
