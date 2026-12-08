import 'package:flutter/material.dart';

import '../expressive_motion.dart';

/// 按钮在 [ConnectedButtonGroup] 中的拓扑位置（自动推导）。
enum ConnectedButtonPosition {
  single,
  leading,
  middle,
  trailing,
}

/// Material 3 Expressive Connected Button Group 尺寸档位（XS / S / M / L / XL）。
enum ConnectedButtonSize {
  xs(height: 32, horizontalPadding: 10, iconSize: 15, fontSize: 12, innerCorner: 6, pressedCorner: 4),
  s(height: 36, horizontalPadding: 12, iconSize: 16, fontSize: 13, innerCorner: 8, pressedCorner: 4),
  m(height: 40, horizontalPadding: 16, iconSize: 18, fontSize: 14, innerCorner: 8, pressedCorner: 4),
  l(height: 48, horizontalPadding: 20, iconSize: 20, fontSize: 15, innerCorner: 10, pressedCorner: 6),
  xl(height: 56, horizontalPadding: 24, iconSize: 22, fontSize: 16, innerCorner: 12, pressedCorner: 6);

  const ConnectedButtonSize({
    required this.height,
    required this.horizontalPadding,
    required this.iconSize,
    required this.fontSize,
    required this.innerCorner,
    required this.pressedCorner,
  });

  final double height;
  final double horizontalPadding;
  final double iconSize;
  final double fontSize;
  final double innerCorner;
  final double pressedCorner;
}

/// 按钮视觉样式（Filled / Tonal / Outlined）。
enum ConnectedButtonStyle {
  filled,
  tonal,
  outlined,
}

/// 独立的四角圆角配置（支持标准 M3E 对称连接以及 Venire 自定义不对称连接轮廓）。
@immutable
class ConnectedButtonCorners {
  const ConnectedButtonCorners({
    required this.topLeft,
    required this.topRight,
    required this.bottomLeft,
    required this.bottomRight,
  });

  const ConnectedButtonCorners.all(double radius)
      : topLeft = radius,
        topRight = radius,
        bottomLeft = radius,
        bottomRight = radius;

  final double topLeft;
  final double topRight;
  final double bottomLeft;
  final double bottomRight;

  BorderRadius toBorderRadius() => BorderRadius.only(
        topLeft: Radius.circular(topLeft),
        topRight: Radius.circular(topRight),
        bottomLeft: Radius.circular(bottomLeft),
        bottomRight: Radius.circular(bottomRight),
      );

  /// 按位置、方向与状态自动计算四角圆角（按压态优先于选中态）。
  factory ConnectedButtonCorners.resolve({
    required ConnectedButtonPosition position,
    required Axis direction,
    required double outerCorner,
    required double innerCorner,
    required double selectedCorner,
    required double pressedInnerCorner,
    required double pressedOuterCorner,
    required bool selected,
    required bool pressed,
  }) {
    if (pressed) {
      return _forPosition(
        position: position,
        direction: direction,
        outer: pressedOuterCorner,
        inner: pressedInnerCorner,
      );
    }
    if (selected) {
      return ConnectedButtonCorners.all(selectedCorner);
    }
    return _forPosition(
      position: position,
      direction: direction,
      outer: outerCorner,
      inner: innerCorner,
    );
  }

  static ConnectedButtonCorners _forPosition({
    required ConnectedButtonPosition position,
    required Axis direction,
    required double outer,
    required double inner,
  }) {
    if (position == ConnectedButtonPosition.single) {
      return ConnectedButtonCorners.all(outer);
    }
    if (direction == Axis.horizontal) {
      return switch (position) {
        ConnectedButtonPosition.single => ConnectedButtonCorners.all(outer),
        ConnectedButtonPosition.leading => ConnectedButtonCorners(
            topLeft: outer,
            topRight: inner,
            bottomLeft: outer,
            bottomRight: inner,
          ),
        ConnectedButtonPosition.middle => ConnectedButtonCorners(
            topLeft: inner,
            topRight: inner,
            bottomLeft: inner,
            bottomRight: inner,
          ),
        ConnectedButtonPosition.trailing => ConnectedButtonCorners(
            topLeft: inner,
            topRight: outer,
            bottomLeft: inner,
            bottomRight: outer,
          ),
      };
    }
    return switch (position) {
      ConnectedButtonPosition.single => ConnectedButtonCorners.all(outer),
      ConnectedButtonPosition.leading => ConnectedButtonCorners(
          topLeft: outer,
          topRight: outer,
          bottomLeft: inner,
          bottomRight: inner,
        ),
      ConnectedButtonPosition.middle => ConnectedButtonCorners(
          topLeft: inner,
          topRight: inner,
          bottomLeft: inner,
          bottomRight: inner,
        ),
      ConnectedButtonPosition.trailing => ConnectedButtonCorners(
          topLeft: inner,
          topRight: inner,
          bottomLeft: outer,
          bottomRight: outer,
        ),
    };
  }
}

