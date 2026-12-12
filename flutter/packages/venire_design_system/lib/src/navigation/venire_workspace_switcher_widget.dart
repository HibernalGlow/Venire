import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import 'package:venire_design_system/icons.dart';

import '../expressive_shapes.dart';
import 'venire_sidebar.dart';
import 'venire_workspace_emblem.dart';
import 'venire_workspace_switcher_stage.dart';

/// Density layout preset for [VenireWorkspaceSwitcherWidget].
enum VenireWorkspaceWidgetDensity {
  /// Automatically selects density from available widget constraints.
  auto,

  /// 1x1 compact emblem tile — tap to open the fullscreen Expressive stage.
  compact,

  /// 2x1 / 4x1 wide horizontal strip — one-tap workspace pills + expand button.
  wide,

  /// 2x2 medium card — current workspace header + quick switcher pills.
  medium,

  /// 4x2 expanded Bento dashboard — active header + M3E connected grouped list.
  expanded,
}

/// Standalone / embeddable Material 3 Expressive workspace switcher widget.
///
/// Adapts across Bento widget densities (`compact`, `wide`, `medium`,
/// `expanded`) using solid M3E tonal surfaces, polygon emblems, connected
/// grouped list shapes, and one-tap launch into the fullscreen Expressive stage.
class VenireWorkspaceSwitcherWidget extends StatelessWidget {
  const VenireWorkspaceSwitcherWidget({
    super.key,
    required this.workspaces,
    required this.activeWorkspaceId,
    required this.onSelectWorkspace,
    this.onManageWorkspaces,
    this.density = VenireWorkspaceWidgetDensity.auto,
    this.title = '切换工作空间',
    this.manageLabel = '管理 / 新建工作空间…',
    this.currentBadgeLabel = '当前',
    this.portalMode = VenireWorkspaceSwitcherMode.fullscreen,
    this.activeLeading,
    this.isEditing = false,
    this.borderless = false,
    this.reduceMotion,
  });

  final List<VenireSidebarWorkspaceItem> workspaces;
  final String activeWorkspaceId;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback? onManageWorkspaces;
  final VenireWorkspaceWidgetDensity density;
  final String title;
  final String manageLabel;
  final String currentBadgeLabel;
  final VenireWorkspaceSwitcherMode portalMode;
  final Widget? activeLeading;
  final bool isEditing;
  final bool borderless;
  final bool? reduceMotion;

  VenireSidebarWorkspaceItem? get _activeWorkspace {
    for (final ws in workspaces) {
      if (ws.id == activeWorkspaceId) return ws;
    }
    return workspaces.isEmpty ? null : workspaces.first;
  }

  int get _activeIndex {
    final idx = workspaces.indexWhere((w) => w.id == activeWorkspaceId);
    return idx >= 0 ? idx : 0;
  }

  VenireWorkspaceWidgetDensity _resolveDensity(BoxConstraints constraints) {
    if (density != VenireWorkspaceWidgetDensity.auto) return density;
    final w = constraints.maxWidth.isFinite ? constraints.maxWidth : 340.0;
    final h = constraints.maxHeight.isFinite ? constraints.maxHeight : 180.0;
    if (w < 170 && h < 170) return VenireWorkspaceWidgetDensity.compact;
    if (h < 120) return VenireWorkspaceWidgetDensity.wide;
    if (w >= 340 && h >= 210) return VenireWorkspaceWidgetDensity.expanded;
    return VenireWorkspaceWidgetDensity.medium;
  }

  Future<void> _openPortal(BuildContext context) async {
    if (isEditing) return;
    HapticFeedback.selectionClick();
    Rect? anchorRect;
    final box = context.findRenderObject();
    if (box is RenderBox && box.hasSize) {
      anchorRect = box.localToGlobal(Offset.zero) & box.size;
    }
    final result = await showVenireWorkspaceSwitcher(
      context,
      workspaces: workspaces,
      activeWorkspaceId: activeWorkspaceId,
      initialMode: portalMode,
      anchorRect: anchorRect,
      menuTitle: title,
      manageLabel: manageLabel,
      currentBadgeLabel: currentBadgeLabel,
      showManageAction: onManageWorkspaces != null,
      activeLeading: activeLeading,
      reduceMotion: reduceMotion,
    );
    if (result == null) return;
    if (result.manageRequested) {
      onManageWorkspaces?.call();
    } else if (result.selectedWorkspaceId != null &&
        result.selectedWorkspaceId != activeWorkspaceId) {
      onSelectWorkspace(result.selectedWorkspaceId!);
    }
  }

