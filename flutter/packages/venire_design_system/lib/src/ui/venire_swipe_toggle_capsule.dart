import 'dart:math' as math;

import 'package:flutter/gestures.dart' show PointerDeviceKind, kPrimaryMouseButton;
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import '../desktop/venire_desktop_feel.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../motion/venire_action_glow_layer.dart';
import '../motion/venire_action_glow_models.dart';
import '../venire_motion_tier.dart';

const double _kHorizontalCommitDp = 22.0;
const double _kVerticalCommitDp = 20.0;
const double _kHorizontalVelocityThreshold = 240.0;
const double _kVerticalVelocityThreshold = 220.0;
const double _kVelocityMinDragDp = 6.0;
const double _kFillLowCommit = 0.38;
const double _kFillHighCommit = 0.62;
const double _kEdgeIndicatorStroke = 2.5;
const double _kEdgeIndicatorInset = 7.0;

/// Yoin-refined Material 3 Expressive single-capsule composite toggle:
/// - primary tap calls [onTap] (e.g. open detail popover);
/// - secondary tap (desktop right-click) calls [onToggle];
/// - directional swipe along [swipeAxis] drags a liquid capsule fill track and
///   commits [onToggle] past the threshold or fling velocity;
/// - long press forwards [onLongPressStart] / [onLongPressEnd];
/// - uses critically-damped zero-overshoot springs, superellipse morphing,
///   desktop instant state layers (zero ripple), and [VenireActionGlowScope].
class VenireSwipeToggleCapsule extends StatelessWidget {
  const VenireSwipeToggleCapsule({
    super.key,
    required this.active,
    required this.onTap,
    required this.onToggle,
    required this.child,
    this.swipeAxis = Axis.horizontal,
    this.height = 44.0,
    this.minWidth = 44.0,
    this.padding = const EdgeInsets.symmetric(horizontal: 14.0),
    this.trackColor,
    this.fillColor,
    this.inactiveForegroundColor,
    this.activeForegroundColor,
    this.outlineColor,
    this.tooltip,
    this.semanticLabel,
    this.enabled = true,
    this.hapticsEnabled = true,
    this.emitActionGlow = true,
    this.onLongPressStart,
    this.onLongPressEnd,
  });

  final bool active;
  final VoidCallback? onTap;
  final ValueChanged<bool>? onToggle;
  final Widget child;
  final Axis swipeAxis;
  final double height;
  final double minWidth;
  final EdgeInsetsGeometry padding;
  final Color? trackColor;
  final Color? fillColor;
  final Color? inactiveForegroundColor;
  final Color? activeForegroundColor;
  final Color? outlineColor;
  final String? tooltip;
  final String? semanticLabel;
  final bool enabled;
  final bool hapticsEnabled;
  final bool emitActionGlow;
  final VoidCallback? onLongPressStart;
  final VoidCallback? onLongPressEnd;

  @override
  Widget build(BuildContext context) {
    final tier = VenireMotionScope.of(context);
    final Widget body = tier.isOff
        ? _StaticVenireSwipeToggleCapsule(config: this)
        : _AnimatedVenireSwipeToggleCapsule(config: this, tier: tier);
    final tip = tooltip;
    if (tip != null && tip.isNotEmpty) {
      return Tooltip(message: tip, child: body);
    }
    return body;
  }
}

double _resolveTravel(Size size, Axis axis) => axis == Axis.horizontal
    ? math.max(size.width * 0.72, 48.0)
    : math.max(size.height * 1.1, 44.0);

bool? _resolveSwipeCommit({
  required bool currentActive,
  required double dragAccum,
  required double fill,
  required double signedVelocity,
  required Axis axis,
}) {
  final dist = axis == Axis.horizontal ? _kHorizontalCommitDp : _kVerticalCommitDp;
  final vel = axis == Axis.horizontal
      ? _kHorizontalVelocityThreshold
      : _kVerticalVelocityThreshold;
  if (!currentActive &&
      (dragAccum >= dist ||
          fill >= _kFillLowCommit ||
          (signedVelocity >= vel && dragAccum > _kVelocityMinDragDp))) {
    return true;
  }
  if (currentActive &&
      (dragAccum <= -dist ||
          fill <= _kFillHighCommit ||
          (signedVelocity <= -vel && dragAccum < -_kVelocityMinDragDp))) {
    return false;
  }
  return null;
}

