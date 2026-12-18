part of 'venire_workspace_switcher_stage.dart';

extension _VenireWorkspaceStageBento on _VenireExpressiveWorkspaceStageState {
  int _bentoColumnsForWidth(double width) {
    if (width >= 1120) return 4;
    if (width >= 820) return 3;
    return 2;
  }

  Widget _buildLandscapeStage(BuildContext context, Size size) {
    final visible = _visibleWorkspaces;
    final horizontalPad = size.width >= 1040 ? 24.0 : 18.0;
    final showHeroBento =
        _selectedCategory == null &&
        _searchQuery.trim().isEmpty &&
        visible.length >= 2;

    return Column(
      children: [
        _buildTopBar(
          context,
          isLandscape: true,
          showSearchPill: widget.workspaces.length > 6 && size.width >= 860,
          showKeyboardHint: size.width >= 1080,
        ),
        Expanded(
          child: visible.isEmpty
              ? _buildEmptyFilterState(context)
              : SingleChildScrollView(
                  key: const ValueKey('venire_ws_landscape_carousel'),
                  padding: EdgeInsets.fromLTRB(
                    horizontalPad,
                    4,
                    horizontalPad,
                    14,
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1220),
                      child: showHeroBento
                          ? _buildLandscapeBentoBody(context, visible, size)
                          : _buildCompactBentoGrid(
                              context,
                              visible,
                              columns: _bentoColumnsForWidth(size.width),
                            ),
                    ),
                  ),
                ),
        ),
        _buildFloatingToolbar(context, isLandscape: true),
      ],
    );
  }

  Widget _buildLandscapeBentoBody(
    BuildContext context,
    List<VenireSidebarWorkspaceItem> items,
    Size size,
  ) {
    final activeIdx = items.indexWhere((w) => w.id == widget.activeWorkspaceId);
    final heroItem = activeIdx >= 0 ? items[activeIdx] : items.first;

    final others = [
      for (final ws in items)
        if (ws.id != heroItem.id) ws,
    ];
    final orderedOthers = [
      for (final ws in others)
        if (ws.pinned) ws,
      for (final ws in others)
        if (!ws.pinned) ws,
    ];
    final companions =
        orderedOthers.take(math.min(3, orderedOthers.length)).toList();
    final featuredIds = {heroItem.id, for (final c in companions) c.id};
    final remaining = [
      for (final ws in items)
        if (!featuredIds.contains(ws.id)) ws,
    ];

    final columns = _bentoColumnsForWidth(size.width);
    final groupedRemaining = <String, List<VenireSidebarWorkspaceItem>>{};
    for (final ws in remaining) {
      groupedRemaining.putIfAbsent(_categoryOf(ws), () => []).add(ws);
    }

    Widget wrapEntrance(int idx, Widget child) {
      if (widget.reduceMotion) return child;
      return VenireStaggeredEntrance(index: idx, child: child);
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Compact Asymmetric Expressive Hero Bento Row (4 : 8 ratio)
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                flex: 4,
                child: wrapEntrance(
                  0,
                  _ExpressiveHeroWorkspaceCard(
                    item: heroItem,
                    index: _originalIndexOf(heroItem.id),
                    isCurrent: heroItem.id == widget.activeWorkspaceId,
                    isFocused: heroItem.id == _focusedWorkspaceId,
                    currentBadgeLabel: widget.currentBadgeLabel,
                    activeLeading: heroItem.id == widget.activeWorkspaceId
                        ? widget.activeLeading
                        : null,
                    reduceMotion: widget.reduceMotion,
                    onTap: () => _commitWorkspaceById(heroItem.id),
                    onHover: () => _focusWorkspaceById(heroItem.id),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 8,
                child: _buildCompanionCluster(
                  context,
                  companions: companions,
                  wrapEntrance: wrapEntrance,
                ),
              ),
            ],
          ),
        ),
        if (remaining.isNotEmpty) ...[
          const SizedBox(height: 14),
          for (final (sectionIdx, entry) in groupedRemaining.entries.indexed)
            Padding(
              padding: EdgeInsets.only(top: sectionIdx == 0 ? 0 : 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _ExpressiveCategoryHeader(
                    category: entry.key,
                    count: entry.value.length,
                  ),
                  const SizedBox(height: 7),
                  _buildCompactBentoGrid(
                    context,
                    entry.value,
                    columns: columns,
                  ),
                ],
              ),
            ),
        ],
      ],
    );
  }

  Widget _buildCompanionCluster(
    BuildContext context, {
    required List<VenireSidebarWorkspaceItem> companions,
    required Widget Function(int idx, Widget child) wrapEntrance,
  }) {
    Widget buildCard(
      VenireSidebarWorkspaceItem ws, {
      required int animIdx,
      required bool prominent,
    }) {
      return wrapEntrance(
        animIdx,
        _ExpressiveFeaturedCompanionCard(
          item: ws,
          index: _originalIndexOf(ws.id),
          isCurrent: ws.id == widget.activeWorkspaceId,
          isFocused: ws.id == _focusedWorkspaceId,
          prominent: prominent,
          currentBadgeLabel: widget.currentBadgeLabel,
          activeLeading: ws.id == widget.activeWorkspaceId
              ? widget.activeLeading
              : null,
          reduceMotion: widget.reduceMotion,
          onTap: () => _commitWorkspaceById(ws.id),
          onHover: () => _focusWorkspaceById(ws.id),
        ),
      );
    }

    if (companions.length == 1) {
      return buildCard(companions[0], animIdx: 1, prominent: true);
    }
    if (companions.length == 2) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: buildCard(companions[0], animIdx: 1, prominent: true),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: buildCard(companions[1], animIdx: 2, prominent: true),
          ),
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        buildCard(companions[0], animIdx: 1, prominent: true),
        const SizedBox(height: 8),
        Expanded(
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: buildCard(companions[1], animIdx: 2, prominent: false),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: buildCard(companions[2], animIdx: 3, prominent: false),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildCompactBentoGrid(
    BuildContext context,
    List<VenireSidebarWorkspaceItem> items, {
    required int columns,
  }) {
    final rows = <Widget>[];
    for (var i = 0; i < items.length; i += columns) {
      final slice = items.sublist(i, math.min(i + columns, items.length));
      rows.add(
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var col = 0; col < columns; col++) ...[
                if (col > 0) const SizedBox(width: 8),
                Expanded(
                  child: col < slice.length
                      ? _ExpressiveCompactBentoCard(
                          item: slice[col],
                          index: _originalIndexOf(slice[col].id),
                          isCurrent: slice[col].id == widget.activeWorkspaceId,
                          isFocused: slice[col].id == _focusedWorkspaceId,
                          currentBadgeLabel: widget.currentBadgeLabel,
                          activeLeading:
                              slice[col].id == widget.activeWorkspaceId
                              ? widget.activeLeading
                              : null,
                          reduceMotion: widget.reduceMotion,
                          onTap: () => _commitWorkspaceById(slice[col].id),
                          onHover: () => _focusWorkspaceById(slice[col].id),
                        )
                      : const SizedBox.shrink(),
                ),
              ],
            ],
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var r = 0; r < rows.length; r++) ...[
          if (r > 0) const SizedBox(height: 8),
          rows[r],
        ],
      ],
    );
  }

  Widget _buildEmptyFilterState(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: ShapeDecoration(
              color: scheme.surfaceContainerHigh,
              shape: VenireShapes.allShape(18),
            ),
            alignment: Alignment.center,
            child: GlyphIcon(
              AppGlyphs.searchOff,
              size: 22,
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            '没有匹配的站点',
            style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          M3EButton(
            style: M3EButtonStyle.tonal,
            size: M3EButtonSize.sm,
            shape: M3EButtonShape.round,
            icon: const GlyphIcon(AppGlyphs.reset, size: 15),
            label: const Text('重置筛选'),
            onPressed: _resetFilters,
          ),
        ],
      ),
    );
  }

  /// Expressive Floating Command Dock:
  /// - Left/Center: Connected Category Filter Group with Glyph icons (when
  ///   multiple site categories exist) or compact stage status hint.
  /// - Right: Pinned Manage action button (outside scroll view, never clipped).
  Widget _buildFloatingToolbar(
    BuildContext context, {
    required bool isLandscape,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final categories = _categories;

    return Padding(
      padding: EdgeInsets.fromLTRB(14, 4, 14, isLandscape ? 14 : 12),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 960),
        child: Material(
          color: scheme.surfaceContainerHigh,
          shape: VenireShapes.pillShape.copyWith(
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.45),
            ),
          ),
          elevation: 2,
          shadowColor: scheme.shadow.withValues(alpha: 0.14),
          clipBehavior: Clip.antiAlias,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (categories.isNotEmpty)
                  Flexible(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _ExpressiveCategoryFilterPill(
                            label: '全部',
                            count: widget.workspaces.length,
                            glyph: AppGlyphs.apps,
                            selected: _selectedCategory == null,
                            position: _FilterPillPosition.leading,
                            onTap: () => _selectCategory(null),
                          ),
                          for (final (idx, cat) in categories.indexed) ...[
                            const SizedBox(width: 2),
                            _ExpressiveCategoryFilterPill(
                              label: cat.label,
                              count: cat.count,
                              glyph: _glyphForWorkspaceCategory(cat.label),
                              selected: _selectedCategory == cat.label,
                              position: idx == categories.length - 1
                                  ? _FilterPillPosition.trailing
                                  : _FilterPillPosition.middle,
                              onTap: () => _selectCategory(cat.label),
                            ),
                          ],
                        ],
                      ),
                    ),
                  )
                else
                  Flexible(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          GlyphIcon(
                            AppGlyphs.layers,
                            size: 14,
                            color: scheme.primary,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              '${widget.workspaces.length} 个工作空间',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textTheme.labelMedium?.copyWith(
                                color: scheme.onSurfaceVariant,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (widget.showManageAction) ...[
                  Container(
                    width: 1,
                    height: 18,
                    margin: const EdgeInsets.symmetric(horizontal: 6),
                    color: scheme.outlineVariant.withValues(alpha: 0.55),
                  ),
                  M3EButton(
                    key: const ValueKey('venire_sidebar_ws_menu_manage'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.sm,
                    shape: M3EButtonShape.round,
                    icon: const GlyphIcon(AppGlyphs.sliders, size: 14),
                    label: Text(widget.manageLabel),
                    onPressed: _openManage,
                  ),
                ],
              ],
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
          width: 22,
          height: 22,
          decoration: ShapeDecoration(
            color: scheme.surfaceContainerHigh,
            shape: VenireShapes.allShape(7),
          ),
          alignment: Alignment.center,
          child: GlyphIcon(
            _glyphForWorkspaceCategory(category),
            size: 12.5,
            color: scheme.primary,
          ),
        ),
        const SizedBox(width: 7),
        Text(
          category,
          style: textTheme.labelLarge?.copyWith(
            fontWeight: FontWeight.w800,
            color: scheme.onSurface,
          ),
        ),
        const SizedBox(width: 6),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1.5),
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
    const outer = Radius.circular(16);
    const inner = Radius.circular(7);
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
          height: 32,
          padding: EdgeInsets.symmetric(horizontal: selected ? 12 : 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              GlyphIcon(glyph, size: 14, color: fg),
              const SizedBox(width: 5),
              Text(
                label,
                style: textTheme.labelMedium?.copyWith(
                  color: fg,
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                ),
              ),
              const SizedBox(width: 4),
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
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: ShapeDecoration(color: fill, shape: VenireShapes.pillShape),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: foreground,
          fontWeight: FontWeight.w700,
          fontSize: 10.5,
        ),
      ),
    );
  }
}
