import 'package:flutter/gestures.dart' show kTouchSlop;
import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import 'venire_prism_controls.dart';

/// Drop-in Material 3 Expressive replacement for [SwitchListTile] backed by
/// [M3ESwitch].
class VenireSwitchListTile extends StatelessWidget {
  const VenireSwitchListTile({
    super.key,
    required this.title,
    this.subtitle,
    this.secondary,
    required this.value,
    required this.onChanged,
    this.dense,
    this.contentPadding,
    this.semanticLabel,
  });

  final Widget title;
  final Widget? subtitle;
  final Widget? secondary;
  final bool value;
  final ValueChanged<bool>? onChanged;
  final bool? dense;
  final EdgeInsetsGeometry? contentPadding;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: secondary,
      title: title,
      subtitle: subtitle,
      dense: dense,
      contentPadding: contentPadding,
      enabled: onChanged != null,
      onTap: onChanged == null ? null : () => onChanged!(!value),
      trailing: VenireSwitch(
        value: value,
        onChanged: onChanged,
        semanticLabel: semanticLabel,
      ),
    );
  }
}

/// Data and action slots for one row of [VenireSettingsToggleList].
class VenireSettingToggle {
  const VenireSettingToggle({
    this.key,
    required this.title,
    this.description,
    required this.value,
    required this.onChanged,
  });

  final Key? key;
  final String title;
  final String? description;
  final bool value;
  final ValueChanged<bool>? onChanged;
}

/// Adjacent settings whose row and switch both invoke the same action,
/// coordinating spring-driven corner radii across the pressed row and its
/// immediate neighbors via [M3EList.borderRadiusBuilder].
class VenireSettingsToggleList extends StatefulWidget {
  const VenireSettingsToggleList({super.key, required this.toggles});

  final List<VenireSettingToggle> toggles;

  @override
  State<VenireSettingsToggleList> createState() =>
      _VenireSettingsToggleListState();
}

class _VenireSettingsToggleListState extends State<VenireSettingsToggleList> {
  static const double _outerRadius = 16;
  static const double _innerRadius = 4;
  static const double _neighborCornerRadius = 12;

  final Map<int, GlobalKey> _anchorKeys = <int, GlobalKey>{};
  int? _activePointer;
  Offset? _downPosition;
  int? _pressedIndex;

  GlobalKey _anchorKey(int index) => _anchorKeys[index] ??= GlobalKey();

  @override
  void didUpdateWidget(covariant VenireSettingsToggleList oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_anchorKeys.length > widget.toggles.length) {
      _anchorKeys.removeWhere((index, _) => index >= widget.toggles.length);
    }
    final pressed = _pressedIndex;
    if (pressed != null &&
        (pressed >= widget.toggles.length ||
            widget.toggles[pressed].onChanged == null)) {
      _pressedIndex = null;
      _activePointer = null;
      _downPosition = null;
    }
  }

  RenderBox? _rowBoxFor(int index) {
    final anchorContext = _anchorKeys[index]?.currentContext;
    if (anchorContext == null) {
      return null;
    }
    RenderBox? rowBox;
    anchorContext.visitAncestorElements((element) {
      if (element.widget is M3ECard) {
        final renderObject = element.findRenderObject();
        if (renderObject is RenderBox && renderObject.hasSize) {
          rowBox = renderObject;
        }
        return false;
      }
      return true;
    });
    return rowBox;
  }

  bool _rowContains(int index, Offset globalPosition) {
    final box = _rowBoxFor(index);
    if (box == null || !box.attached) {
      return false;
    }
    return box.paintBounds.contains(box.globalToLocal(globalPosition));
  }

  int? _indexAt(Offset globalPosition) {
    for (var i = 0; i < widget.toggles.length; i++) {
      if (widget.toggles[i].onChanged != null &&
          _rowContains(i, globalPosition)) {
        return i;
      }
    }
    return null;
  }

  void _clearPress() {
    if (_activePointer == null && _pressedIndex == null) {
      return;
    }
    setState(() {
      _activePointer = null;
      _downPosition = null;
      _pressedIndex = null;
    });
  }

  void _handlePointerDown(PointerDownEvent event) {
    if (_activePointer != null) {
      return;
    }
    final hitIndex = _indexAt(event.position);
    if (hitIndex == null) {
      return;
    }
    setState(() {
      _activePointer = event.pointer;
      _downPosition = event.position;
      _pressedIndex = hitIndex;
    });
  }

  void _handlePointerMove(PointerMoveEvent event) {
    if (event.pointer != _activePointer) {
      return;
    }
    final pressed = _pressedIndex;
    final down = _downPosition;
    if (pressed == null ||
        down == null ||
        (event.position - down).distance > kTouchSlop ||
        !_rowContains(pressed, event.position)) {
      _clearPress();
    }
  }

  void _handlePointerEnd(PointerEvent event) {
    if (event.pointer == _activePointer) {
      _clearPress();
    }
  }

  BorderRadius _borderRadiusFor(int index, M3ECardPosition position) {
    final resting = calculateCardRadius(
      position: position,
      outerRadius: _outerRadius,
      innerRadius: _innerRadius,
    );
    final pressed = _pressedIndex;
    if (pressed == null) {
      return resting;
    }
    if (index == pressed) {
      return const BorderRadius.all(Radius.circular(_outerRadius));
    }
    const neighborRadius = Radius.circular(_neighborCornerRadius);
    if (index == pressed - 1) {
      return resting.copyWith(
        bottomLeft: neighborRadius,
        bottomRight: neighborRadius,
      );
    }
    if (index == pressed + 1) {
      return resting.copyWith(
        topLeft: neighborRadius,
        topRight: neighborRadius,
      );
    }
    return resting;
  }

  @override
  Widget build(BuildContext context) => Listener(
    behavior: HitTestBehavior.translucent,
    onPointerDown: _handlePointerDown,
    onPointerMove: _handlePointerMove,
    onPointerUp: _handlePointerEnd,
    onPointerCancel: _handlePointerEnd,
    child: M3EList(
      itemCount: widget.toggles.length,
      outerRadius: _outerRadius,
      innerRadius: _innerRadius,
      borderRadiusBuilder: _borderRadiusFor,
      onTap: (index) {
        final toggle = widget.toggles[index];
        toggle.onChanged?.call(!toggle.value);
      },
      itemBuilder: (context, index) {
        final toggle = widget.toggles[index];
        return M3EListItem(
          key: toggle.key,
          headline: toggle.title,
          supportingText: toggle.description,
          enabled: toggle.onChanged != null,
          trailing: KeyedSubtree(
            key: _anchorKey(index),
            child: VenireSwitch(
              value: toggle.value,
              onChanged: toggle.onChanged,
              semanticLabel: toggle.title,
            ),
          ),
        );
      },
    ),
  );
}
