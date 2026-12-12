part of 'venire_workspace_switcher_stage.dart';

class _ExpressiveLandscapeTile extends StatelessWidget {
  const _ExpressiveLandscapeTile({
    required this.item,
    required this.index,
    required this.isCurrent,
    required this.isFocused,
    required this.currentBadgeLabel,
    required this.activeLeading,
    required this.reduceMotion,
    required this.onTap,
    required this.onHover,
  });

  final VenireSidebarWorkspaceItem item;
  final int index;
  final bool isCurrent;
  final bool isFocused;
  final String currentBadgeLabel;
  final Widget? activeLeading;
  final bool reduceMotion;
  final VoidCallback onTap;
  final VoidCallback onHover;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: Theme.of(context).brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );

    // Expressive shape morphing: resting 24dp -> active/focused 32dp superellipse
    final shape = VenireShapes.allShape(isCurrent || isFocused ? 32 : 24)
        .copyWith(
          side: BorderSide(
            width: isCurrent ? 1.5 : 1.0,
            color: tonal.outline,
          ),
        );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.defaultEffects,
        curve: VenireMotion.standardSpatialCurve,
        decoration: ShapeDecoration(color: tonal.container, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      VenireWorkspaceEmblem(
                        id: item.id,
                        iconText: item.iconText,
                        accentColor: accent,
                        index: index,
                        size: 58,
                        isActive: isCurrent || isFocused,
                        leading: activeLeading ?? item.leading,
                      ),
                      const Spacer(),
                      if (isCurrent)
                        _ExpressivePillBadge(
                          label: currentBadgeLabel,
                          fill: tonal.badgeFill,
                          foreground: tonal.badgeForeground,
                        )
                      else if (item.badgeText != null &&
                          item.badgeText!.isNotEmpty)
                        _ExpressivePillBadge(
                          label: item.badgeText!,
                          fill: tonal.badgeFill,
                          foreground: tonal.badgeForeground,
                        ),
                    ],
                  ),
                  const Spacer(),
                  Text(
                    '${item.name}${item.pinned ? ' ★' : ''}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                      color: tonal.onContainer,
                    ),
                  ),
                  if (item.subtitle.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      item.subtitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodyMedium?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 5,
                        ),
                        decoration: ShapeDecoration(
                          color: isCurrent
                              ? tonal.badgeFill
                              : scheme.surfaceContainerHighest,
                          shape: VenireShapes.pillShape,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              isCurrent ? '当前空间' : '切换',
                              style: textTheme.labelMedium?.copyWith(
                                color: isCurrent
                                    ? tonal.badgeForeground
                                    : scheme.onSurfaceVariant,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(width: 4),
                            GlyphIcon(
                              isCurrent
                                  ? AppGlyphs.check
                                  : AppGlyphs.chevronForward,
                              size: 13,
                              color: isCurrent
                                  ? tonal.badgeForeground
                                  : scheme.onSurfaceVariant,
                            ),
                          ],
                        ),
                      ),
                    ],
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

class _ExpressiveGroupedRow extends StatelessWidget {
  const _ExpressiveGroupedRow({
    required this.item,
    required this.index,
    required this.totalCount,
    required this.isCurrent,
    required this.isFocused,
    required this.currentBadgeLabel,
    required this.activeLeading,
    required this.compact,
    required this.reduceMotion,
    required this.onTap,
    required this.onHover,
  });

  final VenireSidebarWorkspaceItem item;
  final int index;
  final int totalCount;
  final bool isCurrent;
  final bool isFocused;
  final String currentBadgeLabel;
  final Widget? activeLeading;
  final bool compact;
  final bool reduceMotion;
  final VoidCallback onTap;
  final VoidCallback onHover;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: Theme.of(context).brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );

    final shape = workspaceGroupedItemShape(index, totalCount).copyWith(
      side: isCurrent
          ? BorderSide(color: tonal.outline, width: 1.2)
          : BorderSide.none,
    );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
        curve: VenireMotion.standardSpatialCurve,
        decoration: ShapeDecoration(color: tonal.container, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: compact ? 12 : 16,
                vertical: compact ? 10 : 14,
              ),
              child: Row(
                children: [
                  VenireWorkspaceEmblem(
                    id: item.id,
                    iconText: item.iconText,
                    accentColor: accent,
                    index: index,
                    size: compact ? 38 : 48,
                    isActive: isCurrent || isFocused,
                    leading: activeLeading ?? item.leading,
                  ),
                  SizedBox(width: compact ? 12 : 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${item.name}${item.pinned ? ' ★' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: (compact
                                  ? textTheme.bodyLarge
                                  : textTheme.titleMedium)
                              ?.copyWith(
                                fontWeight: isCurrent
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                                color: tonal.onContainer,
                              ),
                        ),
                        if (item.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            item.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  if (isCurrent)
                    _ExpressivePillBadge(
                      label: currentBadgeLabel,
                      fill: tonal.badgeFill,
                      foreground: tonal.badgeForeground,
                    )
                  else if (item.badgeText != null &&
                      item.badgeText!.isNotEmpty)
                    _ExpressivePillBadge(
                      label: item.badgeText!,
                      fill: tonal.badgeFill,
                      foreground: tonal.badgeForeground,
                    )
                  else if (!compact)
                    Container(
                      width: 32,
                      height: 32,
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHighest,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: GlyphIcon(
                        AppGlyphs.chevronForward,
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
    );
  }
}

class _ExpressivePillBadge extends StatelessWidget {
  const _ExpressivePillBadge({
    required this.label,
    required this.fill,
    required this.foreground,
  });

  final String label;
  final Color fill;
  final Color foreground;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: ShapeDecoration(color: fill, shape: VenireShapes.pillShape),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: foreground,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}
