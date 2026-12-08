part of 'venire_sidebar.dart';

/// [VenireSidebar] 原生工作空间条目模型（领域无关，Rossi / Ptilo 等模块均可直接复用）。
@immutable
class VenireSidebarWorkspaceItem {
  const VenireSidebarWorkspaceItem({
    required this.id,
    required this.name,
    required this.iconText,
    this.subtitle = '',
    this.badgeText,
    this.accentColor,
    this.pinned = false,
    this.leading,
  });

  final String id;
  final String name;
  final String iconText;
  final String subtitle;
  final String? badgeText;
  final Color? accentColor;
  final bool pinned;
  final Widget? leading;
}

/// [VenireSidebar] 原生工作空间切换与快捷条配置（融合 Arc 工作空间切换与 Rossi 侧栏几何）。
@immutable
class VenireSidebarWorkspaceConfig {
  const VenireSidebarWorkspaceConfig({
    required this.workspaces,
    required this.activeWorkspaceId,
    required this.onSelectWorkspace,
    this.onManageWorkspaces,
    this.menuTitle = '切换工作空间',
    this.manageLabel = '管理 / 新建工作空间…',
    this.currentBadgeLabel = '当前',
    this.showQuickSwitchStrip = true,
    this.activeLeading,
  });

  final List<VenireSidebarWorkspaceItem> workspaces;
  final String activeWorkspaceId;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback? onManageWorkspaces;
  final String menuTitle;
  final String manageLabel;
  final String currentBadgeLabel;
  final bool showQuickSwitchStrip;

  /// 当前激活空间的自定义品牌徽标（如 PtiloLogo）；为空时显示带主题色的双字缩写圆章。
  final Widget? activeLeading;

  VenireSidebarWorkspaceItem? get activeWorkspace {
    for (final ws in workspaces) {
      if (ws.id == activeWorkspaceId) return ws;
    }
    return workspaces.isEmpty ? null : workspaces.first;
  }
}

class _VenireSidebarWorkspaceHeader extends StatelessWidget {
  const _VenireSidebarWorkspaceHeader({
    required this.config,
    required this.geo,
    required this.colors,
    required this.progress,
  });

  final VenireSidebarWorkspaceConfig config;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final double progress;

