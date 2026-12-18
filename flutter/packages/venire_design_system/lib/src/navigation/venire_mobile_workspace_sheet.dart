part of 'venire_mobile_workspace_switcher.dart';

class _VenireMobileWorkspaceSheet extends StatefulWidget {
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
  State<_VenireMobileWorkspaceSheet> createState() =>
      _VenireMobileWorkspaceSheetState();
}

class _VenireMobileWorkspaceSheetState
    extends State<_VenireMobileWorkspaceSheet> {
  String? _selectedCategory;

  List<({String label, int count})> get _categories {
    if (widget.workspaces.length <= 6) return const [];
    final counts = <String, int>{};
    for (final ws in widget.workspaces) {
      final raw = (ws.badgeText ?? '').trim();
      final label = raw.isEmpty ? '其他' : raw;
      counts[label] = (counts[label] ?? 0) + 1;
    }
    if (counts.length < 2 || !counts.values.any((c) => c >= 2)) {
      return const [];
    }
    return [
      for (final entry in counts.entries)
        (label: entry.key, count: entry.value),
    ];
  }

  String _categoryOf(VenireSidebarWorkspaceItem ws) {
    final raw = (ws.badgeText ?? '').trim();
    return raw.isEmpty ? '其他' : raw;
  }

  List<VenireSidebarWorkspaceItem> get _visibleWorkspaces {
    if (_selectedCategory == null) return widget.workspaces;
    return [
      for (final ws in widget.workspaces)
        if (_categoryOf(ws) == _selectedCategory) ws,
    ];
  }

  void _selectCategory(String? category) {
    if (_selectedCategory == category) return;
    HapticFeedback.selectionClick();
    setState(() => _selectedCategory = category);
  }

  void _selectWorkspace(String id) {
    HapticFeedback.selectionClick();
    Navigator.of(context).pop(VenireWorkspaceSwitcherResult.select(id));
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.78;
    final useBentoGrid = widget.workspaces.length <= 6;
    final categories = _categories;
    final visible = _visibleWorkspaces;

    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
      child: Material(
        key: const ValueKey('venire_mobile_workspace_sheet'),
        color: scheme.surfaceContainerLow,
        shape: RoundedSuperellipseBorder(
          borderRadius: const BorderRadius.all(Radius.circular(28)),
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.32),
          ),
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
                const SizedBox(height: 8),
                Center(
                  child: Container(
                    width: 32,
                    height: 3.5,
                    decoration: BoxDecoration(
                      color: scheme.outlineVariant.withValues(alpha: 0.8),
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 12, 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    widget.menuTitle,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: textTheme.titleMedium?.copyWith(
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: -0.2,
                                      height: 1.15,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 1.5,
                                  ),
                                  decoration: ShapeDecoration(
                                    color: scheme.secondaryContainer,
                                    shape: VenireShapes.pillShape,
                                  ),
                                  child: Text(
                                    '${widget.workspaces.length}',
                                    style: textTheme.labelSmall?.copyWith(
                                      color: scheme.onSecondaryContainer,
                                      fontWeight: FontWeight.w800,
                                      fontSize: 10.5,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 1),
                            Text(
                              '切换保持原位不刷新',
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant.withValues(
                                  alpha: 0.78,
                                ),
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (widget.showManageAction)
                        FilledButton.tonalIcon(
                          key: const ValueKey('venire_mobile_ws_sheet_manage'),
                          onPressed: () => Navigator.of(
                            context,
                          ).pop(const VenireWorkspaceSwitcherResult.manage()),
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(0, 32),
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            visualDensity: VisualDensity.compact,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 0,
                            ),
                            textStyle: textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          icon: const GlyphIcon(AppGlyphs.sliders, size: 14),
                          label: Text(
                            widget.manageLabel.length > 6
                                ? '管理'
                                : widget.manageLabel,
                          ),
                        ),
                    ],
                  ),
                ),
                if (categories.isNotEmpty)
                  _MobileCategoryFilterStrip(
                    totalCount: widget.workspaces.length,
                    categories: categories,
                    selectedCategory: _selectedCategory,
                    onSelect: _selectCategory,
                  ),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(12, 2, 12, 12),
                    child: useBentoGrid
                        ? _buildBentoGrid(context, visible)
                        : _buildGroupedList(
                            context,
                            visible,
                            groupedByCategory:
                                _selectedCategory == null &&
                                categories.isNotEmpty,
                          ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBentoGrid(
    BuildContext context,
    List<VenireSidebarWorkspaceItem> items,
  ) {
    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 8.0;
        final tileWidth = math.max(120.0, (constraints.maxWidth - gap) / 2);
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: [
            for (final (index, ws) in items.indexed)
              SizedBox(
                width: tileWidth,
                child: _MobileBentoWorkspaceCard(
                  ws: ws,
                  index: index,
                  isActive: ws.id == widget.activeWorkspaceId,
                  currentBadgeLabel: widget.currentBadgeLabel,
                  activeLeading: ws.id == widget.activeWorkspaceId
                      ? widget.activeLeading
                      : null,
                  onTap: () => _selectWorkspace(ws.id),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildGroupedList(
    BuildContext context,
    List<VenireSidebarWorkspaceItem> items, {
    required bool groupedByCategory,
  }) {
    if (!groupedByCategory) {
      return _buildRowGroup(context, items);
    }

    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final sections = <String, List<VenireSidebarWorkspaceItem>>{};
    for (final ws in items) {
      sections.putIfAbsent(_categoryOf(ws), () => []).add(ws);
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (sectionIdx, entry) in sections.entries.indexed) ...[
          Padding(
            padding: EdgeInsets.fromLTRB(4, sectionIdx == 0 ? 2 : 9, 4, 4),
            child: Row(
              children: [
                Text(
                  entry.key,
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontWeight: FontWeight.w700,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(width: 5),
                Text(
                  '${entry.value.length}',
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.6),
                    fontWeight: FontWeight.w600,
                    fontSize: 10.5,
                  ),
                ),
              ],
            ),
          ),
          _buildRowGroup(context, entry.value),
        ],
      ],
    );
  }

  Widget _buildRowGroup(
    BuildContext context,
    List<VenireSidebarWorkspaceItem> items,
  ) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final (index, ws) in items.indexed) ...[
          if (index > 0) const SizedBox(height: 2),
          _MobileGroupedWorkspaceRow(
            ws: ws,
            index: index,
            count: items.length,
            isActive: ws.id == widget.activeWorkspaceId,
            currentBadgeLabel: widget.currentBadgeLabel,
            activeLeading: ws.id == widget.activeWorkspaceId
                ? widget.activeLeading
                : null,
            onTap: () => _selectWorkspace(ws.id),
          ),
        ],
      ],
    );
  }
}

