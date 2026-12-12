import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';
import 'package:prism_ui/checkbox.dart' as prism_checkbox;
import 'package:prism_ui/slider.dart' as prism_slider;
import 'package:prism_ui/switch.dart' as prism_switch;

import 'expressive_shapes.dart';
import 'venire_motion_tier.dart';
import 'venire_prism_bridge.dart';

import 'package:venire_design_system/icons.dart';
/// Motion-tier-aware switch facade.
///
/// - `rich` / `standard`: mounts FlClash `prism_ui` draggable overshoot switch.
/// - `reduced`: mounts [M3ESwitch].
/// - `off`: mounts a stateless zero-controller static switch.
class VenireSwitch extends StatelessWidget {
  const VenireSwitch({
    super.key,
    required this.value,
    required this.onChanged,
    this.semanticLabel,
  });

  final bool value;
  final ValueChanged<bool>? onChanged;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final tier = VenireMotionScope.of(context);
    if (tier.enableDraggableControls) {
      return VenirePrismThemeBridge.ensure(
        context,
        child: prism_switch.Switch(
          value: value,
          onChanged: onChanged,
          semanticLabel: semanticLabel,
        ),
      );
    }
    if (tier == VenireMotionTier.reduced) {
      return M3ESwitch(
        value: value,
        onChanged: onChanged,
        semanticLabel: semanticLabel,
      );
    }
    return _StaticVenireSwitch(
      value: value,
      onChanged: onChanged,
      semanticLabel: semanticLabel,
    );
  }
}

class _StaticVenireSwitch extends StatelessWidget {
  const _StaticVenireSwitch({
    required this.value,
    required this.onChanged,
    this.semanticLabel,
  });

  final bool value;
  final ValueChanged<bool>? onChanged;
  final String? semanticLabel;

  static const double _trackWidth = 52.0;
  static const double _trackHeight = 32.0;
  static const double _edgeInset = 4.0;
  static const double _thumbSize = 24.0;

  void _toggle() => onChanged?.call(!value);

