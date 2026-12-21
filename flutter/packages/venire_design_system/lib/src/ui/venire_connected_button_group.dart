import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show M3EShapeClipper, M3EShapeKind;

import '../expressive_motion.dart';
import '../venire_more_menu.dart';

import 'package:venire_design_system/icons.dart';

part 'venire_connected_button_models.dart';

/// Material 3 Expressive **Connected Button Group**（独立形状布局系统，Venire 全项目共用）。
///
/// 核心规范：
/// - 自动按 `count` 与 `index` 推导 `Single / Leading / Middle / Trailing` 四种拓扑位置；
/// - 四角圆角独立建模（[ConnectedButtonCorners]），外侧饱满圆润、内侧连接边收缩为 `innerCornerSize`；
/// - 选中态（Selected）与按压态（Pressed）均参与连续圆角形变动画，且按压态优先于选中态；
/// - 支持横向 / 纵向、自适应宽度 / 等宽、XS~XL 五档尺寸、Filled / Tonal / Outlined 样式、
///   单选 / 多选 / 普通动作组、长按（`onLongPress`）、锚定菜单项（`menuItemsBuilder`），
///   以及内置溢出折叠（`maxVisibleItems` / `autoOverflow` / `overflowMenuItems`）。
class ConnectedButtonGroup extends StatelessWidget {
  const ConnectedButtonGroup({
    super.key,
    required this.items,
    this.direction = Axis.horizontal,
    this.size = ConnectedButtonSize.m,
    this.style = ConnectedButtonStyle.tonal,
    this.displayMode = ConnectedButtonDisplayMode.expanded,
    this.collapseLabelsOnOverflow = true,
    this.equalWidth = false,
    this.spacing = 2.0,
    this.height,
    this.outerCornerSize = 999.0,
    this.innerCornerSize,
    this.selectedCornerSize = 999.0,
    this.pressedInnerCornerSize,
    this.pressedOuterCornerSize = 12.0,
    this.showSelectedCheckmark = false,
    this.maxVisibleItems,
    this.autoOverflow = false,
    this.minOverflowItemWidth,
    this.overflowMenuItems = const [],
    this.overflowKey,
    this.overflowTooltip = '更多',
    this.overflowIcon = Icons.more_horiz_rounded,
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
    ConnectedButtonDisplayMode displayMode =
        ConnectedButtonDisplayMode.expanded,
    bool collapseLabelsOnOverflow = true,
    bool equalWidth = false,
    double spacing = 2.0,
    double? height,
    double outerCornerSize = 999.0,
    double? innerCornerSize,
    double selectedCornerSize = 999.0,
    double? pressedInnerCornerSize,
    double pressedOuterCornerSize = 12.0,
    bool showSelectedCheckmark = false,
    int? maxVisibleItems,
    bool autoOverflow = false,
    double? minOverflowItemWidth,
    List<VenireMoreMenuItem> overflowMenuItems = const [],
    Key? overflowKey,
    String overflowTooltip = '更多',
    IconData overflowIcon = Icons.more_horiz_rounded,
  }) {
    return ConnectedButtonGroup(
      key: key,
      direction: direction,
      size: size,
      style: style,
      displayMode: displayMode,
      collapseLabelsOnOverflow: collapseLabelsOnOverflow,
      equalWidth: equalWidth,
      spacing: spacing,
      height: height,
      outerCornerSize: outerCornerSize,
      innerCornerSize: innerCornerSize,
      selectedCornerSize: selectedCornerSize,
      pressedInnerCornerSize: pressedInnerCornerSize,
      pressedOuterCornerSize: pressedOuterCornerSize,
      showSelectedCheckmark: showSelectedCheckmark,
      maxVisibleItems: maxVisibleItems,
      autoOverflow: autoOverflow,
      minOverflowItemWidth: minOverflowItemWidth,
      overflowMenuItems: overflowMenuItems,
      overflowKey: overflowKey,
      overflowTooltip: overflowTooltip,
      overflowIcon: overflowIcon,
      items: [
        for (final opt in options)
          ConnectedButtonItem(
            key: opt.key,
            label: opt.label,
            icon: opt.icon,
            tooltip: opt.tooltip,
            overflowLabel: opt.overflowLabel,
            selected: opt.value == selected,
            enabled: opt.enabled,
            onPressed: opt.enabled ? () => onChanged(opt.value) : null,
            onLongPress: opt.enabled ? opt.onLongPress : null,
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
    ConnectedButtonDisplayMode displayMode =
        ConnectedButtonDisplayMode.expanded,
    bool collapseLabelsOnOverflow = true,
    bool equalWidth = false,
    double spacing = 2.0,
    double? height,
    double outerCornerSize = 999.0,
    double? innerCornerSize,
    double selectedCornerSize = 999.0,
    double? pressedInnerCornerSize,
    double pressedOuterCornerSize = 12.0,
    bool showSelectedCheckmark = true,
    int? maxVisibleItems,
    bool autoOverflow = false,
    double? minOverflowItemWidth,
    List<VenireMoreMenuItem> overflowMenuItems = const [],
    Key? overflowKey,
    String overflowTooltip = '更多',
    IconData overflowIcon = Icons.more_horiz_rounded,
  }) {
    return ConnectedButtonGroup(
      key: key,
      direction: direction,
      size: size,
      style: style,
      displayMode: displayMode,
      collapseLabelsOnOverflow: collapseLabelsOnOverflow,
      equalWidth: equalWidth,
      spacing: spacing,
      height: height,
      outerCornerSize: outerCornerSize,
      innerCornerSize: innerCornerSize,
      selectedCornerSize: selectedCornerSize,
      pressedInnerCornerSize: pressedInnerCornerSize,
      pressedOuterCornerSize: pressedOuterCornerSize,
      showSelectedCheckmark: showSelectedCheckmark,
      maxVisibleItems: maxVisibleItems,
      autoOverflow: autoOverflow,
      minOverflowItemWidth: minOverflowItemWidth,
      overflowMenuItems: overflowMenuItems,
      overflowKey: overflowKey,
      overflowTooltip: overflowTooltip,
      overflowIcon: overflowIcon,
      items: [
        for (final opt in options)
          ConnectedButtonItem(
            key: opt.key,
            label: opt.label,
            icon: opt.icon,
            tooltip: opt.tooltip,
            overflowLabel: opt.overflowLabel,
            selected: selected.contains(opt.value),
            enabled: opt.enabled,
            onLongPress: opt.enabled ? opt.onLongPress : null,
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
  final ConnectedButtonDisplayMode displayMode;

  /// 水平且有界宽度不足以完整展示文字时，自动折叠为仅图标显示（仅当带文字的项均有图标时生效）。
  final bool collapseLabelsOnOverflow;
  final bool equalWidth;
  final double spacing;
  final double? height;
  final double outerCornerSize;
  final double? innerCornerSize;
  final double selectedCornerSize;
  final double? pressedInnerCornerSize;
  final double pressedOuterCornerSize;
  final bool showSelectedCheckmark;

  /// 最多直接显示的连接按钮数；超出部分自动折叠到尾部 `⋯` 连接按钮菜单中。
  final int? maxVisibleItems;

  /// 开启后在水平且有界宽度下自动根据容器宽度计算可容纳的按钮数量，超出部分折叠进尾部 `⋯` 菜单。
  final bool autoOverflow;

  /// 供 `autoOverflow` 估算每颗按钮最小宽度（未指定时图标按钮按 `height + 6`，带文案按钮按 `88`）。
  final double? minOverflowItemWidth;

  /// 始终附着在尾部 `⋯` 菜单中的低频附加操作（非空时即使主按钮未溢出也会显示尾部 `⋯` 段）。
  final List<VenireMoreMenuItem> overflowMenuItems;

  final Key? overflowKey;
  final String overflowTooltip;
  final IconData overflowIcon;

  static ConnectedButtonPosition positionFor(int index, int count) {
    if (count <= 1) return ConnectedButtonPosition.single;
    if (index == 0) return ConnectedButtonPosition.leading;
    if (index == count - 1) return ConnectedButtonPosition.trailing;
    return ConnectedButtonPosition.middle;
  }

  static String? _extractPlainLabel(ConnectedButtonItem item) {
    if (item.overflowLabel != null && item.overflowLabel!.trim().isNotEmpty) {
      return item.overflowLabel!.trim();
    }
    final label = item.label;
    if (label is Text) {
      final data = label.data ?? label.textSpan?.toPlainText() ?? '';
      if (data.trim().isNotEmpty) return data.trim();
    }
    return null;
  }

  static String _resolveOverflowLabel(ConnectedButtonItem item) {
    final plain = _extractPlainLabel(item);
    if (plain != null) return plain;
    if (item.tooltip != null && item.tooltip!.trim().isNotEmpty) {
      return item.tooltip!.trim();
    }
    return '操作';
  }

  static bool _shouldShowLabel(
    ConnectedButtonItem item,
    ConnectedButtonDisplayMode mode,
  ) {
    if (item.label == null) return false;
    if (item.icon == null) return true;
    return switch (mode) {
      ConnectedButtonDisplayMode.expanded => true,
      ConnectedButtonDisplayMode.iconOnly => false,
      ConnectedButtonDisplayMode.selectedLabel => item.selected,
    };
  }

  bool _canCollapseLabels(List<ConnectedButtonItem> displayItems) {
    if (!collapseLabelsOnOverflow ||
        direction != Axis.horizontal ||
        displayMode == ConnectedButtonDisplayMode.iconOnly) {
      return false;
    }
    var hasCollapsibleLabel = false;
    for (final item in displayItems) {
      if (item.label != null) {
        if (item.icon == null) return false;
        if (_shouldShowLabel(item, displayMode)) {
          hasCollapsibleLabel = true;
        }
      }
    }
    return hasCollapsibleLabel;
  }

  double _estimateSegmentWidth(
    BuildContext context,
    ConnectedButtonItem item,
    ConnectedButtonDisplayMode mode,
    double effectiveHeight,
  ) {
    final showLabel = _shouldShowLabel(item, mode);
    final hasLeadingIcon =
        item.icon != null || (showSelectedCheckmark && item.selected);
    final isIconOnly = !showLabel && hasLeadingIcon;
    final horizontalPad = isIconOnly
        ? ((effectiveHeight - size.iconSize) / 2).clamp(8.0, 14.0)
        : size.horizontalPadding;
    if (isIconOnly) return horizontalPad * 2 + size.iconSize;
    double labelWidth = 64.0;
    final label = item.label;
    if (label is Text) {
      final text = label.data ?? label.textSpan?.toPlainText() ?? '';
      if (text.isEmpty) {
        labelWidth = 0.0;
      } else {
        final painter = TextPainter(
          text: TextSpan(
            text: text,
            style: DefaultTextStyle.of(context).style
                .merge(
                  TextStyle(
                    fontSize: size.fontSize,
                    fontWeight: item.selected
                        ? FontWeight.w700
                        : FontWeight.w600,
                  ),
                )
                .merge(label.style),
          ),
          maxLines: 1,
          textDirection: Directionality.of(context),
          textScaler: MediaQuery.textScalerOf(context),
        )..layout();
        labelWidth = painter.width;
      }
    }
    return horizontalPad * 2 +
        (hasLeadingIcon ? size.iconSize + 6.0 : 0.0) +
        labelWidth +
        2.0;
  }

  double _estimateGroupWidth(
    BuildContext context,
    List<ConnectedButtonItem> displayItems,
    ConnectedButtonDisplayMode mode,
    double effectiveHeight,
  ) {
    if (displayItems.isEmpty) return 0.0;
    var total = 0.0;
    for (final item in displayItems) {
      total += _estimateSegmentWidth(context, item, mode, effectiveHeight);
    }
    if (displayItems.length > 1) {
      total += (displayItems.length - 1) * spacing;
    }
    return total;
  }

  List<ConnectedButtonItem> _resolveDisplayItems(int? visibleCap) {
    final hasExtra = overflowMenuItems.isNotEmpty;
    if (visibleCap == null && !hasExtra) return items;

    final cap = visibleCap == null
        ? items.length
        : visibleCap.clamp(0, items.length);
    final overflowed = cap < items.length
        ? items.sublist(cap)
        : const <ConnectedButtonItem>[];
    if (overflowed.isEmpty && !hasExtra) return items;

    final visible = items.sublist(0, cap);
    final anyOverflowSelected = overflowed.any((e) => e.selected);
    final overflowSegment = ConnectedButtonItem(
      key: overflowKey,
      icon: VenireAutoGlyphIcon.fromIconData(overflowIcon),
      tooltip: overflowTooltip,
      selected: anyOverflowSelected,
      menuItemsBuilder: (popupContext) {
        final menu = <VenireMoreMenuItem>[];
        for (final item in overflowed) {
          if (item.menuItemsBuilder != null) {
            final nested = item.menuItemsBuilder!(popupContext);
            if (nested.isNotEmpty) {
              menu.add(
                VenireMoreMenuItem(
                  key: nested.first.key,
                  label: nested.first.label,
                  icon: nested.first.icon,
                  glyph: nested.first.glyph,
                  leading: nested.first.leading,
                  subtitle: nested.first.subtitle,
                  detail: nested.first.detail,
                  onPressed: nested.first.onPressed,
                  danger: nested.first.danger,
                  checked: nested.first.checked,
                  dividerBefore: menu.isNotEmpty,
                  sectionTitle: _resolveOverflowLabel(item),
                  subItems: nested.first.subItems,
                ),
              );
              menu.addAll(nested.skip(1));
            }
          } else {
            menu.add(
              VenireMoreMenuItem(
                key: item.key,
                leading: item.icon,
                label: _resolveOverflowLabel(item),
                checked: item.selected ? true : null,
                onPressed: item.enabled ? item.onPressed : null,
              ),
            );
          }
        }
        if (overflowMenuItems.isNotEmpty) {
          for (var i = 0; i < overflowMenuItems.length; i++) {
            final extra = overflowMenuItems[i];
            menu.add(
              i == 0 && menu.isNotEmpty && !extra.dividerBefore
                  ? VenireMoreMenuItem(
                      key: extra.key,
                      label: extra.label,
                      icon: extra.icon,
                      glyph: extra.glyph,
                      leading: extra.leading,
                      subtitle: extra.subtitle,
                      detail: extra.detail,
                      onPressed: extra.onPressed,
                      danger: extra.danger,
                      checked: extra.checked,
                      dividerBefore: true,
                      sectionTitle: extra.sectionTitle,
                    )
                  : extra,
            );
          }
        }
        return menu;
      },
    );
    return [...visible, overflowSegment];
  }

  Widget _buildGroup(
    List<ConnectedButtonItem> displayItems,
    ConnectedButtonDisplayMode effectiveMode,
  ) {
    if (displayItems.isEmpty) return const SizedBox.shrink();
    final effectiveHeight = height ?? size.height;
    final effectiveInner = innerCornerSize ?? size.innerCorner;
    final effectivePressedInner = pressedInnerCornerSize ?? size.pressedCorner;
    final count = displayItems.length;

    final children = <Widget>[];
    for (var i = 0; i < count; i++) {
      if (i > 0 && spacing > 0) {
        children.add(
          direction == Axis.horizontal
              ? SizedBox(width: spacing)
              : SizedBox(height: spacing),
        );
      }
      final item = displayItems[i];
      final pos = positionFor(i, count);
      Widget seg = _ConnectedButtonSegment(
        key: item.key,
        item: item,
        position: pos,
        direction: direction,
        size: size,
        height: effectiveHeight,
        style: style,
        showLabel: _shouldShowLabel(item, effectiveMode),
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

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty && overflowMenuItems.isEmpty) {
      return const SizedBox.shrink();
    }
    final initialDisplayItems = _resolveDisplayItems(maxVisibleItems);
    final canCollapse = _canCollapseLabels(initialDisplayItems);
    if (direction != Axis.horizontal || (!autoOverflow && !canCollapse)) {
      return _buildGroup(initialDisplayItems, displayMode);
    }
    final effectiveHeight = height ?? size.height;
    final overflowBtnWidth = effectiveHeight + 6.0;

    return LayoutBuilder(
      builder: (context, constraints) {
        if (!constraints.hasBoundedWidth || !constraints.maxWidth.isFinite) {
          return _buildGroup(initialDisplayItems, displayMode);
        }
        final available = constraints.maxWidth;
        var effectiveMode = displayMode;
        if (canCollapse) {
          final estimated = _estimateGroupWidth(
            context,
            initialDisplayItems,
            effectiveMode,
            effectiveHeight,
          );
          if (estimated > available) {
            effectiveMode = ConnectedButtonDisplayMode.iconOnly;
          }
        }
        if (!autoOverflow) {
          return _buildGroup(initialDisplayItems, effectiveMode);
        }
        final hasVisibleLabels = items.any(
          (e) => _shouldShowLabel(e, effectiveMode),
        );
        final itemWidthBudget =
            minOverflowItemWidth ??
            (hasVisibleLabels ? 88.0 : effectiveHeight + 6.0);
        final totalSlotsIfNoOverflow =
            items.length + (overflowMenuItems.isNotEmpty ? 1 : 0);
        final estimatedFull =
            items.length * itemWidthBudget +
            (overflowMenuItems.isNotEmpty ? overflowBtnWidth : 0.0) +
            (totalSlotsIfNoOverflow > 1
                ? (totalSlotsIfNoOverflow - 1) * spacing
                : 0.0);

        int? cap = maxVisibleItems;
        if (estimatedFull > available) {
          final budgetForPrimary = (available - overflowBtnWidth - spacing)
              .clamp(0.0, double.infinity);
          final fitCount =
              ((budgetForPrimary + spacing) / (itemWidthBudget + spacing))
                  .floor()
                  .clamp(1, items.length);
          cap = cap == null ? fitCount : (fitCount < cap ? fitCount : cap);
        }
        return _buildGroup(_resolveDisplayItems(cap), effectiveMode);
      },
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
    required this.showLabel,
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
  final bool showLabel;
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
  bool _focused = false;

  Rect? _anchorRect() {
    if (!mounted) return null;
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize || !box.attached) return null;
    final topLeft = box.localToGlobal(Offset.zero);
    return topLeft & box.size;
  }

  void _handleTap() {
    final item = widget.item;
    if (item.menuItemsBuilder != null) {
      final menuItems = item.menuItemsBuilder!(context);
      if (menuItems.isEmpty) return;
      showVenireAnchoredMenu(
        context: context,
        anchorOf: _anchorRect,
        items: menuItems,
      );
      return;
    }
    item.onPressed?.call();
  }

  VoidCallback? _resolveLongPress(bool enabled) {
    if (!enabled) return null;
    final item = widget.item;
    if (item.onLongPressAnchored != null) {
      return () {
        setState(() => _pressed = false);
        item.onLongPressAnchored!(_anchorRect);
      };
    }
    return item.onLongPress;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final item = widget.item;
    final enabled =
        item.enabled &&
        (item.onPressed != null || item.menuItemsBuilder != null);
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
          hovered: enabled && _hovered,
        );
    final radius = corners.toBorderRadius();

    final (Color bg, Color fg, BorderSide side) = item.expressiveShape != null
        ? selected || (enabled && _pressed)
              ? (scheme.primary, scheme.onPrimary, BorderSide.none)
              : _hovered
              ? (
                  scheme.secondaryContainer,
                  scheme.onSecondaryContainer,
                  BorderSide.none,
                )
              : (
                  scheme.primaryContainer,
                  scheme.onPrimaryContainer,
                  BorderSide.none,
                )
        : switch (widget.style) {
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
        : (item.expressiveShape == null && _hovered)
        ? Color.alphaBlend(fg.withValues(alpha: 0.08), bg)
        : bg;
    final effectiveFg = enabled ? fg : scheme.onSurface.withValues(alpha: 0.38);

    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;

    final Widget? leadingIcon =
        widget.showSelectedCheckmark && selected && item.icon == null
        ? GlyphIcon(AppGlyphs.check, size: widget.size.iconSize)
        : item.icon;
    final effectiveShowLabel = widget.showLabel && item.label != null;
    final isIconOnly = !effectiveShowLabel && leadingIcon != null;
    final useExpressivePolygon = item.expressiveShape != null && isIconOnly;
    final horizontalPad = useExpressivePolygon
        ? 0.0
        : isIconOnly
        ? ((widget.height - widget.size.iconSize) / 2).clamp(8.0, 14.0)
        : widget.size.horizontalPadding;
    final OutlinedBorder segmentShape = useExpressivePolygon
        ? _M3EButtonShapeBorder(kind: item.expressiveShape!, side: side)
        : item.expressiveShape != null
        ? RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(widget.height * 0.42),
            side: side,
          )
        : RoundedRectangleBorder(borderRadius: radius, side: side);

    Widget content = SizedBox(
      width: useExpressivePolygon ? widget.height : null,
      height: widget.height,
      child: AnimatedContainer(
        duration: duration,
        curve: VenireMotion.fastSpatialCurve,
        decoration: ShapeDecoration(color: effectiveBg, shape: segmentShape),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: horizontalPad),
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
                    if (effectiveShowLabel) const SizedBox(width: 6),
                  ],
                  if (effectiveShowLabel) Flexible(child: item.label!),
                ],
              ),
            ),
          ),
        ),
      ),
    );

    content = FocusableActionDetector(
      enabled: enabled,
      onShowFocusHighlight: (focused) => setState(() => _focused = focused),
      actions: {
        ActivateIntent: CallbackAction<ActivateIntent>(
          onInvoke: (_) => _handleTap(),
        ),
      },
      mouseCursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      onShowHoverHighlight: (hovered) => setState(() => _hovered = hovered),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
        onTapUp: enabled ? (_) => setState(() => _pressed = false) : null,
        onTapCancel: enabled ? () => setState(() => _pressed = false) : null,
        onTap: enabled ? _handleTap : null,
        onLongPress: _resolveLongPress(enabled),
        // 桌面端右键与长按等价：同样唤出锚定浮层 / 长按动作。
        onSecondaryTap: _resolveLongPress(enabled),
        child: Semantics(
          button: true,
          selected: selected,
          enabled: enabled,
          child: Material(
            type: MaterialType.transparency,
            shape: _focused && enabled
                ? segmentShape.copyWith(
                    side: BorderSide(color: scheme.primary, width: 2),
                  )
                : null,
            child: content,
          ),
        ),
      ),
    );

