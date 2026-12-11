import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bottom_bar_customizer.dart';
import 'workspace_floating_stage.dart';

/// 1:1 对齐 Ptilo `PtiloWorkspaceContextBottomBar.kt`（M3E 表现力升级版）：
/// 跨上下文 MD3E 悬浮超椭圆胶囊底栏，供「快速回顾」「画师主页」「在线搜索」「本地热度榜」等工作区直接复用：
/// - 将窗口控制与上下文高频操作合并为单一连续 `ConnectedButtonGroup`，获得统一的内外圆角形变与弹簧按压反馈；
/// - 处于悬浮台（`WorkspaceWindowMode.floating` 且由 `WorkspaceFloatingStage` 托管窗口操作）时，
///   自动隐藏重复的收起/全屏/关闭按钮，仅保留上下文高频操作；
/// - 长按（或右键）底栏任意区域即可自定义按钮排序、收纳至更多、隐藏与标签形态，无需额外自定义按钮。
class WorkspaceContextBottomBar extends StatelessWidget {
  const WorkspaceContextBottomBar({
    super.key,
    this.onMinimize,
    this.onPopOutToBubble,
    this.onClose,
    this.onToggleFloating,
    this.windowMode,
    this.trailingBubbleSlot,
    this.hasContextActions = false,
    this.actionSize = 38.0,
    this.useRhythmConnectedBar = true,
    this.barTestTag = 'workspace_context_bottom_bar',
    this.minimizeTestTag = 'workspace_bottom_minimize',
    this.closeTestTag = 'workspace_bottom_close',
    this.contextActions = const [],
    this.contextActionItems = const [],
    this.customizationScopeId,
    this.customizationTitle = '气泡底栏',
    this.customizationController,
    this.enableLongPressCustomize = true,
  });

  final VoidCallback? onMinimize;
  final VoidCallback? onPopOutToBubble;
  final VoidCallback? onClose;
  final VoidCallback? onToggleFloating;
  final WorkspaceWindowMode? windowMode;
  final Widget? trailingBubbleSlot;
  final bool hasContextActions;
  final double actionSize;
  final bool useRhythmConnectedBar;
  final String barTestTag;
  final String minimizeTestTag;
  final String closeTestTag;

  /// 旧版自由组件插槽（向后兼容）。新调用方应优先使用 [contextActionItems] 以融入统一连续按钮组。
  final List<Widget> contextActions;

  /// 结构化上下文动作项：与窗口级控制项合并到同一组 [ConnectedButtonGroup] 并支持长按自定义。
  final List<WorkspaceBottomBarAction> contextActionItems;

  /// 自定义配置作用域 ID（默认复用 [barTestTag]）。
  final String? customizationScopeId;

  /// 长按自定义弹窗标题（如「画师底栏」「快速回顾底栏」）。
  final String customizationTitle;

  /// 自定义状态管理器（默认使用全局单例）。
  final WorkspaceBottomBarCustomizationController? customizationController;

  /// 是否允许长按 / 右键底栏打开自定义弹窗（默认开启，且不渲染额外按钮）。
  final bool enableLongPressCustomize;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final stageScope = WorkspaceStageScope.maybeOf(context);
    final effectiveMode =
        windowMode ?? stageScope?.windowMode ?? WorkspaceWindowMode.fullscreen;
    final effectiveToggleFloating =
        onToggleFloating ?? stageScope?.onToggleFloating;

    final inBubble = onMinimize != null || onClose != null;
    final stageHostsWindowActions =
        inBubble &&
        effectiveMode == WorkspaceWindowMode.floating &&
        (stageScope?.hostsWindowActions ?? false);

    final effectiveHasContext =
        hasContextActions ||
        contextActionItems.isNotEmpty ||
        contextActions.isNotEmpty;

    if (stageHostsWindowActions && !effectiveHasContext) {
      return const SizedBox.shrink();
    }

    final rhythmMode =
        inBubble &&
        effectiveMode != WorkspaceWindowMode.floating &&
        useRhythmConnectedBar;
    final isFloating = effectiveMode == WorkspaceWindowMode.floating;

    final leadingWindowActions = <WorkspaceBottomBarAction>[
      if (!stageHostsWindowActions) ...[
        if (onMinimize != null)
          WorkspaceBottomBarAction(
            id: 'minimize',
            key: ValueKey(minimizeTestTag),
            label: '收起',
            tooltip: '收起为气泡',
            selected: rhythmMode,
            icon: const GlyphIcon(AppGlyphs.chevronDown),
            onPressed: onMinimize,
          )
        else if (onPopOutToBubble != null)
          WorkspaceBottomBarAction(
            id: 'pop_out_bubble',
            key: const ValueKey('special_panel_pop_out_bubble'),
            label: '气泡',
            tooltip: '转为悬浮气泡',
            icon: const GlyphIcon(AppGlyphs.openExternal),
            onPressed: onPopOutToBubble,
          ),
        if (inBubble && effectiveToggleFloating != null)
          WorkspaceBottomBarAction(
            id: 'toggle_floating',
            key: const ValueKey('workspace_toggle_floating_mode'),
            label: isFloating ? '全屏' : '悬浮',
            tooltip: isFloating ? '切换为独占全屏' : '切换为悬浮台',
            selected: isFloating,
            icon: VenireAutoGlyphIcon.fromIconData(
              isFloating
                  ? Icons.open_in_full_rounded
                  : Icons.picture_in_picture_alt_rounded,
            ),
            onPressed: effectiveToggleFloating,
          ),
      ],
    ];