/// 单个连接按钮项数据模型（支持稳定 Key、图标、文案、选中态、禁用态与独立自定义四角覆盖）。
class ConnectedButtonItem {
  const ConnectedButtonItem({
    this.key,
    this.label,
    this.icon,
    this.tooltip,
    this.selected = false,
    this.enabled = true,
    this.onPressed,
    this.cornersOverride,
  }) : assert(label != null || icon != null);

  final Key? key;
  final Widget? label;
  final Widget? icon;
  final String? tooltip;
  final bool selected;
  final bool enabled;
  final VoidCallback? onPressed;
  final ConnectedButtonCorners? cornersOverride;
}

/// 用于强类型单选 / 多选工厂构造器的选项描述。
class ConnectedButtonOption<T> {
  const ConnectedButtonOption({
    required this.value,
    this.key,
    this.label,
    this.icon,
    this.tooltip,
    this.enabled = true,
  }) : assert(label != null || icon != null);

  final T value;
  final Key? key;
  final Widget? label;
  final Widget? icon;
  final String? tooltip;
  final bool enabled;
}

/// Material 3 Expressive **Connected Button Group**（独立形状布局系统，Venire 全项目共用）。
///
/// 核心规范：
/// - 自动按 `count` 与 `index` 推导 `Single / Leading / Middle / Trailing` 四种拓扑位置；
/// - 四角圆角独立建模（[ConnectedButtonCorners]），外侧饱满圆润、内侧连接边收缩为 `innerCornerSize`；
/// - 选中态（Selected）与按压态（Pressed）均参与连续圆角形变动画，且按压态优先于选中态；
/// - 支持横向 / 纵向、自适应宽度 / 等宽、XS~XL 五档尺寸、Filled / Tonal / Outlined 样式、
///   单选 / 多选 / 普通动作组，并保留每个子按钮的稳定 [Key]。
class ConnectedButtonGroup extends StatelessWidget {
  const ConnectedButtonGroup({
    super.key,
    required this.items,
    this.direction = Axis.horizontal,
    this.size = ConnectedButtonSize.m,
    this.style = ConnectedButtonStyle.tonal,
    this.equalWidth = false,
    this.spacing = 2.0,
    this.height,
    this.outerCornerSize = 999.0,
    this.innerCornerSize,
    this.selectedCornerSize = 999.0,
    this.pressedInnerCornerSize,
    this.pressedOuterCornerSize = 12.0,
    this.showSelectedCheckmark = false,
  });

  /// 单选连接按钮组（取代旧版单选 `SegmentedButton`）。
  static Widget singleSelect<T>({
    Key? key,
    required List<ConnectedButtonOption<T>> options,
    required T? selected,
    required ValueChanged<T> onChanged,
    Axis direction = Axis.horizontal,
    ConnectedButtonSize size = ConnectedButtonSize.m,
    ConnectedButtonStyle style = ConnectedButtonStyle.tonal,
    bool equalWidth = false,
    double spacing = 2.0,
    double? height,
    double outerCornerSize = 999.0,
    double? innerCornerSize,
    double selectedCornerSize = 999.0,
    double? pressedInnerCornerSize,
    double pressedOuterCornerSize = 12.0,
    bool showSelectedCheckmark = false,
  }) {
    return ConnectedButtonGroup(
      key: key,
      direction: direction,
      size: size,
      style: style,
      equalWidth: equalWidth,
      spacing: spacing,
      height: height,
      outerCornerSize: outerCornerSize,
      innerCornerSize: innerCornerSize,
      selectedCornerSize: selectedCornerSize,
      pressedInnerCornerSize: pressedInnerCornerSize,
      pressedOuterCornerSize: pressedOuterCornerSize,
      showSelectedCheckmark: showSelectedCheckmark,
      items: [
        for (final opt in options)
          ConnectedButtonItem(
            key: opt.key,
            label: opt.label,
            icon: opt.icon,
            tooltip: opt.tooltip,
            selected: opt.value == selected,
            enabled: opt.enabled,
            onPressed: opt.enabled ? () => onChanged(opt.value) : null,
          ),
      ],
    );
  }

