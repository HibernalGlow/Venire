part of 'venire_workspace_switcher_stage.dart';

Glyph _glyphForWorkspaceCategory(String category) {
  final lower = category.toLowerCase();
  if (lower.contains('pixiv')) return AppGlyphs.sparkle;
  if (lower.contains('归档') || lower.contains('archive')) {
    return AppGlyphs.archive;
  }
  if (lower.contains('booru')) return AppGlyphs.photos;
  if (lower.contains('社交') ||
      lower.contains('social') ||
      lower == 'tg' ||
      lower == 'x') {
    return AppGlyphs.send;
  }
  if (lower.contains('漫画') ||
      lower.contains('阅读') ||
      lower.contains('rossi')) {
    return AppGlyphs.openBook;
  }
  if (lower.contains('多源') || lower.contains('源') || lower.contains('工作区')) {
    return AppGlyphs.layers;
  }
  return AppGlyphs.compass;
}

bool _hasWorkspaceActions(VenireSidebarWorkspaceItem item) =>
    item.onToggle != null ||
    item.onEdit != null ||
    item.onOpenInNewWindow != null;

Widget _workspaceEditButton(
  BuildContext context,
  VenireSidebarWorkspaceItem item,
) {
  final onEdit = item.onEdit;
  if (onEdit == null) return const SizedBox.shrink();
  final scheme = Theme.of(context).colorScheme;
  return IconButton(
    key: ValueKey('venire_sidebar_ws_edit_${item.id}'),
    tooltip: item.editTooltip ?? '编辑',
    onPressed: onEdit,
    padding: EdgeInsets.zero,
    constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
    visualDensity: VisualDensity.compact,
    style: IconButton.styleFrom(
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      foregroundColor: scheme.onSurfaceVariant.withValues(alpha: 0.78),
    ),
    icon: const GlyphIcon(AppGlyphs.edit, size: 15.5),
  );
}

Widget _workspaceToggleButton(VenireSidebarWorkspaceItem item) {
  if (item.onToggle == null) return const SizedBox.shrink();
  return _WorkspaceToggleButton(
    key: ValueKey('ws_toggle_${item.id}'),
    item: item,
  );
}

/// Switch-style icon toggle: outline glyph when off, filled glyph when on.
/// Holds local visual state so the switcher card updates without rebuilding
/// the route's immutable item list.
class _WorkspaceToggleButton extends StatefulWidget {
  const _WorkspaceToggleButton({super.key, required this.item});

  final VenireSidebarWorkspaceItem item;

  @override
  State<_WorkspaceToggleButton> createState() => _WorkspaceToggleButtonState();
}

class _WorkspaceToggleButtonState extends State<_WorkspaceToggleButton> {
  late bool _active = widget.item.toggleActive;

  @override
  void didUpdateWidget(covariant _WorkspaceToggleButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.item.toggleActive != widget.item.toggleActive) {
      _active = widget.item.toggleActive;
    }
  }

  void _handleTap() {
    setState(() => _active = !_active);
    widget.item.onToggle?.call();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return IconButton(
      key: ValueKey('venire_ws_toggle_${widget.item.id}'),
      tooltip: widget.item.toggleTooltip ?? (_active ? '关闭边看边存' : '开启边看边存'),
      isSelected: _active,
      onPressed: _handleTap,
      padding: EdgeInsets.zero,
      constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
      visualDensity: VisualDensity.compact,
      style: IconButton.styleFrom(
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        backgroundColor: _active ? scheme.primaryContainer : Colors.transparent,
        foregroundColor: _active
            ? scheme.onPrimaryContainer
            : scheme.onSurfaceVariant.withValues(alpha: 0.78),
        shape: const CircleBorder(),
      ),
      icon: AnimatedSwitcher(
        duration: const Duration(milliseconds: 160),
        child: GlyphIcon(
          _active ? AppGlyphs.downloadDone : AppGlyphs.download,
          key: ValueKey(_active),
          size: 15.5,
        ),
      ),
    );
  }
}

