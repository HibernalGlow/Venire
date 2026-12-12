import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 1:1 对齐 Ptilo `PtiloSidebarWorkspaceBubbles.kt`（M3E 表现力升级版）：
/// - 桌面/平板左侧导航栏内嵌最多 3 个气泡（宽栏采用 `VenireInteractiveSurface` 超椭圆卡片 + 关闭按钮，窄栏采用紧凑头像+角标）；
/// - 复用 `WorkspaceBubbleAvatar` 完整支持真实头像图片、小说进度环、特殊界面叶片形、休眠透明度；
/// - 超出数量或点击「+N 展开 / 悬浮栏」时在侧栏旁展开完整悬浮气泡栏。
class SidebarWorkspaceBubbles extends StatelessWidget {
  const SidebarWorkspaceBubbles({
    super.key,
    required this.controller,
    required this.sidebarExpanded,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    this.maxInline = 3,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool sidebarExpanded;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final int maxInline;
  final BubbleAvatarImageBuilder? imageBuilder;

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
              VenireDivider(
                height: 12,
                color: scheme.outlineVariant.withValues(alpha: 0.55),
              ),
              if (sidebarExpanded)
                LayoutBuilder(
                  builder: (context, constraints) {
                    if (constraints.maxWidth < 120) {
                      return const SizedBox.shrink();
                    }
                    return Padding(
                      padding: const EdgeInsets.only(
                        left: 4,
                        right: 4,
                        bottom: 6,
                      ),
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
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          if (overflowCount > 0) ...[
                            const SizedBox(width: 4),
                            VenireInteractiveSurface(
                              radius: VenireShapes.full,
                              pressedRadius: VenireShapes.small,
                              color: isExpandedBar
                                  ? scheme.primaryContainer
                                  : scheme.surfaceContainerHigh,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              onTap: controller.toggleBarExpanded,
                              child: Text(
                                '+$overflowCount 展开',
                                style: textTheme.labelSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: isExpandedBar
                                      ? scheme.onPrimaryContainer
                                      : scheme.onSurfaceVariant,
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
                  imageBuilder: imageBuilder,
                ),
                const SizedBox(height: 6),
              ],
              if (!sidebarExpanded && (overflowCount > 0 || items.length > 1))
                VenireInteractiveSurface(
                  radius: VenireShapes.full,
                  pressedRadius: VenireShapes.small,
                  color: isExpandedBar
                      ? scheme.primary
                      : scheme.secondaryContainer,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  onTap: controller.toggleBarExpanded,
                  child: Text(
                    overflowCount > 0 ? '+$overflowCount' : '•••',
                    style: textTheme.labelSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: isExpandedBar
                          ? scheme.onPrimary
                          : scheme.onSecondaryContainer,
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
    this.imageBuilder,
  });

  final WorkspaceBubbleItem item;
  final bool selected;
  final bool sidebarExpanded;
  final VoidCallback onSelect;
  final VoidCallback onDismiss;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return LayoutBuilder(
      builder: (context, constraints) {
        final showExpandedRow = sidebarExpanded && constraints.maxWidth >= 120;
        if (!showExpandedRow) {
          return _wrapDrag(
            VenireElasticPress(
              child: SizedBox(
                width: 44,
                height: 44,
                child: InkWell(
                  borderRadius: BorderRadius.circular(item.isSquare ? 12 : 999),
                  onTap: onSelect,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      WorkspaceBubbleAvatar(
                        workspace: item,
                        selected: selected,
                        size: 38,
                        imageBuilder: imageBuilder,
                      ),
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
                                fontWeight: FontWeight.w800,
                                color: scheme.onTertiary,
                              ),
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

        return _wrapDrag(
          VenireInteractiveSurface(
            radius: selected ? VenireShapes.medium : VenireShapes.full,
            pressedRadius: VenireShapes.small,
            color: selected
                ? scheme.primaryContainer
                : scheme.surfaceContainerHigh,
            side: selected
                ? BorderSide(color: scheme.primary.withValues(alpha: 0.35))
                : BorderSide.none,
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            onTap: onSelect,
            child: Row(
              children: [
                WorkspaceBubbleAvatar(
                  workspace: item,
                  selected: selected,
                  size: 30,
                  imageBuilder: imageBuilder,
                ),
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
                          fontWeight: selected
                              ? FontWeight.w700
                              : FontWeight.w600,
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
                  icon: const GlyphIcon(AppGlyphs.close, size: 15),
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
        );
      },
    );
  }

  Widget _wrapDrag(Widget child) {
    return WorkspaceBubbleDragDismiss(
      key: ValueKey('sidebar_workspace_bubble_${item.workspaceId}'),
      direction: WorkspaceBubbleDismissDirection.left,
      onDismiss: onDismiss,
      feedbackBuilder: (_) => WorkspaceBubbleTile(
        workspace: item,
        selected: selected,
        showInstanceBadge: false,
        onTap: () {},
        imageBuilder: imageBuilder,
      ),
      child: child,
    );
  }
}
