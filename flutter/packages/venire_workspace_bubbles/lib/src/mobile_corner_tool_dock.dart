import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 领域无关的折叠顶栏工具项（供 Ptilo / Rossi / 任意业务模块注入搜索、回顾、同步、下载、设置、账号等）。
@immutable
final class CollapsedTopBarToolItem {
  const CollapsedTopBarToolItem({
    required this.id,
    required this.label,
    required this.icon,
    required this.onTap,
    this.selected = false,
    this.badgeCount = 0,
    this.leadingWidget,
  });

  final String id;
  final String label;
  final IconData icon;
  final VoidCallback onTap;
  final bool selected;
  final int badgeCount;
  final Widget? leadingWidget;
}

/// 折叠顶栏工具集合配置（1:1 抽象自 Ptilo `PtiloCollapsedTopBarActions`，领域无关）。
@immutable
final class CollapsedTopBarToolsConfig {
  const CollapsedTopBarToolsConfig({
    required this.items,
    required this.onRestoreTopBar,
  });

  final List<CollapsedTopBarToolItem> items;
  final VoidCallback onRestoreTopBar;

  bool get hasAnyTool => items.isNotEmpty;

  int get totalBadgeCount => items.fold<int>(0, (s, e) => s + e.badgeCount);

  IconData get primaryIcon =>
      items.length == 1 ? items.first.icon : Icons.grid_view_rounded;
}

/// 1:1 对齐 Ptilo `PtiloFloatingToolsBubble`（M3E 表现力升级版）：
/// 手机端无工作区气泡且顶栏折叠时，锚定在底栏右上方的 56dp 超椭圆悬浮工具按钮，按压圆角形变。
class FloatingToolsBubble extends StatefulWidget {
  const FloatingToolsBubble({
    super.key,
    required this.config,
    required this.onExpand,
  });

  final CollapsedTopBarToolsConfig config;
  final VoidCallback onExpand;

  @override
  State<FloatingToolsBubble> createState() => _FloatingToolsBubbleState();
}

