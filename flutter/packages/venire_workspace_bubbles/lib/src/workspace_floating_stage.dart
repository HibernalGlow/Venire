import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_context_menu.dart';
import 'workspace_dynamic_island.dart';

/// 1:1 对齐 Ptilo `LocalWorkspaceWindowMode` / `LocalToggleWorkspaceFloating` /
/// `LocalFloatingStageHostsWindowActions`。
class WorkspaceStageScope extends InheritedWidget {
  const WorkspaceStageScope({
    super.key,
    required this.windowMode,
    required this.hostsWindowActions,
    this.onToggleFloating,
    required super.child,
  });

  final WorkspaceWindowMode windowMode;
  final bool hostsWindowActions;
  final VoidCallback? onToggleFloating;

  static WorkspaceStageScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<WorkspaceStageScope>();

  @override
  bool updateShouldNotify(WorkspaceStageScope oldWidget) =>
      windowMode != oldWidget.windowMode ||
      hostsWindowActions != oldWidget.hostsWindowActions ||
      onToggleFloating != oldWidget.onToggleFloating;
}

/// 1:1 对齐 Ptilo `PtiloWorkspaceFloatingStage.kt`（M3E 表现力升级版）：
/// - [WorkspaceWindowMode.fullscreen]：内容占满可用区域，手机端叠加分段把手；
/// - [WorkspaceWindowMode.floating]：
///   - 桌面/平板（`!isPhone`）：左侧竖排气泡条（含纵向 `ConnectedButtonGroup`）+ 右侧超椭圆大圆角悬浮窗口；
///   - 手机（`isPhone`）：顶部横向紧凑气泡条（含横向 `ConnectedButtonGroup`）+ 下方超椭圆大圆角悬浮窗口。
class WorkspaceFloatingStage extends StatefulWidget {
  const WorkspaceFloatingStage({
    super.key,
    required this.controller,
    required this.isPhone,
    required this.child,
    this.stageStyle = FloatingStageStyle.floating,
    this.islandPresentation = WorkspaceIslandPresentation.pill,
    this.onSelectWorkspace,
    this.predictiveBackEnabled = true,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool isPhone;
  final Widget child;
  final FloatingStageStyle stageStyle;
  final WorkspaceIslandPresentation islandPresentation;
  final ValueChanged<String>? onSelectWorkspace;
  final bool predictiveBackEnabled;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<WorkspaceFloatingStage> createState() => _WorkspaceFloatingStageState();
}

class _WorkspaceFloatingStageState extends State<WorkspaceFloatingStage> {
  double _pullDownProgress = 0.0;

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    final isPhone = widget.isPhone;
    final child = widget.child;
    final stageStyle = widget.stageStyle;
    final predictiveBackEnabled = widget.predictiveBackEnabled;
    final imageBuilder = widget.imageBuilder;
    final onSelect =
        widget.onSelectWorkspace ??
        (String id) => controller.selectWorkspace(id, collapseBar: true);

    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        if (controller.windowMode != WorkspaceWindowMode.floating) {
          final activeId = controller.activeWorkspace?.workspaceId;
          final showFullscreenHandle =
              isPhone &&
              controller.windowMode == WorkspaceWindowMode.fullscreen &&
              controller.isWorkspaceFocused &&
              controller.workspaces.isNotEmpty;
          final body = showFullscreenHandle
              ? Stack(
                  fit: StackFit.expand,
                  children: [
                    _FullscreenWorkspaceBody(
                      activeId: activeId,
                      index: controller.workspaces.indexWhere(
                        (item) => item.workspaceId == activeId,
                      ),
                      child: child,
                    ),
                    Align(
                      alignment: Alignment.topCenter,
                      child: SafeArea(
                        bottom: false,
                        child: WorkspaceFullscreenIslandHandle(
                          controller: controller,
                          onExitFullscreen: () => controller.setWindowMode(
                            WorkspaceWindowMode.floating,
                          ),
                          onCollapseToFeed: controller.collapseToFeed,
                          presentation: widget.islandPresentation,
                          onSelectWorkspace: onSelect,
                          onDismissWorkspace: controller.dismissWorkspace,
                          onCloseActiveWorkspace: activeId != null
                              ? () => controller.dismissWorkspace(activeId)
                              : null,
                          imageBuilder: imageBuilder,
                        ),
                      ),
                    ),
                  ],
                )
              : child;
          return VenirePredictiveBackContainer(
            enabled: controller.isWorkspaceFocused,
            predictiveEnabled: predictiveBackEnabled,
            onBack: controller.navigateBackInWorkspace,
            child: WorkspaceStageScope(
              windowMode: controller.windowMode,
              hostsWindowActions: showFullscreenHandle,
              onToggleFloating: controller.toggleFloatingMode,
              child: body,
            ),
          );
        }

        final scheme = Theme.of(context).colorScheme;
        final useSideRail = !isPhone;
        final activeId = controller.activeWorkspace?.workspaceId;
        void onExpandFullscreen() {
          if (_pullDownProgress != 0.0) {
            setState(() => _pullDownProgress = 0.0);
          }
          controller.setWindowMode(WorkspaceWindowMode.fullscreen);
        }

        void onCollapseToFeed() {
          if (_pullDownProgress != 0.0) {
            setState(() => _pullDownProgress = 0.0);
          }
          controller.collapseToFeed();
        }

        final VoidCallback? onCloseActive = activeId != null
            ? () {
                if (_pullDownProgress != 0.0) {
                  setState(() => _pullDownProgress = 0.0);
                }
                controller.dismissWorkspace(activeId);
              }
            : null;

        final outerPadding = EdgeInsets.symmetric(
          horizontal: isPhone ? 8 : 16,
          vertical: isPhone ? 8 : 12,
        );

        Widget stageBody;
        if (useSideRail && stageStyle == FloatingStageStyle.sidebar) {
          stageBody = _FloatingWindowSurface(
            key: const ValueKey('workspace_floating_window'),
            child: child,
          );
        } else if (useSideRail && stageStyle == FloatingStageStyle.fused) {
          stageBody = _FloatingWindowSurface(
            key: const ValueKey('workspace_floating_window'),
            child: Row(
              children: [
                FloatingBubbleStrip(
                  controller: controller,
                  vertical: true,
                  fused: true,
                  onSelectWorkspace: onSelect,
                  onExpandFullscreen: onExpandFullscreen,
                  onCollapseToFeed: onCollapseToFeed,
                  onCloseActiveWorkspace: onCloseActive,
                  imageBuilder: imageBuilder,
                ),
                Container(
                  width: 1,
                  color: scheme.outlineVariant.withValues(alpha: 0.55),
                ),
                Expanded(child: child),
              ],
            ),
          );
        } else if (useSideRail) {
          stageBody = Row(
            children: [
              FloatingBubbleStrip(
                controller: controller,
                vertical: true,
                fused: false,
                onSelectWorkspace: onSelect,
                onExpandFullscreen: onExpandFullscreen,
                onCollapseToFeed: onCollapseToFeed,
                onCloseActiveWorkspace: onCloseActive,
                imageBuilder: imageBuilder,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _FloatingWindowSurface(
                  key: const ValueKey('workspace_floating_window'),
                  child: child,
                ),
              ),
            ],
          );
        } else if (stageStyle == FloatingStageStyle.fused) {
          stageBody = _FloatingWindowSurface(
            key: const ValueKey('workspace_floating_window'),
            child: Column(
              children: [
                FloatingBubbleStrip(
                  controller: controller,
                  vertical: false,
                  fused: true,
                  onSelectWorkspace: onSelect,
                  onExpandFullscreen: onExpandFullscreen,
                  onCollapseToFeed: onCollapseToFeed,
                  onCloseActiveWorkspace: onCloseActive,
                  imageBuilder: imageBuilder,
                ),
                Container(
                  height: 1,
                  color: scheme.outlineVariant.withValues(alpha: 0.55),
                ),
                Expanded(child: child),
              ],
            ),
          );
        } else {
          final windowSurface = _FloatingWindowSurface(
            key: const ValueKey('workspace_floating_window'),
            child: child,
          );
          stageBody = Column(
            children: [
              WorkspaceDynamicIsland(
                controller: controller,
                presentation: widget.islandPresentation,
                onSelectWorkspace: onSelect,
                onExpandFullscreen: onExpandFullscreen,
                onCollapseToFeed: onCollapseToFeed,
                onDismissWorkspace: controller.dismissWorkspace,
                onCloseActiveWorkspace: onCloseActive,
                onPullDownProgress: (p) {
                  if ((p - _pullDownProgress).abs() < 0.01 && p != 0.0) return;
                  setState(() => _pullDownProgress = p);
                },
                imageBuilder: imageBuilder,
              ),
              const SizedBox(height: 6),
              Expanded(
                child: _pullDownProgress > 0
                    ? Transform.translate(
                        offset: Offset(0, _pullDownProgress * 18),
                        child: Transform.scale(
                          scale: 1.0 - _pullDownProgress * 0.04,
                          alignment: Alignment.topCenter,
                          child: windowSurface,
                        ),
                      )
                    : windowSurface,
              ),
            ],
          );
        }

        return WorkspaceStageScope(
          windowMode: WorkspaceWindowMode.floating,
          hostsWindowActions: true,
          onToggleFloating: controller.toggleFloatingMode,
          child: GestureDetector(
            key: const ValueKey('workspace_floating_stage'),
            behavior: HitTestBehavior.opaque,
            onTap: controller.navigateBackInWorkspace,
            child: ColoredBox(
              color: Colors.black.withValues(alpha: 0.36),
              child: SafeArea(
                child: Padding(
                  padding: outerPadding,
                  child: VenirePredictiveBackContainer(
                    enabled: controller.isWorkspaceFocused,
                    predictiveEnabled: predictiveBackEnabled,
                    showDestinationScrim: false,
                    onBack: controller.navigateBackInWorkspace,
                    child: stageBody,
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _FloatingWindowSurface extends StatelessWidget {
  const _FloatingWindowSurface({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return GestureDetector(
      onTap: () {},
      child: Material(
        color: scheme.surface,
        elevation: 0,
        shadowColor: Colors.transparent,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
          side: BorderSide(color: scheme.outlineVariant),
        ),
        clipBehavior: Clip.antiAlias,
        child: child,
      ),
    );
  }
}

/// 1:1 对齐 `PtiloFloatingBubbleStrip`（M3E 表现力升级版）。
class FloatingBubbleStrip extends StatelessWidget {
  const FloatingBubbleStrip({
    super.key,
    required this.controller,
    required this.onSelectWorkspace,
    required this.onExpandFullscreen,
    required this.onCollapseToFeed,
    this.onDismissWorkspace,
    this.onCloseActiveWorkspace,
    this.vertical = false,
    this.fused = false,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback onExpandFullscreen;
  final VoidCallback onCollapseToFeed;
  final ValueChanged<String>? onDismissWorkspace;
  final VoidCallback? onCloseActiveWorkspace;
  final bool vertical;
  final bool fused;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final items = controller.workspaces;

    Widget content;
    if (vertical) {
      content = SizedBox(
        width: fused ? 62 : null,
        child: Padding(
          padding: EdgeInsets.symmetric(
            horizontal: fused ? 6 : 7,
            vertical: 10,
          ),
          child: Column(
            mainAxisSize: fused ? MainAxisSize.max : MainAxisSize.min,
            children: [
              Flexible(
                fit: fused ? FlexFit.tight : FlexFit.loose,
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (final ws in items) ...[
                        _FloatingStripBubbleItem(
                          workspace: ws,
                          selected:
                              controller.selectedWorkspaceId == ws.workspaceId,
                          vertical: true,
                          onTap: () => onSelectWorkspace(ws.workspaceId),
                          onContextMenu: (pos) =>
                              showWorkspaceBubbleContextMenu(
                                context: context,
                                globalPosition: pos,
                                controller: controller,
                                workspace: ws,
                                onSelectWorkspace: onSelectWorkspace,
                                onDismissWorkspace:
                                    onDismissWorkspace ??
                                    controller.dismissWorkspace,
                                axis: BubbleMenuAxis.vertical,
                              ),
                          imageBuilder: imageBuilder,
                        ),
                        const SizedBox(height: 8),
                      ],
                    ],
                  ),
                ),
              ),
              Container(
                width: 24,
                height: 1,
                margin: const EdgeInsets.symmetric(vertical: 8),
                color: scheme.outlineVariant.withValues(alpha: 0.65),
              ),
              _FloatingStripActionButtons(
                vertical: true,
                onExpandFullscreen: onExpandFullscreen,
                onCollapseToFeed: onCollapseToFeed,
                onCloseActiveWorkspace: onCloseActiveWorkspace,
              ),
            ],
          ),
        ),
      );
    } else {
      content = Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Row(
          mainAxisSize: fused ? MainAxisSize.max : MainAxisSize.min,
          children: [
            Flexible(
              fit: fused ? FlexFit.tight : FlexFit.loose,
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final ws in items) ...[
                      _FloatingStripBubbleItem(
                        workspace: ws,
                        selected:
                            controller.selectedWorkspaceId == ws.workspaceId,
                        vertical: false,
                        onTap: () => onSelectWorkspace(ws.workspaceId),
                        onContextMenu: (pos) => showWorkspaceBubbleContextMenu(
                          context: context,
                          globalPosition: pos,
                          controller: controller,
                          workspace: ws,
                          onSelectWorkspace: onSelectWorkspace,
                          onDismissWorkspace:
                              onDismissWorkspace ?? controller.dismissWorkspace,
                          axis: BubbleMenuAxis.horizontal,
                        ),
                        imageBuilder: imageBuilder,
                      ),
                      const SizedBox(width: 8),
                    ],
                  ],
                ),
              ),
            ),
            Container(
              width: 1,
              height: 22,
              margin: const EdgeInsets.symmetric(horizontal: 8),
              color: scheme.outlineVariant.withValues(alpha: 0.65),
            ),
            _FloatingStripActionButtons(
              vertical: false,
              onExpandFullscreen: onExpandFullscreen,
              onCollapseToFeed: onCollapseToFeed,
              onCloseActiveWorkspace: onCloseActiveWorkspace,
            ),
          ],
        ),
      );
    }

    if (fused) {
      return GestureDetector(
        key: const ValueKey('workspace_floating_bubble_strip'),
        onTap: () {},
        child: ColoredBox(color: scheme.surfaceContainerLow, child: content),
      );
    }

    return GestureDetector(
      key: const ValueKey('workspace_floating_bubble_strip'),
      onTap: () {},
      child: Material(
        color: scheme.surfaceContainerHigh,
        elevation: 0,
        shadowColor: Colors.transparent,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(28),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.6)),
        ),
        child: content,
      ),
    );
  }
}

