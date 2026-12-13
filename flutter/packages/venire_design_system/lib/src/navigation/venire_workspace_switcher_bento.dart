part of 'venire_workspace_switcher_stage.dart';

extension _VenireWorkspaceStageBento on _VenireExpressiveWorkspaceStageState {
  Widget _buildLandscapeStage(BuildContext context, Size size) {
    final visible = _visibleWorkspaces;
    final horizontalPad = size.width >= 1040 ? 36.0 : 24.0;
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
                    8,
                    horizontalPad,
                    20,
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1160),
                      child: showHeroBento
                          ? _buildLandscapeBentoBody(context, visible, size)
                          : _buildCompactBentoGrid(
                              context,
                              visible,
                              columns: size.width >= 1040 ? 3 : 2,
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
    final companions = orderedOthers.take(math.min(3, orderedOthers.length)).toList();
    final featuredIds = {heroItem.id, for (final c in companions) c.id};
    final remaining = [
      for (final ws in items)
        if (!featuredIds.contains(ws.id)) ws,
    ];

    final columns = size.width >= 1040 ? 3 : 2;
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
        // Asymmetric Expressive Hero Bento Row (5 : 7 ratio)
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                flex: 5,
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
              const SizedBox(width: 14),
              Expanded(
                flex: 7,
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
          const SizedBox(height: 22),
          for (final (sectionIdx, entry) in groupedRemaining.entries.indexed)
            Padding(
              padding: EdgeInsets.only(top: sectionIdx == 0 ? 0 : 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _ExpressiveCategoryHeader(
                    category: entry.key,
                    count: entry.value.length,
                  ),
                  const SizedBox(height: 10),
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
          const SizedBox(height: 12),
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
        const SizedBox(height: 12),
        Expanded(
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: buildCard(companions[1], animIdx: 2, prominent: false),
                ),
                const SizedBox(width: 12),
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
                if (col > 0) const SizedBox(width: 12),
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
          if (r > 0) const SizedBox(height: 12),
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
            width: 56,
            height: 56,
            decoration: ShapeDecoration(
              color: scheme.surfaceContainerHigh,
              shape: VenireShapes.allShape(20),
            ),
            alignment: Alignment.center,
            child: GlyphIcon(
              AppGlyphs.searchOff,
              size: 24,
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            '没有匹配的站点',
            style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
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
      padding: EdgeInsets.fromLTRB(16, 6, 16, isLandscape ? 22 : 16),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 920),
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
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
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
                            size: 15,
                            color: scheme.primary,
                          ),
                          const SizedBox(width: 7),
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
                    height: 20,
                    margin: const EdgeInsets.symmetric(horizontal: 8),
                    color: scheme.outlineVariant.withValues(alpha: 0.55),
                  ),
                  M3EButton(
                    key: const ValueKey('venire_sidebar_ws_menu_manage'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.sm,
                    shape: M3EButtonShape.round,
                    icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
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