typedef _CapsulePalette = ({
  Color track,
  Color fill,
  Color inactiveFg,
  Color activeFg,
  Color outline,
  Color focus,
});

_CapsulePalette _resolvePalette(
  BuildContext context,
  VenireSwipeToggleCapsule c,
) {
  final scheme = Theme.of(context).colorScheme;
  if (!c.enabled) {
    final fg = scheme.onSurface.withValues(alpha: 0.38);
    return (
      track: scheme.onSurface.withValues(alpha: 0.08),
      fill: scheme.onSurface.withValues(alpha: 0.12),
      inactiveFg: fg,
      activeFg: fg,
      outline: Colors.transparent,
      focus: scheme.primary,
    );
  }
  return (
    track: c.trackColor ?? scheme.surfaceContainerHigh,
    fill: c.fillColor ?? scheme.secondaryContainer,
    inactiveFg: c.inactiveForegroundColor ?? scheme.onSurfaceVariant,
    activeFg: c.activeForegroundColor ?? scheme.onSecondaryContainer,
    outline: c.outlineColor ?? scheme.outlineVariant,
    focus: scheme.primary,
  );
}

Widget _buildCapsuleContent(
  VenireSwipeToggleCapsule c,
  Color foreground,
  Widget child,
) {
  return ConstrainedBox(
    constraints: BoxConstraints(
      minWidth: c.minWidth,
      minHeight: c.height,
      maxHeight: c.height,
    ),
    child: Padding(
      padding: c.padding,
      child: Center(
        widthFactor: 1.0,
        child: IconTheme.merge(
          data: IconThemeData(color: foreground),
          child: DefaultTextStyle.merge(
            style: TextStyle(color: foreground),
            child: child,
          ),
        ),
      ),
    ),
  );
}

class _CapsuleInteractionShell extends StatelessWidget {
  const _CapsuleInteractionShell({
    required this.config,
    required this.probe,
    required this.onHoverChanged,
    required this.onFocusChanged,
    required this.onPressChanged,
    required this.onSecondaryToggle,
    required this.onDragStart,
    required this.onDragUpdate,
    required this.onDragEnd,
    required this.onDragCancel,
    required this.child,
  });

  final VenireSwipeToggleCapsule config;
  final VenireGlowRectProbe probe;
  final ValueChanged<bool> onHoverChanged;
  final ValueChanged<bool> onFocusChanged;
  final ValueChanged<bool> onPressChanged;
  final VoidCallback onSecondaryToggle;
  final VoidCallback onDragStart;
  final ValueChanged<double> onDragUpdate;
  final ValueChanged<double> onDragEnd;
  final VoidCallback onDragCancel;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = config;
    final canTap = c.enabled && c.onTap != null;
    final canToggle = c.enabled && c.onToggle != null;
    final interactive =
        c.enabled &&
        (c.onTap != null || c.onToggle != null || c.onLongPressStart != null);
    final horizontal = c.swipeAxis == Axis.horizontal;
    final rtl = Directionality.maybeOf(context) == TextDirection.rtl;
    final cursor = interactive ? SystemMouseCursors.click : MouseCursor.defer;