enum _MobileFilterPillPos { leading, middle, trailing }

class _MobileCategoryFilterStrip extends StatelessWidget {
  const _MobileCategoryFilterStrip({
    required this.totalCount,
    required this.categories,
    required this.selectedCategory,
    required this.onSelect,
  });

  final int totalCount;
  final List<({String label, int count})> categories;
  final String? selectedCategory;
  final ValueChanged<String?> onSelect;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 6),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            _MobileCategoryPill(
              label: '全部',
              count: totalCount,
              selected: selectedCategory == null,
              position: _MobileFilterPillPos.leading,
              onTap: () => onSelect(null),
            ),
            for (final (idx, cat) in categories.indexed) ...[
              const SizedBox(width: 2),
              _MobileCategoryPill(
                label: cat.label,
                count: cat.count,
                selected: selectedCategory == cat.label,
                position: idx == categories.length - 1
                    ? _MobileFilterPillPos.trailing
                    : _MobileFilterPillPos.middle,
                onTap: () => onSelect(cat.label),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _MobileCategoryPill extends StatelessWidget {
  const _MobileCategoryPill({
    required this.label,
    required this.count,
    required this.selected,
    required this.position,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final _MobileFilterPillPos position;
  final VoidCallback onTap;

  OutlinedBorder _shape() {
    if (selected) return VenireShapes.pillShape;
    const outer = Radius.circular(14);
    const inner = Radius.circular(6);
    return switch (position) {
      _MobileFilterPillPos.leading => const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.horizontal(left: outer, right: inner),
      ),
      _MobileFilterPillPos.middle => const RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(inner),
      ),
      _MobileFilterPillPos.trailing => const RoundedSuperellipseBorder(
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
      key: ValueKey('venire_mobile_ws_filter_$label'),
      color: selected ? scheme.secondaryContainer : scheme.surfaceContainerHigh,
      shape: _shape(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: AnimatedContainer(
          duration: VenireMotion.fastEffects,
          curve: VenireMotion.standardSpatialCurve,
          height: 28,
          padding: EdgeInsets.symmetric(horizontal: selected ? 11 : 9),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: textTheme.labelSmall?.copyWith(
                  color: fg,
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                  fontSize: 11.5,
                ),
              ),
              const SizedBox(width: 4),
              Text(
                '$count',
                style: textTheme.labelSmall?.copyWith(
                  color: fg.withValues(alpha: selected ? 0.85 : 0.65),
                  fontWeight: FontWeight.w700,
                  fontSize: 10.5,
                ),
              ),
            ],
          ),
        ),
      ),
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
    final isDark = scheme.brightness == Brightness.dark;
    final accent = ws.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: scheme.brightness,
      isCurrent: isActive,
      isFocused: false,
    );
    final containerColor = isActive ? tonal.container : scheme.surfaceContainer;
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(isActive ? 20 : 16),
      side: isActive
          ? BorderSide(color: tonal.outline, width: 1.2)
          : BorderSide.none,
    );

    final customLeading = ws.leading ?? activeLeading;
    final emblem = customLeading != null
        ? Container(
            width: 32,
            height: 32,
            decoration: ShapeDecoration(
              color: isActive
                  ? accent.withValues(alpha: isDark ? 0.28 : 0.16)
                  : scheme.surfaceContainerHigh,
              shape: const RoundedSuperellipseBorder(
                borderRadius: BorderRadius.all(Radius.circular(10)),
              ),
            ),
            alignment: Alignment.center,
            child: customLeading,
          )
        : VenireWorkspaceEmblem(
            id: ws.id,
            iconText: ws.iconText,
            accentColor: accent,
            index: index,
            size: 32,
            isActive: isActive,
          );

    return Material(
      key: ValueKey('venire_mobile_ws_card_${ws.id}'),
      color: containerColor,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        customBorder: shape,
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  emblem,
                  const Spacer(),
                  if (isActive)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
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
                          fontWeight: FontWeight.w700,
                          fontSize: 10,
                        ),
                      ),
                    )
                  else if (ws.badgeText != null && ws.badgeText!.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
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
              const SizedBox(height: 8),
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
                            fontSize: 13.5,
                            fontWeight: isActive
                                ? FontWeight.w800
                                : FontWeight.w700,
                          ),
                        ),
                        if (ws.subtitle.isNotEmpty) ...[
                          const SizedBox(height: 1),
                          Text(
                            ws.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant.withValues(
                                alpha: 0.82,
                              ),
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (ws.onToggle != null) ...[
                    const SizedBox(width: 2),
                    _mobileWorkspaceToggleButton(ws),
                  ],
                  if (ws.onEdit != null) ...[
                    const SizedBox(width: 2),
                    _mobileWorkspaceEditButton(context, ws),
                  ],
                  if (ws.onOpenInNewWindow != null) ...[
                    const SizedBox(width: 2),
                    _mobileWorkspaceOpenInNewWindowButton(context, ws),
                  ],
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
    final isDark = scheme.brightness == Brightness.dark;
    final accent = ws.accentColor ?? scheme.primary;
    final tonal = resolveWorkspaceTonalColors(
      accent: accent,
      scheme: scheme,
      brightness: scheme.brightness,
      isCurrent: isActive,
      isFocused: false,
    );
    final containerColor = isActive ? tonal.container : scheme.surfaceContainer;
    final baseShape = workspaceGroupedItemShape(index, count);
    final shape = isActive
        ? baseShape.copyWith(side: BorderSide(color: tonal.outline, width: 1.2))
        : baseShape;

    final customLeading = ws.leading ?? activeLeading;
    final emblem = customLeading != null
        ? Container(
            width: 32,
            height: 32,
            decoration: ShapeDecoration(
              color: isActive
                  ? accent.withValues(alpha: isDark ? 0.28 : 0.16)
                  : scheme.surfaceContainerHigh,
              shape: const RoundedSuperellipseBorder(
                borderRadius: BorderRadius.all(Radius.circular(10)),
              ),
            ),
            alignment: Alignment.center,
            child: customLeading,
          )
        : VenireWorkspaceEmblem(
            id: ws.id,
            iconText: ws.iconText,
            accentColor: accent,
            index: index,
            size: 32,
            isActive: isActive,
          );

    return Material(
      key: ValueKey('venire_mobile_ws_card_${ws.id}'),
      color: containerColor,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        customBorder: shape,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6.5),
          child: Row(
            children: [
              emblem,
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${ws.name}${ws.pinned ? ' ★' : ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodyMedium?.copyWith(
                        fontSize: 13.5,
                        height: 1.15,
                        color: tonal.onContainer,
                        fontWeight: isActive
                            ? FontWeight.w800
                            : FontWeight.w600,
                      ),
                    ),
                    if (ws.subtitle.isNotEmpty) ...[
                      const SizedBox(height: 1),
                      Text(
                        ws.subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant.withValues(
                            alpha: 0.80,
                          ),
                          fontSize: 11,
                          height: 1.2,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              if (isActive) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 2.5,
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
                      fontSize: 10.5,
                    ),
                  ),
                ),
              ],
              if (ws.onToggle != null) ...[
                const SizedBox(width: 4),
                _mobileWorkspaceToggleButton(ws),
              ],
              if (ws.onEdit != null) ...[
                const SizedBox(width: 2),
                _mobileWorkspaceEditButton(context, ws),
              ],
              if (ws.onOpenInNewWindow != null) ...[
                const SizedBox(width: 2),
                _mobileWorkspaceOpenInNewWindowButton(context, ws),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