class _FloatingToolsBubbleState extends State<FloatingToolsBubble> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    if (!widget.config.hasAnyTool) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final badgeCount = widget.config.totalBadgeCount;

    return Semantics(
      button: true,
      label: '展开收起的标题栏工具（共 ${widget.config.items.length} 项）',
      child: AnimatedScale(
        scale: _pressed ? 0.90 : 1.0,
        duration: VenireMotion.fastEffects,
        curve: VenireMotion.fastSpatialCurve,
        child: GestureDetector(
          onTapDown: (_) => setState(() => _pressed = true),
          onTapCancel: () => setState(() => _pressed = false),
          onTapUp: (_) => setState(() => _pressed = false),
          onTap: () {
            HapticFeedback.selectionClick();
            widget.onExpand();
          },
          child: AnimatedContainer(
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            width: 56,
            height: 56,
            decoration: ShapeDecoration(
              color: scheme.primaryContainer,
              shape: RoundedSuperellipseBorder(
                borderRadius: BorderRadius.circular(_pressed ? 14.0 : 22.0),
                side: BorderSide(color: scheme.primary.withValues(alpha: 0.28)),
              ),
              shadows: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.14),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                VenireAutoGlyphIcon.fromIconData(
                  widget.config.primaryIcon,
                  size: 24,
                  color: scheme.onPrimaryContainer,
                ),
                if (badgeCount > 0)
                  Positioned(
                    top: 4,
                    right: 4,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 5,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.primary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        badgeCount > 99 ? '99+' : '$badgeCount',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onPrimary,
                          fontWeight: FontWeight.w800,
                          fontSize: 10.5,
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
}

/// 1:1 对齐 Ptilo `PtiloFusedCornerCapsule`（M3E 表现力升级版）：
/// - 顶栏未收起时：保持 54dp 超椭圆独立头像气泡（单个气泡单击直接回工作区）；
/// - 顶栏随上滑收起且存在可用工具时：横向平滑延展为一体式超椭圆融合胶囊（左侧工具入口 + 右侧工作区头像与角标）。
class FusedCornerCapsule extends StatefulWidget {
  const FusedCornerCapsule({
    super.key,
    required this.controller,
    required this.onExpand,
    this.collapsedTopBarTools,
    this.onSelectWorkspace,
    this.onDismissWorkspace,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final CollapsedTopBarToolsConfig? collapsedTopBarTools;
  final VoidCallback onExpand;
  final ValueChanged<String>? onSelectWorkspace;
  final ValueChanged<String>? onDismissWorkspace;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<FusedCornerCapsule> createState() => _FusedCornerCapsuleState();
}

class _FusedCornerCapsuleState extends State<FusedCornerCapsule> {
  bool _pressed = false;

  void _dismissCurrentWorkspace(String id) {
    if (widget.onDismissWorkspace != null) {
      widget.onDismissWorkspace!(id);
    } else {
      widget.controller.dismissWorkspace(id);
    }
    if (widget.controller.workspaces.isEmpty) {
      widget.controller.setBarState(BubbleBarVisualState.collapsed);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final ctrl = widget.controller;
        if (ctrl.workspaces.isEmpty) return const SizedBox.shrink();

        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final current = ctrl.activeWorkspace ?? ctrl.workspaces.first;
        final focused =
            ctrl.isWorkspaceFocused &&
            current.workspaceId == ctrl.selectedWorkspaceId;
        final tools = widget.collapsedTopBarTools;
        final showFusedTools = tools != null && tools.hasAnyTool;
        final returnDirectly = ctrl.workspaces.length == 1 && !showFusedTools;

        final semanticLabel = returnDirectly
            ? '点击返回 ${current.displayTitle}'
            : showFusedTools
            ? '已融合标题栏工具与 ${ctrl.workspaces.length} 个工作区气泡，点击展开'
            : '工作区气泡，当前 ${ctrl.workspaces.length} 个，点击展开';

        if (!showFusedTools) {
          return Semantics(
            button: true,
            label: semanticLabel,
            child: AnimatedScale(
              scale: _pressed ? 0.92 : 1.0,
              duration: VenireMotion.fastEffects,
              curve: VenireMotion.fastSpatialCurve,
              child: GestureDetector(
                key: const ValueKey('workspace_fused_capsule'),
                onTapDown: (_) => setState(() => _pressed = true),
                onTapCancel: () => setState(() => _pressed = false),
                onTapUp: (_) => setState(() => _pressed = false),
                onTap: () {
                  HapticFeedback.selectionClick();
                  if (returnDirectly) {
                    if (widget.onSelectWorkspace != null) {
                      widget.onSelectWorkspace!(current.workspaceId);
                    } else {
                      ctrl.selectWorkspace(
                        current.workspaceId,
                        collapseBar: true,
                      );
                    }
                  } else {
                    widget.onExpand();
                  }
                },
                child: AnimatedContainer(
                  duration: VenireMotion.fastEffects,
                  curve: VenireMotion.fastSpatialCurve,
                  width: 54,
                  height: 54,
                  decoration: ShapeDecoration(
                    color: focused
                        ? scheme.primaryContainer
                        : scheme.surfaceContainerHigh,
                    shape: RoundedSuperellipseBorder(
                      borderRadius: BorderRadius.circular(
                        _pressed ? 16.0 : (focused ? 20.0 : 27.0),
                      ),
                      side: BorderSide(
                        color: focused
                            ? scheme.primary.withValues(alpha: 0.45)
                            : scheme.outlineVariant.withValues(alpha: 0.6),
                      ),
                    ),
                    shadows: [
                      BoxShadow(
                        color: scheme.shadow.withValues(alpha: 0.12),
                        blurRadius: 10,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      WorkspaceBubbleDragDismiss(
                        key: ValueKey(
                          'fused_workspace_bubble_${current.workspaceId}',
                        ),
                        direction: WorkspaceBubbleDismissDirection.up,
                        onDismiss: () =>
                            _dismissCurrentWorkspace(current.workspaceId),
                        feedbackBuilder: (_) => WorkspaceBubbleTile(
                          workspace: current,
                          selected: focused,
                          instanceOrdinal: workspaceInstanceOrdinal(
                            current,
                            ctrl.workspaces,
                          ),
                          onTap: () {},
                          imageBuilder: widget.imageBuilder,
                        ),
                        child: WorkspaceBubbleAvatar(
                          workspace: current,
                          selected: focused,
                          size: 40,
                          instanceOrdinal: workspaceInstanceOrdinal(
                            current,
                            ctrl.workspaces,
                          ),
                          imageBuilder: widget.imageBuilder,
                        ),
                      ),
                      if (ctrl.workspaces.length > 1)
                        Positioned(
                          top: 1,
                          right: 1,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: scheme.primary,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              '${ctrl.workspaces.length}',
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.onPrimary,
                                fontWeight: FontWeight.w800,
                                fontSize: 10.5,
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

        final badgeCount = tools.totalBadgeCount;
        return Semantics(
          button: true,
          label: semanticLabel,
          child: AnimatedScale(
            scale: _pressed ? 0.93 : 1.0,
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            child: GestureDetector(
              key: const ValueKey('workspace_fused_capsule'),
              onTapDown: (_) => setState(() => _pressed = true),
              onTapCancel: () => setState(() => _pressed = false),
              onTapUp: (_) => setState(() => _pressed = false),
              onTap: () {
                HapticFeedback.selectionClick();
                widget.onExpand();
              },
              child: AnimatedContainer(
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                height: 56,
                padding: const EdgeInsets.symmetric(horizontal: 6),
                decoration: ShapeDecoration(
                  color: focused
                      ? scheme.primaryContainer
                      : scheme.surfaceContainerHigh,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(
                      _pressed ? 18.0 : VenireShapes.full,
                    ),
                    side: BorderSide(
                      color: focused
                          ? scheme.primary
                          : scheme.primary.withValues(alpha: 0.42),
                    ),
                  ),
                  shadows: [
                    BoxShadow(
                      color: scheme.shadow.withValues(alpha: 0.16),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AnimatedContainer(
                      duration: VenireMotion.fastEffects,
                      curve: VenireMotion.fastSpatialCurve,
                      width: 42,
                      height: 42,
                      decoration: ShapeDecoration(
                        color: scheme.secondaryContainer,
                        shape: RoundedSuperellipseBorder(
                          borderRadius: BorderRadius.circular(
                            _pressed ? 12.0 : 20.0,
                          ),
                        ),
                      ),
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          VenireAutoGlyphIcon.fromIconData(
                            tools.primaryIcon,
                            size: 20,
                            color: scheme.onSecondaryContainer,
                          ),
                          if (badgeCount > 0)
                            Positioned(
                              top: 2,
                              right: 2,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: scheme.primary,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  badgeCount > 99 ? '99+' : '$badgeCount',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: scheme.onPrimary,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 10,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    SizedBox(
                      width: 44,
                      height: 44,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          WorkspaceBubbleDragDismiss(
                            key: ValueKey(
                              'fused_workspace_bubble_${current.workspaceId}',
                            ),
                            direction: WorkspaceBubbleDismissDirection.up,
                            onDismiss: () =>
                                _dismissCurrentWorkspace(current.workspaceId),
                            feedbackBuilder: (_) => WorkspaceBubbleTile(
                              workspace: current,
                              selected: focused,
                              instanceOrdinal: workspaceInstanceOrdinal(
                                current,
                                ctrl.workspaces,
                              ),
                              onTap: () {},
                              imageBuilder: widget.imageBuilder,
                            ),
                            child: WorkspaceBubbleAvatar(
                              workspace: current,
                              selected: focused,
                              size: 40,
                              instanceOrdinal: workspaceInstanceOrdinal(
                                current,
                                ctrl.workspaces,
                              ),
                              imageBuilder: widget.imageBuilder,
                            ),
                          ),
                          if (ctrl.workspaces.length > 1)
                            Positioned(
                              top: 0,
                              right: 0,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 5,
                                  vertical: 1,
                                ),
                                decoration: BoxDecoration(
                                  color: scheme.primary,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  '${ctrl.workspaces.length}',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: scheme.onPrimary,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 10.5,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// 1:1 对齐 Ptilo `PtiloExpandedTopBarToolsStrip`（M3E 表现力升级版）：
/// - 独立模式（`fused == false`）：超椭圆悬浮卡片；
/// - 融合模式（`fused == true`）：无缝嵌入展开气泡栏上方；
/// - 展开/收起控制按钮采用 `ConnectedButtonGroup` 连续按钮组呈现。
class ExpandedTopBarToolsStrip extends StatelessWidget {
  const ExpandedTopBarToolsStrip({
    super.key,
    required this.config,
    required this.fused,
    required this.onDismiss,
  });

  final CollapsedTopBarToolsConfig config;
  final bool fused;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    if (!config.hasAnyTool) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    final controlItems = <ConnectedButtonItem>[
      ConnectedButtonItem(
        tooltip: '展开顶部标题栏',
        icon: const GlyphIcon(AppGlyphs.chevronUp),
        onPressed: () {
          onDismiss();
          config.onRestoreTopBar();
        },
      ),
      if (!fused)
        ConnectedButtonItem(
          tooltip: '收起标题栏工具',
          icon: const GlyphIcon(AppGlyphs.chevronDown),
          onPressed: onDismiss,
        ),
    ];

    final strip = Padding(
      padding: EdgeInsets.symmetric(
        horizontal: fused ? 10 : 12,
        vertical: fused ? 8 : 10,
      ),
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        alignment: WrapAlignment.center,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          for (final item in config.items)
            _CollapsedToolTile(
              item: item,
              onTap: () {
                onDismiss();
                item.onTap();
              },
              scheme: scheme,
              textTheme: textTheme,
            ),
          ConnectedButtonGroup(
            size: ConnectedButtonSize.m,
            height: 44,
            style: ConnectedButtonStyle.tonal,
            spacing: 2.0,
            items: controlItems,
          ),
        ],
      ),
    );

    if (fused) return strip;

    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 340),
      child: Material(
        color: scheme.surfaceContainerHigh,
        elevation: 6,
        shadowColor: scheme.shadow.withValues(alpha: 0.16),
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(28),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.6)),
        ),
        child: strip,
      ),
    );
  }
}

class _CollapsedToolTile extends StatelessWidget {
  const _CollapsedToolTile({
    required this.item,
    required this.onTap,
    required this.scheme,
    required this.textTheme,
  });

  final CollapsedTopBarToolItem item;
  final VoidCallback onTap;
  final ColorScheme scheme;
  final TextTheme textTheme;

  @override
  Widget build(BuildContext context) {
    final bg = item.selected
        ? scheme.primaryContainer
        : scheme.surfaceContainerLow;
    final fg = item.selected ? scheme.onPrimaryContainer : scheme.onSurface;

    Widget tile = VenireInteractiveSurface(
      radius: item.selected ? VenireShapes.full : VenireShapes.large,
      pressedRadius: VenireShapes.small,
      color: bg,
      side: BorderSide(
        color: item.selected
            ? scheme.primary.withValues(alpha: 0.35)
            : scheme.outlineVariant.withValues(alpha: 0.35),
      ),
      constraints: const BoxConstraints(minHeight: 44),
      padding: const EdgeInsets.symmetric(horizontal: 14),
      onTap: onTap,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          item.leadingWidget ??
              VenireAutoGlyphIcon.fromIconData(item.icon, size: 18, color: fg),
          const SizedBox(width: 6),
          Text(
            item.label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: textTheme.labelLarge?.copyWith(
              color: fg,
              fontWeight: item.selected ? FontWeight.w700 : FontWeight.w600,
            ),
          ),
        ],
      ),
    );

    if (item.badgeCount > 0) {
      tile = Badge(
        label: Text(item.badgeCount > 99 ? '99+' : '${item.badgeCount}'),
        backgroundColor: scheme.primary,
        textColor: scheme.onPrimary,
        child: tile,
      );
    }

    return Semantics(button: true, label: item.label, child: tile);
  }
}