Widget _workspaceOpenInNewWindowButton(
  BuildContext context,
  VenireSidebarWorkspaceItem item,
) {
  final onOpen = item.onOpenInNewWindow;
  if (onOpen == null) return const SizedBox.shrink();
  final scheme = Theme.of(context).colorScheme;
  return IconButton(
    key: ValueKey('venire_sidebar_ws_open_window_${item.id}'),
    tooltip: item.openInNewWindowTooltip ?? '在新窗口打开',
    onPressed: onOpen,
    padding: EdgeInsets.zero,
    constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
    visualDensity: VisualDensity.compact,
    style: IconButton.styleFrom(
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      foregroundColor: scheme.onSurfaceVariant.withValues(alpha: 0.78),
    ),
    icon: const Icon(Icons.open_in_new_rounded, size: 15.5),
  );
}

Widget _workspaceActionRow(
  BuildContext context,
  VenireSidebarWorkspaceItem item,
) {
  final actions = <Widget>[
    if (item.onToggle != null) _workspaceToggleButton(item),
    if (item.onEdit != null) _workspaceEditButton(context, item),
    if (item.onOpenInNewWindow != null)
      _workspaceOpenInNewWindowButton(context, item),
  ];
  if (actions.isEmpty) return const SizedBox.shrink();
  return Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      for (var i = 0; i < actions.length; i++) ...[
        if (i > 0) const SizedBox(width: 2),
        actions[i],
      ],
    ],
  );
}

Color _resolvedCardContainer({
  required Color accent,
  required ColorScheme scheme,
  required Brightness brightness,
  required bool isCurrent,
  required bool isFocused,
  required Color tonalContainer,
}) {
  if (isCurrent || isFocused) return tonalContainer;
  final tintAlpha = brightness == Brightness.dark ? 0.045 : 0.025;
  return Color.alphaBlend(
    accent.withValues(alpha: tintAlpha),
    scheme.surfaceContainer,
  );
}

