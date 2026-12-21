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
    this.onEdit,
    this.editTooltip,
    this.onOpenInNewWindow,
    this.openInNewWindowTooltip,
    this.onToggle,
    this.toggleActive = false,
    this.toggleTooltip,
  });

  final String id;
  final String name;
  final String iconText;
  final String subtitle;
  final String? badgeText;
  final Color? accentColor;
  final bool pinned;
  final Widget? leading;

  /// Optional secondary action shown beside the workspace card's select affordance.
  final VoidCallback? onEdit;

  /// Tooltip for [onEdit], supplied by the owning feature for localization.
  final String? editTooltip;

  /// Optional per-workspace action for hosts that support window instances.
  final VoidCallback? onOpenInNewWindow;

  /// Tooltip for [onOpenInNewWindow], supplied by the owning feature.
  final String? openInNewWindowTooltip;

  /// Optional per-workspace boolean toggle rendered as a switch-style icon.
  final VoidCallback? onToggle;

  /// Initial state of the toggle icon when [onToggle] is non-null.
  final bool toggleActive;

  /// Tooltip for [onToggle], supplied by the owning feature.
  final String? toggleTooltip;
}

/// [VenireSidebar] 原生工作空间切换与快捷条配置（融合 Arc 工作空间切换与 M3E 侧栏几何）。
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
    this.showHeader = true,
    this.activeLeading,
    this.switcherMode = VenireWorkspaceSwitcherMode.fullscreen,
  });

  final List<VenireSidebarWorkspaceItem> workspaces;
  final String activeWorkspaceId;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback? onManageWorkspaces;
  final String menuTitle;
  final String manageLabel;
  final String currentBadgeLabel;
  final bool showQuickSwitchStrip;

  /// 是否在侧栏顶部渲染工作空间切换头部；关闭时回退为普通品牌头部。
  final bool showHeader;

  /// 当前激活空间的自定义品牌徽标（如 PtiloLogo）；为空时显示带主题色的 M3E 异形徽章。
  final Widget? activeLeading;

  /// 点击侧栏工作空间头部的默认展示模式（全屏舞台 / 局部悬浮面板，均支持实时互切）。
  final VenireWorkspaceSwitcherMode switcherMode;

  VenireSidebarWorkspaceItem? get activeWorkspace {
    for (final ws in workspaces) {
      if (ws.id == activeWorkspaceId) return ws;
    }
    return workspaces.isEmpty ? null : workspaces.first;
  }
}

/// 侧栏顶部 Arc × M3E 当前站点头部卡：
/// - 展开态：带当前站点主题色微染的 M3E 超椭圆容器（18dp），展示异形徽章、站点名、原型副标题与切换箭头；
/// - 收起态：居中展示 34dp 异形徽章，单击唤起切换舞台，长按/右键直达管理。
class _VenireSidebarWorkspaceHeader extends StatelessWidget {
  const _VenireSidebarWorkspaceHeader({
    required this.config,
    required this.geo,
    required this.colors,
    required this.progress,
    this.translucent = false,
  });

  final VenireSidebarWorkspaceConfig config;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final double progress;
  final bool translucent;

