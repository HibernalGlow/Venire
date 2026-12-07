import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';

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

/// 1:1 对齐 Ptilo `PtiloWorkspaceFloatingStage.kt`：
/// - [WorkspaceWindowMode.fullscreen]：透传子内容；
/// - [WorkspaceWindowMode.floating]：
///   - 桌面/平板（`!isPhone`）：左侧竖排气泡条 + 右侧大圆角悬浮窗口（支持 `floating` 独立胶囊与 `fused` 融合侧栏）；
///   - 手机（`isPhone`）：顶部横向紧凑气泡条 + 下方大圆角悬浮窗口（支持 `floating` 与 `fused`）。
class WorkspaceFloatingStage extends StatelessWidget {
  const WorkspaceFloatingStage({
    super.key,
    required this.controller,
    required this.isPhone,
    required this.child,
    this.stageStyle = FloatingStageStyle.floating,
    this.predictiveBackEnabled = true,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool isPhone;
  final Widget child;
  final FloatingStageStyle stageStyle;
  final bool predictiveBackEnabled;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        if (controller.windowMode != WorkspaceWindowMode.floating) {
          return VenirePredictiveBackContainer(
            enabled: controller.isWorkspaceFocused,
            predictiveEnabled: predictiveBackEnabled,
            onBack: controller.navigateBackInWorkspace,
            child: WorkspaceStageScope(
              windowMode: controller.windowMode,
              hostsWindowActions: false,
              onToggleFloating: controller.toggleFloatingMode,
              child: child,
            ),
          );
        }

        final scheme = Theme.of(context).colorScheme;
        final useSideRail = !isPhone;
        final activeId = controller.activeWorkspace?.workspaceId;
        void onSelect(String id) =>
            controller.selectWorkspace(id, collapseBar: true);
        void onExpandFullscreen() =>
            controller.setWindowMode(WorkspaceWindowMode.fullscreen);
        void onCollapseToFeed() => controller.collapseToFeed();
        final VoidCallback? onCloseActive =
            activeId != null ? () => controller.dismissWorkspace(activeId) : null;

        final outerPadding = EdgeInsets.symmetric(
          horizontal: isPhone ? 8 : 16,
          vertical: isPhone ? 8 : 12,
        );

        Widget stageBody;
        if (useSideRail && stageStyle == FloatingStageStyle.fused) {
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
          stageBody = Column(
            children: [
              FloatingBubbleStrip(
                controller: controller,
                vertical: false,
                fused: false,
                onSelectWorkspace: onSelect,
                onExpandFullscreen: onExpandFullscreen,
                onCollapseToFeed: onCollapseToFeed,
                onCloseActiveWorkspace: onCloseActive,
                imageBuilder: imageBuilder,
              ),
              const SizedBox(height: 8),
              Expanded(
                child: _FloatingWindowSurface(
                  key: const ValueKey('workspace_floating_window'),
                  child: child,
                ),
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
        elevation: 0, shadowColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
          side: BorderSide(color: scheme.outlineVariant),
        ),
        clipBehavior: Clip.antiAlias,
        child: child,
      ),
    );
  }
}

/// 1:1 对齐 `PtiloFloatingBubbleStrip`。
class FloatingBubbleStrip extends StatelessWidget {
  const FloatingBubbleStrip({
    super.key,
    required this.controller,
    required this.onSelectWorkspace,
    required this.onExpandFullscreen,
    required this.onCollapseToFeed,
    this.onCloseActiveWorkspace,
    this.vertical = false,
    this.fused = false,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback onExpandFullscreen;
  final VoidCallback onCollapseToFeed;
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
        elevation: 0, shadowColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(VenireShapes.full),
          side: BorderSide(color: scheme.outlineVariant),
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
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;
  final bool vertical;
  final VoidCallback onTap;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final indicator = AnimatedContainer(
      duration: VenireMotion.fastEffects,
      width: vertical ? 3 : (selected ? 16 : 4),
      height: vertical ? (selected ? 16 : 4) : 3,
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

    return Semantics(
      label: '切换到 ${workspace.displayTitle}',
      button: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(VenireShapes.medium),
        onTap: onTap,
        child: Padding(
          padding: vertical
              ? const EdgeInsets.symmetric(vertical: 2)
              : const EdgeInsets.symmetric(horizontal: 2),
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
    final buttons = <Widget>[
      IconButton.filledTonal(
        key: const ValueKey('floating_strip_add_feed'),
        tooltip: '回到主界面添加气泡',
        constraints: const BoxConstraints.tightFor(width: 36, height: 36),
        padding: EdgeInsets.zero,
        iconSize: 18,
        onPressed: onCollapseToFeed,
        icon: const Icon(Icons.add_rounded),
      ),
      IconButton.filledTonal(
        key: const ValueKey('floating_strip_fullscreen'),
        tooltip: '切换为独占全屏',
        constraints: const BoxConstraints.tightFor(width: 36, height: 36),
        padding: EdgeInsets.zero,
        iconSize: 18,
        style: IconButton.styleFrom(
          backgroundColor: scheme.primaryContainer,
          foregroundColor: scheme.onPrimaryContainer,
        ),
        onPressed: onExpandFullscreen,
        icon: const Icon(Icons.open_in_full_rounded),
      ),
      IconButton.filledTonal(
        key: const ValueKey('floating_strip_collapse'),
        tooltip: '收起气泡',
        constraints: const BoxConstraints.tightFor(width: 36, height: 36),
        padding: EdgeInsets.zero,
        iconSize: 18,
        onPressed: onCollapseToFeed,
        icon: const Icon(Icons.keyboard_arrow_down_rounded),
      ),
      if (onCloseActiveWorkspace != null)
        IconButton.filledTonal(
          key: const ValueKey('floating_strip_close'),
          tooltip: '关闭当前工作区',
          constraints: const BoxConstraints.tightFor(width: 36, height: 36),
          padding: EdgeInsets.zero,
          iconSize: 18,
          style: IconButton.styleFrom(
            backgroundColor: scheme.errorContainer,
            foregroundColor: scheme.onErrorContainer,
          ),
          onPressed: onCloseActiveWorkspace,
          icon: const Icon(Icons.close_rounded),
        ),
    ];

    if (vertical) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < buttons.length; i++) ...[
            if (i > 0) const SizedBox(height: 6),
            buttons[i],
          ],
        ],
      );
    }
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < buttons.length; i++) ...[
          if (i > 0) const SizedBox(width: 6),
          buttons[i],
        ],
      ],
    );
  }
}
