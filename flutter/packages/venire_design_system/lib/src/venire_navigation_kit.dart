import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show
        M3EButton,
        M3EButtonDecoration,
        M3EButtonShape,
        M3EButtonSize,
        M3EButtonStyle;
import 'package:prism_ui/animated_visibility.dart' as prism_vis;
import 'package:prism_ui/fade_box.dart' as prism_fade;

import 'expressive_control_tokens.dart';
import 'expressive_motion.dart';
import 'expressive_shapes.dart';

/// 通用三形态侧栏枚举（参考 Rossi 侧栏 + Ptilo 双悬浮岛 + Fushi MD3E 分组侧栏），
/// 供 Ptilo、Rossi 与其他 Venire 子项目复用。
enum VenireSidebarMode {
  expressiveRail,
  floatingIslands,
  classicRail;

  VenireSidebarMode get next => switch (this) {
    VenireSidebarMode.expressiveRail => VenireSidebarMode.floatingIslands,
    VenireSidebarMode.floatingIslands => VenireSidebarMode.classicRail,
    VenireSidebarMode.classicRail => VenireSidebarMode.expressiveRail,
  };
}

/// 通用导航分组条目，供 [VenireAdaptiveSidebar] 渲染。
@immutable
class VenireNavItemSpec {
  const VenireNavItemSpec({
    required this.id,
    required this.label,
    required this.icon,
    this.selectedIcon,
    this.group,
    this.badgeText,
  });

  final String id;
  final String label;
  final Widget icon;
  final Widget? selectedIcon;
  final String? group;
  final String? badgeText;
}

/// 跨项目通用侧栏导航项按钮（M3E 胶囊形变 + FlClash `FadeBox` 图标平滑切换）。
class VenireSidebarNavTile extends StatelessWidget {
  const VenireSidebarNavTile({
    super.key,
    required this.label,
    required this.icon,
    required this.selected,
    required this.expanded,
    required this.onTap,
    this.pillStyle = false,
    this.itemHeight = 48.0,
    this.badgeText,
  });

  final String label;
  final Widget icon;
  final bool selected;
  final bool expanded;
  final VoidCallback onTap;
  final bool pillStyle;
  final double itemHeight;
  final String? badgeText;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = selected
        ? (pillStyle ? scheme.primaryContainer : scheme.secondaryContainer)
        : Colors.transparent;
    final fg = selected
        ? (pillStyle ? scheme.onPrimaryContainer : scheme.onSecondaryContainer)
        : scheme.onSurfaceVariant;

    final tile = LayoutBuilder(
      builder: (context, constraints) {
        final showLabel = expanded && constraints.maxWidth >= 110;
        return Padding(
          padding: EdgeInsets.symmetric(
            horizontal: showLabel ? 10 : 0,
            vertical: pillStyle ? 1.5 : 2.5,
          ),
          child: SizedBox(
            width: showLabel ? double.infinity : itemHeight,
            child: M3EButton(
              style: M3EButtonStyle.text,
              shape: M3EButtonShape.square,
              isSelected: selected,
              semanticLabel: label,
              onPressed: onTap,
              size: pillStyle
                  ? M3EButtonSize.sm
                  : M3EButtonSize.sm.copyWith(height: itemHeight),
              decoration: M3EButtonDecoration(
                backgroundColor: WidgetStatePropertyAll(bg),
                foregroundColor: WidgetStatePropertyAll(fg),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                tapTargetSize: venireCompactM3ETapTarget,
                unselectedRadius: VenireShapes.medium,
                selectedRadius: pillStyle
                    ? VenireShapes.full
                    : VenireShapes.large,
              ),
              child: showLabel
                  ? Row(
                      children: [
                        prism_fade.FadeBox(child: icon),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            label,
                            maxLines: 1,
                            overflow: TextOverflow.fade,
                            softWrap: false,
                            style: TextStyle(
                              fontWeight: selected
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                            ),
                          ),
                        ),
                        if (badgeText != null) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: scheme.primary.withValues(alpha: 0.16),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              badgeText!,
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(
                                    color: fg,
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                          ),
                        ],
                      ],
                    )
                  : prism_fade.FadeBox(child: icon),
            ),
          ),
        );
      },
    );

    if (expanded) return tile;
    return Tooltip(
      message: label,
      child: Center(child: tile),
    );
  }
}