class _FloatingStripBubbleItem extends StatelessWidget {
  const _FloatingStripBubbleItem({
    required this.workspace,
    required this.selected,
    required this.vertical,
    required this.onTap,
    this.onContextMenu,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;
  final bool vertical;
  final VoidCallback onTap;
  final ValueChanged<Offset>? onContextMenu;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final indicator = AnimatedContainer(
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.fastSpatialCurve,
      width: vertical ? 3 : (selected ? 18 : 4),
      height: vertical ? (selected ? 18 : 4) : 3,
      decoration: BoxDecoration(
        color: selected ? scheme.primary : Colors.transparent,
        borderRadius: BorderRadius.circular(999),
      ),
    );
    final avatar = WorkspaceBubbleAvatar(
      workspace: workspace,
      selected: selected,
      size: vertical ? 38 : 36,
      imageBuilder: imageBuilder,
    );

    return GestureDetector(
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
          padding: vertical
              ? const EdgeInsets.symmetric(vertical: 2, horizontal: 1)
              : const EdgeInsets.symmetric(horizontal: 2, vertical: 1),
          onTap: onTap,
          child: vertical
              ? Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [indicator, const SizedBox(width: 3), avatar],
                )
              : Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [avatar, const SizedBox(height: 3), indicator],
                ),
        ),
      ),
    );
  }
}

