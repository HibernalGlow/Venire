import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/icons.dart';

import '../energy/venire_energy_theme.dart';
import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'venire_sidebar.dart';
import 'venire_workspace_emblem.dart';
import 'venire_workspace_switcher_stage.dart';

Widget _mobileWorkspaceEditButton(VenireSidebarWorkspaceItem workspace) {
  final onEdit = workspace.onEdit;
  if (onEdit == null) return const SizedBox.shrink();
  return IconButton(
    key: ValueKey('venire_sidebar_ws_edit_${workspace.id}'),
    tooltip: workspace.editTooltip ?? '编辑',
    onPressed: onEdit,
    icon: const GlyphIcon(AppGlyphs.edit, size: 18),
  );
}

Widget _mobileWorkspaceToggleButton(VenireSidebarWorkspaceItem workspace) {
  if (workspace.onToggle == null) return const SizedBox.shrink();
  return _MobileWorkspaceToggleButton(
    key: ValueKey('mobile_ws_toggle_${workspace.id}'),
    workspace: workspace,
  );
}

class _MobileWorkspaceToggleButton extends StatefulWidget {
  const _MobileWorkspaceToggleButton({super.key, required this.workspace});

  final VenireSidebarWorkspaceItem workspace;

  @override
  State<_MobileWorkspaceToggleButton> createState() =>
      _MobileWorkspaceToggleButtonState();
}

class _MobileWorkspaceToggleButtonState
    extends State<_MobileWorkspaceToggleButton> {
  late bool _active = widget.workspace.toggleActive;

  @override
  void didUpdateWidget(covariant _MobileWorkspaceToggleButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.workspace.toggleActive != widget.workspace.toggleActive) {
      _active = widget.workspace.toggleActive;
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return IconButton(
      key: ValueKey('venire_ws_toggle_${widget.workspace.id}'),
      tooltip:
          widget.workspace.toggleTooltip ?? (_active ? '关闭边看边存' : '开启边看边存'),
      isSelected: _active,
      padding: EdgeInsets.zero,
      constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
      visualDensity: VisualDensity.compact,
      style: IconButton.styleFrom(
        backgroundColor: _active ? scheme.primaryContainer : Colors.transparent,
        foregroundColor: _active
            ? scheme.onPrimaryContainer
            : scheme.onSurfaceVariant,
        shape: const CircleBorder(),
      ),
      onPressed: () {
        setState(() => _active = !_active);
        widget.workspace.onToggle?.call();
      },
      icon: AnimatedSwitcher(
        duration: const Duration(milliseconds: 160),
        child: GlyphIcon(
          _active ? AppGlyphs.downloadDone : AppGlyphs.download,
          key: ValueKey(_active),
          size: 18,
        ),
      ),
    );
  }
}

Widget _mobileWorkspaceOpenInNewWindowButton(
  VenireSidebarWorkspaceItem workspace,
) {
  final onOpen = workspace.onOpenInNewWindow;
  if (onOpen == null) return const SizedBox.shrink();
  return IconButton(
    key: ValueKey('venire_mobile_ws_open_window_${workspace.id}'),
    tooltip: workspace.openInNewWindowTooltip ?? '在新窗口打开',
    onPressed: onOpen,
    icon: const Icon(Icons.open_in_new_rounded, size: 18),
  );
}

/// 移动端 Arc 风格 × Material 3 Expressive 站点切换按钮：
/// - 紧邻悬浮底栏（`VenireDockAnchor.floatingBeside`）或嵌入通栏底栏右侧，单手拇指即达；
/// - 单击打开轻量级 M3E 站点面板（零着色器、移动端零掉帧）；
/// - 左右轻扫直接顺/逆序切换相邻站点（Arc Mobile 空间手势）；
/// - 长按直接进入站点管理。
class VenireMobileWorkspaceDockButton extends StatefulWidget {
  const VenireMobileWorkspaceDockButton({
    super.key,
    required this.config,
    this.compact = false,
  });

  final VenireSidebarWorkspaceConfig config;

  /// 通栏底栏（`expressiveDocked`）内使用紧凑尺寸，悬浮底栏旁使用 56dp 匹配高度。
  final bool compact;

  @override
  State<VenireMobileWorkspaceDockButton> createState() =>
      _VenireMobileWorkspaceDockButtonState();
}