    final tooltipMessage = (item.tooltip != null && item.tooltip!.isNotEmpty)
        ? item.tooltip!
        : (!effectiveShowLabel
              ? ConnectedButtonGroup._extractPlainLabel(item)
              : null);
    if (tooltipMessage != null && tooltipMessage.isNotEmpty) {
      content = Tooltip(message: tooltipMessage, child: content);
    }

    return MergeSemantics(child: content);
  }
}

/// 将 [M3EShapeKind] 归一化单位路径封装为 [OutlinedBorder]，供连接按钮组单颗按钮按需开启表达性形状。
class _M3EButtonShapeBorder extends OutlinedBorder {
  const _M3EButtonShapeBorder({required this.kind, super.side});

  final M3EShapeKind kind;

  static final Map<M3EShapeKind, Path> _unitPaths = <M3EShapeKind, Path>{};

  static Path _unitPath(M3EShapeKind kind) => _unitPaths.putIfAbsent(
    kind,
    () => M3EShapeClipper(kind).getClip(const Size.square(1)),
  );

  Path _resolvePath(Rect rect) {
    final unit = _unitPath(kind);
    return unit
        .transform(
          Matrix4.diagonal3Values(rect.width, rect.height, 1.0).storage,
        )
        .shift(rect.topLeft);
  }

  @override
  OutlinedBorder copyWith({BorderSide? side}) =>
      _M3EButtonShapeBorder(kind: kind, side: side ?? this.side);

  @override
  ShapeBorder scale(double t) =>
      _M3EButtonShapeBorder(kind: kind, side: side.scale(t));

  @override
  Path getInnerPath(Rect rect, {TextDirection? textDirection}) =>
      _resolvePath(rect.deflate(side.strokeInset));

  @override
  Path getOuterPath(Rect rect, {TextDirection? textDirection}) =>
      _resolvePath(rect);

  @override
  void paint(Canvas canvas, Rect rect, {TextDirection? textDirection}) {
    if (side.style == BorderStyle.none || side.width <= 0) return;
    final path = _resolvePath(rect.deflate(side.strokeInset));
    canvas.drawPath(path, side.toPaint());
  }

  @override
  bool operator ==(Object other) =>
      other is _M3EButtonShapeBorder &&
      other.kind == kind &&
      other.side == side;

  @override
  int get hashCode => Object.hash(kind, side);
}
