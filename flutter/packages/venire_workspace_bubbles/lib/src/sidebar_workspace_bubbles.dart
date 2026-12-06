import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';

/// 1:1 对齐 Ptilo `PtiloSidebarWorkspaceBubbles.kt`：
/// - 桌面/平板左侧导航栏内嵌最多 3 个气泡（宽栏显示头像+昵称+副标题+关闭按钮，窄栏显示紧凑头像+角标）；
/// - 超出数量或点击「+N 展开 / 悬浮栏」时在侧栏旁展开完整悬浮气泡栏。
class SidebarWorkspaceBubbles extends StatelessWidget {
  const SidebarWorkspaceBubbles({
    super.key,
    required this.controller,
    required this.sidebarExpanded,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    this.maxInline = 3,
  });

  final WorkspaceBubbleController controller;
  final bool sidebarExpanded;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final int maxInline;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final items = controller.workspaces;
        if (items.isEmpty) return const SizedBox.shrink();

        final inlineItems = items.take(maxInline).toList(growable: false);
        final overflowCount = (items.length - inlineItems.length).clamp(0, 999);
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final isExpandedBar =
            controller.barState == BubbleBarVisualState.expanded;

        return Padding(
          padding: EdgeInsets.symmetric(
            horizontal: sidebarExpanded ? 12 : 8,
            vertical: 6,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Divider(
                height: 12,
                color: scheme.outlineVariant.withValues(alpha: 0.6),
              ),
              if (sidebarExpanded)
                LayoutBuilder(
                  builder: (context, constraints) {
                    if (constraints.maxWidth < 120) {
                      return const SizedBox.shrink();
                    }
                    return Padding(
                      padding: const EdgeInsets.only(left: 4, right: 4, bottom: 6),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              '工作区气泡 (${items.length})',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                          if (overflowCount > 0) ...[
                            const SizedBox(width: 4),
                            InkWell(
                              borderRadius: BorderRadius.circular(
                                VenireShapes.full,
                              ),
                              onTap: controller.toggleBarExpanded,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: isExpandedBar
                                      ? scheme.primaryContainer
                                      : scheme.surfaceContainerHigh,
                                  borderRadius: BorderRadius.circular(
                                    VenireShapes.full,
                                  ),
                                ),
                                child: Text(
                                  '+$overflowCount 展开',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: isExpandedBar
                                        ? scheme.onPrimaryContainer
                                        : scheme.onSurfaceVariant,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    );
                  },
                ),
              for (final ws in inlineItems) ...[
                _BubbleInlineEntry(
                  item: ws,
                  selected:
                      controller.isWorkspaceFocused &&
                      ws.workspaceId == controller.selectedWorkspaceId,
                  sidebarExpanded: sidebarExpanded,
                  onSelect: () => onSelectWorkspace(ws.workspaceId),
                  onDismiss: () => onDismissWorkspace(ws.workspaceId),
                ),
                const SizedBox(height: 6),
              ],
              if (!sidebarExpanded && (overflowCount > 0 || items.length > 1))
                InkWell(
                  borderRadius: BorderRadius.circular(VenireShapes.full),
                  onTap: controller.toggleBarExpanded,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: isExpandedBar
                          ? scheme.primary
                          : scheme.secondaryContainer,
                      borderRadius: BorderRadius.circular(VenireShapes.full),
                    ),
                    child: Text(
                      overflowCount > 0 ? '+$overflowCount' : '•••',
                      style: textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: isExpandedBar
                            ? scheme.onPrimary
                            : scheme.onSecondaryContainer,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _BubbleInlineEntry extends StatelessWidget {
  const _BubbleInlineEntry({
    required this.item,
    required this.selected,
    required this.sidebarExpanded,
    required this.onSelect,
    required this.onDismiss,
  });

  final WorkspaceBubbleItem item;
  final bool selected;
  final bool sidebarExpanded;
  final VoidCallback onSelect;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return LayoutBuilder(
      builder: (context, constraints) {
        final showExpandedRow = sidebarExpanded && constraints.maxWidth >= 120;
        if (!showExpandedRow) {
          return SizedBox(
            width: 44,
            height: 44,
            child: InkWell(
              borderRadius: BorderRadius.circular(item.isSquare ? 12 : 999),
              onTap: onSelect,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  _BubbleAvatar(item: item, selected: selected, size: 38),
                  if (item.itemCount > 0)
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 4,
                          vertical: 1,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.tertiary,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '${item.itemCount}',
                          style: textTheme.labelSmall?.copyWith(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: scheme.onTertiary,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          );
        }

        final radius = BorderRadius.circular(
          selected ? VenireShapes.medium : VenireShapes.full,
        );
        return Material(
          color: selected
              ? scheme.primaryContainer
              : scheme.surfaceContainerHigh,
          borderRadius: radius,
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onSelect,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
              child: Row(
                children: [
                  _BubbleAvatar(item: item, selected: selected, size: 30),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          item.displayTitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.labelMedium?.copyWith(
                            color: selected
                                ? scheme.onPrimaryContainer
                                : scheme.onSurface,
                          ),
                        ),
                        if (item.subtitle.isNotEmpty)
                          Text(
                            item.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, size: 16),
                    tooltip: '关闭 ${item.displayTitle} 工作区',
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints.tightFor(
                      width: 24,
                      height: 24,
                    ),
                    onPressed: onDismiss,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _BubbleAvatar extends StatelessWidget {
  const _BubbleAvatar({
    required this.item,
    required this.selected,
    required this.size,
  });

  final WorkspaceBubbleItem item;
  final bool selected;
  final double size;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final radius = BorderRadius.circular(item.isSquare ? 10 : 999);
    final initial = item.displayTitle.isEmpty
        ? '?'
        : item.displayTitle.substring(0, 1).toUpperCase();

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: selected ? scheme.primary : scheme.secondaryContainer,
        borderRadius: radius,
        border: Border.all(
          color: selected ? scheme.primary : scheme.outlineVariant,
          width: selected ? 2 : 1,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        initial,
        style: TextStyle(
          fontSize: size * 0.44,
          fontWeight: FontWeight.w600,
          color: selected ? scheme.onPrimary : scheme.onSecondaryContainer,
        ),
      ),
    );
  }
}