class _FloatingStripActionButtons extends StatelessWidget {
  const _FloatingStripActionButtons({
    required this.vertical,
    required this.onExpandFullscreen,
    required this.onCollapseToFeed,
    this.onCloseActiveWorkspace,
  });

  final bool vertical;
  final VoidCallback onExpandFullscreen;
  final VoidCallback onCollapseToFeed;
  final VoidCallback? onCloseActiveWorkspace;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final items = <ConnectedButtonItem>[
      ConnectedButtonItem(
        key: const ValueKey('floating_strip_add_feed'),
        tooltip: '回到主界面添加气泡',
        icon: const GlyphIcon(AppGlyphs.add),
        onPressed: onCollapseToFeed,
      ),
      ConnectedButtonItem(
        key: const ValueKey('floating_strip_fullscreen'),
        tooltip: '切换为独占全屏',
        selected: true,
        icon: const GlyphIcon(AppGlyphs.openInFull),
        onPressed: onExpandFullscreen,
      ),
      ConnectedButtonItem(
        key: const ValueKey('floating_strip_collapse'),
        tooltip: '收起气泡',
        icon: const GlyphIcon(AppGlyphs.chevronDown),
        onPressed: onCollapseToFeed,
      ),
      if (onCloseActiveWorkspace != null)
        ConnectedButtonItem(
          key: const ValueKey('floating_strip_close'),
          tooltip: '关闭当前工作区',
          icon: GlyphIcon(AppGlyphs.close, color: scheme.error),
          onPressed: onCloseActiveWorkspace,
        ),
    ];