  /// 多选连接按钮组（取代旧版多选 `SegmentedButton`）。
  static Widget multiSelect<T>({
    Key? key,
    required List<ConnectedButtonOption<T>> options,
    required Set<T> selected,
    required ValueChanged<Set<T>> onChanged,
    bool emptySelectionAllowed = false,
    Axis direction = Axis.horizontal,
    ConnectedButtonSize size = ConnectedButtonSize.m,
    ConnectedButtonStyle style = ConnectedButtonStyle.tonal,
    bool equalWidth = false,
    double spacing = 2.0,
    double? height,
    double outerCornerSize = 999.0,
    double? innerCornerSize,
    double selectedCornerSize = 999.0,
    double? pressedInnerCornerSize,
    double pressedOuterCornerSize = 12.0,
    bool showSelectedCheckmark = true,
  }) {
    return ConnectedButtonGroup(
      key: key,
      direction: direction,
      size: size,
      style: style,
      equalWidth: equalWidth,
      spacing: spacing,
      height: height,
      outerCornerSize: outerCornerSize,
      innerCornerSize: innerCornerSize,
      selectedCornerSize: selectedCornerSize,
      pressedInnerCornerSize: pressedInnerCornerSize,
      pressedOuterCornerSize: pressedOuterCornerSize,
      showSelectedCheckmark: showSelectedCheckmark,
      items: [
        for (final opt in options)
          ConnectedButtonItem(
            key: opt.key,
            label: opt.label,
            icon: opt.icon,
            tooltip: opt.tooltip,
            selected: selected.contains(opt.value),
            enabled: opt.enabled,
            onPressed: opt.enabled
                ? () {
                    final next = Set<T>.of(selected);
                    if (next.contains(opt.value)) {
                      if (next.length > 1 || emptySelectionAllowed) {
                        next.remove(opt.value);
                      }
                    } else {
                      next.add(opt.value);
                    }
                    onChanged(next);
                  }
                : null,
          ),
      ],
    );
  }

  final List<ConnectedButtonItem> items;
  final Axis direction;
  final ConnectedButtonSize size;
  final ConnectedButtonStyle style;
  final bool equalWidth;
  final double spacing;
  final double? height;
  final double outerCornerSize;
  final double? innerCornerSize;
  final double selectedCornerSize;
  final double? pressedInnerCornerSize;
  final double pressedOuterCornerSize;
  final bool showSelectedCheckmark;

  static ConnectedButtonPosition positionFor(int index, int count) {
    if (count <= 1) return ConnectedButtonPosition.single;
    if (index == 0) return ConnectedButtonPosition.leading;
    if (index == count - 1) return ConnectedButtonPosition.trailing;
    return ConnectedButtonPosition.middle;
  }

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const SizedBox.shrink();
    final effectiveHeight = height ?? size.height;
    final effectiveInner = innerCornerSize ?? size.innerCorner;
    final effectivePressedInner = pressedInnerCornerSize ?? size.pressedCorner;
    final count = items.length;

    final children = <Widget>[];
    for (var i = 0; i < count; i++) {
      if (i > 0 && spacing > 0) {
        children.add(
          direction == Axis.horizontal
              ? SizedBox(width: spacing)
              : SizedBox(height: spacing),
        );
      }
      final item = items[i];
      final pos = positionFor(i, count);
      Widget seg = _ConnectedButtonSegment(
        key: item.key,
        item: item,
        position: pos,
        direction: direction,
        size: size,
        height: effectiveHeight,
        style: style,
        outerCorner: outerCornerSize,
        innerCorner: effectiveInner,
        selectedCorner: selectedCornerSize,
        pressedInnerCorner: effectivePressedInner,
        pressedOuterCorner: pressedOuterCornerSize,
        showSelectedCheckmark: showSelectedCheckmark,
      );
      if (equalWidth && direction == Axis.horizontal) {
        seg = Expanded(child: seg);
      }
      children.add(seg);
    }

    if (direction == Axis.horizontal) {
      return Row(
        mainAxisSize: equalWidth ? MainAxisSize.max : MainAxisSize.min,
        children: children,
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: children,
    );
  }
}

class _ConnectedButtonSegment extends StatefulWidget {
  const _ConnectedButtonSegment({
    super.key,
    required this.item,
    required this.position,
    required this.direction,
    required this.size,
    required this.height,
    required this.style,
    required this.outerCorner,
    required this.innerCorner,
    required this.selectedCorner,
    required this.pressedInnerCorner,
    required this.pressedOuterCorner,
    required this.showSelectedCheckmark,
  });