  Future<void> _openPopover(BuildContext context) async {
    Rect? anchorRect;
    final box = context.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      anchorRect = box.localToGlobal(Offset.zero) & box.size;
    }
    final result = await showVenireWorkspaceSwitcher(
      context,
      workspaces: config.workspaces,
      activeWorkspaceId: config.activeWorkspaceId,
      initialMode: config.switcherMode,
      anchorRect: anchorRect,
      menuTitle: config.menuTitle,
      manageLabel: config.manageLabel,
      currentBadgeLabel: config.currentBadgeLabel,
      showManageAction: config.onManageWorkspaces != null,
      activeLeading: config.activeLeading,
    );
    if (result == null) return;
    if (result.manageRequested) {
      config.onManageWorkspaces?.call();
      return;
    }
    final targetId = result.selectedWorkspaceId;
    if (targetId != null) {
      config.onSelectWorkspace(targetId);
    }
  }

  @override
  Widget build(BuildContext context) {
    final active = config.activeWorkspace;
    if (active == null) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = active.accentColor ?? scheme.primary;
    const badgeSize = 32.0;
    final leftInset = (geo.itemWidth - badgeSize) / 2;
    final tooltipText = active.subtitle.isNotEmpty
        ? '${active.name} · ${active.subtitle}'
        : active.name;
    final activeIndex = config.workspaces.indexWhere((w) => w.id == active.id);
    final headerShape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(lerpDouble(14, 18, progress)!),
    );
    final expandedFill = translucent
        ? (colors.isEnergy
              ? scheme.onSurface.withValues(alpha: colors.isDark ? 0.06 : 0.04)
              : accent.withValues(alpha: colors.isDark ? 0.14 : 0.09))
        : (colors.isEnergy
              ? scheme.surfaceContainer
              : Color.alphaBlend(
                  accent.withValues(alpha: colors.isDark ? 0.16 : 0.10),
                  scheme.surfaceContainerHigh,
                ));
    final headerFill = Color.lerp(
      accent.withValues(alpha: colors.isDark ? 0.14 : 0.09),
      expandedFill,
      progress,
    )!;

    final badge =
        config.activeLeading ??
        active.leading ??
        VenireWorkspaceEmblem(
          id: active.id,
          iconText: active.iconText,
          accentColor: accent,
          index: activeIndex < 0 ? 0 : activeIndex,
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
                ? ShapeDecoration(
                    shape: RoundedSuperellipseBorder(
                      borderRadius: BorderRadius.circular(
                        lerpDouble(14, 18, progress)!,
                      ),
                      side: BorderSide(
                        color: scheme.outlineVariant.withValues(
                          alpha: 0.4 + 0.6 * progress,
                        ),
                      ),
                    ),
                    color: headerFill,
                  )
                : const BoxDecoration(),
            child: Material(
              color: colors.isEnergy ? Colors.transparent : headerFill,
              shape: headerShape,
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => _openPopover(context),
                overlayColor: colors.overlay,
                customBorder: headerShape,
                child: SizedBox(
                  height: 48,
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
                                        height: 1.15,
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
                                          height: 1.2,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ),
                            Opacity(
                              opacity: geo.labelOpacity,
                              child: Container(
                                width: 24,
                                height: 24,
                                decoration: BoxDecoration(
                                  color: translucent
                                      ? scheme.onSurface.withValues(alpha: 0.08)
                                      : scheme.surfaceContainerLowest
                                            .withValues(alpha: 0.65),
                                  shape: BoxShape.circle,
                                ),
                                alignment: Alignment.center,
                                child: GlyphIcon(
                                  AppGlyphs.unfold,
                                  size: 14,
                                  color: scheme.onSurfaceVariant,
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
            ),
          ),
        ),
      ),
    );
  }
}

/// 侧栏底部 Arc 浏览器风格 × Material 3 Expressive 站点切换轨：
/// - 展开态：全圆角胶囊轨，未激活站点以紧凑 M3E 异形多边形徽章平铺（一瞥识别，零杂音）；
///   当前激活站点自动展开为带主题色微染的胶囊药丸（异形徽章 + 站点名），右侧固定 `+` 管理按钮；
/// - 收起态：平滑隐藏，保持窄侧栏纯净，由顶部异形徽章承担切换入口；
/// - 无悬停弹跳（遵循无干扰点击目标规范），仅保留原生状态层与平滑空间弹性过渡。
class _VenireSidebarWorkspaceQuickStrip extends StatelessWidget {
  const _VenireSidebarWorkspaceQuickStrip({
    required this.config,
    required this.geo,
    required this.colors,
    required this.progress,
    this.translucent = false,
  });

  final VenireSidebarWorkspaceConfig config;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final double progress;
  final bool translucent;

