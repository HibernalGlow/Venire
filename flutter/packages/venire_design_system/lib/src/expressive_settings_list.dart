import 'package:flutter/gestures.dart' show kTouchSlop;
import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import 'energy/venire_energy_theme.dart';
import 'expressive_motion.dart';
import 'venire_motion_tier.dart';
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
    this.leading,
    required this.value,
    required this.onChanged,
  });

  final Key? key;
  final String title;
  final String? description;
  final Widget? leading;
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
          leading: toggle.leading,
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

/// Material 3 Expressive 抽屉与设置面板分组标题（可选右侧徽章与快捷操作）。
class VenireSheetSectionHeader extends StatelessWidget {
  const VenireSheetSectionHeader({
    super.key,
    required this.title,
    this.badge,
    this.trailing,
  });

  final String title;
  final Widget? badge;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Row(
      children: [
        Text(
          title,
          style: textTheme.labelLarge?.copyWith(
            color: scheme.onSurfaceVariant,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.2,
          ),
        ),
        if (badge != null) ...[
          const SizedBox(width: 8),
          badge!,
        ],
        const Spacer(),
        ?trailing,
      ],
    );
  }
}

/// Material 3 Expressive 36×36 色调方圆图标底座（激活态圆角由 11dp 弹簧形变为 14dp，
/// 同时兼容 EnergyUI 极细描边规范）。
class VenireTonalIconBadge extends StatelessWidget {
  const VenireTonalIconBadge({
    super.key,
    required this.child,
    this.active = false,
  });

  final bool active;
  final Widget child;

  /// 解析当前主题下（兼容 MD3E 与 EnergyUI）图标底座对应的前景色。
  static Color foregroundColorOf(
    BuildContext context, {
    bool active = false,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    if (!active) return scheme.onSurfaceVariant;
    return isEnergy ? scheme.onPrimary : scheme.onPrimaryContainer;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isEnergy = energy != null;
    final bg = active
        ? (isEnergy ? scheme.primary : scheme.primaryContainer)
        : (isEnergy
              ? scheme.surfaceContainer
              : scheme.surfaceContainerHighest.withValues(alpha: 0.72));
    final fg = foregroundColorOf(context, active: active);
    return AnimatedContainer(
      duration: context.venireMotionDuration(VenireMotion.fastEffects),
      curve: VenireMotion.standardSpatialCurve,
      width: 36,
      height: 36,
      alignment: Alignment.center,
      decoration: ShapeDecoration(
        color: bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(active ? 14 : 11),
          side: isEnergy && !active
              ? BorderSide(color: scheme.outlineVariant)
              : BorderSide.none,
        ),
      ),
      child: IconTheme.merge(
        data: IconThemeData(color: fg),
        child: child,
      ),
    );
  }
}