  @override
  Widget build(BuildContext context) {
    final enabled = onChanged != null;
    final scheme = Theme.of(context).colorScheme;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final tapTargetSize = Theme.of(context).materialTapTargetSize;
    final height = switch (tapTargetSize) {
      MaterialTapTargetSize.padded => kMinInteractiveDimension,
      MaterialTapTargetSize.shrinkWrap => kMinInteractiveDimension - 8,
    };
    final size = Size(_trackWidth + _edgeInset * 2, height);
    final track = Rect.fromCenter(
      center: size.center(Offset.zero),
      width: _trackWidth,
      height: _trackHeight,
    );
    final trackColor = enabled
        ? (value ? scheme.primary : scheme.surfaceContainerHighest)
        : (value
              ? scheme.onSurface.withValues(alpha: 0.12)
              : scheme.surfaceContainerHighest.withValues(alpha: 0.12));
    final thumbColor = enabled
        ? (value ? scheme.onPrimary : scheme.outline)
        : (value ? scheme.surface : scheme.onSurface.withValues(alpha: 0.38));
    final along =
        track.height / 2 + (track.width - track.height) * (value ? 1.0 : 0.0);
    final thumbRect = Rect.fromCenter(
      center: Offset(
        rtl ? track.right - along : track.left + along,
        track.center.dy,
      ),
      width: _thumbSize,
      height: _thumbSize,
    );

    return Semantics(
      label: semanticLabel,
      toggled: value,
      enabled: enabled,
      onTap: enabled ? _toggle : null,
      child: FocusableActionDetector(
        enabled: enabled,
        mouseCursor: enabled ? SystemMouseCursors.click : MouseCursor.defer,
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) => _toggle(),
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTap: enabled ? _toggle : null,
          child: SizedBox.fromSize(
            size: size,
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Positioned.fromRect(
                  rect: track,
                  child: DecoratedBox(
                    decoration: ShapeDecoration(
                      color: trackColor,
                      shape: VenireShapes.pillShape,
                    ),
                  ),
                ),
                Positioned.fromRect(
                  rect: thumbRect,
                  child: DecoratedBox(
                    decoration: ShapeDecoration(
                      color: thumbColor,
                      shape: VenireShapes.pillShape,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Motion-tier-aware checkbox facade.
///
/// - `rich` / `standard`: mounts FlClash `prism_ui` stroke-animated checkbox.
/// - `reduced`: mounts [M3ECheckbox] (or prism checkbox when [isCircle] is true).
/// - `off`: mounts a stateless zero-controller static checkbox.
class VenireCheckbox extends StatelessWidget {
  const VenireCheckbox({
    super.key,
    required this.value,
    required this.onChanged,
    this.isCircle = false,
    this.semanticLabel,
  });

  final bool? value;
  final ValueChanged<bool?>? onChanged;
  final bool isCircle;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final tier = VenireMotionScope.of(context);
    if (tier.enableDraggableControls ||
        (tier == VenireMotionTier.reduced && isCircle)) {
      final checkbox = VenirePrismThemeBridge.ensure(
        context,
        child: prism_checkbox.Checkbox(
          value: value,
          onChanged: onChanged,
          isCircle: isCircle,
        ),
      );
      if (semanticLabel == null) {
        return checkbox;
      }
      return Semantics(label: semanticLabel, child: checkbox);
    }
    if (tier == VenireMotionTier.reduced) {
      return M3ECheckbox(
        value: value,
        tristate: value == null,
        onChanged: onChanged,
        semanticLabel: semanticLabel,
      );
    }
    return _StaticVenireCheckbox(
      value: value,
      onChanged: onChanged,
      isCircle: isCircle,
      semanticLabel: semanticLabel,
    );
  }
}

class _StaticVenireCheckbox extends StatelessWidget {
  const _StaticVenireCheckbox({
    required this.value,
    required this.onChanged,
    required this.isCircle,
    this.semanticLabel,
  });

  final bool? value;
  final ValueChanged<bool?>? onChanged;
  final bool isCircle;
  final String? semanticLabel;

  static const double _targetSize = 48.0;
  static const double _boxSize = 18.0;

  void _activate() => onChanged?.call(value != true);

  @override
  Widget build(BuildContext context) {
    final enabled = onChanged != null;
    final checkedOrMixed = value != false;
    final scheme = Theme.of(context).colorScheme;
    final activeColor = enabled
        ? scheme.primary
        : scheme.onSurface.withValues(alpha: 0.38);
    final idleColor = enabled
        ? scheme.onSurfaceVariant
        : scheme.onSurface.withValues(alpha: 0.38);
    final markColor = enabled ? scheme.onPrimary : scheme.surface;
    final shape = isCircle ? const CircleBorder() : VenireShapes.allShape(4);

    return Semantics(
      label: semanticLabel,
      checked: value == true,
      mixed: value == null,
      enabled: enabled,
      onTap: enabled ? _activate : null,
      child: FocusableActionDetector(
        enabled: enabled,
        mouseCursor: enabled ? SystemMouseCursors.click : MouseCursor.defer,
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) => _activate(),
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTap: enabled ? _activate : null,
          child: SizedBox.square(
            dimension: _targetSize,
            child: Center(
              child: Container(
                width: _boxSize,
                height: _boxSize,
                decoration: ShapeDecoration(
                  color: checkedOrMixed ? activeColor : Colors.transparent,
                  shape: shape.copyWith(
                    side: checkedOrMixed
                        ? BorderSide.none
                        : BorderSide(color: idleColor, width: 2),
                  ),
                ),
                alignment: Alignment.center,
                child: checkedOrMixed
                    ? VenireAutoGlyphIcon.fromIconData(value == null
                            ? Icons.remove_rounded
                            : Icons.check_rounded, size: 14, color: markColor)
                    : null,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Motion-tier-aware slider facade.
///
/// - `rich` / `standard`: mounts FlClash `prism_ui` gapped-track [prism_slider.Slider].
/// - `reduced` / `off`: mounts Flutter SDK [Slider] without prism activation painter.
class VenireSlider extends StatelessWidget {
  const VenireSlider({
    super.key,
    required this.value,
    required this.onChanged,
    this.onChangeEnd,
    this.min = 0.0,
    this.max = 1.0,
    this.divisions,
    this.label,
    this.shape,
    this.compact = false,
  });

  final double value;
  final ValueChanged<double>? onChanged;
  final ValueChanged<double>? onChangeEnd;
  final double min;
  final double max;
  final int? divisions;
  final String? label;
  final prism_slider.SliderShape? shape;

  /// Compact Material 3 Expressive gapped-track proportions (22dp thumb,
  /// 10dp track) for dense Bento cards without vertical thumb overflow.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final tier = VenireMotionScope.of(context);
    final safeDivisions = (divisions != null && divisions! > 0)
        ? divisions
        : null;
    if (tier.enableDraggableControls) {
      final resolvedShape =
          shape ?? (compact ? _CompactGappedSliderShape(context) : null);
      return VenirePrismThemeBridge.ensure(
        context,
        child: prism_slider.Slider(
          value: value,
          onChanged: onChanged,
          onChangeEnd: onChangeEnd,
          min: min,
          max: max,
          divisions: safeDivisions,
          label: label,
          shape: resolvedShape,
        ),
      );
    }
    final validRange = max > min;
    return Slider(
      value: validRange ? value.clamp(min, max) : min,
      min: min,
      max: validRange ? max : min + 1.0,
      divisions: safeDivisions,
      label: label,
      onChanged: validRange ? onChanged : null,
      onChangeEnd: validRange ? onChangeEnd : null,
    );
  }
}

/// Compact M3 Expressive gapped-track slider shape sized to stay strictly
/// inside a 22dp vertical box so the thumb never overlaps adjacent labels
/// or card borders in dense Bento widgets.
class _CompactGappedSliderShape extends prism_slider.SliderShape {
  _CompactGappedSliderShape(BuildContext context)
      : _colors = Theme.of(context).colorScheme;

  final ColorScheme _colors;

  static const double _trackHeight = 10.0;
  static const double _thumbHeight = 22.0;
  static const double _restWidth = 3.5;
  static const double _activeWidth = 2.0;
  static const double _gap = 4.5;
  static const Radius _outerRadius = Radius.circular(_trackHeight / 2);
  static const Radius _innerRadius = Radius.circular(2.0);
  static const double _tickRadius = 1.5;

  @override
  double get height => _thumbHeight;

  @override
  double get thumbInset => _restWidth / 2;

  void _paintTrack(
    Canvas canvas,
    Rect rect,
    Color color, {
    required bool roundsLeft,
    required bool roundsRight,
  }) {
    if (rect.width <= 0.5) {
      return;
    }
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        rect,
        topLeft: roundsLeft ? _outerRadius : _innerRadius,
        bottomLeft: roundsLeft ? _outerRadius : _innerRadius,
        topRight: roundsRight ? _outerRadius : _innerRadius,
        bottomRight: roundsRight ? _outerRadius : _innerRadius,
      ),
      Paint()..color = color,
    );
  }

  @override
  void paint(
    Canvas canvas,
    Size size, {
    required double value,
    required double activation,
    required bool enabled,
    required int? divisions,
    required TextDirection textDirection,
  }) {
    final ltr = textDirection == TextDirection.ltr;
    final top = (size.height - _trackHeight) / 2;
    final bottom = top + _trackHeight;
    final travel = (size.width - thumbInset * 2).clamp(0.0, double.infinity);
    final x = thumbInset + travel * (ltr ? value : 1 - value);
    final active = enabled
        ? _colors.primary
        : _colors.onSurface.withValues(alpha: 0.38);
    final inactive = enabled
        ? _colors.secondaryContainer
        : _colors.onSurface.withValues(alpha: 0.12);
    final (leftColor, rightColor) = ltr
        ? (active, inactive)
        : (inactive, active);
    final thumbWidth = _restWidth + (_activeWidth - _restWidth) * activation;
    final leftEnd = x - thumbWidth / 2 - _gap;
    final rightStart = x + thumbWidth / 2 + _gap;
    _paintTrack(
      canvas,
      Rect.fromLTRB(0, top, leftEnd, bottom),
      leftColor,
      roundsLeft: true,
      roundsRight: false,
    );
    _paintTrack(
      canvas,
      Rect.fromLTRB(rightStart, top, size.width, bottom),
      rightColor,
      roundsLeft: false,
      roundsRight: true,
    );
    if (divisions != null && divisions > 0) {
      final activeTick = enabled ? _colors.onPrimary : _colors.onInverseSurface;
      final inactiveTick = enabled
          ? _colors.onSecondaryContainer
          : _colors.onSurface;
      const tickEdgeInset = _trackHeight / 2;
      final tickSpan = (size.width - tickEdgeInset * 2).clamp(
        0.0,
        double.infinity,
      );
      for (var i = 0; i <= divisions; i++) {
        final tickX = tickEdgeInset + tickSpan * (i / divisions);
        if (tickX > leftEnd - _tickRadius - 1 &&
            tickX < rightStart + _tickRadius + 1) {
          continue;
        }
        final isLeft = tickX < x;
        canvas.drawCircle(
          Offset(tickX, size.height / 2),
          _tickRadius,
          Paint()..color = isLeft == ltr ? activeTick : inactiveTick,
        );
      }
    }
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(
          center: Offset(x, size.height / 2),
          width: thumbWidth,
          height: _thumbHeight,
        ),
        const Radius.circular(999),
      ),
      Paint()
        ..color = enabled
            ? _colors.primary
            : _colors.onSurface.withValues(alpha: 0.38),
    );
  }
}
