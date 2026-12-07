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
  _SidebarColors(ColorScheme scheme)
    // 统一口径：Rossi 结构 + FlClash prism_ui/sidebar.dart 新版视觉（淡底色、
    // 小圆角、选中不改前景色，靠底色与左侧指示条区分）。
    : selectedFill = scheme.onSurface.withValues(alpha: 0.08),
      selectedForeground = scheme.onSurface,
      label = scheme.onSurface,
      icon = scheme.onSurfaceVariant,
      indicator = scheme.primary,
      itemShape = prism_shape.AppShape.all(10),
      overlay = WidgetStateProperty.fromMap({
        WidgetState.pressed: scheme.onSurface.withValues(alpha: 0.06),
        WidgetState.focused: scheme.onSurface.withValues(alpha: 0.1),
        WidgetState.hovered: scheme.onSurface.withValues(alpha: 0.04),
        WidgetState.any: Colors.transparent,
      });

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
    labelWidth = rowWidth - iconInset - _kSidebarIconSize - _kSidebarLabelGap * 2;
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
    final geo = _SidebarGeometry(
      context: context,
      widget: widget,
      progress: progress,
    );
    final colors = _SidebarColors(scheme);
    final indexed = [
      for (var i = 0; i < widget.destinations.length; i++)
        (index: i, dest: widget.destinations[i]),
    ];

    Widget pane = SizedBox(
      width: geo.paneWidth,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(height: widget.windowControls.height + _kSidebarVerticalInset),
          if (widget.headerBuilder != null)
            widget.headerBuilder!(context, progress),
          if (widget.togglePlacement == VenireSidebarTogglePlacement.top) ...[
            _buildToggle(context, geo, colors),
            const SizedBox(height: _kSidebarToggleGap),
          ],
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
          if (widget.actions.isNotEmpty) ...[
            const SizedBox(height: _kSidebarToggleGap),
            _SidebarActionWell(
              actions: widget.actions,
              sideInset: geo.sideInset,
              fill: scheme.surfaceContainerHigh,
            ),
          ],
          if (widget.onCustomize != null)
            _buildCustomizeRow(context, geo, colors),
          if (widget.togglePlacement == VenireSidebarTogglePlacement.bottom) ...[
            const SizedBox(height: _kSidebarToggleGap),
            _buildToggle(context, geo, colors),
          ],
          const SizedBox(height: _kSidebarVerticalInset),
        ],
      ),
    );

    if (!inOverlay) {
      pane = ColoredBox(color: scheme.surfaceContainer, child: pane);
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
    final labelStyle = Theme.of(context).textTheme.bodyMedium?.copyWith(
      color: colors.label,
      fontWeight: FontWeight.w500,
    );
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
          icon: const Icon(Icons.tune_rounded),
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