  @override
  Widget build(BuildContext context) {
    if (!config.showQuickSwitchStrip || config.workspaces.length < 2) {
      return const SizedBox.shrink();
    }
    final opacity = ((progress - 0.55) / 0.45).clamp(0.0, 1.0);
    if (opacity <= 0.01) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final railShape = const StadiumBorder();

    return Opacity(
      opacity: opacity,
      child: Padding(
        padding: EdgeInsets.fromLTRB(geo.sideInset, 4, geo.sideInset, 4),
        child: Material(
          key: const ValueKey('venire_sidebar_workspace_quick_strip'),
          color: translucent
              ? scheme.onSurface.withValues(alpha: colors.isDark ? 0.06 : 0.04)
              : (colors.isEnergy
                    ? scheme.surfaceContainer
                    : scheme.surfaceContainerHigh.withValues(alpha: 0.85)),
          shape: colors.isEnergy
              ? StadiumBorder(side: BorderSide(color: scheme.outlineVariant))
              : railShape,
          clipBehavior: Clip.antiAlias,
          child: SizedBox(
            height: 44,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 4),
              child: Row(
                children: [
                  Expanded(
                    child: ScrollConfiguration(
                      behavior: const prism_scroll.HiddenBarScrollBehavior(),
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
                  ),
                  if (config.onManageWorkspaces != null) ...[
                    Container(
                      width: 1,
                      height: 18,
                      margin: const EdgeInsets.symmetric(horizontal: 4),
                      color: scheme.outlineVariant.withValues(alpha: 0.65),
                    ),
                    Tooltip(
                      message: config.manageLabel,
                      child: Material(
                        type: MaterialType.transparency,
                        shape: const CircleBorder(),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          key: const ValueKey('venire_sidebar_ws_quick_manage'),
                          customBorder: const CircleBorder(),
                          onTap: config.onManageWorkspaces,
                          child: SizedBox(
                            width: 30,
                            height: 30,
                            child: Center(
                              child: GlyphIcon(
                                AppGlyphs.add,
                                size: 16,
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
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

    final activeFill = isEnergy
        ? accent.withValues(alpha: isDark ? 0.24 : 0.14)
        : Color.alphaBlend(
            accent.withValues(alpha: isDark ? 0.28 : 0.16),
            scheme.surfaceContainerHighest,
          );
    final pillShape = StadiumBorder(
      side: (isEnergy && isActive)
          ? BorderSide(color: accent.withValues(alpha: isDark ? 0.48 : 0.32))
          : BorderSide.none,
    );

    final double emblemSize = isActive ? 24.0 : 22.0;
    final emblem =
        item.leading ??
        VenireWorkspaceEmblem(
          id: item.id,
          iconText: item.iconText,
          accentColor: accent,
          index: index,
          size: emblemSize,
          isActive: isActive,
        );

    return Tooltip(
      message: item.subtitle.isNotEmpty
          ? '${item.name} · ${item.subtitle}'
          : item.name,
      waitDuration: const Duration(milliseconds: 350),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 2),
        child: Material(
          color: isActive ? activeFill : Colors.transparent,
          shape: pillShape,
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            key: ValueKey('venire_sidebar_ws_quick_${item.id}'),
            customBorder: pillShape,
            onTap: onTap,
            child: AnimatedContainer(
              duration: VenireMotion.fastEffects,
              curve: VenireMotion.standardSpatialCurve,
              height: 36,
              padding: EdgeInsets.symmetric(horizontal: isActive ? 8 : 6),
              alignment: Alignment.center,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Opacity(
                    opacity: isActive ? 1.0 : 0.86,
                    child: SizedBox(
                      width: emblemSize,
                      height: emblemSize,
                      child: Center(child: emblem),
                    ),
                  ),
                  if (isActive) ...[
                    const SizedBox(width: 6),
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 64),
                      child: Text(
                        item.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        softWrap: false,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: isEnergy ? scheme.onSurface : accent,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