    return VenireReportGlowBounds(
      probe: probe,
      child: Semantics(
        button: true,
        toggled: c.active,
        enabled: c.enabled,
        label: c.semanticLabel,
        child: FocusableActionDetector(
          enabled: interactive,
          mouseCursor: cursor,
          onShowFocusHighlight: onFocusChanged,
          shortcuts: canTap
              ? const <ShortcutActivator, Intent>{
                  SingleActivator(LogicalKeyboardKey.enter): ActivateIntent(),
                  SingleActivator(LogicalKeyboardKey.space): ActivateIntent(),
                }
              : null,
          actions: canTap
              ? <Type, Action<Intent>>{
                  ActivateIntent: CallbackAction<ActivateIntent>(
                    onInvoke: (_) {
                      c.onTap?.call();
                      return null;
                    },
                  ),
                }
              : null,
          child: MouseRegion(
            cursor: cursor,
            onEnter: interactive
                ? (e) {
                    if (e.kind != PointerDeviceKind.touch) {
                      onHoverChanged(true);
                    }
                  }
                : null,
            onExit: interactive ? (_) => onHoverChanged(false) : null,
            child: Listener(
              behavior: HitTestBehavior.translucent,
              onPointerDown: interactive
                  ? (e) {
                      if (e.kind != PointerDeviceKind.mouse ||
                          (e.buttons & kPrimaryMouseButton) != 0) {
                        onPressChanged(true);
                      }
                    }
                  : null,
              onPointerUp: interactive ? (_) => onPressChanged(false) : null,
              onPointerCancel: interactive
                  ? (_) => onPressChanged(false)
                  : null,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: canTap ? c.onTap : null,
                onSecondaryTap: canToggle ? onSecondaryToggle : null,
                onLongPressStart: c.enabled && c.onLongPressStart != null
                    ? (_) => c.onLongPressStart!()
                    : null,
                onLongPressEnd: c.enabled && c.onLongPressEnd != null
                    ? (_) {
                        onPressChanged(false);
                        c.onLongPressEnd!();
                      }
                    : null,
                onLongPressCancel: c.enabled && c.onLongPressEnd != null
                    ? () {
                        onPressChanged(false);
                        c.onLongPressEnd!();
                      }
                    : null,
                onHorizontalDragStart: horizontal && canToggle
                    ? (_) => onDragStart()
                    : null,
                onHorizontalDragUpdate: horizontal && canToggle
                    ? (d) => onDragUpdate(rtl ? -d.delta.dx : d.delta.dx)
                    : null,
                onHorizontalDragEnd: horizontal && canToggle
                    ? (d) {
                        final v = d.primaryVelocity ?? 0.0;
                        onDragEnd(rtl ? -v : v);
                      }
                    : null,
                onHorizontalDragCancel: horizontal && canToggle
                    ? onDragCancel
                    : null,
                onVerticalDragStart: !horizontal && canToggle
                    ? (_) => onDragStart()
                    : null,
                onVerticalDragUpdate: !horizontal && canToggle
                    ? (d) => onDragUpdate(-d.delta.dy)
                    : null,
                onVerticalDragEnd: !horizontal && canToggle
                    ? (d) => onDragEnd(-(d.primaryVelocity ?? 0.0))
                    : null,
                onVerticalDragCancel: !horizontal && canToggle
                    ? onDragCancel
                    : null,
                child: child,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _StaticVenireSwipeToggleCapsule extends StatefulWidget {
  const _StaticVenireSwipeToggleCapsule({required this.config});

  final VenireSwipeToggleCapsule config;

  @override
  State<_StaticVenireSwipeToggleCapsule> createState() =>
      _StaticVenireSwipeToggleCapsuleState();
}

class _StaticVenireSwipeToggleCapsuleState
    extends State<_StaticVenireSwipeToggleCapsule> {
  final VenireGlowRectProbe _probe = VenireGlowRectProbe();
  bool _hovered = false;
  bool _pressed = false;
  bool _focused = false;
  bool _dragging = false;
  bool _dragCrossedMid = false;
  double _dragAccum = 0.0;
  double _dragStartFill = 0.0;
  double? _dragFill;

  VenireSwipeToggleCapsule get _c => widget.config;

  Size _boxSize() {
    final box = context.findRenderObject() as RenderBox?;
    return box != null && box.hasSize ? box.size : Size(_c.minWidth, _c.height);
  }

  void _onDragStart() {
    setState(() {
      _dragging = true;
      _pressed = true;
      _dragAccum = 0.0;
      _dragCrossedMid = false;
      _dragStartFill = _c.active ? 1.0 : 0.0;
      _dragFill = _dragStartFill;
    });
  }

  void _onDragUpdate(double signedDelta) {
    if (!_dragging) return;
    final travel = _resolveTravel(_boxSize(), _c.swipeAxis);
    final prev = _dragFill ?? (_c.active ? 1.0 : 0.0);
    _dragAccum += signedDelta;
    final next = (_dragStartFill + _dragAccum / travel).clamp(0.0, 1.0);
    if (!_dragCrossedMid &&
        ((prev < 0.5 && next >= 0.5) || (prev > 0.5 && next <= 0.5))) {
      _dragCrossedMid = true;
      if (_c.hapticsEnabled) HapticFeedback.selectionClick();
    }
    setState(() => _dragFill = next);
  }

  void _onDragEnd(double signedVelocity) {
    if (!_dragging) return;
    final fill = _dragFill ?? (_c.active ? 1.0 : 0.0);
    final commit = _resolveSwipeCommit(
      currentActive: _c.active,
      dragAccum: _dragAccum,
      fill: fill,
      signedVelocity: signedVelocity,
      axis: _c.swipeAxis,
    );
    final crossed = _dragCrossedMid;
    setState(() {
      _dragging = false;
      _pressed = false;
      _dragAccum = 0.0;
      _dragFill = null;
    });
    if (commit != null) {
      if (_c.hapticsEnabled && !crossed) HapticFeedback.selectionClick();
      _c.onToggle?.call(commit);
    }
  }

  void _onDragCancel() {
    if (!_dragging) return;
    setState(() {
      _dragging = false;
      _pressed = false;
      _dragAccum = 0.0;
      _dragFill = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final palette = _resolvePalette(context, _c);
    final tokens = VenireDesktopFeelScope.tokensOf(context);
    final textDir = Directionality.maybeOf(context);
    final rtl = textDir == TextDirection.rtl;
    final fill = (_dragFill ?? (_c.active ? 1.0 : 0.0)).clamp(0.0, 1.0);
    final restRadius = _c.height / 2;
    final radius = ((_pressed || _dragging) ? VenireShapes.medium : restRadius)
        .clamp(math.min(VenireShapes.small, restRadius), restRadius)
        .toDouble();
    final borderSide = _focused && _c.enabled
        ? BorderSide(color: palette.focus, width: 2.0)
        : (palette.outline.a > 0 && fill < 0.999)
        ? BorderSide(
            color: palette.outline.withValues(
              alpha: palette.outline.a * (1.0 - fill),
            ),
            width: 1.0,
          )
        : BorderSide.none;
    final clipShape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(radius),
    );
    final fg = Color.lerp(palette.inactiveFg, palette.activeFg, fill)!;
    final stateAlpha = !_c.enabled
        ? 0.0
        : (_pressed
              ? tokens.pressAlpha
              : (_hovered || _focused ? tokens.hoverAlpha : 0.0));
    final horizontal = _c.swipeAxis == Axis.horizontal;

    final visual = DecoratedBox(
      decoration: ShapeDecoration(
        color: palette.track,
        shape: clipShape.copyWith(side: borderSide),
      ),
      child: ClipPath(
        clipper: ShapeBorderClipper(shape: clipShape, textDirection: textDir),
        child: Stack(
          alignment: Alignment.center,
          children: [
            if (fill > 0.001)
              Positioned.fill(
                child: Align(
                  alignment: horizontal
                      ? (rtl ? Alignment.centerRight : Alignment.centerLeft)
                      : Alignment.bottomCenter,
                  child: FractionallySizedBox(
                    widthFactor: horizontal ? fill : 1.0,
                    heightFactor: horizontal ? 1.0 : fill,
                    child: DecoratedBox(
                      decoration: BoxDecoration(color: palette.fill),
                    ),
                  ),
                ),
              ),
            if (stateAlpha > 0)
              Positioned.fill(
                child: ColoredBox(color: fg.withValues(alpha: stateAlpha)),
              ),
            _buildCapsuleContent(_c, fg, _c.child),
          ],
        ),
      ),
    );

    return _CapsuleInteractionShell(
      config: _c,
      probe: _probe,
      onHoverChanged: (v) {
        if (_hovered != v) setState(() => _hovered = v);
      },
      onFocusChanged: (v) {
        if (_focused != v) setState(() => _focused = v);
      },
      onPressChanged: (v) {
        if (!_dragging && _pressed != v) setState(() => _pressed = v);
      },
      onSecondaryToggle: () {
        if (_c.hapticsEnabled) HapticFeedback.selectionClick();
        _c.onToggle?.call(!_c.active);
      },
      onDragStart: _onDragStart,
      onDragUpdate: _onDragUpdate,
      onDragEnd: _onDragEnd,
      onDragCancel: _onDragCancel,
      child: visual,
    );
  }
}

class _AnimatedVenireSwipeToggleCapsule extends StatefulWidget {
  const _AnimatedVenireSwipeToggleCapsule({
    required this.config,
    required this.tier,
  });

  final VenireSwipeToggleCapsule config;
  final VenireMotionTier tier;

  @override
  State<_AnimatedVenireSwipeToggleCapsule> createState() =>
      _AnimatedVenireSwipeToggleCapsuleState();
}

class _AnimatedVenireSwipeToggleCapsuleState
    extends State<_AnimatedVenireSwipeToggleCapsule>
    with TickerProviderStateMixin {
  final VenireGlowRectProbe _glowProbe = VenireGlowRectProbe();
  late final AnimationController _fillController = AnimationController.unbounded(
    vsync: this,
    value: widget.config.active ? 1.0 : 0.0,
  );
  late final AnimationController _pressController =
      AnimationController.unbounded(vsync: this, value: 0.0);
  late final Listenable _paintListenable = Listenable.merge([
    _fillController,
    _pressController,
  ]);

  bool _hovered = false;
  bool _pressed = false;
  bool _focused = false;
  bool _dragging = false;
  bool _dragCrossedMid = false;
  double _dragAccum = 0.0;
  double _dragStartFill = 0.0;
  int? _lastToggleLean;
  double? _pendingVelocity;

  VenireSwipeToggleCapsule get _c => widget.config;

  @override
  void didUpdateWidget(covariant _AnimatedVenireSwipeToggleCapsule oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.config.active != widget.config.active) {
      final target = widget.config.active ? 1.0 : 0.0;
      final velocity = _pendingVelocity;
      _pendingVelocity = null;
      if (!_dragging) {
        _animateFillTo(target, velocity: velocity);
      }
      if (widget.config.emitActionGlow && !widget.tier.isOff) {
        final signal = VenireActionGlowScope.maybeOf(context);
        final rect = _glowProbe.rect;
        if (signal != null && rect != null && !rect.isEmpty) {
          signal.fireGlow(
            widget.config.active
                ? VenireActionGlowKind.shuffleOn
                : VenireActionGlowKind.shuffleOff,
            rect,
          );
          signal.recordTapDots(
            rect,
            lean: _lastToggleLean ?? (widget.config.active ? 1 : -1),
          );
        }
      }
      _lastToggleLean = null;
    }
    if (!_c.enabled && (_hovered || _pressed)) {
      _hovered = false;
      _setPressed(false);
    }
  }

  @override
  void dispose() {
    _fillController.dispose();
    _pressController.dispose();
    super.dispose();
  }

  void _drive(AnimationController ctrl, double target, {double? velocity}) {
    if (widget.tier.enableSpringPhysics) {
      ctrl.animateWith(
        SpringSimulation(
          VenireMotion.fastSpatial,
          ctrl.value,
          target,
          velocity ?? ctrl.velocity,
        ),
      );
    } else {
      ctrl.animateTo(
        target,
        duration: widget.tier.resolveDuration(VenireMotion.fastEffects),
        curve: Curves.easeOut,
      );
    }
  }

  void _animateFillTo(double target, {double? velocity}) =>
      _drive(_fillController, target, velocity: velocity);

  void _setPressed(bool value) {
    if (_pressed == value) return;
    setState(() => _pressed = value);
    _drive(_pressController, (value || _dragging) ? 1.0 : 0.0);
  }

  Size _boxSize() {
    final probeSize = _glowProbe.rect?.size;
    if (probeSize != null && !probeSize.isEmpty) return probeSize;
    final box = context.findRenderObject() as RenderBox?;
    return box != null && box.hasSize ? box.size : Size(_c.minWidth, _c.height);
  }

  void _onDragStart() {
    _dragging = true;
    _dragAccum = 0.0;
    _dragCrossedMid = false;
    _dragStartFill = _fillController.value.clamp(0.0, 1.0);
    _fillController.stop();
    if (!_pressed) setState(() => _pressed = true);
    _drive(_pressController, 1.0);
  }

  void _onDragUpdate(double signedDelta) {
    if (!_dragging) return;
    final travel = _resolveTravel(_boxSize(), _c.swipeAxis);
    final prev = _fillController.value;
    _dragAccum += signedDelta;
    final next = (_dragStartFill + _dragAccum / travel).clamp(0.0, 1.0);
    _fillController.value = next;
    if (!_dragCrossedMid &&
        ((prev < 0.5 && next >= 0.5) || (prev > 0.5 && next <= 0.5))) {
      _dragCrossedMid = true;
      if (_c.hapticsEnabled) HapticFeedback.selectionClick();
    }
  }

  void _onDragEnd(double signedVelocity) {
    if (!_dragging) return;
    final travel = _resolveTravel(_boxSize(), _c.swipeAxis);
    final fill = _fillController.value.clamp(0.0, 1.0);
    final commit = _resolveSwipeCommit(
      currentActive: _c.active,
      dragAccum: _dragAccum,
      fill: fill,
      signedVelocity: signedVelocity,
      axis: _c.swipeAxis,
    );
    final normVelocity = (signedVelocity / travel).clamp(-8.0, 8.0);
    final crossed = _dragCrossedMid;
    _dragging = false;
    _dragAccum = 0.0;
    _setPressed(false);
    if (commit != null) {
      _lastToggleLean = commit ? 1 : -1;
      _pendingVelocity = normVelocity;
      if (_c.hapticsEnabled && !crossed) HapticFeedback.selectionClick();
      _c.onToggle?.call(commit);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || _dragging) return;
        if (_c.active != commit) {
          _pendingVelocity = null;
          _animateFillTo(_c.active ? 1.0 : 0.0, velocity: normVelocity * 0.25);
        }
      });
    } else {
      _animateFillTo(_c.active ? 1.0 : 0.0, velocity: normVelocity);
    }
  }

  void _onDragCancel() {
    if (!_dragging) return;
    _dragging = false;
    _dragAccum = 0.0;
    _setPressed(false);
    _animateFillTo(_c.active ? 1.0 : 0.0);
  }

  @override
  Widget build(BuildContext context) {
    final palette = _resolvePalette(context, _c);
    final tokens = VenireDesktopFeelScope.tokensOf(context);
    final textDirection = Directionality.maybeOf(context);

    final capsule = CustomPaint(
      painter: _VenireSwipeCapsulePainter(
        repaint: _paintListenable,
        fillController: _fillController,
        pressController: _pressController,
        swipeAxis: _c.swipeAxis,
        textDirection: textDirection,
        palette: palette,
        hoverAlpha: tokens.hoverAlpha,
        pressAlpha: tokens.pressAlpha,
        enabled: _c.enabled,
        hovered: _hovered,
        pressed: _pressed,
        focused: _focused,
        isDragging: () => _dragging,
      ),
      child: AnimatedBuilder(
        animation: _fillController,
        child: _c.child,
        builder: (_, child) {
          final fill = _fillController.value.clamp(0.0, 1.0);
          final fg = Color.lerp(palette.inactiveFg, palette.activeFg, fill)!;
          return _buildCapsuleContent(_c, fg, child!);
        },
      ),
    );

    return _CapsuleInteractionShell(
      config: _c,
      probe: _glowProbe,
      onHoverChanged: (v) {
        if (_hovered != v) setState(() => _hovered = v);
      },
      onFocusChanged: (v) {
        if (_focused != v) setState(() => _focused = v);
      },
      onPressChanged: (v) {
        if (!_dragging) _setPressed(v);
      },
      onSecondaryToggle: () {
        final next = !_c.active;
        _lastToggleLean = next ? 1 : -1;
        if (_c.hapticsEnabled) HapticFeedback.selectionClick();
        _c.onToggle?.call(next);
      },
      onDragStart: _onDragStart,
      onDragUpdate: _onDragUpdate,
      onDragEnd: _onDragEnd,
      onDragCancel: _onDragCancel,
      child: capsule,
    );
  }
}

class _VenireSwipeCapsulePainter extends CustomPainter {
  _VenireSwipeCapsulePainter({
    required Listenable repaint,
    required this.fillController,
    required this.pressController,
    required this.swipeAxis,
    required this.textDirection,
    required this.palette,
    required this.hoverAlpha,
    required this.pressAlpha,
    required this.enabled,
    required this.hovered,
    required this.pressed,
    required this.focused,
    required this.isDragging,
  }) : super(repaint: repaint);

  final AnimationController fillController;
  final AnimationController pressController;
  final Axis swipeAxis;
  final TextDirection? textDirection;
  final _CapsulePalette palette;
  final double hoverAlpha;
  final double pressAlpha;
  final bool enabled;
  final bool hovered;
  final bool pressed;
  final bool focused;
  final bool Function() isDragging;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final rect = Offset.zero & size;
    final fill = fillController.value.clamp(0.0, 1.0);
    final press = pressController.value.clamp(0.0, 1.0);
    final restRadius = size.height / 2;
    final pressedRadius = math.min(VenireShapes.medium, restRadius);
    final minRadius = math.min(VenireShapes.small, restRadius);
    final radius = (restRadius + (pressedRadius - restRadius) * press)
        .clamp(minRadius, restRadius)
        .toDouble();
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(radius),
    );
    final outerPath = shape.getOuterPath(rect, textDirection: textDirection);
    final rtl = textDirection == TextDirection.rtl;

    canvas.save();
    canvas.clipPath(outerPath);
    canvas.drawRect(rect, Paint()..color = palette.track);

    if (fill > 0.001) {
      final fillRect = switch (swipeAxis) {
        Axis.horizontal =>
          rtl
              ? Rect.fromLTWH(
                  size.width * (1.0 - fill),
                  0,
                  size.width * fill,
                  size.height,
                )
              : Rect.fromLTWH(0, 0, size.width * fill, size.height),
        Axis.vertical => Rect.fromLTWH(
          0,
          size.height * (1.0 - fill),
          size.width,
          size.height * fill,
        ),
      };
      final edgeRadius = Radius.circular(
        (math.min(fillRect.width, fillRect.height) / 2)
            .clamp(0.0, radius)
            .toDouble(),
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(fillRect, edgeRadius),
        Paint()..color = palette.fill,
      );
    }

    if (isDragging() && fill > 0.02 && fill < 0.98) {
      final edgePaint = Paint()
        ..color = palette.activeFg.withValues(alpha: 0.42)
        ..strokeWidth = _kEdgeIndicatorStroke
        ..strokeCap = StrokeCap.round;
      if (swipeAxis == Axis.horizontal) {
        final x = rtl ? size.width * (1.0 - fill) : size.width * fill;
        final inset = math.min(_kEdgeIndicatorInset, size.height / 4);
        canvas.drawLine(
          Offset(x, inset),
          Offset(x, size.height - inset),
          edgePaint,
        );
      } else {
        final y = size.height * (1.0 - fill);
        final inset = math.min(_kEdgeIndicatorInset, size.width / 4);
        canvas.drawLine(
          Offset(inset, y),
          Offset(size.width - inset, y),
          edgePaint,
        );
      }
    }

    final stateAlpha = !enabled
        ? 0.0
        : (pressed
              ? pressAlpha
              : (hovered || focused ? hoverAlpha : 0.0));
    if (stateAlpha > 0) {
      final fg = Color.lerp(palette.inactiveFg, palette.activeFg, fill)!;
      canvas.drawRect(rect, Paint()..color = fg.withValues(alpha: stateAlpha));
    }
    canvas.restore();

    if (palette.outline.a > 0 && fill < 0.999) {
      final outlineShape = RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(math.max(0.0, radius - 0.5)),
      );
      canvas.drawPath(
        outlineShape.getOuterPath(
          rect.deflate(0.5),
          textDirection: textDirection,
        ),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.0
          ..color = palette.outline.withValues(
            alpha: palette.outline.a * (1.0 - fill),
          ),
      );
    }

    if (focused && enabled) {
      final focusShape = RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(math.max(0.0, radius - 1.0)),
      );
      canvas.drawPath(
        focusShape.getOuterPath(
          rect.deflate(1.0),
          textDirection: textDirection,
        ),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.0
          ..color = palette.focus,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _VenireSwipeCapsulePainter oldDelegate) =>
      oldDelegate.swipeAxis != swipeAxis ||
      oldDelegate.textDirection != textDirection ||
      oldDelegate.palette != palette ||
      oldDelegate.hoverAlpha != hoverAlpha ||
      oldDelegate.pressAlpha != pressAlpha ||
      oldDelegate.enabled != enabled ||
      oldDelegate.hovered != hovered ||
      oldDelegate.pressed != pressed ||
      oldDelegate.focused != focused;
}