  final ConnectedButtonItem item;
  final ConnectedButtonPosition position;
  final Axis direction;
  final ConnectedButtonSize size;
  final double height;
  final ConnectedButtonStyle style;
  final double outerCorner;
  final double innerCorner;
  final double selectedCorner;
  final double pressedInnerCorner;
  final double pressedOuterCorner;
  final bool showSelectedCheckmark;

  @override
  State<_ConnectedButtonSegment> createState() =>
      _ConnectedButtonSegmentState();
}

class _ConnectedButtonSegmentState extends State<_ConnectedButtonSegment> {
  bool _pressed = false;
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final item = widget.item;
    final enabled = item.enabled && item.onPressed != null;
    final selected = item.selected;

    final corners =
        item.cornersOverride ??
        ConnectedButtonCorners.resolve(
          position: widget.position,
          direction: widget.direction,
          outerCorner: widget.outerCorner,
          innerCorner: widget.innerCorner,
          selectedCorner: widget.selectedCorner,
          pressedInnerCorner: widget.pressedInnerCorner,
          pressedOuterCorner: widget.pressedOuterCorner,
          selected: selected,
          pressed: enabled && _pressed,
        );
    final radius = corners.toBorderRadius();

    final (Color bg, Color fg, BorderSide side) = switch (widget.style) {
      ConnectedButtonStyle.filled =>
        selected
            ? (scheme.primary, scheme.onPrimary, BorderSide.none)
            : (
                scheme.surfaceContainerHigh,
                scheme.onSurfaceVariant,
                BorderSide.none,
              ),
      ConnectedButtonStyle.tonal =>
        selected
            ? (
                scheme.secondaryContainer,
                scheme.onSecondaryContainer,
                BorderSide.none,
              )
            : (
                scheme.surfaceContainerHigh,
                scheme.onSurfaceVariant,
                BorderSide.none,
              ),
      ConnectedButtonStyle.outlined =>
        selected
            ? (
                scheme.secondaryContainer,
                scheme.onSecondaryContainer,
                BorderSide(color: scheme.outline.withValues(alpha: 0.45)),
              )
            : (
                Colors.transparent,
                scheme.onSurfaceVariant,
                BorderSide(color: scheme.outlineVariant),
              ),
    };

    final effectiveBg = !enabled
        ? scheme.onSurface.withValues(alpha: 0.08)
        : _hovered
        ? Color.alphaBlend(fg.withValues(alpha: 0.08), bg)
        : bg;
    final effectiveFg = enabled ? fg : scheme.onSurface.withValues(alpha: 0.38);

    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;

    final Widget? leadingIcon =
        widget.showSelectedCheckmark && selected && item.icon == null
        ? Icon(Icons.check_rounded, size: widget.size.iconSize)
        : item.icon;

    Widget content = AnimatedContainer(
      duration: duration,
      curve: VenireMotion.fastSpatialCurve,
      height: widget.height,
      padding: EdgeInsets.symmetric(horizontal: widget.size.horizontalPadding),
      decoration: ShapeDecoration(
        color: effectiveBg,
        shape: RoundedRectangleBorder(borderRadius: radius, side: side),
      ),
      child: IconTheme.merge(
        data: IconThemeData(size: widget.size.iconSize, color: effectiveFg),
        child: DefaultTextStyle.merge(
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: widget.size.fontSize,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
            color: effectiveFg,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (leadingIcon != null) ...[
                leadingIcon,
                if (item.label != null) const SizedBox(width: 6),
              ],
              if (item.label != null) Flexible(child: item.label!),
            ],
          ),
        ),
      ),
    );

    content = MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      onEnter: enabled ? (_) => setState(() => _hovered = true) : null,
      onExit: enabled ? (_) => setState(() => _hovered = false) : null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
        onTapUp: enabled ? (_) => setState(() => _pressed = false) : null,
        onTapCancel: enabled ? () => setState(() => _pressed = false) : null,
        onTap: enabled ? item.onPressed : null,
        child: Semantics(
          button: true,
          selected: selected,
          enabled: enabled,
          child: content,
        ),
      ),
    );

    if (item.tooltip != null && item.tooltip!.isNotEmpty) {
      content = Tooltip(message: item.tooltip!, child: content);
    }

    return content;
  }
}