  Future<void> _openPopover(BuildContext context) async {
    final box = context.findRenderObject() as RenderBox?;
    final overlay =
        Overlay.of(context).context.findRenderObject() as RenderBox?;
    if (box == null || overlay == null) return;
    final pos = RelativeRect.fromRect(
      Rect.fromPoints(
        box.localToGlobal(Offset.zero, ancestor: overlay),
        box.localToGlobal(box.size.bottomRight(Offset.zero), ancestor: overlay),
      ),
      Offset.zero & overlay.size,
    );
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    final selected = await showMenu<String>(
      context: context,
      position: pos,
      constraints: const BoxConstraints(minWidth: 248, maxWidth: 308),
      items: [
        PopupMenuItem<String>(
          enabled: false,
          height: 32,
          child: Text(
            config.menuTitle,
            style: textTheme.labelMedium?.copyWith(
              color: scheme.onSurfaceVariant,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        for (final ws in config.workspaces)
          PopupMenuItem<String>(
            key: ValueKey('venire_sidebar_ws_menu_${ws.id}'),
            value: 'switch:${ws.id}',
            child: _WorkspaceMenuRow(
              item: ws,
              isActive: ws.id == config.activeWorkspaceId,
              currentBadgeLabel: config.currentBadgeLabel,
            ),
          ),
        if (config.onManageWorkspaces != null) ...[
          const PopupMenuDivider(),
          PopupMenuItem<String>(
            key: const ValueKey('venire_sidebar_ws_menu_manage'),
            value: '__manage__',
            child: Row(
              children: [
                Icon(Icons.workspaces_outline, size: 18, color: scheme.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    config.manageLabel,
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );

    if (selected == null) return;
    if (selected == '__manage__') {
      config.onManageWorkspaces?.call();
      return;
    }
    if (selected.startsWith('switch:')) {
      config.onSelectWorkspace(selected.substring('switch:'.length));
    }
  }

  @override
  Widget build(BuildContext context) {
    final active = config.activeWorkspace;
    if (active == null) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = active.accentColor ?? scheme.primary;
    final badgeSize = 32.0;
    final leftInset = (geo.itemWidth - badgeSize) / 2;
    final tooltipText = active.subtitle.isNotEmpty
        ? '${active.name} · ${active.subtitle}'
        : active.name;

    final badge =
        config.activeLeading ??
        active.leading ??
        _WorkspaceInitialBadge(
          iconText: active.iconText,
          accentColor: accent,
          size: badgeSize,
          isActive: true,
        );

    return Padding(
      padding: EdgeInsets.fromLTRB(geo.sideInset, 4, geo.sideInset, 6),
      child: Tooltip(
        message: tooltipText,
        waitDuration: const Duration(milliseconds: 500),
        child: GestureDetector(
          key: const ValueKey('venire_sidebar_workspace_header'),
          onLongPress: config.onManageWorkspaces == null
              ? null
              : () {
                  HapticFeedback.mediumImpact();
                  config.onManageWorkspaces!();
                },
          onSecondaryTap: config.onManageWorkspaces,
          child: DecoratedBox(
            decoration: colors.isEnergy
                ? BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    color: scheme.surfaceContainer.withValues(alpha: progress),
                    border: Border.all(
                      color: scheme.outlineVariant.withValues(alpha: progress),
                    ),
                  )
                : const BoxDecoration(),
            child: Material(
              color: colors.isEnergy
                  ? Colors.transparent
                  : accent.withValues(alpha: 0.08 * progress),
              shape: colors.itemShape,
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => _openPopover(context),
                overlayColor: colors.overlay,
                customBorder: colors.itemShape,
                child: SizedBox(
                  height: 46,
                  child: ClipRect(
                    child: OverflowBox(
                      alignment: AlignmentDirectional.centerStart,
                      minWidth: geo.rowWidth,
                      maxWidth: geo.rowWidth,
                      child: Padding(
                        padding: EdgeInsetsDirectional.only(
                          start: math.max(0.0, leftInset),
                          end: 8,
                        ),
                        child: Row(
                          children: [
                            SizedBox(
                              width: badgeSize,
                              height: badgeSize,
                              child: Center(child: badge),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Opacity(
                                opacity: geo.labelOpacity,
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${active.name}${active.pinned ? ' ★' : ''}',
                                      maxLines: 1,
                                      overflow: TextOverflow.fade,
                                      softWrap: false,
                                      style: textTheme.titleSmall?.copyWith(
                                        color: colors.isEnergy
                                            ? scheme.onSurface
                                            : accent,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    if (active.subtitle.isNotEmpty)
                                      Text(
                                        active.subtitle,
                                        maxLines: 1,
                                        overflow: TextOverflow.fade,
                                        softWrap: false,
                                        style: textTheme.labelSmall?.copyWith(
                                          color: scheme.onSurfaceVariant,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                            Opacity(
                              opacity: geo.labelOpacity,
                              child: Icon(
                                Icons.unfold_more_rounded,
                                size: 16,
                                color: scheme.onSurfaceVariant,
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
          ),
        ),
      ),
    );
  }
}

/// 侧栏内 Arc 风格工作空间快捷切换条（展开态显示紧凑空间胶囊，收起态平滑折叠）。
class _VenireSidebarWorkspaceQuickStrip extends StatelessWidget {
  const _VenireSidebarWorkspaceQuickStrip({
    required this.config,
    required this.geo,
    required this.colors,
    required this.progress,
  });

  final VenireSidebarWorkspaceConfig config;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final double progress;

  @override
  Widget build(BuildContext context) {
    if (!config.showQuickSwitchStrip || config.workspaces.length < 2) {
      return const SizedBox.shrink();
    }
    final opacity = ((progress - 0.55) / 0.45).clamp(0.0, 1.0);
    if (opacity <= 0.01) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;

    return Opacity(
      opacity: opacity,
      child: Padding(
        padding: EdgeInsets.fromLTRB(geo.sideInset, 4, geo.sideInset, 4),
        child: Container(
          key: const ValueKey('venire_sidebar_workspace_quick_strip'),
          height: 34,
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 3),
          decoration: BoxDecoration(
            color: colors.isEnergy
                ? scheme.surfaceContainer
                : scheme.surfaceContainerHigh.withValues(alpha: 0.72),
            borderRadius: BorderRadius.circular(12),
            border: colors.isEnergy
                ? Border.all(color: scheme.outlineVariant)
                : null,
          ),
          child: Row(
            children: [
              Expanded(
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (final (index, ws) in config.workspaces.indexed)
                        _QuickWorkspacePill(
                          index: index,
                          item: ws,
                          isActive: ws.id == config.activeWorkspaceId,
                          isEnergy: colors.isEnergy,
                          isDark: colors.isDark,
                          onTap: () => config.onSelectWorkspace(ws.id),
                        ),
                    ],
                  ),
                ),
              ),
              if (config.onManageWorkspaces != null)
                Tooltip(
                  message: config.manageLabel,
                  child: InkWell(
                    key: const ValueKey('venire_sidebar_ws_quick_manage'),
                    borderRadius: BorderRadius.circular(8),
                    onTap: config.onManageWorkspaces,
                    child: SizedBox(
                      width: 26,
                      height: 26,
                      child: Icon(
                        Icons.add_rounded,
                        size: 16,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickWorkspacePill extends StatelessWidget {
  const _QuickWorkspacePill({
    required this.index,
    required this.item,
    required this.isActive,
    required this.isEnergy,
    required this.isDark,
    required this.onTap,
  });

  final int index;
  final VenireSidebarWorkspaceItem item;
  final bool isActive;
  final bool isEnergy;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final family = isEnergy ? VenireEnergyAccentFamily.forIndex(index) : null;
    final accent =
        item.accentColor ??
        (family != null
            ? (isDark ? family.midColor : family.topColor)
            : scheme.primary);
    final shortText = item.iconText
        .substring(0, item.iconText.length.clamp(0, 2))
        .toUpperCase();

    return Tooltip(
      message: item.subtitle.isNotEmpty
          ? '${item.name} · ${item.subtitle}'
          : item.name,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 2),
        child: Material(
          color: isActive
              ? accent.withValues(
                  alpha: isEnergy ? (isDark ? 0.22 : 0.14) : 0.18,
                )
              : Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
            side: (isEnergy && isActive)
                ? BorderSide(
                    color: accent.withValues(alpha: isDark ? 0.45 : 0.30),
                  )
                : BorderSide.none,
          ),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            key: ValueKey('venire_sidebar_ws_quick_${item.id}'),
            onTap: onTap,
            child: AnimatedContainer(
              duration: VenireMotion.fastEffects,
              curve: VenireMotion.standardSpatialCurve,
              height: 28,
              padding: EdgeInsets.symmetric(horizontal: isActive ? 8 : 6),
              alignment: Alignment.center,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: isActive
                          ? accent
                          : (family != null
                                ? family.restingTint(
                                    scheme.onSurfaceVariant,
                                    isDark ? Brightness.dark : Brightness.light,
                                  )
                                : scheme.onSurfaceVariant.withValues(
                                    alpha: 0.45,
                                  )),
                      shape: BoxShape.circle,
                      boxShadow: (isEnergy && isActive)
                          ? [
                              BoxShadow(
                                color: accent.withValues(alpha: 0.65),
                                blurRadius: 5,
                              ),
                            ]
                          : null,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    shortText,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      fontSize: 10,
                      fontWeight: isActive ? FontWeight.w800 : FontWeight.w600,
                      color: isActive ? accent : scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _WorkspaceMenuRow extends StatelessWidget {
  const _WorkspaceMenuRow({
    required this.item,
    required this.isActive,
    required this.currentBadgeLabel,
  });

  final VenireSidebarWorkspaceItem item;
  final bool isActive;
  final String currentBadgeLabel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = item.accentColor ?? scheme.primary;

    return Row(
      children: [
        _WorkspaceInitialBadge(
          iconText: item.iconText,
          accentColor: accent,
          size: 30,
          isActive: isActive,
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '${item.name}${item.pinned ? ' ★' : ''}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: textTheme.bodyMedium?.copyWith(
                  fontWeight: isActive ? FontWeight.w700 : FontWeight.w500,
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
        if (isActive)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              currentBadgeLabel,
              style: textTheme.labelSmall?.copyWith(
                color: accent,
                fontWeight: FontWeight.w700,
              ),
            ),
          )
        else if (item.badgeText != null && item.badgeText!.isNotEmpty)
          Text(
            item.badgeText!,
            style: textTheme.labelSmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
      ],
    );
  }
}

class _WorkspaceInitialBadge extends StatelessWidget {
  const _WorkspaceInitialBadge({
    required this.iconText,
    required this.accentColor,
    required this.size,
    required this.isActive,
  });

  final String iconText;
  final Color accentColor;
  final double size;
  final bool isActive;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final display = iconText
        .substring(0, iconText.length.clamp(0, 2))
        .toUpperCase();
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: isActive ? accentColor : scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(size * 0.34),
      ),
      alignment: Alignment.center,
      child: Text(
        display,
        style: TextStyle(
          fontSize: size * 0.36,
          fontWeight: FontWeight.w800,
          color: isActive ? scheme.onPrimary : scheme.onSurfaceVariant,
        ),
      ),
    );
  }
}