/// Compact Asymmetric Hero Spotlight Card for the active workspace (4/12 width).
class _ExpressiveHeroWorkspaceCard extends StatelessWidget {
  const _ExpressiveHeroWorkspaceCard({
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: Theme.of(context).brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );
    final watermarkShape = resolveWorkspaceShapeKind(item.id, index);

    final shape = VenireShapes.allShape(26).copyWith(
      side: BorderSide(width: isCurrent ? 1.4 : 1.0, color: tonal.outline),
    );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.defaultEffects,
        curve: VenireMotion.standardSpatialCurve,
        constraints: const BoxConstraints(minHeight: 148),
        decoration: ShapeDecoration(color: tonal.container, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Stack(
              children: [
                Positioned(
                  right: -20,
                  bottom: -22,
                  child: IgnorePointer(
                    child: SizedBox(
                      width: 112,
                      height: 112,
                      child: M3EShapeContainer(
                        kind: watermarkShape,
                        color: accent.withValues(alpha: isDark ? 0.11 : 0.08),
                        child: const SizedBox.shrink(),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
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
                            size: 48,
                            isActive: true,
                            leading: activeLeading ?? item.leading,
                          ),
                          const Spacer(),
                          if (item.badgeText != null &&
                              item.badgeText!.isNotEmpty) ...[
                            _ExpressivePillBadge(
                              label: item.badgeText!,
                              fill: scheme.surfaceContainerHighest.withValues(
                                alpha: isDark ? 0.72 : 0.85,
                              ),
                              foreground: scheme.onSurfaceVariant,
                            ),
                            const SizedBox(width: 5),
                          ],
                          if (isCurrent)
                            _ExpressivePillBadge(
                              label: currentBadgeLabel,
                              fill: tonal.badgeFill,
                              foreground: tonal.badgeForeground,
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        '${item.name}${item.pinned ? ' ★' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.35,
                          color: tonal.onContainer,
                        ),
                      ),
                      if (item.subtitle.isNotEmpty) ...[
                        const SizedBox(height: 3),
                        Text(
                          item.subtitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                            height: 1.3,
                          ),
                        ),
                      ],
                      const Spacer(),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 11,
                              vertical: 4.5,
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
                                GlyphIcon(
                                  isCurrent
                                      ? AppGlyphs.check
                                      : AppGlyphs.arrowForward,
                                  size: 13,
                                  color: isCurrent
                                      ? tonal.badgeForeground
                                      : scheme.onSurface,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  isCurrent ? '当前空间' : '进入空间',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: isCurrent
                                        ? tonal.badgeForeground
                                        : scheme.onSurface,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (_hasWorkspaceActions(item)) ...[
                            const Spacer(),
                            _workspaceActionRow(context, item),
                          ],
                        ],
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
  }
}

/// Featured companion card in the 8/12 right Bento cluster (prominent wide
/// spotlight or paired secondary tile, strictly intrinsic-height / zero overflow).
class _ExpressiveFeaturedCompanionCard extends StatelessWidget {
  const _ExpressiveFeaturedCompanionCard({
    required this.item,
    required this.index,
    required this.isCurrent,
    required this.isFocused,
    required this.prominent,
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
  final bool prominent;
  final String currentBadgeLabel;
  final Widget? activeLeading;
  final bool reduceMotion;
  final VoidCallback onTap;
  final VoidCallback onHover;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final brightness = Theme.of(context).brightness;
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );
    final fill = _resolvedCardContainer(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
      tonalContainer: tonal.container,
    );

    final radius = isCurrent || isFocused ? 22.0 : 18.0;
    final shape = VenireShapes.allShape(radius).copyWith(
      side: BorderSide(width: isCurrent ? 1.4 : 1.0, color: tonal.outline),
    );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.defaultEffects,
        curve: VenireMotion.standardSpatialCurve,
        decoration: ShapeDecoration(color: fill, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: prominent ? 14 : 12,
                vertical: prominent ? 11 : 10,
              ),
              child: prominent
                  ? Row(
                      children: [
                        VenireWorkspaceEmblem(
                          id: item.id,
                          iconText: item.iconText,
                          accentColor: accent,
                          index: index,
                          size: 40,
                          isActive: isCurrent || isFocused,
                          leading: activeLeading ?? item.leading,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      '${item.name}${item.pinned ? ' ★' : ''}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: textTheme.titleMedium?.copyWith(
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: -0.2,
                                        color: tonal.onContainer,
                                      ),
                                    ),
                                  ),
                                  if (item.badgeText != null &&
                                      item.badgeText!.isNotEmpty) ...[
                                    const SizedBox(width: 6),
                                    _ExpressivePillBadge(
                                      label: isCurrent
                                          ? currentBadgeLabel
                                          : item.badgeText!,
                                      fill: tonal.badgeFill,
                                      foreground: tonal.badgeForeground,
                                    ),
                                  ],
                                ],
                              ),
                              if (item.subtitle.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  item.subtitle,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.bodySmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                    height: 1.25,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        _workspaceActionRow(context, item),
                        const SizedBox(width: 4),
                        Container(
                          width: 28,
                          height: 28,
                          decoration: ShapeDecoration(
                            color: isFocused
                                ? tonal.badgeFill
                                : scheme.surfaceContainerHighest,
                            shape: VenireShapes.pillShape,
                          ),
                          alignment: Alignment.center,
                          child: GlyphIcon(
                            isCurrent
                                ? AppGlyphs.check
                                : AppGlyphs.arrowForward,
                            size: 14,
                            color: isFocused
                                ? tonal.badgeForeground
                                : scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(
                          children: [
                            VenireWorkspaceEmblem(
                              id: item.id,
                              iconText: item.iconText,
                              accentColor: accent,
                              index: index,
                              size: 34,
                              isActive: isCurrent || isFocused,
                              leading: activeLeading ?? item.leading,
                            ),
                            const Spacer(),
                            if (item.badgeText != null &&
                                item.badgeText!.isNotEmpty) ...[
                              _ExpressivePillBadge(
                                label: isCurrent
                                    ? currentBadgeLabel
                                    : item.badgeText!,
                                fill: tonal.badgeFill,
                                foreground: tonal.badgeForeground,
                              ),
                              if (_hasWorkspaceActions(item))
                                const SizedBox(width: 4),
                            ],
                            _workspaceActionRow(context, item),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          '${item.name}${item.pinned ? ' ★' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.15,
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
                              height: 1.25,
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

/// Compact horizontal Expressive Bento card for categorized secondary sites.
/// Action buttons sit in a vertically centered trailing row so card height stays tight.
class _ExpressiveCompactBentoCard extends StatelessWidget {
  const _ExpressiveCompactBentoCard({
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
    final brightness = Theme.of(context).brightness;
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );
    final fill = _resolvedCardContainer(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
      tonalContainer: tonal.container,
    );
    final hasActions = _hasWorkspaceActions(item);

    final shape = VenireShapes.allShape(isCurrent || isFocused ? 20 : 16)
        .copyWith(
          side: BorderSide(width: isCurrent ? 1.4 : 1.0, color: tonal.outline),
        );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
        curve: VenireMotion.standardSpatialCurve,
        decoration: ShapeDecoration(color: fill, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8.5),
              child: Row(
                children: [
                  VenireWorkspaceEmblem(
                    id: item.id,
                    iconText: item.iconText,
                    accentColor: accent,
                    index: index,
                    size: 36,
                    isActive: isCurrent || isFocused,
                    leading: activeLeading ?? item.leading,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                '${item.name}${item.pinned ? ' ★' : ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: textTheme.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: tonal.onContainer,
                                ),
                              ),
                            ),
                            if (isCurrent) ...[
                              const SizedBox(width: 5),
                              _ExpressivePillBadge(
                                label: currentBadgeLabel,
                                fill: tonal.badgeFill,
                                foreground: tonal.badgeForeground,
                              ),
                            ],
                          ],
                        ),
                        if (item.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 1.5),
                          Text(
                            item.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                              height: 1.25,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (hasActions) ...[
                    const SizedBox(width: 4),
                    _workspaceActionRow(context, item),
                  ] else ...[
                    const SizedBox(width: 6),
                    GlyphIcon(
                      isCurrent ? AppGlyphs.check : AppGlyphs.chevronForward,
                      size: 14,
                      color: isCurrent || isFocused
                          ? accent
                          : scheme.onSurfaceVariant.withValues(alpha: 0.65),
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
    final brightness = Theme.of(context).brightness;
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );
    final fill = _resolvedCardContainer(
      accent: accent,
      scheme: scheme,
      brightness: brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
      tonalContainer: tonal.container,
    );
    final hasActions = _hasWorkspaceActions(item);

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
        decoration: ShapeDecoration(color: fill, shape: shape),
        clipBehavior: Clip.antiAlias,
        child: Material(
          key: ValueKey('venire_sidebar_ws_menu_${item.id}'),
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: compact ? 10 : 12,
                vertical: compact ? 6.5 : 9,
              ),
              child: Row(
                children: [
                  VenireWorkspaceEmblem(
                    id: item.id,
                    iconText: item.iconText,
                    accentColor: accent,
                    index: index,
                    size: compact ? 32 : 40,
                    isActive: isCurrent || isFocused,
                    leading: activeLeading ?? item.leading,
                  ),
                  SizedBox(width: compact ? 10 : 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${item.name}${item.pinned ? ' ★' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style:
                              (compact
                                      ? textTheme.titleSmall
                                      : textTheme.titleMedium)
                                  ?.copyWith(
                                    fontWeight: isCurrent
                                        ? FontWeight.w800
                                        : FontWeight.w600,
                                    color: tonal.onContainer,
                                  ),
                        ),
                        if (item.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 1),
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
                  const SizedBox(width: 6),
                  if (isCurrent) ...[
                    _ExpressivePillBadge(
                      label: currentBadgeLabel,
                      fill: tonal.badgeFill,
                      foreground: tonal.badgeForeground,
                    ),
                    if (hasActions) const SizedBox(width: 4),
                  ] else if (item.badgeText != null &&
                      item.badgeText!.isNotEmpty) ...[
                    _ExpressivePillBadge(
                      label: item.badgeText!,
                      fill: tonal.badgeFill,
                      foreground: tonal.badgeForeground,
                    ),
                    if (hasActions) const SizedBox(width: 4),
                  ],
                  _workspaceActionRow(context, item),
                  if (!compact && !hasActions && !isCurrent) ...[
                    const SizedBox(width: 4),
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHighest,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: GlyphIcon(
                        AppGlyphs.chevronForward,
                        size: 14,
                        color: scheme.onSurfaceVariant,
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