class _VenireMobileWorkspaceDockButtonState
    extends State<VenireMobileWorkspaceDockButton> {
  bool _pressed = false;
  double _dragAccumDx = 0;

  void _cycleWorkspace(int delta) {
    final list = widget.config.workspaces;
    if (list.length < 2) return;
    final currentIndex = list.indexWhere(
      (w) => w.id == widget.config.activeWorkspaceId,
    );
    final base = currentIndex < 0 ? 0 : currentIndex;
    final nextIndex = (base + delta) % list.length;
    final target = list[nextIndex < 0 ? nextIndex + list.length : nextIndex];
    if (target.id == widget.config.activeWorkspaceId) return;
    HapticFeedback.selectionClick();
    widget.config.onSelectWorkspace(target.id);
  }

  Future<void> _openMobileSheet() async {
    HapticFeedback.lightImpact();
    final result = await showVenireMobileWorkspaceSheet(
      context,
      workspaces: widget.config.workspaces,
      activeWorkspaceId: widget.config.activeWorkspaceId,
      menuTitle: widget.config.menuTitle,
      manageLabel: widget.config.manageLabel,
      currentBadgeLabel: widget.config.currentBadgeLabel,
      showManageAction: widget.config.onManageWorkspaces != null,
      activeLeading: widget.config.activeLeading,
    );
    if (!mounted || result == null) return;
    if (result.manageRequested) {
      widget.config.onManageWorkspaces?.call();
      return;
    }
    final targetId = result.selectedWorkspaceId;
    if (targetId != null && targetId != widget.config.activeWorkspaceId) {
      widget.config.onSelectWorkspace(targetId);
    }
  }

  @override
  Widget build(BuildContext context) {
    final active = widget.config.activeWorkspace;
    if (active == null) return const SizedBox.shrink();

    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isDark = scheme.brightness == Brightness.dark;
    final accent = active.accentColor ?? scheme.primary;
    final activeIndex = widget.config.workspaces.indexWhere(
      (w) => w.id == active.id,
    );

    final double buttonSize = widget.compact ? 42.0 : 56.0;
    final double emblemSize = widget.compact ? 26.0 : 32.0;
    final double cornerRadius = _pressed
        ? (widget.compact ? 12.0 : 16.0)
        : (widget.compact ? 15.0 : 22.0);
    final bgColor = energy != null
        ? scheme.surfaceContainerHigh
        : Color.alphaBlend(
            accent.withValues(alpha: isDark ? 0.22 : 0.14),
            scheme.primaryContainer,
          );

    final emblem =
        active.leading ??
        widget.config.activeLeading ??
        VenireWorkspaceEmblem(
          id: active.id,
          iconText: active.iconText,
          accentColor: accent,
          index: activeIndex < 0 ? 0 : activeIndex,
          size: emblemSize,
          isActive: true,
        );

    return Tooltip(
      message: '${active.name} · 点击或左右滑动切换站点',
      child: Semantics(
        button: true,
        label: '${widget.config.menuTitle}，当前：${active.name}',
        child: GestureDetector(
          key: const ValueKey('venire_mobile_workspace_dock_button'),
          onLongPress: widget.config.onManageWorkspaces == null
              ? null
              : () {
                  HapticFeedback.mediumImpact();
                  widget.config.onManageWorkspaces!();
                },
          onHorizontalDragStart: (_) => _dragAccumDx = 0,
          onHorizontalDragUpdate: (d) => _dragAccumDx += d.delta.dx,
          onHorizontalDragEnd: (d) {
            final vx = d.velocity.pixelsPerSecond.dx;
            if (_dragAccumDx <= -24 || vx <= -280) {
              _cycleWorkspace(1);
            } else if (_dragAccumDx >= 24 || vx >= 280) {
              _cycleWorkspace(-1);
            }
            _dragAccumDx = 0;
          },
          child: AnimatedContainer(
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.standardSpatialCurve,
            width: buttonSize,
            height: buttonSize,
            decoration: ShapeDecoration(
              color: bgColor,
              shape: RoundedSuperellipseBorder(
                borderRadius: BorderRadius.circular(cornerRadius),
                side: energy != null
                    ? BorderSide(
                        color: accent.withValues(alpha: isDark ? 0.45 : 0.30),
                      )
                    : BorderSide.none,
              ),
            ),
            child: Material(
              type: MaterialType.transparency,
              shape: RoundedSuperellipseBorder(
                borderRadius: BorderRadius.circular(cornerRadius),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: _openMobileSheet,
                onHighlightChanged: (v) {
                  if (_pressed != v) setState(() => _pressed = v);
                },
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    AnimatedSwitcher(
                      duration: VenireMotion.fastEffects,
                      switchInCurve: VenireMotion.standardSpatialCurve,
                      switchOutCurve: Curves.easeOut,
                      child: SizedBox(
                        key: ValueKey(active.id),
                        width: emblemSize,
                        height: emblemSize,
                        child: Center(child: emblem),
                      ),
                    ),
                    if (!widget.compact && widget.config.workspaces.length > 1)
                      Positioned(
                        right: 6,
                        bottom: 6,
                        child: Container(
                          width: 14,
                          height: 14,
                          decoration: BoxDecoration(
                            color: scheme.surfaceContainerLowest.withValues(
                              alpha: 0.92,
                            ),
                            shape: BoxShape.circle,
                          ),
                          alignment: Alignment.center,
                          child: GlyphIcon(
                            AppGlyphs.unfold,
                            size: 10,
                            color: accent,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 移动端轻量级 Arc × Material 3 Expressive 站点切换底部抽屉：
/// - 零着色器、纯 M3E Tonal Bento 卡片 + 异形多边形徽章，低端机也丝滑；
/// - 6 个以内用 2 列紧凑便当卡片，超过 6 个自动切换为 M3E 连接式分组列表；
/// - 支持一键进入全屏切换舞台或站点管理。
Future<VenireWorkspaceSwitcherResult?> showVenireMobileWorkspaceSheet(
  BuildContext context, {
  required List<VenireSidebarWorkspaceItem> workspaces,
  required String activeWorkspaceId,
  String menuTitle = '切换站点',
  String manageLabel = '管理站点',
  String currentBadgeLabel = '当前',
  bool showManageAction = true,
  Widget? activeLeading,
}) {
  return showModalBottomSheet<VenireWorkspaceSwitcherResult>(
    context: context,
    useSafeArea: true,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (sheetCtx) => _VenireMobileWorkspaceSheet(
      workspaces: workspaces,
      activeWorkspaceId: activeWorkspaceId,
      menuTitle: menuTitle,
      manageLabel: manageLabel,
      currentBadgeLabel: currentBadgeLabel,
      showManageAction: showManageAction,
      activeLeading: activeLeading,
    ),
  );
}

class _VenireMobileWorkspaceSheet extends StatelessWidget {
  const _VenireMobileWorkspaceSheet({
    required this.workspaces,
    required this.activeWorkspaceId,
    required this.menuTitle,
    required this.manageLabel,
    required this.currentBadgeLabel,
    required this.showManageAction,
    this.activeLeading,
  });

  final List<VenireSidebarWorkspaceItem> workspaces;
  final String activeWorkspaceId;
  final String menuTitle;
  final String manageLabel;
  final String currentBadgeLabel;
  final bool showManageAction;
  final Widget? activeLeading;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.72;
    final useBentoGrid = workspaces.length <= 6;

    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
      child: Material(
        key: const ValueKey('venire_mobile_workspace_sheet'),
        color: scheme.surfaceContainerLow,
        shape: const RoundedSuperellipseBorder(
          borderRadius: BorderRadius.all(Radius.circular(28)),
        ),
        clipBehavior: Clip.antiAlias,
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: maxHeight),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 10),
                Center(
                  child: Container(
                    width: 36,
                    height: 4,
                    decoration: BoxDecoration(
                      color: scheme.outlineVariant,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 14, 10),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              menuTitle,
                              style: textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '${workspaces.length} 个已启用站点 · 切换保持原位不刷新',
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (showManageAction)
                        FilledButton.tonalIcon(
                          key: const ValueKey('venire_mobile_ws_sheet_manage'),
                          onPressed: () => Navigator.of(
                            context,
                          ).pop(const VenireWorkspaceSwitcherResult.manage()),
                          style: FilledButton.styleFrom(
                            visualDensity: VisualDensity.compact,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                          ),
                          icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
                          label: Text(
                            manageLabel.length > 6 ? '管理' : manageLabel,
                          ),
                        ),
                    ],
                  ),
                ),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(14, 2, 14, 16),
                    child: useBentoGrid
                        ? _buildBentoGrid(context)
                        : _buildGroupedList(context),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBentoGrid(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 10.0;
        final tileWidth = math.max(120.0, (constraints.maxWidth - gap) / 2);
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: [
            for (final (index, ws) in workspaces.indexed)
              SizedBox(
                width: tileWidth,
                child: _MobileBentoWorkspaceCard(
                  ws: ws,
                  index: index,
                  isActive: ws.id == activeWorkspaceId,
                  currentBadgeLabel: currentBadgeLabel,
                  activeLeading: ws.id == activeWorkspaceId
                      ? activeLeading
                      : null,
                  onTap: () {
                    HapticFeedback.selectionClick();
                    Navigator.of(context)
                        .pop(VenireWorkspaceSwitcherResult.select(ws.id));
                  },
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildGroupedList(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final (index, ws) in workspaces.indexed) ...[
          if (index > 0) const SizedBox(height: 3),
          _MobileGroupedWorkspaceRow(
            ws: ws,
            index: index,
            count: workspaces.length,
            isActive: ws.id == activeWorkspaceId,
            currentBadgeLabel: currentBadgeLabel,
            activeLeading: ws.id == activeWorkspaceId ? activeLeading : null,
            onTap: () {
              HapticFeedback.selectionClick();
              Navigator.of(context)
                  .pop(VenireWorkspaceSwitcherResult.select(ws.id));
            },
          ),
        ],
      ],
    );
  }
}

class _MobileBentoWorkspaceCard extends StatelessWidget {
  const _MobileBentoWorkspaceCard({
    required this.ws,
    required this.index,
    required this.isActive,
    required this.currentBadgeLabel,
    required this.onTap,
    this.activeLeading,
  });

  final VenireSidebarWorkspaceItem ws;
  final int index;
  final bool isActive;
  final String currentBadgeLabel;
  final VoidCallback onTap;
  final Widget? activeLeading;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = ws.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: scheme.brightness,
      isCurrent: isActive,
      isFocused: false,
    );
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(isActive ? 22 : 18),
      side: isActive
          ? BorderSide(color: tonal.outline, width: 1.4)
          : BorderSide.none,
    );

    final emblem =
        ws.leading ??
        activeLeading ??
        VenireWorkspaceEmblem(
          id: ws.id,
          iconText: ws.iconText,
          accentColor: accent,
          index: index,
          size: 38,
          isActive: isActive,
        );

    return Material(
      key: ValueKey('venire_mobile_ws_card_${ws.id}'),
      color: tonal.container,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        customBorder: shape,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  SizedBox(width: 38, height: 38, child: Center(child: emblem)),
                  const Spacer(),
                  if (isActive)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: ShapeDecoration(
                        color: tonal.badgeFill,
                        shape: VenireShapes.pillShape,
                      ),
                      child: Text(
                        currentBadgeLabel,
                        style: textTheme.labelSmall?.copyWith(
                          color: tonal.badgeForeground,
                          fontWeight: FontWeight.w700,
                          fontSize: 10,
                        ),
                      ),
                    )
                  else if (ws.badgeText != null && ws.badgeText!.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 2,
                      ),
                      decoration: ShapeDecoration(
                        color: scheme.surfaceContainerHighest,
                        shape: VenireShapes.pillShape,
                      ),
                      child: Text(
                        ws.badgeText!,
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontSize: 10,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${ws.name}${ws.pinned ? ' ★' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.titleSmall?.copyWith(
                            color: tonal.onContainer,
                            fontWeight: isActive
                                ? FontWeight.w800
                                : FontWeight.w700,
                          ),
                        ),
                        if (ws.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            ws.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  _mobileWorkspaceToggleButton(ws),
                  _mobileWorkspaceEditButton(ws),
                  _mobileWorkspaceOpenInNewWindowButton(ws),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MobileGroupedWorkspaceRow extends StatelessWidget {
  const _MobileGroupedWorkspaceRow({
    required this.ws,
    required this.index,
    required this.count,
    required this.isActive,
    required this.currentBadgeLabel,
    required this.onTap,
    this.activeLeading,
  });

  final VenireSidebarWorkspaceItem ws;
  final int index;
  final int count;
  final bool isActive;
  final String currentBadgeLabel;
  final VoidCallback onTap;
  final Widget? activeLeading;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = ws.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: scheme.brightness,
      isCurrent: isActive,
      isFocused: false,
    );
    final shape = workspaceGroupedItemShape(index, count);
    final emblem =
        ws.leading ??
        activeLeading ??
        VenireWorkspaceEmblem(
          id: ws.id,
          iconText: ws.iconText,
          accentColor: accent,
          index: index,
          size: 34,
          isActive: isActive,
        );

    return Material(
      key: ValueKey('venire_mobile_ws_card_${ws.id}'),
      color: tonal.container,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        customBorder: shape,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
          child: Row(
            children: [
              SizedBox(width: 34, height: 34, child: Center(child: emblem)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${ws.name}${ws.pinned ? ' ★' : ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: isActive
                            ? FontWeight.w800
                            : FontWeight.w600,
                      ),
                    ),
                    if (ws.subtitle.isNotEmpty)
                      Text(
                        ws.subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              if (isActive)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4,
                  ),
                  decoration: ShapeDecoration(
                    color: tonal.badgeFill,
                    shape: VenireShapes.pillShape,
                  ),
                  child: Text(
                    currentBadgeLabel,
                    style: textTheme.labelSmall?.copyWith(
                      color: tonal.badgeForeground,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              _mobileWorkspaceToggleButton(ws),
              _mobileWorkspaceEditButton(ws),
              _mobileWorkspaceOpenInNewWindowButton(ws),
            ],
          ),
        ),
      ),
    );
  }
}
