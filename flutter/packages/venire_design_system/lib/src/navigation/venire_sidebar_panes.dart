part of 'venire_sidebar.dart';

const double _kSidebarItemSize = 40.0;
const double _kSidebarItemGap = 4.0;
const double _kSidebarToggleGap = 8.0;
const double _kSidebarVerticalInset = 4.0;
const double _kSidebarMaxSideInset = 12.0;
const double _kSidebarIconSize = 24.0;
const double _kSidebarLabelGap = 12.0;
const double _kSidebarGroupHeaderHeight = 28.0;
const double _kSidebarIndicatorWidth = 3.0;
const double _kSidebarIndicatorHeight = 16.0;
const Duration _kSidebarIndicatorDuration = Duration(milliseconds: 320);

class _SidebarColors {
  _SidebarColors(
    ColorScheme scheme, {
    VenireEnergyTheme? energy,
    required this.reduceMotion,
  }) : isEnergy = energy != null,
       isDark = scheme.brightness == Brightness.dark,
       energyAccent = energy?.primaryAccent ?? scheme.primary,
       energyHighlight = energy?.primaryHighlight ?? scheme.primary,
       selectedFill = energy != null
           ? Colors.transparent
           : scheme.onSurface.withValues(alpha: 0.08),
       selectedForeground = scheme.onSurface,
       label = scheme.onSurface,
       icon = scheme.onSurfaceVariant,
       indicator = energy?.primaryAccent ?? scheme.primary,
       itemShape = energy != null
           ? RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))
           : prism_shape.AppShape.all(10),
       overlay = WidgetStateProperty.fromMap({
         WidgetState.pressed: scheme.onSurface.withValues(alpha: 0.06),
         WidgetState.focused: scheme.onSurface.withValues(alpha: 0.1),
         WidgetState.hovered: scheme.onSurface.withValues(alpha: 0.04),
         WidgetState.any: Colors.transparent,
       });

  final bool isEnergy;
  final bool reduceMotion;
  final bool isDark;
  final Color energyAccent;
  final Color energyHighlight;
  final Color selectedFill;
  final Color selectedForeground;
  final Color label;
  final Color icon;
  final Color indicator;
  final OutlinedBorder itemShape;
  final WidgetStateProperty<Color> overlay;
}

class _SidebarGeometry {
  _SidebarGeometry({
    required BuildContext context,
    required VenireSidebar widget,
    required double progress,
  }) : compactWidth = math.max(
         widget.compactWidth,
         widget.windowControls.width,
       ),
       expandedWidth = math.max(
         widget.expandedWidth,
         math.max(widget.compactWidth, widget.windowControls.width),
       ),
       labelOpacity = ((progress - 0.4) / 0.6).clamp(0.0, 1.0) {
    sideInset = math.min(
      _kSidebarMaxSideInset,
      math.max(4.0, (compactWidth - _kSidebarItemSize) / 2),
    );
    itemWidth = compactWidth - sideInset * 2;
    iconInset = (itemWidth - _kSidebarIconSize) / 2;
    rowWidth = expandedWidth - sideInset * 2;
    final bodyStyle = Theme.of(context).textTheme.bodyMedium;
    final fontSize = bodyStyle?.fontSize ?? 14.0;
    itemHeight =
        _kSidebarItemSize +
        MediaQuery.textScalerOf(context).scale(fontSize) -
        fontSize;
    paneWidth = lerpDouble(compactWidth, expandedWidth, progress)!;
    labelWidth =
        rowWidth - iconInset - _kSidebarIconSize - _kSidebarLabelGap * 2;
  }

  final double compactWidth;
  final double expandedWidth;
  final double labelOpacity;
  late final double sideInset;
  late final double itemWidth;
  late final double iconInset;
  late final double rowWidth;
  late final double itemHeight;
  late final double paneWidth;
  late final double labelWidth;
}

class _RailSidebarPane extends StatelessWidget {
  const _RailSidebarPane({
    required this.widget,
    required this.progress,
    required this.expanded,
    required this.reduceMotion,
    required this.onSelected,
    required this.onToggle,
    required this.inOverlay,
  });

  final VenireSidebar widget;
  final double progress;
  final bool expanded;
  final bool reduceMotion;
  final ValueChanged<int> onSelected;
  final VoidCallback onToggle;
  final bool inOverlay;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final geo = _SidebarGeometry(
      context: context,
      widget: widget,
      progress: progress,
    );
    final colors = _SidebarColors(
      scheme,
      energy: energy,
      reduceMotion: reduceMotion,
    );
    final indexed = [
      for (var i = 0; i < widget.destinations.length; i++)
        (index: i, dest: widget.destinations[i]),
    ];

