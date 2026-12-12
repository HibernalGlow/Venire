import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'mobile_bubble_placement_policy.dart';
import 'mobile_corner_tool_dock.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 1:1 对齐 Ptilo `PtiloFloatingWorkspaceBubble.kt`（M3E 表现力升级版）：
/// 手机端浮在底栏右上方的工作区气泡按钮（56dp 超椭圆胶囊/圆形、按压圆角形变与弹性缩放、右上角总数角标）。
class FloatingWorkspaceBubbleButton extends StatefulWidget {
  const FloatingWorkspaceBubbleButton({
    super.key,
    required this.controller,
    this.onDismissWorkspace,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final ValueChanged<String>? onDismissWorkspace;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<FloatingWorkspaceBubbleButton> createState() =>
      _FloatingWorkspaceBubbleButtonState();
}

class _FloatingWorkspaceBubbleButtonState
    extends State<FloatingWorkspaceBubbleButton> {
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
        final workspaces = widget.controller.workspaces;
        if (workspaces.isEmpty) return const SizedBox.shrink();
        final current = widget.controller.activeWorkspace ?? workspaces.first;
        final focused =
            widget.controller.isWorkspaceFocused &&
            current.workspaceId == widget.controller.selectedWorkspaceId;
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;

        return Semantics(
          button: true,
          label: '工作区气泡，当前 ${workspaces.length} 个，点击展开',
          child: AnimatedScale(
            scale: _pressed ? 0.92 : 1.0,
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            child: GestureDetector(
              onTapDown: (_) => setState(() => _pressed = true),
              onTapCancel: () => setState(() => _pressed = false),
              onTapUp: (_) => setState(() => _pressed = false),
              onTap: () => widget.controller.toggleBarExpanded(),
              child: AnimatedContainer(
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                width: 56,
                height: 56,
                decoration: ShapeDecoration(
                  color: focused
                      ? scheme.primaryContainer
                      : scheme.surfaceContainerHigh,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(
                      _pressed ? 16.0 : (focused ? 20.0 : 28.0),
                    ),
                    side: BorderSide(
                      color: focused
                          ? scheme.primary.withValues(alpha: 0.45)
                          : scheme.outlineVariant.withValues(alpha: 0.65),
                    ),
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    WorkspaceBubbleDragDismiss(
                      key: ValueKey(
                        'floating_workspace_bubble_${current.workspaceId}',
                      ),
                      direction: WorkspaceBubbleDismissDirection.up,
                      onDismiss: () =>
                          _dismissCurrentWorkspace(current.workspaceId),
                      feedbackBuilder: (_) => WorkspaceBubbleTile(
                        workspace: current,
                        selected: focused,
                        instanceOrdinal: workspaceInstanceOrdinal(
                          current,
                          workspaces,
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
                          workspaces,
                        ),
                        imageBuilder: widget.imageBuilder,
                      ),
                    ),
                    if (workspaces.length > 1)
                      Positioned(
                        top: 3,
                        right: 3,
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
                            '${workspaces.length}',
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
      },
    );
  }
}

/// 1:1 对齐 Ptilo `PtiloWorkspaceBubbleBar.kt` 的 `PtiloWorkspaceBubbleBarOverlay`（M3E 表现力升级版）：
/// - 完整支持三态：`stashed`（超椭圆收纳胶囊）、`collapsed`（手机端采用 `FusedCornerCapsule` / 桌面端采用 tonal 胶囊）、
///   `expanded`（超椭圆悬浮栏，内置 `ConnectedButtonGroup` 连续按钮组 + 顶部融合 `ExpandedTopBarToolsStrip` + 溢出抽屉卡片）；
/// - 接入 Rust `resolveMobileBubblePlacement` 裁决 `topBarHandlesExpandedBubble`，避免顶栏原地展开与底栏浮层冲突；
/// - 支持拖拽气泡向上关闭 + 红色超椭圆删除目标区 + 顶层无裁剪拖拽幻影。
class WorkspaceBubbleBarOverlay extends StatefulWidget {
  const WorkspaceBubbleBarOverlay({
    super.key,
    required this.controller,
    required this.isPhone,
    this.hasSideRail = false,
    this.sideRailInset = 88.0,
    this.hideCollapsedPhoneBubble = false,
    this.mobileBubblePlacement = MobileBubblePlacement.floatingAboveDock,
    this.workspaceBubblesInBottomDock = false,
    this.collapsedTopBarTools,
    this.topBarCollapsed = false,
    this.topBarToolsExpanded = false,
    this.onTopBarToolsExpandedChange,
    this.predictiveBackEnabled = true,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    required this.onOpenDiscoverFeed,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool isPhone;
  final bool hasSideRail;
  final double sideRailInset;
  final bool hideCollapsedPhoneBubble;
  final MobileBubblePlacement mobileBubblePlacement;
  final bool workspaceBubblesInBottomDock;
  final CollapsedTopBarToolsConfig? collapsedTopBarTools;
  final bool topBarCollapsed;
  final bool topBarToolsExpanded;
  final ValueChanged<bool>? onTopBarToolsExpandedChange;
  final bool predictiveBackEnabled;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final VoidCallback onOpenDiscoverFeed;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<WorkspaceBubbleBarOverlay> createState() =>
      _WorkspaceBubbleBarOverlayState();
}

class _WorkspaceBubbleBarOverlayState extends State<WorkspaceBubbleBarOverlay> {
  final GlobalKey _overlayKey = GlobalKey();
  final GlobalKey _closeZoneKey = GlobalKey();

  WorkspaceBubbleItem? _draggingWorkspace;
  Offset _dragOriginInOverlay = Offset.zero;
  double _dragOffsetX = 0;
  double _dragOffsetY = 0;
  bool _dropHot = false;
  final double _barHeightDp = 58.0;
  String? _draggingCollapsedWorkspaceId;

  bool _hitCloseZone(Offset globalPointer) {
    final box = _closeZoneKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      final topLeft = box.localToGlobal(Offset.zero);
      final rect = Rect.fromLTWH(
        topLeft.dx - 16,
        topLeft.dy - 32,
        box.size.width + 32,
        box.size.height + 46,
      );
      if (rect.contains(globalPointer)) return true;
    }
    return _dragOffsetY <= -42 && _dragOffsetX.abs() <= 160;
  }

  void _dismissCollapsedWorkspace(String id) {
    widget.onDismissWorkspace(id);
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
        final hasWorkspaces = ctrl.workspaces.isNotEmpty;
        final tools = widget.collapsedTopBarTools;
        final hasCollapsedTools =
            widget.isPhone &&
            !widget.hideCollapsedPhoneBubble &&
            widget.topBarCollapsed &&
            tools != null &&
            tools.hasAnyTool;
        if (!hasWorkspaces && !hasCollapsedTools) {
          return const SizedBox.shrink();
        }

        final placementDecision = resolveMobileBubblePlacement(
          isPhone: widget.isPhone,
          hasWorkspaces: hasWorkspaces,
          placement: widget.mobileBubblePlacement,
          barState: ctrl.barState,
          topBarCollapsed: widget.topBarCollapsed,
          workspaceBubblesInBottomDock: widget.workspaceBubblesInBottomDock,
          isWorkspaceFocused: ctrl.isWorkspaceFocused,
        );
        final topBarHandlesBubble =
            placementDecision.topBarHandlesExpandedBubble &&
            widget.hideCollapsedPhoneBubble;
        final isBarExpanded =
            hasWorkspaces &&
            ctrl.barState == BubbleBarVisualState.expanded &&
            !topBarHandlesBubble;
        final isToolsOnlyExpanded =
            !hasWorkspaces && hasCollapsedTools && widget.topBarToolsExpanded;
        final showCollapsedPhoneBubble =
            widget.isPhone && !widget.hideCollapsedPhoneBubble;
        final inTopBarMode =
            widget.isPhone &&
            widget.mobileBubblePlacement == MobileBubblePlacement.inTopBar;
        final showHost =
            hasCollapsedTools ||
            showCollapsedPhoneBubble ||
            isBarExpanded ||
            (!widget.hasSideRail &&
                !widget.workspaceBubblesInBottomDock &&
                !inTopBarMode);
        if (!showHost) return const SizedBox.shrink();

        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final isPhoneCollapsed = widget.isPhone && !isBarExpanded;
        final alignment =
            (!hasWorkspaces && isToolsOnlyExpanded) || isPhoneCollapsed
            ? Alignment.bottomRight
            : widget.isPhone
            ? Alignment.bottomCenter
            : Alignment.bottomLeft;
        final barBottomPadding = isPhoneCollapsed
            ? 80.0
            : (widget.isPhone ? 16.0 : 18.0);
        final startInset = widget.hasSideRail && !widget.isPhone
            ? widget.sideRailInset
            : 14.0;
        final overflowItems = ctrl.overflowWorkspaces();

        return VenirePredictiveBackContainer(
          enabled: isBarExpanded || isToolsOnlyExpanded,
          predictiveEnabled: widget.predictiveBackEnabled,
          showDestinationScrim: false,
          onBack: () {
            if (isBarExpanded) {
              ctrl.setBarState(BubbleBarVisualState.collapsed);
            }
            if (widget.topBarToolsExpanded) {
              widget.onTopBarToolsExpandedChange?.call(false);
            }
          },
          child: Stack(
            key: _overlayKey,
            children: [
              if (isBarExpanded || isToolsOnlyExpanded)
                Positioned.fill(
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      if (isBarExpanded) {
                        ctrl.setBarState(BubbleBarVisualState.collapsed);
                      }
                      if (widget.topBarToolsExpanded) {
                        widget.onTopBarToolsExpandedChange?.call(false);
                      }
                    },
                    child: ColoredBox(
                      color: Colors.black.withValues(alpha: 0.16),
                    ),
                  ),
                ),

              if (_draggingWorkspace != null)
                Align(
                  alignment: alignment,
                  child: SafeArea(
                    child: Padding(
                      padding: EdgeInsets.only(
                        left: startInset,
                        right: 14,
                        bottom: barBottomPadding + _barHeightDp + 14,
                      ),
                      child: AnimatedScale(
                        scale: _dropHot ? 1.06 : 1.0,
                        duration: VenireMotion.fastEffects,
                        curve: VenireMotion.fastSpatialCurve,
                        child: Material(
                          key: _closeZoneKey,
                          color: _dropHot
                              ? scheme.error
                              : scheme.errorContainer,
                          elevation: 0,
                          shadowColor: Colors.transparent,
                          shape: RoundedSuperellipseBorder(
                            borderRadius: BorderRadius.circular(
                              _dropHot ? VenireShapes.large : VenireShapes.full,
                            ),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 20,
                              vertical: 12,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                VenireAutoGlyphIcon.fromIconData(
                                  _dropHot
                                      ? Icons.delete_rounded
                                      : Icons.close_rounded,
                                  size: 16,
                                  color: _dropHot
                                      ? scheme.onError
                                      : scheme.onErrorContainer,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  _dropHot ? '松手关闭该工作区' : '拖到此处关闭工作区',
                                  style: textTheme.labelLarge?.copyWith(
                                    fontWeight: FontWeight.w700,
                                    color: _dropHot
                                        ? scheme.onError
                                        : scheme.onErrorContainer,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

              if (isBarExpanded &&
                  ctrl.overflowOpen &&
                  overflowItems.isNotEmpty)
                Align(
                  alignment: widget.isPhone
                      ? Alignment.bottomCenter
                      : Alignment.bottomLeft,
                  child: SafeArea(
                    child: Padding(
                      padding: EdgeInsets.only(
                        left: widget.hasSideRail && !widget.isPhone
                            ? widget.sideRailInset
                            : 16,
                        right: 16,
                        bottom: 86,
                      ),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(
                          minWidth: 248,
                          maxWidth: 312,
                          maxHeight: 288,
                        ),
                        child: VenireSurfaceCard(
                          variant: VenireSurfaceVariant.elevated,
                          borderRadius: BorderRadius.circular(
                            VenireShapes.extraLarge,
                          ),
                          side: BorderSide(
                            color: scheme.outlineVariant.withValues(alpha: 0.6),
                          ),
                          padding: const EdgeInsets.all(12),
                          pressFeedback: false,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  GlyphIcon(
                                    AppGlyphs.apps,
                                    fill: 1.0,
                                    size: 16,
                                    color: scheme.primary,
                                  ),
                                  const SizedBox(width: 6),
                                  Expanded(
                                    child: Text(
                                      '更多后台工作区',
                                      style: textTheme.labelLarge?.copyWith(
                                        fontWeight: FontWeight.w700,
                                        color: scheme.onSurface,
                                      ),
                                    ),
                                  ),
                                  VenireBadge(
                                    label: '${overflowItems.length}',
                                    compact: true,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Flexible(
                                child: ListView.separated(
                                  shrinkWrap: true,
                                  itemCount: overflowItems.length,
                                  separatorBuilder: (_, _) =>
                                      const SizedBox(height: 6),
                                  itemBuilder: (context, index) {
                                    final ws = overflowItems[index];
                                    return VenireInteractiveSurface(
                                      radius: VenireShapes.medium,
                                      pressedRadius: VenireShapes.small,
                                      color: scheme.surfaceContainerLow,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 8,
                                      ),
                                      onTap: () => widget.onSelectWorkspace(
                                        ws.workspaceId,
                                      ),
                                      child: Row(
                                        children: [
                                          WorkspaceBubbleAvatar(
                                            workspace: ws,
                                            selected: false,
                                            size: 32,
                                            imageBuilder: widget.imageBuilder,
                                          ),
                                          const SizedBox(width: 10),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Text(
                                                  ws.displayTitle,
                                                  maxLines: 1,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: textTheme.labelLarge
                                                      ?.copyWith(
                                                        fontWeight:
                                                            FontWeight.w600,
                                                      ),
                                                ),
                                                if (ws.subtitle.isNotEmpty)
                                                  Text(
                                                    ws.subtitle,
                                                    maxLines: 1,
                                                    overflow:
                                                        TextOverflow.ellipsis,
                                                    style: textTheme.labelSmall
                                                        ?.copyWith(
                                                          color: scheme
                                                              .onSurfaceVariant,
                                                        ),
                                                  ),
                                              ],
                                            ),
                                          ),
                                          const SizedBox(width: 6),
                                          IconButton.filledTonal(
                                            tooltip: '关闭 ${ws.displayTitle}',
                                            constraints:
                                                const BoxConstraints.tightFor(
                                                  width: 30,
                                                  height: 30,
                                                ),
                                            padding: EdgeInsets.zero,
                                            iconSize: 16,
                                            style: IconButton.styleFrom(
                                              backgroundColor: scheme
                                                  .errorContainer
                                                  .withValues(alpha: 0.72),
                                              foregroundColor:
                                                  scheme.onErrorContainer,
                                            ),
                                            onPressed: () =>
                                                widget.onDismissWorkspace(
                                                  ws.workspaceId,
                                                ),
                                            icon: const GlyphIcon(
                                              AppGlyphs.close,
                                            ),
                                          ),
                                        ],
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

              Align(
                alignment: alignment,
                child: SafeArea(
                  child: Padding(
                    padding: EdgeInsets.only(
                      left: isPhoneCollapsed ? 16 : startInset,
                      right: isPhoneCollapsed ? 16 : 14,
                      bottom: barBottomPadding,
                    ),
                    child: AnimatedSwitcher(
                      duration: VenireMotion.fastEffects,
                      switchInCurve: VenireMotion.fastSpatialCurve,
                      switchOutCurve: Curves.easeOutCubic,
                      child: (!hasWorkspaces && hasCollapsedTools)
                          ? (widget.topBarToolsExpanded
                                ? ExpandedTopBarToolsStrip(
                                    key: const ValueKey(
                                      'phone_collapsed_topbar_tools_expanded',
                                    ),
                                    config: tools,
                                    fused: false,
                                    onDismiss: () => widget
                                        .onTopBarToolsExpandedChange
                                        ?.call(false),
                                  )
                                : FloatingToolsBubble(
                                    key: const ValueKey(
                                      'phone_collapsed_topbar_tools_bubble',
                                    ),
                                    config: tools,
                                    onExpand: () => widget
                                        .onTopBarToolsExpandedChange
                                        ?.call(true),
                                  ))
                          : _buildBarForState(
                              context,
                              ctrl,
                              hasCollapsedTools: hasCollapsedTools,
                              tools: tools,
                            ),
                    ),
                  ),
                ),
              ),

              if (_draggingWorkspace != null)
                Positioned(
                  left: _dragOriginInOverlay.dx + _dragOffsetX,
                  top: _dragOriginInOverlay.dy + _dragOffsetY,
                  child: IgnorePointer(
                    child: Transform.scale(
                      scale: _dropHot ? 0.90 : 1.12,
                      child: Opacity(
                        opacity: _dropHot ? 0.72 : 0.96,
                        child: WorkspaceBubbleTile(
                          workspace: _draggingWorkspace!,
                          selected:
                              ctrl.isWorkspaceFocused &&
                              _draggingWorkspace!.workspaceId ==
                                  ctrl.selectedWorkspaceId,
                          instanceOrdinal: workspaceInstanceOrdinal(
                            _draggingWorkspace!,
                            ctrl.workspaces,
                          ),
                          onTap: () {},
                          imageBuilder: widget.imageBuilder,
                        ),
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

  Widget _buildBarForState(
    BuildContext context,
    WorkspaceBubbleController ctrl, {
    required bool hasCollapsedTools,
    required CollapsedTopBarToolsConfig? tools,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    switch (ctrl.barState) {
      case BubbleBarVisualState.stashed:
        final returnDirectly =
            ctrl.workspaces.length == 1 && !hasCollapsedTools;
        return VenireInteractiveSurface(
          key: const ValueKey('bubble_bar_stashed'),
          radius: VenireShapes.full,
          pressedRadius: VenireShapes.medium,
          color: scheme.inverseSurface.withValues(alpha: 0.92),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          onTap: () {
            if (returnDirectly) {
              widget.onSelectWorkspace(ctrl.workspaces.first.workspaceId);
            } else {
              ctrl.setBarState(BubbleBarVisualState.collapsed);
            }
          },
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 24,
                height: 4,
                decoration: BoxDecoration(
                  color: scheme.onInverseSurface.withValues(alpha: 0.78),
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${ctrl.workspaces.length}',
                style: textTheme.labelSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: scheme.onInverseSurface,
                ),
              ),
            ],
          ),
        );

      case BubbleBarVisualState.collapsed:
        if (widget.isPhone) {
          return FusedCornerCapsule(
            key: const ValueKey('bubble_bar_phone_collapsed'),
            controller: ctrl,
            collapsedTopBarTools: hasCollapsedTools ? tools : null,
            onExpand: () => ctrl.setBarState(BubbleBarVisualState.expanded),
            onSelectWorkspace: widget.onSelectWorkspace,
            onDismissWorkspace: widget.onDismissWorkspace,
            imageBuilder: widget.imageBuilder,
          );
        }
        final visible = ctrl.visibleCollapsedBubbles();
        final extra = math.max(0, ctrl.workspaces.length - visible.length);
        final returnDirectly =
            ctrl.workspaces.length == 1 && !hasCollapsedTools;
        return VenireInteractiveSurface(
          key: const ValueKey('bubble_bar_desktop_collapsed'),
          radius: VenireShapes.full,
          pressedRadius: VenireShapes.large,
          color: scheme.surfaceContainerHigh,
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.55),
          ),
          padding: const EdgeInsets.fromLTRB(6, 5, 8, 5),
          onTap: () {
            if (returnDirectly) {
              widget.onSelectWorkspace(visible.first.workspaceId);
            } else {
              ctrl.setBarState(BubbleBarVisualState.expanded);
            }
          },
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                width: 38 + math.max(0, visible.length - 1) * 28.0,
                height: 38,
                child: Stack(
                  children: [
                    for (var i = 0; i < visible.length; i++)
                      Positioned(
                        key: ValueKey(
                          'bubble_bar_workspace_bubble_${visible[i].workspaceId}',
                        ),
                        left: i * 28.0,
                        child: WorkspaceBubbleDragDismiss(
                          direction: WorkspaceBubbleDismissDirection.up,
                          onDraggingChanged: (dragging) {
                            if (!mounted) return;
                            setState(() {
                              _draggingCollapsedWorkspaceId = dragging
                                  ? visible[i].workspaceId
                                  : null;
                            });
                          },
                          onDismiss: () => _dismissCollapsedWorkspace(
                            visible[i].workspaceId,
                          ),
                          feedbackBuilder: (_) => WorkspaceBubbleTile(
                            workspace: visible[i],
                            selected:
                                (ctrl.isWorkspaceFocused &&
                                    visible[i].workspaceId ==
                                        ctrl.selectedWorkspaceId) ||
                                visible[i].workspaceId ==
                                    _draggingCollapsedWorkspaceId,
                            instanceOrdinal: workspaceInstanceOrdinal(
                              visible[i],
                              ctrl.workspaces,
                            ),
                            onTap: () {},
                            imageBuilder: widget.imageBuilder,
                          ),
                          child: WorkspaceBubbleAvatar(
                            workspace: visible[i],
                            selected:
                                (ctrl.isWorkspaceFocused &&
                                    visible[i].workspaceId ==
                                        ctrl.selectedWorkspaceId) ||
                                visible[i].workspaceId ==
                                    _draggingCollapsedWorkspaceId,
                            size: 38,
                            instanceOrdinal: workspaceInstanceOrdinal(
                              visible[i],
                              ctrl.workspaces,
                            ),
                            imageBuilder: widget.imageBuilder,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              if (extra > 0) ...[
                const SizedBox(width: 6),
                VenireBadge(label: '+$extra', compact: true),
              ],
            ],
          ),
        );

      case BubbleBarVisualState.expanded:
        final visible = ctrl.visibleExpandedBubbles();
        final overflowCount = ctrl.overflowWorkspaces().length;
        final actionItems = <ConnectedButtonItem>[
          if (overflowCount > 0)
            ConnectedButtonItem(
              tooltip: '展开更多工作区 (+$overflowCount)',
              selected: ctrl.overflowOpen,
              label: Text(
                '+$overflowCount',
                style: textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              onPressed: ctrl.toggleOverflow,
            ),
          ConnectedButtonItem(
            tooltip: '返回主界面打开新工作区',
            icon: const GlyphIcon(AppGlyphs.add),
            onPressed: widget.onOpenDiscoverFeed,
          ),
          ConnectedButtonItem(
            tooltip: '收起气泡栏（不关闭工作区）',
            icon: const GlyphIcon(AppGlyphs.chevronDown),
            onPressed: () => ctrl.setBarState(
              widget.isPhone ||
                      widget.hasSideRail ||
                      widget.workspaceBubblesInBottomDock
                  ? BubbleBarVisualState.collapsed
                  : BubbleBarVisualState.stashed,
            ),
          ),
        ];

        return Material(
          key: const ValueKey('bubble_bar_expanded'),
          color: scheme.surfaceContainerHigh,
          elevation: 4,
          shadowColor: scheme.shadow.withValues(alpha: 0.16),
          shape: RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(28),
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.6),
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (hasCollapsedTools && tools != null) ...[
                ExpandedTopBarToolsStrip(
                  config: tools,
                  fused: true,
                  onDismiss: () =>
                      ctrl.setBarState(BubbleBarVisualState.collapsed),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  child: VenireDivider(
                    height: 1,
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
              ],
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 7,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final ws in visible) ...[
                      _buildDraggableTile(context, ctrl, ws),
                      const SizedBox(width: 8),
                    ],
                    Container(
                      width: 1,
                      height: 24,
                      margin: const EdgeInsets.only(right: 8),
                      color: scheme.outlineVariant.withValues(alpha: 0.45),
                    ),
                    ConnectedButtonGroup(
                      size: ConnectedButtonSize.s,
                      height: 38,
                      style: ConnectedButtonStyle.tonal,
                      spacing: 2.0,
                      items: actionItems,
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
    }
  }

  Widget _buildDraggableTile(
    BuildContext context,
    WorkspaceBubbleController ctrl,
    WorkspaceBubbleItem ws,
  ) {
    final isSelected =
        ctrl.isWorkspaceFocused && ws.workspaceId == ctrl.selectedWorkspaceId;
    final isDragging = _draggingWorkspace?.workspaceId == ws.workspaceId;
    final instanceOrdinal = workspaceInstanceOrdinal(ws, ctrl.workspaces);

    return Builder(
      builder: (tileContext) => GestureDetector(
        onPanStart: (_) {
          final tileBox = tileContext.findRenderObject() as RenderBox?;
          final overlayBox =
              _overlayKey.currentContext?.findRenderObject() as RenderBox?;
          var origin = Offset.zero;
          if (tileBox != null && overlayBox != null) {
            origin = overlayBox.globalToLocal(
              tileBox.localToGlobal(Offset.zero),
            );
          }
          setState(() {
            _draggingWorkspace = ws;
            _dragOriginInOverlay = origin;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
        },
        onPanUpdate: (details) {
          setState(() {
            _dragOffsetX += details.delta.dx;
            _dragOffsetY += details.delta.dy;
            _dropHot = _hitCloseZone(details.globalPosition);
          });
        },
        onPanEnd: (_) {
          final shouldDismiss = _dropHot;
          final targetId = ws.workspaceId;
          setState(() {
            _draggingWorkspace = null;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
          if (shouldDismiss) {
            widget.onDismissWorkspace(targetId);
          }
        },
        onPanCancel: () {
          setState(() {
            _draggingWorkspace = null;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
        },
        child: Opacity(
          opacity: isDragging ? 0.25 : 1.0,
          child: WorkspaceBubbleTile(
            workspace: ws,
            selected: isSelected,
            instanceOrdinal: instanceOrdinal,
            onTap: () => widget.onSelectWorkspace(ws.workspaceId),
            imageBuilder: widget.imageBuilder,
          ),
        ),
      ),
    );
  }
}