/// 跨项目通用自适应侧栏容器，支持 FlClash `AnimatedVisibility.sidebar` 显隐与
/// 临界阻尼弹簧宽度形变，供 Rossi / Ptilo / 未来子项目统一复用。
class VenireAdaptiveSidebar extends StatelessWidget {
  const VenireAdaptiveSidebar({
    super.key,
    required this.items,
    required this.selectedId,
    required this.onSelect,
    this.visible = true,
    this.expanded = true,
    this.collapsedWidth = 80.0,
    this.expandedWidth = 228.0,
    this.mode = VenireSidebarMode.expressiveRail,
    this.header,
    this.footer,
  });

  final List<VenireNavItemSpec> items;
  final String selectedId;
  final ValueChanged<String> onSelect;
  final bool visible;
  final bool expanded;
  final double collapsedWidth;
  final double expandedWidth;
  final VenireSidebarMode mode;
  final Widget? header;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final targetWidth = expanded ? expandedWidth : collapsedWidth;
    final pillStyle = mode == VenireSidebarMode.expressiveRail;

    final rail = AnimatedContainer(
      duration: VenireMotion.sidebarTransition,
      curve: VenireMotion.standardSpatialCurve,
      width: targetWidth,
      decoration: mode == VenireSidebarMode.floatingIslands
          ? BoxDecoration(
              color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
              borderRadius: VenireShapes.islandRadius,
              boxShadow: [
                BoxShadow(
                  color: scheme.shadow.withValues(alpha: 0.08),
                  blurRadius: 12,
                  offset: const Offset(0, 3),
                ),
              ],
            )
          : BoxDecoration(color: scheme.surfaceContainer),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          if (header != null) header!,
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 4),
              children: _buildGroupedItems(context, pillStyle),
            ),
          ),
          if (footer != null) footer!,
        ],
      ),
    );

    return prism_vis.AnimatedVisibility.sidebar(
      visible: visible,
      child: mode == VenireSidebarMode.floatingIslands
          ? Padding(padding: const EdgeInsets.all(16), child: rail)
          : rail,
    );
  }

  List<Widget> _buildGroupedItems(BuildContext context, bool pillStyle) {
    final scheme = Theme.of(context).colorScheme;
    final widgets = <Widget>[];
    String? lastGroup;

    for (final item in items) {
      if (item.group != null && item.group != lastGroup) {
        lastGroup = item.group;
        widgets.add(
          LayoutBuilder(
            builder: (context, constraints) {
              if (!expanded || constraints.maxWidth < 120) {
                return Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 22,
                    vertical: 6,
                  ),
                  child: Divider(
                    height: 1,
                    color: scheme.outlineVariant.withValues(alpha: 0.4),
                  ),
                );
              }
              return Padding(
                padding: const EdgeInsets.fromLTRB(18, 6, 14, 4),
                child: Text(
                  item.group!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.78),
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.4,
                  ),
                ),
              );
            },
          ),
        );
      }

      final isSelected = item.id == selectedId;
      widgets.add(
        VenireSidebarNavTile(
          label: item.label,
          icon: KeyedSubtree(
            key: ValueKey('${item.id}:$isSelected'),
            child: isSelected ? (item.selectedIcon ?? item.icon) : item.icon,
          ),
          selected: isSelected,
          expanded: expanded,
          pillStyle: pillStyle,
          badgeText: item.badgeText,
          onTap: () => onSelect(item.id),
        ),
      );
    }

    return widgets;
  }
}