    String? lastGroup;
    var groupHeaderCount = 0;
    for (final entry in indexed) {
      final g = entry.dest.group;
      if (g != null && g != lastGroup) {
        lastGroup = g;
        groupHeaderCount++;
      }
    }
    final verticalNavHeight =
        indexed.length * (geo.itemHeight + _kSidebarItemGap) +
        groupHeaderCount * _kSidebarGroupHeaderHeight;
    final estimatedChromeHeight =
        widget.windowControls.height +
        _kSidebarVerticalInset * 2 +
        ((widget.workspaceConfig != null &&
                    widget.workspaceConfig!.showHeader) ||
                widget.headerBuilder != null
            ? 56.0
            : 0.0) +
        (widget.workspaceConfig != null ? 52.0 : 0.0) +
        (widget.actions.isNotEmpty
            ? widget.actions.length * 44.0 + 12.0
            : 0.0) +
        (widget.onCustomize != null ? geo.itemHeight + 4.0 : 0.0) +
        geo.itemHeight +
        _kSidebarToggleGap;

    Widget pane = SizedBox(
      width: geo.paneWidth,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final availableHeight = constraints.hasBoundedHeight
              ? constraints.maxHeight
              : double.infinity;
          final useCompactGrid =
              widget.autoCompactDestinations &&
              expanded &&
              progress >= 0.5 &&
              indexed.isNotEmpty &&
              (verticalNavHeight +
                      widget.footerEstimatedHeight +
                      estimatedChromeHeight >
                  availableHeight);

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (widget.topSpacerBuilder != null &&
                  widget.windowControls.height > 0)
                widget.topSpacerBuilder!(
                  context,
                  widget.windowControls.height + _kSidebarVerticalInset,
                )
              else
                SizedBox(
                  height: widget.windowControls.height + _kSidebarVerticalInset,
                ),
              if (widget.workspaceConfig != null &&
                  widget.workspaceConfig!.showHeader)
                _VenireSidebarWorkspaceHeader(
                  config: widget.workspaceConfig!,
                  geo: geo,
                  colors: colors,
                  progress: progress,
                  translucent: widget.materialTranslucent,
                )
              else if (widget.headerBuilder != null)
                widget.headerBuilder!(context, progress),
              if (widget.togglePlacement ==
                  VenireSidebarTogglePlacement.top) ...[
                _buildToggle(context, geo, colors),
                const SizedBox(height: _kSidebarToggleGap),
              ],
              if (useCompactGrid) ...[
                ConstrainedBox(
                  constraints: BoxConstraints(
                    maxHeight: constraints.hasBoundedHeight
                        ? math.max(92.0, constraints.maxHeight * 0.36)
                        : 180.0,
                  ),
                  child: ScrollConfiguration(
                    behavior: const prism_scroll.HiddenBarScrollBehavior(),
                    child: SingleChildScrollView(
                      child: _CompactDestinationGrid(
                        entries: indexed,
                        selectedIndex: widget.selectedIndex,
                        geo: geo,
                        colors: colors,
                        onSelected: onSelected,
                      ),
                    ),
                  ),
                ),
                if (widget.footerBuilder != null)
                  Expanded(child: widget.footerBuilder!(context, progress))
                else
                  const Spacer(),
              ] else ...[
                Expanded(
                  child: ScrollConfiguration(
                    behavior: const prism_scroll.HiddenBarScrollBehavior(),
                    child: SingleChildScrollView(
                      child: _DestinationListWithIndicator(
                        entries: indexed,
                        selectedIndex: widget.selectedIndex,
                        expanded: expanded,
                        progress: progress,
                        labelMode: widget.labelMode,
                        reduceMotion: reduceMotion,
                        geo: geo,
                        colors: colors,
                        onSelected: onSelected,
                      ),
                    ),
                  ),
                ),
                if (widget.footerBuilder != null)
                  widget.footerBuilder!(context, progress),
              ],
              if (widget.workspaceConfig != null)
                _VenireSidebarWorkspaceQuickStrip(
                  config: widget.workspaceConfig!,
                  geo: geo,
                  colors: colors,
                  progress: progress,
                  translucent: widget.materialTranslucent,
                ),
              if (widget.actions.isNotEmpty) ...[
                const SizedBox(height: _kSidebarToggleGap),
                _SidebarActionWell(
                  actions: widget.actions,
                  sideInset: geo.sideInset,
                  fill: (!inOverlay && widget.materialTranslucent)
                      ? scheme.onSurface.withValues(
                          alpha: colors.isDark ? 0.06 : 0.04,
                        )
                      : scheme.surfaceContainerHigh,
                ),
              ],
              if (widget.onCustomize != null)
                _buildCustomizeRow(context, geo, colors),
              if (widget.togglePlacement ==
                  VenireSidebarTogglePlacement.bottom) ...[
                const SizedBox(height: _kSidebarToggleGap),
                _buildToggle(context, geo, colors),
              ],
              const SizedBox(height: _kSidebarVerticalInset),
            ],
          );
        },
      ),
    );

    pane = VenireSidebarMaterialScope(
      translucent: !inOverlay && widget.materialTranslucent,
      child: pane,
    );
    if (!inOverlay) {
      if (energy != null) {
        final bg = energy.brightness == Brightness.dark
            ? const Color(0xFF07080B)
            : const Color(0xFFF8F9FC);
        pane = DecoratedBox(
          decoration: BoxDecoration(
            color: widget.materialTranslucent
                ? scheme.surfaceContainer.withValues(
                    alpha: widget.materialOpacity.clamp(0.0, 1.0).toDouble(),
                  )
                : bg,
            border: BorderDirectional(
              end: BorderSide(
                color: widget.materialTranslucent
                    ? energy.outlineVariant.withValues(
                        alpha: energy.brightness == Brightness.dark
                            ? 0.35
                            : 0.45,
                      )
                    : energy.outlineVariant,
              ),
            ),
          ),
          child: pane,
        );
      } else {
        pane = ColoredBox(
          color: widget.materialTranslucent
              ? scheme.surfaceContainer.withValues(
                  alpha: widget.materialOpacity.clamp(0.0, 1.0).toDouble(),
                )
              : scheme.surfaceContainer,
          child: pane,
        );
      }
    }
    return pane;
  }

  Widget _buildToggle(
    BuildContext context,
    _SidebarGeometry geo,
    _SidebarColors colors,
  ) {
    return Align(
      alignment: AlignmentDirectional.centerStart,
      child: _SidebarToggleRow(
        widget: widget,
        geo: geo,
        colors: colors,
        progress: progress,
        expanded: expanded,
        onToggle: onToggle,
        inOverlay: inOverlay,
      ),
    );
  }

  Widget _buildCustomizeRow(
    BuildContext context,
    _SidebarGeometry geo,
    _SidebarColors colors,
  ) {
    final l10n = prism_l10n.UiLocalizations.of(context);
    final label = widget.customizeLabel ?? l10n.more;
    final labelStyle = Theme.of(context).textTheme.bodyMedium
        ?.copyWith(color: colors.label, fontWeight: FontWeight.w500);
    return _SidebarRowButton(
      colors: colors,
      height: geo.itemHeight,
      sideInset: geo.sideInset,
      tooltip: label,
      tooltipIsLabel: true,
      onTap: widget.onCustomize!,
      child: _DestinationRowContent(
        destination: VenireSidebarDestination(
          id: '__customize__',
          label: label,
          icon: const GlyphIcon(AppGlyphs.sliders),
        ),
        selected: false,
        width: geo.rowWidth,
        iconInset: geo.iconInset,
        style: labelStyle,
        labelOpacity: geo.labelOpacity,
      ),
    );
  }
}

class _SidebarActionWell extends StatelessWidget {
  const _SidebarActionWell({
    required this.actions,
    required this.sideInset,
    required this.fill,
  });

  final List<VenireSidebarAction> actions;
  final double sideInset;
  final Color fill;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: sideInset),
      child: Align(
        alignment: AlignmentDirectional.centerStart,
        child: VenireActionGroup(
          axis: Axis.vertical,
          fill: fill,
          children: [
            for (var i = 0; i < actions.length; i++) ...[
              if (i > 0)
                const SizedBox(height: VenireActionGroupMetrics.gapWithinGroup),
              VenireActionIconButton(
                key: ValueKey('venire_sidebar_action_${actions[i].id}'),
                icon: actions[i].icon,
                glyph: actions[i].glyph,
                tooltip: actions[i].tooltip ?? actions[i].label,
                onPressed: actions[i].onTap,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
