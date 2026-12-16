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
  if (lower.contains('多源') || lower.contains('源')) return AppGlyphs.layers;
  return AppGlyphs.compass;
}

Widget _workspaceEditButton(VenireSidebarWorkspaceItem item) {
  final onEdit = item.onEdit;
  if (onEdit == null) return const SizedBox.shrink();
  return IconButton(
    key: ValueKey('venire_sidebar_ws_edit_${item.id}'),
    tooltip: item.editTooltip ?? '编辑',
    onPressed: onEdit,
    icon: const GlyphIcon(AppGlyphs.edit, size: 18),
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
      constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
      visualDensity: VisualDensity.compact,
      style: IconButton.styleFrom(
        backgroundColor: _active ? scheme.primaryContainer : Colors.transparent,
        foregroundColor: _active
            ? scheme.onPrimaryContainer
            : scheme.onSurfaceVariant,
        shape: const CircleBorder(),
      ),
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

Widget _workspaceOpenInNewWindowButton(VenireSidebarWorkspaceItem item) {
  final onOpen = item.onOpenInNewWindow;
  if (onOpen == null) return const SizedBox.shrink();
  return IconButton(
    key: ValueKey('venire_sidebar_ws_open_window_${item.id}'),
    tooltip: item.openInNewWindowTooltip ?? '在新窗口打开',
    onPressed: onOpen,
    icon: const Icon(Icons.open_in_new_rounded, size: 18),
  );
}

/// Asymmetric Hero Spotlight Card for the active workspace (5/12 width).
/// Uses an oversized tonal M3E polygon watermark and editorial typography.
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

    final shape = VenireShapes.allShape(32).copyWith(
      side: BorderSide(width: isCurrent ? 1.5 : 1.0, color: tonal.outline),
    );

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHover(),
      child: AnimatedContainer(
        duration: reduceMotion ? Duration.zero : VenireMotion.defaultEffects,
        curve: VenireMotion.standardSpatialCurve,
        constraints: const BoxConstraints(minHeight: 224),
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
                  right: -24,
                  bottom: -26,
                  child: IgnorePointer(
                    child: SizedBox(
                      width: 148,
                      height: 148,
                      child: M3EShapeContainer(
                        kind: watermarkShape,
                        color: accent.withValues(alpha: isDark ? 0.12 : 0.09),
                        child: const SizedBox.shrink(),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(24),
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
                            size: 64,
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
                            const SizedBox(width: 6),
                          ],
                          if (isCurrent)
                            _ExpressivePillBadge(
                              label: currentBadgeLabel,
                              fill: tonal.badgeFill,
                              foreground: tonal.badgeForeground,
                            ),
                        ],
                      ),
                      const SizedBox(height: 22),
                      Text(
                        '${item.name}${item.pinned ? ' ★' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                          color: tonal.onContainer,
                        ),
                      ),
                      if (item.subtitle.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(
                          item.subtitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.bodyMedium?.copyWith(
                            color: scheme.onSurfaceVariant,
                            height: 1.35,
                          ),
                        ),
                      ],
                      const Spacer(),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 6,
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
                                  size: 14,
                                  color: isCurrent
                                      ? tonal.badgeForeground
                                      : scheme.onSurface,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  isCurrent ? '当前空间' : '进入空间',
                                  style: textTheme.labelMedium?.copyWith(
                                    color: isCurrent
                                        ? tonal.badgeForeground
                                        : scheme.onSurface,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (item.onEdit != null ||
                              item.onOpenInNewWindow != null ||
                              item.onToggle != null) ...[
                            const Spacer(),
                            _workspaceToggleButton(item),
                            _workspaceEditButton(item),
                            _workspaceOpenInNewWindowButton(item),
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

/// Featured companion card in the 7/12 right Bento cluster (prominent wide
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
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: Theme.of(context).brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );

    final radius = isCurrent || isFocused ? 28.0 : 22.0;
    final shape = VenireShapes.allShape(radius).copyWith(
      side: BorderSide(width: isCurrent ? 1.4 : 1.0, color: tonal.outline),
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
              padding: EdgeInsets.symmetric(
                horizontal: prominent ? 20 : 16,
                vertical: prominent ? 18 : 16,
              ),
              child: prominent
                  ? Row(
                      children: [
                        VenireWorkspaceEmblem(
                          id: item.id,
                          iconText: item.iconText,
                          accentColor: accent,
                          index: index,
                          size: 52,
                          isActive: isCurrent || isFocused,
                          leading: activeLeading ?? item.leading,
                        ),
                        const SizedBox(width: 16),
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
                                      style: textTheme.titleLarge?.copyWith(
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: -0.25,
                                        color: tonal.onContainer,
                                      ),
                                    ),
                                  ),
                                  if (item.badgeText != null &&
                                      item.badgeText!.isNotEmpty) ...[
                                    const SizedBox(width: 8),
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
                                const SizedBox(height: 4),
                                Text(
                                  item.subtitle,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.bodySmall?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                    height: 1.35,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        _workspaceToggleButton(item),
                        _workspaceEditButton(item),
                        _workspaceOpenInNewWindowButton(item),
                        Container(
                          width: 34,
                          height: 34,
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
                            size: 16,
                            color: isFocused
                                ? tonal.badgeForeground
                                : scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            VenireWorkspaceEmblem(
                              id: item.id,
                              iconText: item.iconText,
                              accentColor: accent,
                              index: index,
                              size: 44,
                              isActive: isCurrent || isFocused,
                              leading: activeLeading ?? item.leading,
                            ),
                            const Spacer(),
                            if (item.badgeText != null &&
                                item.badgeText!.isNotEmpty)
                              _ExpressivePillBadge(
                                label: isCurrent
                                    ? currentBadgeLabel
                                    : item.badgeText!,
                                fill: tonal.badgeFill,
                                foreground: tonal.badgeForeground,
                              ),
                            _workspaceToggleButton(item),
                            _workspaceEditButton(item),
                            _workspaceOpenInNewWindowButton(item),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          '${item.name}${item.pinned ? ' ★' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                            color: tonal.onContainer,
                          ),
                        ),
                        if (item.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 4),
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
/// Intrinsic height prevents any overflow with 2-line Chinese descriptions.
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
    final accent = item.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: Theme.of(context).brightness,
      isCurrent: isCurrent,
      isFocused: isFocused,
    );

    final shape = VenireShapes.allShape(isCurrent || isFocused ? 26 : 20)
        .copyWith(
          side: BorderSide(width: isCurrent ? 1.4 : 1.0, color: tonal.outline),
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
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              child: Row(
                children: [
                  VenireWorkspaceEmblem(
                    id: item.id,
                    iconText: item.iconText,
                    accentColor: accent,
                    index: index,
                    size: 44,
                    isActive: isCurrent || isFocused,
                    leading: activeLeading ?? item.leading,
                  ),
                  const SizedBox(width: 14),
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
                                  fontWeight: FontWeight.w800,
                                  color: tonal.onContainer,
                                ),
                              ),
                            ),
                            if (isCurrent) ...[
                              const SizedBox(width: 6),
                              _ExpressivePillBadge(
                                label: currentBadgeLabel,
                                fill: tonal.badgeFill,
                                foreground: tonal.badgeForeground,
                              ),
                            ],
                            _workspaceToggleButton(item),
                            _workspaceEditButton(item),
                            _workspaceOpenInNewWindowButton(item),
                          ],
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
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  GlyphIcon(
                    isCurrent ? AppGlyphs.check : AppGlyphs.chevronForward,
                    size: 16,
                    color: isCurrent || isFocused
                        ? accent
                        : scheme.onSurfaceVariant.withValues(alpha: 0.7),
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

class _ExpressiveCategoryHeader extends StatelessWidget {
  const _ExpressiveCategoryHeader({
    required this.category,
    required this.count,
  });

  final String category;
  final int count;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Row(
      children: [
        Container(
          width: 26,
          height: 26,
          decoration: ShapeDecoration(
            color: scheme.surfaceContainerHigh,
            shape: VenireShapes.allShape(9),
          ),
          alignment: Alignment.center,
          child: GlyphIcon(
            _glyphForWorkspaceCategory(category),
            size: 14,
            color: scheme.primary,
          ),
        ),
        const SizedBox(width: 8),
        Text(
          category,
          style: textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w800,
            color: scheme.onSurface,
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: ShapeDecoration(
            color: scheme.surfaceContainerHigh,
            shape: VenireShapes.pillShape,
          ),
          child: Text(
            '$count',
            style: textTheme.labelSmall?.copyWith(
              color: scheme.onSurfaceVariant,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }
}

enum _FilterPillPosition { leading, middle, trailing }

/// Connected Expressive capsule pill for the bottom category filter bar.
class _ExpressiveCategoryFilterPill extends StatelessWidget {
  const _ExpressiveCategoryFilterPill({
    required this.label,
    required this.count,
    required this.glyph,
    required this.selected,
    required this.position,
    required this.onTap,
  });

  final String label;
  final int count;
  final Glyph glyph;
  final bool selected;
  final _FilterPillPosition position;
  final VoidCallback onTap;

  OutlinedBorder _shape() {
    if (selected) return VenireShapes.pillShape;
    const outer = Radius.circular(18);
    const inner = Radius.circular(8);
    return switch (position) {
      _FilterPillPosition.leading => const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.horizontal(left: outer, right: inner),
      ),
      _FilterPillPosition.middle => const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(inner),
      ),
      _FilterPillPosition.trailing => const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.horizontal(left: inner, right: outer),
      ),
    };
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final fg = selected ? scheme.onSecondaryContainer : scheme.onSurfaceVariant;

    return Material(
      key: ValueKey('venire_ws_filter_$label'),
      color: selected
          ? scheme.secondaryContainer
          : scheme.surfaceContainerHighest.withValues(alpha: 0.45),
      shape: _shape(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: AnimatedContainer(
          duration: VenireMotion.fastEffects,
          curve: VenireMotion.standardSpatialCurve,
          height: 36,
          padding: EdgeInsets.symmetric(horizontal: selected ? 14 : 12),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              GlyphIcon(glyph, size: 15, color: fg),
              const SizedBox(width: 6),
              Text(
                label,
                style: textTheme.labelMedium?.copyWith(
                  color: fg,
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                ),
              ),
              const SizedBox(width: 5),
              Text(
                '$count',
                style: textTheme.labelSmall?.copyWith(
                  color: fg.withValues(alpha: selected ? 0.85 : 0.7),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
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
                          style:
                              (compact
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
                  else if (item.badgeText != null && item.badgeText!.isNotEmpty)
                    _ExpressivePillBadge(
                      label: item.badgeText!,
                      fill: tonal.badgeFill,
                      foreground: tonal.badgeForeground,
                    )
                  else if (!compact && item.onEdit == null)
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
                  _workspaceToggleButton(item),
                  _workspaceEditButton(item),
                  if (!compact && item.onEdit != null && !isCurrent)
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
                  _workspaceOpenInNewWindowButton(item),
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
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: foreground, fontWeight: FontWeight.w800),
      ),
    );
  }
}
