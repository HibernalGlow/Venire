part of 'venire_settings_live_preview.dart';

extension _PreviewLayout on _VenireSettingsLivePreviewState {
  static const List<WidgetSpan> _boardCycleSpans = [
    WidgetSpan(cols: 1, rows: 2),
    WidgetSpan(cols: 2, rows: 2),
    WidgetSpan(cols: 2, rows: 3),
    WidgetSpan(cols: 2, rows: 4),
    WidgetSpan(cols: 3, rows: 7),
    WidgetSpan(cols: 4, rows: 3),
  ];

  /// 将单个舞台或设置项包装为支持 `VenireWidgetBoard` 拖拽排序、右下角自由缩放与外观检查器的小组件槽位。
  Widget _wrapBoardSlot({
    required BuildContext context,
    required String title,
    required Widget child,
    required Widget editControls,
    required bool isEditing,
    bool centerCompact = false,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final layoutScope = CardLayoutScope.maybeOf(context);
    final onInspect = VenireWidgetInspectScope.maybeOf(context);
    final scrollableChild = SingleChildScrollView(
      primary: false,
      physics: isEditing
          ? const NeverScrollableScrollPhysics()
          : const ClampingScrollPhysics(),
      child: child,
    );
    final body = centerCompact
        ? Center(child: scrollableChild)
        : scrollableChild;

    final surface = DecoratedBox(
      decoration: isEditing
          ? ShapeDecoration(
              color: scheme.primaryContainer.withValues(alpha: 0.08),
              shape: RoundedSuperellipseBorder(
                borderRadius: BorderRadius.circular(22),
                side: BorderSide(
                  color: scheme.primary.withValues(alpha: 0.72),
                  width: 1.5,
                ),
              ),
            )
          : const BoxDecoration(),
      child: Padding(
        padding: isEditing
            ? const EdgeInsets.fromLTRB(4, 4, 4, 2)
            : EdgeInsets.zero,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (isEditing)
              Align(
                alignment: Alignment.topLeft,
                child: _buildBoardEditHeader(
                  context,
                  title,
                  editControls,
                  layoutScope,
                ),
              ),
            Flexible(
              key: const ValueKey('preview-content'),
              child: GestureDetector(
                behavior: HitTestBehavior.translucent,
                onSecondaryTap: !isEditing && widget.enableLayoutCustomization
                    ? onInspect
                    : null,
                child: SizeChangedLayoutNotifier(
                  child: VenireWidgetEditBody(
                    isEditing: isEditing,
                    child: body,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
    return Stack(
      fit: StackFit.passthrough,
      children: [
        surface,
        if (layoutScope?.resizeHandle case final handle? when isEditing)
          Positioned(right: 4, bottom: 4, child: handle),
      ],
    );
  }

  Widget _buildBoardEditHeader(
    BuildContext context,
    String title,
    Widget editControls,
    CardLayoutScope? layoutScope,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final topPill = Material(
      color: scheme.surfaceContainerHighest.withValues(alpha: 0.94),
      shape: const StadiumBorder(),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            GlyphIcon(AppGlyphs.dragHandle, size: 13, color: scheme.primary),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 4),
            Flexible(
              flex: 4,
              child: SingleChildScrollView(
                primary: false,
                scrollDirection: Axis.horizontal,
                child: editControls,
              ),
            ),
          ],
        ),
      ),
    );
    return layoutScope?.wrapHeader(topPill, dragLabel: title) ?? topPill;
  }

  /// 完整复用 `VenireWidgetBoard` 定制布局系统（`SuperGrid` + `CardLayoutScope` + `CardResizeHandle`）：
  /// 舞台、留白占位与所有设置小组件均可自由拖拽排序、右下角拖拽缩放宽高、外观检查与堆叠。
  Widget _buildWidgetBoardGrid({
    required List<VenireLivePreviewItem> items,
    required Map<String, VenireBentoTileMetrics> metricsById,
    required double availableWidth,
    Widget? stageItem,
    double spacing = 8,
  }) {
    final includeStage = stageItem != null;
    final columns = availableWidth < 680 ? 2 : 4;
    final placements = venireSyncPreviewBoardPlacements(
      orderedItems: items,
      metricsById: metricsById,
      includeStage: includeStage,
      stageCols: 2,
      stageRows: 6,
      stageSpacerCells: includeStage ? widget.stageSpacerCells : 0,
      existing: _customPlacements,
    );
    final itemById = {for (final item in items) item.id: item};

    return VenireWidgetBoard(
      slotKeyPrefix: 'venire-preview-slot-',
      placements: placements,
      isEditing: widget.enableLayoutCustomization && _isEditingLayout,
      columns: columns,
      adaptiveSizing: false,
      fitContentHeight: (placement) {
        if (placement.id == venirePreviewSpacerWidgetId) return false;
        if (placement.id == venirePreviewStageWidgetId) {
          return placement.span.rows == 6;
        }
        final item = itemById[placement.id];
        final metrics = metricsById[placement.id];
        if (item == null || metrics == null) return false;
        return placement.span.rows ==
            venireDefaultPreviewPlacement(item, metrics: metrics).span.rows;
      },
      cellHeight: 50,
      minCellHeight: 48,
      maxCellHeight: 52,
      spacing: spacing,
      cycleSpans: _boardCycleSpans,
      maxHeightSpan: 10,
      shapeShuffleSeed: _shapeShuffleSeed,
      canRemoveCard: (id) => id != venirePreviewStageWidgetId,
      titleResolver: (id) {
        if (id == venirePreviewStageWidgetId) {
          return widget.strings.stageWidgetTitle;
        }
        if (id == venirePreviewSpacerWidgetId) {
          return '留白占位';
        }
        return itemById[id]?.label ?? id;
      },
      onUpdatePlacements: _updateBoardPlacements,
      onToggleEditing: VenireFeatureFaultBoundary.guard(
        context,
        _toggleLayoutEditing,
      ),
      itemBuilder: (context, scope, editControls) {
        if (scope.id == venirePreviewStageWidgetId) {
          return KeyedSubtree(
            key: const ValueKey('venire-preview-stage-grid-item'),
            child: _wrapBoardSlot(
              context: context,
              title: widget.strings.stageWidgetTitle,
              editControls: editControls,
              isEditing: scope.isEditing,
              child: stageItem ?? const SizedBox.shrink(),
            ),
          );
        }
        if (scope.id == venirePreviewSpacerWidgetId) {
          final scheme = Theme.of(context).colorScheme;
          return KeyedSubtree(
            key: const ValueKey('venire-preview-stage-spacer'),
            child: _wrapBoardSlot(
              context: context,
              title: '留白占位',
              editControls: editControls,
              isEditing: scope.isEditing,
              child: scope.isEditing
                  ? Center(
                      child: Text(
                        '留白占位',
                        style: Theme.of(context).textTheme.labelSmall
                            ?.copyWith(color: scheme.onSurfaceVariant),
                      ),
                    )
                  : const SizedBox.shrink(),
            ),
          );
        }
        final item = itemById[scope.id];
        if (item == null) return const SizedBox.shrink();
        final metrics = metricsById[item.id];
        return KeyedSubtree(
          key: ValueKey('venire-preview-grid-item-${item.id}'),
          child: _wrapBoardSlot(
            context: context,
            title: item.label,
            editControls: editControls,
            isEditing: scope.isEditing,
            centerCompact: metrics?.isCompactPill ?? false,
            child: _editorCard(item, metrics: metrics, stableKey: true),
          ),
        );
      },
    );
  }

  Widget _buildModeSwitcherBar(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final isCompact = _layoutTier == VenireLivePreviewLayoutTier.narrow;

    Widget chip({
      required Key key,
      required bool selected,
      required IconData icon,
      required String label,
      required VoidCallback onTap,
      bool emphasizePrimary = false,
    }) {
      final bg = selected
          ? (emphasizePrimary
                ? scheme.primaryContainer
                : scheme.secondaryContainer)
          : Colors.transparent;
      final fg = selected
          ? (emphasizePrimary
                ? scheme.onPrimaryContainer
                : scheme.onSecondaryContainer)
          : scheme.onSurfaceVariant;
      return InkWell(
        key: key,
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: AnimatedContainer(
          duration: context
              .venireMotionRole(VenireMotionRole.surfaceBento)
              .duration,
          curve: context.venireMotionRole(VenireMotionRole.surfaceBento).curve,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: fg),
              const SizedBox(width: 4),
              Text(
                label,
                style: tt.labelSmall?.copyWith(
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
                  color: fg,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Align(
      alignment: AlignmentDirectional.centerEnd,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            if (widget.enableLayoutCustomization && !_isCanvas)
              DecoratedBox(
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerLow,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(999),
                    side: BorderSide(
                      color: _isEditingLayout
                          ? scheme.primary.withValues(alpha: 0.65)
                          : scheme.outlineVariant.withValues(alpha: 0.45),
                    ),
                  ),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(3),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (_isEditingLayout)
                        chip(
                          key: const ValueKey('venire-preview-reset-layout'),
                          selected: false,
                          icon: Icons.restart_alt_rounded,
                          label: widget.strings.resetLayout,
                          onTap: VenireFeatureFaultBoundary.guard(
                            context,
                            _resetBoardLayout,
                          ),
                        ),
                      chip(
                        key: const ValueKey('venire-preview-edit-layout'),
                        selected: _isEditingLayout,
                        emphasizePrimary: true,
                        icon: _isEditingLayout
                            ? Icons.check_rounded
                            : Icons.tune_rounded,
                        label: _isEditingLayout
                            ? widget.strings.doneLayout
                            : widget.strings.editLayout,
                        onTap: VenireFeatureFaultBoundary.guard(
                          context,
                          _toggleLayoutEditing,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            DecoratedBox(
              decoration: ShapeDecoration(
                color: scheme.surfaceContainerLow,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(999),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.all(3),
                child: chip(
                  key: const ValueKey('venire-preview-shuffle-shapes'),
                  selected: false,
                  icon: Icons.auto_awesome_mosaic_outlined,
                  label: widget.strings.shuffleShapes,
                  onTap: _shuffleShapes,
                ),
              ),
            ),
            DecoratedBox(
              decoration: ShapeDecoration(
                color: scheme.surfaceContainerLow,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(999),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.all(3),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (!isCompact ||
                        widget.overflow == VenireLivePreviewOverflow.callout)
                      chip(
                        key: const ValueKey('venire-preview-mode-callout'),
                        selected:
                            _displayMode == VenireLivePreviewDisplayMode.auto,
                        icon: Icons.hub_outlined,
                        label: widget.strings.modeCallout,
                        onTap: () =>
                            _setDisplayMode(VenireLivePreviewDisplayMode.auto),
                      ),
                    chip(
                      key: const ValueKey('venire-preview-mode-canvas'),
                      selected:
                          _displayMode == VenireLivePreviewDisplayMode.canvas,
                      icon: Icons.dashboard_customize_outlined,
                      label: widget.strings.modeCanvas,
                      onTap: () =>
                          _setDisplayMode(VenireLivePreviewDisplayMode.canvas),
                    ),
                    chip(
                      key: const ValueKey('venire-preview-mode-list'),
                      selected:
                          isCompact &&
                              widget.overflow !=
                                  VenireLivePreviewOverflow.callout
                          ? _displayMode != VenireLivePreviewDisplayMode.canvas
                          : _displayMode == VenireLivePreviewDisplayMode.list,
                      icon: Icons.view_agenda_outlined,
                      label: widget.strings.modeList,
                      onTap: () => _setDisplayMode(
                        isCompact &&
                                widget.overflow !=
                                    VenireLivePreviewOverflow.callout
                            ? VenireLivePreviewDisplayMode.auto
                            : VenireLivePreviewDisplayMode.list,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