    final trailingWindowActions = <WorkspaceBottomBarAction>[
      if (!stageHostsWindowActions && onClose != null)
        WorkspaceBottomBarAction(
          id: 'close',
          key: ValueKey(closeTestTag),
          label: '关闭',
          tooltip: '关闭',
          isDestructive: true,
          icon: GlyphIcon(AppGlyphs.close, color: scheme.error),
          onPressed: onClose,
        ),
    ];

    final unifiedActions = <WorkspaceBottomBarAction>[
      ...leadingWindowActions,
      ...contextActionItems,
      ...trailingWindowActions,
    ];

    final scopeId = customizationScopeId ?? barTestTag;
    final controller =
        customizationController ??
        WorkspaceBottomBarCustomizationController.instance;
    final canCustomize =
        enableLongPressCustomize && unifiedActions.isNotEmpty;

    void openCustomizer() {
      if (!canCustomize) return;
      showWorkspaceBottomBarCustomizer(
        context,
        scopeId: scopeId,
        title: customizationTitle,
        actions: unifiedActions,
        controller: controller,
      );
    }

    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final config = controller.configFor(scopeId);
        final normalized = config.normalizedRules(unifiedActions);
        final byId = {for (final a in unifiedActions) a.id: a};

        final visibleItems = <ConnectedButtonItem>[];
        final overflowItems = <VenireMoreMenuItem>[];

        void addVisible(WorkspaceBottomBarAction action) {
          visibleItems.add(
            ConnectedButtonItem(
              key: action.key,
              icon: action.icon,
              label: config.showLabels
                  ? Text(action.label, maxLines: 1)
                  : null,
              tooltip: action.tooltip ?? action.label,
              overflowLabel: action.label,
              selected: action.selected,
              enabled: action.enabled,
              onPressed: action.onPressed,
              onLongPressAnchored:
                  action.onLongPressAnchored ??
                  (canCustomize ? (_) => openCustomizer() : null),
            ),
          );
        }

        for (final rule in normalized) {
          final action = byId[rule.id];
          if (action == null) continue;
          switch (rule.placement) {
            case WorkspaceBottomBarPlacement.visible:
              addVisible(action);
            case WorkspaceBottomBarPlacement.overflow:
              overflowItems.add(
                VenireMoreMenuItem(
                  key: action.key,
                  leading: action.icon,
                  label: action.label,
                  checked: action.selected ? true : null,
                  danger: action.isDestructive,
                  onPressed: action.enabled ? action.onPressed : null,
                ),
              );
            case WorkspaceBottomBarPlacement.hidden:
              break;
          }
        }

        // 兜底保护：若所有按钮均被隐藏导致底栏空置，自动恢复展示全部动作避免无法关闭或再次长按定制。
        if (visibleItems.isEmpty &&
            overflowItems.isEmpty &&
            unifiedActions.isNotEmpty) {
          for (final action in unifiedActions) {
            addVisible(action);
          }
        }

        final children = <Widget>[];
        if (visibleItems.isNotEmpty || overflowItems.isNotEmpty) {
          children.add(
            ConnectedButtonGroup(
              size: ConnectedButtonSize.s,
              height: actionSize,
              style: ConnectedButtonStyle.tonal,
              spacing: 2.0,
              autoOverflow: false,
              items: visibleItems,
              overflowMenuItems: overflowItems,
            ),
          );
        }
        if (contextActions.isNotEmpty) {
          children.addAll(contextActions);
        }
        if (!stageHostsWindowActions &&
            effectiveMode != WorkspaceWindowMode.floating &&
            trailingBubbleSlot != null) {
          children.add(trailingBubbleSlot!);
        }

        Widget bar = Material(
          key: ValueKey(barTestTag),
          color: stageHostsWindowActions
              ? scheme.surfaceContainerHigh
              : rhythmMode
              ? scheme.surfaceContainerLow.withValues(alpha: 0.94)
              : scheme.surfaceContainerHigh,
          elevation: 0,
          shadowColor: Colors.transparent,
          shape: RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(VenireShapes.full),
            side: BorderSide(
              color: stageHostsWindowActions
                  ? scheme.outlineVariant.withValues(alpha: 0.6)
                  : rhythmMode
                  ? scheme.outlineVariant.withValues(alpha: 0.55)
                  : scheme.outlineVariant.withValues(alpha: 0.65),
            ),
          ),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: EdgeInsets.symmetric(
              horizontal: rhythmMode && !stageHostsWindowActions ? 8 : 10,
              vertical: 6,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: _withSpacing(
                children,
                rhythmMode && !stageHostsWindowActions ? 6 : 8,
              ),
            ),
          ),
        );

        if (canCustomize) {
          bar = GestureDetector(
            behavior: HitTestBehavior.translucent,
            onLongPress: openCustomizer,
            onSecondaryTap: openCustomizer,
            child: bar,
          );
        }

        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: bar,
        );
      },
    );
  }

  List<Widget> _withSpacing(List<Widget> items, double gap) {
    if (items.length <= 1) return items;
    final out = <Widget>[];
    for (var i = 0; i < items.length; i++) {
      if (i > 0) out.add(SizedBox(width: gap));
      out.add(items[i]);
    }
    return out;
  }
}