    final group = ConnectedButtonGroup(
      direction: vertical ? Axis.vertical : Axis.horizontal,
      size: ConnectedButtonSize.s,
      height: 36,
      style: ConnectedButtonStyle.tonal,
      spacing: 2.0,
      items: items,
    );

    if (vertical) {
      return SizedBox(width: 40, child: group);
    }
    return group;
  }
}

/// Move the existing retained host as one layer. Replacing it in an
/// AnimatedSwitcher would duplicate its global keys and lose page state.
class _FullscreenWorkspaceBody extends StatefulWidget {
  const _FullscreenWorkspaceBody({
    required this.activeId,
    required this.index,
    required this.child,
  });

  final String? activeId;
  final int index;
  final Widget child;

  @override
  State<_FullscreenWorkspaceBody> createState() =>
      _FullscreenWorkspaceBodyState();
}

class _FullscreenWorkspaceBodyState extends State<_FullscreenWorkspaceBody>
    with SingleTickerProviderStateMixin {
  late final _progress = AnimationController(vsync: this, value: 1);
  final _shift = Tween<Offset>(begin: Offset.zero, end: Offset.zero);
  late final _position = _progress
      .drive(CurveTween(curve: Curves.easeOutCubic))
      .drive(_shift);
  late final _opacity = _progress.drive(Tween(begin: .86, end: 1.0));

  @override
  void didUpdateWidget(_FullscreenWorkspaceBody oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.activeId == oldWidget.activeId) return;
    final motion = VenireMotionScope.of(context);
    if (motion.isOff) {
      _progress.value = 1;
      return;
    }
    final direction = widget.index < oldWidget.index ? -1.0 : 1.0;
    _shift.begin = motion.isReducedOrOff
        ? Offset.zero
        : Offset(.018 * direction, 0);
    _progress.duration = motion.resolveDuration(VenireMotion.defaultEffects);
    _progress.forward(from: 0);
  }

  @override
  void dispose() {
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SlideTransition(
    position: _position,
    textDirection: Directionality.of(context),
    child: FadeTransition(
      opacity: _opacity,
      child: RepaintBoundary(child: widget.child),
    ),
  );
}