  @override
  Widget build(BuildContext context) {
    final active = _activeWorkspace;
    if (active == null) return const SizedBox.shrink();

    final scheme = Theme.of(context).colorScheme;
    final accent = active.accentColor ?? scheme.primary;

    return LayoutBuilder(
      builder: (context, constraints) {
        final effective = _resolveDensity(constraints);
        final corner = effective == VenireWorkspaceWidgetDensity.compact
            ? 24.0
            : 28.0;

        return Material(
          key: ValueKey('venire_ws_widget_${effective.name}'),
          color: borderless ? Colors.transparent : scheme.surfaceContainerLow,
          shape: VenireShapes.allShape(corner).copyWith(
            side: borderless
                ? BorderSide.none
                : BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
          ),
          clipBehavior: Clip.antiAlias,
          child: switch (effective) {
            VenireWorkspaceWidgetDensity.compact => _buildCompact(
              context,
              active: active,
              accent: accent,
            ),
            VenireWorkspaceWidgetDensity.wide => _buildWide(
              context,
              active: active,
              accent: accent,
            ),
            VenireWorkspaceWidgetDensity.medium => _buildMedium(
              context,
              active: active,
              accent: accent,
            ),
            VenireWorkspaceWidgetDensity.expanded => _buildExpanded(
              context,
              active: active,
              accent: accent,
            ),
            VenireWorkspaceWidgetDensity.auto => const SizedBox.shrink(),
          },
        );
      },
    );
  }

