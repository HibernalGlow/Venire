import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_context_menu.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 1:1 对齐 Ptilo `PtiloSidebarWorkspaceBubbles.kt`（M3E 表现力升级版）：
/// - 桌面/平板左侧导航栏内嵌气泡：
///   - 默认紧凑模式：内嵌最多 3 个气泡，超出点击 `+N` 展开悬浮栏；
///   - 嵌入侧栏模式（[embedFloatingStrip] = true）：把完整可滚气泡切页条与窗口动作组（`+`、全屏/悬浮切换、收起、关闭）直接嵌入左侧栏，悬浮窗口不再重复渲染第二根竖排气泡条；
/// - 复用 `WorkspaceBubbleAvatar` 完整支持真实头像图片、小说进度环、特殊界面叶片形、休眠透明度。
class SidebarWorkspaceBubbles extends StatelessWidget {
  const SidebarWorkspaceBubbles({
    super.key,
    required this.controller,
    required this.sidebarExpanded,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    this.maxInline = 3,
    this.embedFloatingStrip = false,
    this.autoCompactNavEnabled = false,
    this.onToggleAutoCompactNav,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool sidebarExpanded;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final int maxInline;
  final bool embedFloatingStrip;
  final bool autoCompactNavEnabled;
  final VoidCallback? onToggleAutoCompactNav;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final items = controller.workspaces;
        if (items.isEmpty) return const SizedBox.shrink();

        if (embedFloatingStrip) {
          return _EmbeddedSidebarBubbleStrip(
            controller: controller,
            sidebarExpanded: sidebarExpanded,
            onSelectWorkspace: onSelectWorkspace,
            onDismissWorkspace: onDismissWorkspace,
            autoCompactNavEnabled: autoCompactNavEnabled,
            onToggleAutoCompactNav: onToggleAutoCompactNav,
            imageBuilder: imageBuilder,
          );
        }

        final inlineItems = items.take(maxInline).toList(growable: false);
        final overflowCount = (items.length - inlineItems.length).clamp(0, 999);
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final isDark = scheme.brightness == Brightness.dark;
        final translucent = VenireSidebarMaterialScope.isTranslucentOf(context);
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
                                  : (translucent
                                        ? scheme.onSurface.withValues(
                                            alpha: isDark ? 0.08 : 0.05,
                                          )
                                        : scheme.surfaceContainerHigh),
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
                  onContextMenu: (pos) => showWorkspaceBubbleContextMenu(
                    context: context,
                    globalPosition: pos,
                    controller: controller,
                    workspace: ws,
                    onSelectWorkspace: onSelectWorkspace,
                    onDismissWorkspace: onDismissWorkspace,
                    axis: BubbleMenuAxis.vertical,
                  ),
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

/// 嵌入左侧导航栏的完整气泡切页条与窗口操作组（支持收起态窄栏与展开态宽栏）。
class _EmbeddedSidebarBubbleStrip extends StatelessWidget {
  const _EmbeddedSidebarBubbleStrip({
    required this.controller,
    required this.sidebarExpanded,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    this.autoCompactNavEnabled = false,
    this.onToggleAutoCompactNav,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool sidebarExpanded;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final bool autoCompactNavEnabled;
  final VoidCallback? onToggleAutoCompactNav;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final items = controller.workspaces;
    final focused = controller.isWorkspaceFocused;
    final isFloating = controller.windowMode == WorkspaceWindowMode.floating;
    final activeId = controller.activeWorkspace?.workspaceId;
    final viewportHeight = MediaQuery.sizeOf(context).height;
    final maxListHeight = (viewportHeight * 0.36).clamp(112.0, 320.0);

    final actionItems = <ConnectedButtonItem>[
      ConnectedButtonItem(
        key: const ValueKey('sidebar_strip_add_feed'),
        tooltip: '回到主界面添加气泡',
        icon: const GlyphIcon(AppGlyphs.add, size: 17),
        onPressed: controller.collapseToFeed,
      ),
      ConnectedButtonItem(
        key: const ValueKey('sidebar_strip_toggle_floating'),
        tooltip: isFloating ? '切换为独占全屏' : '切换为悬浮窗口',
        selected: isFloating,
        icon: isFloating
            ? const GlyphIcon(AppGlyphs.openInFull, size: 16)
            : const VenireAutoGlyphIcon.fromIconData(
                Icons.picture_in_picture_alt_rounded,
                size: 16,
              ),
        onPressed: controller.toggleFloatingMode,
      ),
      ConnectedButtonItem(
        key: const ValueKey('sidebar_strip_collapse'),
        tooltip: '收起气泡',
        icon: const GlyphIcon(AppGlyphs.chevronDown, size: 17),
        onPressed: controller.collapseToFeed,
      ),
      if (activeId != null)
        ConnectedButtonItem(
          key: const ValueKey('sidebar_strip_close'),
          tooltip: '关闭当前工作区',
          icon: GlyphIcon(AppGlyphs.close, size: 16, color: scheme.error),
          onPressed: () => onDismissWorkspace(activeId),
        ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final showExpandedLayout =
            sidebarExpanded && constraints.maxWidth >= 120;
        if (showExpandedLayout) {
          final hasBoundedHeight = constraints.hasBoundedHeight;
          final bubbleList = ScrollConfiguration(
            behavior: ScrollConfiguration.of(
              context,
            ).copyWith(scrollbars: false),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final ws in items) ...[
                    _BubbleInlineEntry(
                      item: ws,
                      selected:
                          focused &&
                          ws.workspaceId == controller.selectedWorkspaceId,
                      sidebarExpanded: true,
                      onSelect: () => onSelectWorkspace(ws.workspaceId),
                      onDismiss: () => onDismissWorkspace(ws.workspaceId),
                      onContextMenu: (pos) => showWorkspaceBubbleContextMenu(
                        context: context,
                        globalPosition: pos,
                        controller: controller,
                        workspace: ws,
                        onSelectWorkspace: onSelectWorkspace,
                        onDismissWorkspace: onDismissWorkspace,
                        axis: BubbleMenuAxis.vertical,
                      ),
                      imageBuilder: imageBuilder,
                    ),
                    const SizedBox(height: 6),
                  ],
                ],
              ),
            ),
          );
          return Padding(
            key: const ValueKey('sidebar_embedded_bubble_strip'),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            child: Column(
              mainAxisSize: hasBoundedHeight
                  ? MainAxisSize.max
                  : MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                VenireDivider(
                  height: 12,
                  color: scheme.outlineVariant.withValues(alpha: 0.55),
                ),
                Padding(
                  padding: const EdgeInsets.only(left: 4, right: 2, bottom: 6),
                  child: Row(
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
                      if (onToggleAutoCompactNav != null)
                        Tooltip(
                          message: autoCompactNavEnabled
                              ? '已开启空间不足自动横排导航（点击关闭）'
                              : '开启空间不足自动横排导航',
                          child: InkWell(
                            key: const ValueKey(
                              'sidebar_toggle_auto_compact_nav',
                            ),
                            borderRadius: BorderRadius.circular(8),
                            onTap: onToggleAutoCompactNav,
                            child: Container(
                              padding: const EdgeInsets.all(4),
                              decoration: BoxDecoration(
                                color: autoCompactNavEnabled
                                    ? scheme.primaryContainer
                                    : Colors.transparent,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Icon(
                                autoCompactNavEnabled
                                    ? Icons.grid_view_rounded
                                    : Icons.grid_view_outlined,
                                size: 14,
                                color: autoCompactNavEnabled
                                    ? scheme.onPrimaryContainer
                                    : scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                if (hasBoundedHeight)
                  Expanded(child: bubbleList)
                else
                  ConstrainedBox(
                    constraints: BoxConstraints(maxHeight: maxListHeight),
                    child: bubbleList,
                  ),
                if (focused) ...[
                  const SizedBox(height: 4),
                  Center(
                    child: ConnectedButtonGroup(
                      direction: Axis.horizontal,
                      size: ConnectedButtonSize.s,
                      height: 32,
                      style: ConnectedButtonStyle.tonal,
                      spacing: 2.0,
                      items: actionItems,
                    ),
                  ),
                ],
              ],
            ),
          );
        }

        // 窄栏（64dp）内嵌完整竖排超椭圆气泡条：全量可滚头像 + 左侧活跃指示条 + 底部竖排窗口操作组。
        return Padding(
          key: const ValueKey('sidebar_embedded_bubble_strip'),
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              VenireDivider(
                height: 10,
                color: scheme.outlineVariant.withValues(alpha: 0.55),
              ),
              Material(
                color: VenireSidebarMaterialScope.isTranslucentOf(context)
                    ? scheme.onSurface.withValues(
                        alpha: scheme.brightness == Brightness.dark
                            ? 0.06
                            : 0.04,
                      )
                    : scheme.surfaceContainerHigh,
                elevation: 0,
                shadowColor: Colors.transparent,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(24),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.55),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 7,
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ConstrainedBox(
                        constraints: BoxConstraints(maxHeight: maxListHeight),
                        child: ScrollConfiguration(
                          behavior: ScrollConfiguration.of(
                            context,
                          ).copyWith(scrollbars: false),
                          child: SingleChildScrollView(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                for (final ws in items) ...[
                                  _CompactEmbeddedBubbleItem(
                                    workspace: ws,
                                    selected:
                                        focused &&
                                        ws.workspaceId ==
                                            controller.selectedWorkspaceId,
                                    onTap: () =>
                                        onSelectWorkspace(ws.workspaceId),
                                    onDismiss: () =>
                                        onDismissWorkspace(ws.workspaceId),
                                    onContextMenu: (pos) =>
                                        showWorkspaceBubbleContextMenu(
                                          context: context,
                                          globalPosition: pos,
                                          controller: controller,
                                          workspace: ws,
                                          onSelectWorkspace: onSelectWorkspace,
                                          onDismissWorkspace:
                                              onDismissWorkspace,
                                          axis: BubbleMenuAxis.vertical,
                                        ),
                                    imageBuilder: imageBuilder,
                                  ),
                                  const SizedBox(height: 6),
                                ],
                              ],
                            ),
                          ),
                        ),
                      ),
                      if (focused) ...[
                        Container(
                          width: 22,
                          height: 1,
                          margin: const EdgeInsets.symmetric(vertical: 6),
                          color: scheme.outlineVariant.withValues(alpha: 0.65),
                        ),
                        SizedBox(
                          width: 36,
                          child: ConnectedButtonGroup(
                            direction: Axis.vertical,
                            size: ConnectedButtonSize.s,
                            height: 30,
                            style: ConnectedButtonStyle.tonal,
                            spacing: 2.0,
                            items: actionItems,
                          ),
                        ),
                      ],
                    ],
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

class _CompactEmbeddedBubbleItem extends StatelessWidget {
  const _CompactEmbeddedBubbleItem({
    required this.workspace,
    required this.selected,
    required this.onTap,
    required this.onDismiss,
    this.onContextMenu,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;
  final VoidCallback onTap;
  final VoidCallback onDismiss;
  final ValueChanged<Offset>? onContextMenu;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final indicator = AnimatedContainer(
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.fastSpatialCurve,
      width: 3,
      height: selected ? 18 : 4,
      decoration: BoxDecoration(
        color: selected ? scheme.primary : Colors.transparent,
        borderRadius: BorderRadius.circular(999),
      ),
    );
    final avatar = WorkspaceBubbleAvatar(
      workspace: workspace,
      selected: selected,
      size: 36,
      imageBuilder: imageBuilder,
    );

    return Tooltip(
      message: workspace.displayTitle,
      waitDuration: const Duration(milliseconds: 350),
      child: WorkspaceBubbleDragDismiss(
        key: ValueKey('sidebar_workspace_bubble_${workspace.workspaceId}'),
        direction: WorkspaceBubbleDismissDirection.left,
        onDismiss: onDismiss,
        feedbackBuilder: (_) => WorkspaceBubbleTile(
          workspace: workspace,
          selected: selected,
          onTap: () {},
          imageBuilder: imageBuilder,
        ),
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          onSecondaryTapUp: onContextMenu == null
              ? null
              : (details) => onContextMenu!(details.globalPosition),
          child: Semantics(
            label: '切换到 ${workspace.displayTitle}',
            button: true,
            child: VenireInteractiveSurface(
              radius: VenireShapes.medium,
              pressedRadius: VenireShapes.small,
              padding: const EdgeInsets.symmetric(vertical: 1),
              onTap: onTap,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [indicator, const SizedBox(width: 2), avatar],
              ),
            ),
          ),
        ),
      ),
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
    this.onContextMenu,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem item;
  final bool selected;
  final bool sidebarExpanded;
  final VoidCallback onSelect;
  final VoidCallback onDismiss;
  final ValueChanged<Offset>? onContextMenu;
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
            color: VenireSidebarMaterialScope.isTranslucentOf(context)
                ? (selected
                      ? scheme.primary.withValues(
                          alpha: scheme.brightness == Brightness.dark
                              ? 0.22
                              : 0.14,
                        )
                      : scheme.onSurface.withValues(
                          alpha: scheme.brightness == Brightness.dark
                              ? 0.06
                              : 0.04,
                        ))
                : (selected
                      ? scheme.primaryContainer
                      : scheme.surfaceContainerHigh),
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
    final wrapped = onContextMenu == null
        ? child
        : GestureDetector(
            behavior: HitTestBehavior.translucent,
            onSecondaryTapUp: (details) =>
                onContextMenu!(details.globalPosition),
            child: child,
          );
    return WorkspaceBubbleDragDismiss(
      key: ValueKey('sidebar_workspace_bubble_${item.workspaceId}'),
      direction: WorkspaceBubbleDismissDirection.left,
      onDismiss: onDismiss,
      feedbackBuilder: (_) => WorkspaceBubbleTile(
        workspace: item,
        selected: selected,
        onTap: () {},
        imageBuilder: imageBuilder,
      ),
      child: wrapped,
    );
  }
}