  Widget _buildCompact(
    BuildContext context, {
    required VenireSidebarWorkspaceItem active,
    required Color accent,
  }) {
    final textTheme = Theme.of(context).textTheme;
    return InkWell(
      key: const ValueKey('venire_ws_widget_open_portal'),
      onTap: () => _openPortal(context),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                VenireWorkspaceEmblem(
                  id: active.id,
                  iconText: active.iconText,
                  accentColor: accent,
                  index: _activeIndex,
                  size: 40,
                  isActive: true,
                  leading: activeLeading ?? active.leading,
                ),
                const Spacer(),
                GlyphIcon(
                  AppGlyphs.fullscreen,
                  size: 16,
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ],
            ),
            Text(
              active.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: textTheme.titleSmall?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWide(
    BuildContext context, {
    required VenireSidebarWorkspaceItem active,
    required Color accent,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      child: Row(
        children: [
          VenireWorkspaceEmblem(
            id: active.id,
            iconText: active.iconText,
            accentColor: accent,
            index: _activeIndex,
            size: 38,
            isActive: true,
            leading: activeLeading ?? active.leading,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final ws in workspaces)
                    Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: () {
                        final isCurrent = ws.id == activeWorkspaceId;
                        final wsAccent = ws.accentColor ?? scheme.primary;
                        final tonal = resolveWorkspaceTonalColors(
                          accent: wsAccent,
                          scheme: scheme,
                          brightness: Theme.of(context).brightness,
                          isCurrent: isCurrent,
                          isFocused: false,
                        );
                        return Material(
                          key: ValueKey('venire_ws_widget_pill_${ws.id}'),
                          color: isCurrent
                              ? tonal.badgeFill
                              : scheme.surfaceContainerHigh,
                          shape: VenireShapes.pillShape,
                          clipBehavior: Clip.antiAlias,
                          child: InkWell(
                            onTap: () {
                              if (!isCurrent) onSelectWorkspace(ws.id);
                            },
                            child: Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 7,
                              ),
                              child: Text(
                                ws.name,
                                style: textTheme.labelMedium?.copyWith(
                                  color: isCurrent
                                      ? tonal.badgeForeground
                                      : scheme.onSurface,
                                  fontWeight: isCurrent
                                      ? FontWeight.w800
                                      : FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                        );
                      }(),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 6),
          M3EIconButton(
            key: const ValueKey('venire_ws_widget_open_portal'),
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.xs,
            shape: M3EIconButtonShapeVariant.round,
            tooltip: '展开全屏工作空间舞台',
            icon: const GlyphIcon(AppGlyphs.fullscreen, size: 15),
            onPressed: () => _openPortal(context),
          ),
        ],
      ),
    );
  }

  Widget _buildMedium(
    BuildContext context, {
    required VenireSidebarWorkspaceItem active,
    required Color accent,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              VenireWorkspaceEmblem(
                id: active.id,
                iconText: active.iconText,
                accentColor: accent,
                index: _activeIndex,
                size: 42,
                isActive: true,
                leading: activeLeading ?? active.leading,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      active.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (active.subtitle.isNotEmpty)
                      Text(
                        active.subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              M3EIconButton(
                key: const ValueKey('venire_ws_widget_open_portal'),
                variant: M3EIconButtonVariant.tonal,
                size: M3EIconButtonSize.xs,
                shape: M3EIconButtonShapeVariant.round,
                tooltip: '展开全屏工作空间舞台',
                icon: const GlyphIcon(AppGlyphs.fullscreen, size: 15),
                onPressed: () => _openPortal(context),
              ),
            ],
          ),
          const Spacer(),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final ws in workspaces.take(4))
                () {
                  final isCurrent = ws.id == activeWorkspaceId;
                  final wsAccent = ws.accentColor ?? scheme.primary;
                  final tonal = resolveWorkspaceTonalColors(
                    accent: wsAccent,
                    scheme: scheme,
                    brightness: Theme.of(context).brightness,
                    isCurrent: isCurrent,
                    isFocused: false,
                  );
                  return Material(
                    key: ValueKey('venire_ws_widget_pill_${ws.id}'),
                    color: isCurrent
                        ? tonal.badgeFill
                        : scheme.surfaceContainerHigh,
                    shape: VenireShapes.pillShape,
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () {
                        if (!isCurrent) onSelectWorkspace(ws.id);
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 11,
                          vertical: 6,
                        ),
                        child: Text(
                          ws.name,
                          style: textTheme.labelSmall?.copyWith(
                            color: isCurrent
                                ? tonal.badgeForeground
                                : scheme.onSurface,
                            fontWeight: isCurrent
                                ? FontWeight.w800
                                : FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                  );
                }(),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildExpanded(
    BuildContext context, {
    required VenireSidebarWorkspaceItem active,
    required Color accent,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final count = workspaces.length;

    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              VenireWorkspaceEmblem(
                id: active.id,
                iconText: active.iconText,
                accentColor: accent,
                index: _activeIndex,
                size: 44,
                isActive: true,
                leading: activeLeading ?? active.leading,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      active.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (active.subtitle.isNotEmpty)
                      Text(
                        active.subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              M3EIconButton(
                key: const ValueKey('venire_ws_widget_open_portal'),
                variant: M3EIconButtonVariant.tonal,
                size: M3EIconButtonSize.sm,
                shape: M3EIconButtonShapeVariant.round,
                tooltip: '展开全屏工作空间舞台',
                icon: const GlyphIcon(AppGlyphs.fullscreen, size: 16),
                onPressed: () => _openPortal(context),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: ListView.separated(
              padding: EdgeInsets.zero,
              itemCount: count,
              separatorBuilder: (_, _) => const SizedBox(height: 3),
              itemBuilder: (context, index) {
                final ws = workspaces[index];
                final isCurrent = ws.id == activeWorkspaceId;
                final wsAccent = ws.accentColor ?? scheme.primary;
                final tonal = resolveWorkspaceTonalColors(
                  accent: wsAccent,
                  scheme: scheme,
                  brightness: Theme.of(context).brightness,
                  isCurrent: isCurrent,
                  isFocused: false,
                );
                return Material(
                  key: ValueKey('venire_ws_widget_pill_${ws.id}'),
                  color: tonal.container,
                  shape: workspaceGroupedItemShape(index, count),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () {
                      if (!isCurrent) onSelectWorkspace(ws.id);
                    },
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                      child: Row(
                        children: [
                          VenireWorkspaceEmblem(
                            id: ws.id,
                            iconText: ws.iconText,
                            accentColor: wsAccent,
                            index: index,
                            size: 30,
                            isActive: isCurrent,
                            leading: isCurrent
                                ? (activeLeading ?? ws.leading)
                                : ws.leading,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              ws.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textTheme.bodyMedium?.copyWith(
                                fontWeight: isCurrent
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                              ),
                            ),
                          ),
                          if (isCurrent)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 2,
                              ),
                              decoration: ShapeDecoration(
                                color: tonal.badgeFill,
                                shape: VenireShapes.pillShape,
                              ),
                              child: Text(
                                currentBadgeLabel,
                                style: textTheme.labelSmall?.copyWith(
                                  color: tonal.badgeForeground,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
