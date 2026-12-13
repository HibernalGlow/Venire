part of 'venire_sidebar.dart';

class _DestinationListWithIndicator extends StatelessWidget {
  const _DestinationListWithIndicator({
    required this.entries,
    required this.selectedIndex,
    required this.expanded,
    required this.progress,
    required this.labelMode,
    required this.reduceMotion,
    required this.geo,
    required this.colors,
    required this.onSelected,
  });

  final List<({int index, VenireSidebarDestination dest})> entries;
  final int selectedIndex;
  final bool expanded;
  final double progress;
  final VenireSidebarLabelMode labelMode;
  final bool reduceMotion;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final labelStyle = tt.bodyMedium?.copyWith(
      color: colors.label,
      fontWeight: FontWeight.w500,
    );
    final selectedLabelStyle = tt.bodyMedium?.copyWith(
      color: colors.selectedForeground,
      fontWeight: FontWeight.w700,
    );

    final children = <Widget>[];
    String? lastGroup;
    double y = 0.0;
    double? activeIndicatorTop;
    VenireEnergyAccentFamily? activeFamily;
    final stride = geo.itemHeight + _kSidebarItemGap;

    for (final entry in entries) {
      final dest = entry.dest;
      if (dest.group != null && dest.group != lastGroup) {
        lastGroup = dest.group;
        children.add(
          _VenireGroupHeader(
            title: dest.group!,
            progress: progress,
            rowWidth: geo.rowWidth,
            sideInset: geo.sideInset,
          ),
        );
        y += _kSidebarGroupHeaderHeight;
      }

      final isSelected = !dest.isAction && entry.index == selectedIndex;
      final family = colors.familyFor(dest, entry.index);
      if (isSelected) {
        activeIndicatorTop = y + (stride - _kSidebarIndicatorHeight) / 2;
        activeFamily = family;
      }

      final rowLabelOpacity = switch (labelMode) {
        VenireSidebarLabelMode.none => 0.0,
        VenireSidebarLabelMode.selected => isSelected ? geo.labelOpacity : 0.0,
        VenireSidebarLabelMode.always => geo.labelOpacity,
      };
      final showLabelInRow = expanded && progress == 1 && rowLabelOpacity > 0;
      final effectiveTooltip = dest.tooltip ?? dest.label;
      final tooltip =
          showLabelInRow &&
              _fitsOneLine(context, dest.label, labelStyle, geo.labelWidth)
          ? ''
          : effectiveTooltip;

      children.add(
        _SidebarRowButton(
          key: ValueKey('venire_sidebar_item_${dest.id}'),
          colors: colors,
          accentFamily: family,
          layers: dest.isAction ? null : dest.layers,
          height: geo.itemHeight,
          sideInset: geo.sideInset,
          selected: dest.isAction ? null : isSelected,
          tooltip: tooltip,
          onTap: () => onSelected(entry.index),
          child: _DestinationRowContent(
            destination: dest,
            reduceMotion: reduceMotion,
            selected: isSelected,
            width: geo.rowWidth,
            iconInset: geo.iconInset,
            style: isSelected ? selectedLabelStyle : labelStyle,
            labelOpacity: rowLabelOpacity,
            badgeAccent: family == null
                ? null
                : (colors.isDark ? family.midColor : family.topColor),
          ),
        ),
      );
      y += stride;
    }

    return Stack(
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: children,
        ),
        if (activeIndicatorTop != null)
          _VenireSelectionIndicator(
            color: activeFamily?.topColor ?? colors.indicator,
            highlightColor:
                activeFamily?.highlightColor ?? colors.energyHighlight,
            glowColor: activeFamily?.ambientGlow ?? colors.indicator,
            isEnergy: colors.isEnergy,
            selectedIndex: selectedIndex,
            targetTop: activeIndicatorTop,
            start: geo.sideInset,
            reduceMotion: reduceMotion,
          ),
      ],
    );
  }
}

class _VenireGroupHeader extends StatelessWidget {
  const _VenireGroupHeader({
    required this.title,
    required this.progress,
    required this.rowWidth,
    required this.sideInset,
  });

  final String title;
  final double progress;
  final double rowWidth;
  final double sideInset;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final showText = progress >= 0.35;
    final textOpacity = ((progress - 0.35) / 0.65).clamp(0.0, 1.0);
    return SizedBox(
      height: _kSidebarGroupHeaderHeight,
      child: showText
          ? ClipRect(
              child: OverflowBox(
                alignment: AlignmentDirectional.centerStart,
                minWidth: rowWidth,
                maxWidth: rowWidth,
                child: Padding(
                  padding: EdgeInsets.fromLTRB(sideInset + 6, 8, 12, 4),
                  child: Opacity(
                    opacity: textOpacity,
                    child: Text(
                      title,
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant.withValues(alpha: 0.78),
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.4,
                      ),
                    ),
                  ),
                ),
              ),
            )
          : Center(
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: sideInset + 10),
                child: Divider(
                  height: 1,
                  color: scheme.outlineVariant.withValues(alpha: 0.4),
                ),
              ),
            ),
    );
  }
}

class _SidebarToggleRow extends StatelessWidget {
  const _SidebarToggleRow({
    required this.widget,
    required this.geo,
    required this.colors,
    required this.progress,
    required this.expanded,
    required this.onToggle,
    this.inOverlay = false,
  });

  final VenireSidebar widget;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final double progress;
  final bool expanded;
  final VoidCallback onToggle;
  final bool inOverlay;

  @override
  Widget build(BuildContext context) {
    final l10n = prism_l10n.UiLocalizations.of(context);
    final collapseLabel = widget.toggleCollapseLabel ?? l10n.showLess;
    final expandLabel = widget.toggleExpandLabel ?? l10n.showMore;
    final tooltipMessage =
        widget.toggleTooltip ?? (expanded ? collapseLabel : expandLabel);
    final showLabel =
        widget.showToggleLabelWhenExpanded && geo.labelOpacity > 0.01;
    final labelText = expanded ? collapseLabel : expandLabel;
    final labelStyle = Theme.of(context).textTheme.bodyMedium
        ?.copyWith(color: colors.label, fontWeight: FontWeight.w600);

    final rowContent = showLabel
        ? ClipRect(
            child: OverflowBox(
              alignment: AlignmentDirectional.centerStart,
              minWidth: geo.rowWidth,
              maxWidth: geo.rowWidth,
              child: Row(
                children: [
                  SizedBox(width: geo.iconInset),
                  prism_icons.GlyphIcon(prism_icons.Glyphs.sidebar(progress)),
                  const SizedBox(width: _kSidebarLabelGap),
                  Expanded(
                    child: Opacity(
                      opacity: geo.labelOpacity,
                      alwaysIncludeSemantics: true,
                      child: Text(
                        labelText,
                        maxLines: 1,
                        softWrap: false,
                        overflow: TextOverflow.ellipsis,
                        style: labelStyle,
                      ),
                    ),
                  ),
                  const SizedBox(width: _kSidebarLabelGap),
                ],
              ),
            ),
          )
        : SizedBox(
            width: geo.itemWidth,
            child: Center(
              child: prism_icons.GlyphIcon(
                prism_icons.Glyphs.sidebar(progress),
              ),
            ),
          );

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: geo.sideInset,
        vertical: _kSidebarItemGap / 2,
      ),
      child: Tooltip(
        message: tooltipMessage,
        excludeFromSemantics: showLabel,
        child: Semantics(
          container: true,
          button: true,
          label: showLabel ? null : tooltipMessage,
          child: prism_surface.FocusRing(
            shape: colors.itemShape,
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onSecondaryTap: widget.onSecondaryTapToggle,
              child: Material(
                color: Colors.transparent,
                shape: colors.itemShape,
                child: InkWell(
                  key: inOverlay ? null : widget.toggleKey,
                  onTap: onToggle,
                  onLongPress: widget.onLongPressToggle,
                  customBorder: colors.itemShape,
                  mouseCursor: SystemMouseCursors.basic,
                  splashFactory: NoSplash.splashFactory,
                  overlayColor: colors.overlay,
                  child: IconTheme.merge(
                    data: IconThemeData(
                      size: _kSidebarIconSize,
                      color: colors.icon,
                    ),
                    child: SizedBox(height: geo.itemHeight, child: rowContent),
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

extension on _SidebarColors {
  VenireEnergyAccentFamily? familyFor(
    VenireSidebarDestination dest,
    int index,
  ) => isEnergy
      ? dest.energyFamily ?? VenireEnergyAccentFamily.forIndex(index)
      : null;

  Color destinationInk(bool selected, VenireEnergyAccentFamily? family) {
    if (!selected) return icon;
    if (family == null) return selectedForeground;
    // Pull bright hues toward the theme's ink, especially amber on white.
    return Color.lerp(
      isDark ? family.midColor : family.topColor,
      selectedForeground,
      isDark ? 0.22 : 0.34,
    )!;
  }

  Decoration selectionWash(
    VenireEnergyAccentFamily? family, {
    bool compact = false,
  }) {
    final accent = family?.topColor ?? energyAccent;
    final highlight = family?.highlightColor ?? energyHighlight;
    return ShapeDecoration(
      shape: itemShape,
      gradient: LinearGradient(
        begin: compact
            ? Alignment.bottomCenter
            : AlignmentDirectional.centerStart,
        end: compact ? Alignment.topCenter : AlignmentDirectional.centerEnd,
        colors: [
          accent.withValues(alpha: isDark ? 0.20 : 0.13),
          highlight.withValues(alpha: isDark ? 0.09 : 0.06),
          selectedForeground.withValues(alpha: 0.035),
        ],
        stops: const [0, 0.55, 1],
      ),
    );
  }
}

class _SidebarRowButton extends StatelessWidget {
  const _SidebarRowButton({
    super.key,
    required this.colors,
    required this.height,
    required this.sideInset,
    required this.tooltip,
    required this.onTap,
    required this.child,
    this.accentFamily,
    this.layers,
    this.selected,
    this.tooltipIsLabel = false,
  });

  final _SidebarColors colors;
  final VenireEnergyAccentFamily? accentFamily;
  final VenireNavigationLayers? layers;
  final double height;
  final double sideInset;
  final bool? selected;
  final String tooltip;
  final bool tooltipIsLabel;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final isEnergySelected = colors.isEnergy && selected == true;
    final iconColor = colors.destinationInk(selected == true, accentFamily);

    Widget body = IconTheme.merge(
      data: IconThemeData(size: _kSidebarIconSize, color: iconColor),
      child: SizedBox(height: height, child: child),
    );
    if (layers != null) {
      body = VenireNavigationSelection(
        layers: layers!,
        selected: selected == true,
        reduceMotion: colors.reduceMotion,
        tint: accentFamily?.midColor ?? Theme.of(context).colorScheme.primary,
        shape: colors.itemShape,
        child: body,
      );
    }
    if (tooltip.isNotEmpty) {
      body = Tooltip(
        message: tooltip,
        excludeFromSemantics: !tooltipIsLabel,
        child: body,
      );
    }

    Widget interactive = prism_press.PressRegion(
      onTap: onTap,
      shape: colors.itemShape,
      fill: selected == true ? colors.selectedFill : null,
      overlay: colors.overlay,
      mouseCursor: SystemMouseCursors.basic,
      child: body,
    );

    if (isEnergySelected) {
      interactive = DecoratedBox(
        decoration: colors.selectionWash(accentFamily),
        child: interactive,
      );
    }

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: sideInset,
        vertical: _kSidebarItemGap / 2,
      ),
      child: Semantics(
        container: true,
        button: true,
        selected: selected,
        child: prism_surface.FocusRing(
          shape: colors.itemShape,
          child: interactive,
        ),
      ),
    );
  }
}

bool _fitsOneLine(
  BuildContext context,
  String text,
  TextStyle? style,
  double width,
) {
  final painter = TextPainter(
    text: TextSpan(text: text, style: style),
    maxLines: 1,
    textDirection: Directionality.of(context),
    textScaler: MediaQuery.textScalerOf(context),
    locale: Localizations.maybeLocaleOf(context),
  )..layout(maxWidth: width);
  final fits = !painter.didExceedMaxLines;
  painter.dispose();
  return fits;
}

class _DestinationRowContent extends StatelessWidget {
  const _DestinationRowContent({
    required this.destination,
    required this.selected,
    required this.width,
    required this.iconInset,
    required this.style,
    required this.labelOpacity,
    this.badgeAccent,
    this.reduceMotion = false,
  });

  final VenireSidebarDestination destination;
  final bool selected;
  final double width;
  final double iconInset;
  final TextStyle? style;
  final double labelOpacity;
  final Color? badgeAccent;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    final Widget iconWidget;
    if (destination.glyph != null) {
      iconWidget = VenireAnimatedGlyph(
        glyph: destination.glyph!,
        filled: selected,
      );
    } else {
      iconWidget = prism_fade.FadeBox(
        child: KeyedSubtree(
          key: ValueKey('${destination.id}:$selected'),
          child: selected
              ? (destination.selectedIcon ?? destination.icon!)
              : destination.icon!,
        ),
      );
    }

    return ClipRect(
      child: OverflowBox(
        alignment: AlignmentDirectional.centerStart,
        minWidth: width,
        maxWidth: width,
        child: Row(
          children: [
            SizedBox(width: iconInset),
            _sidebarMark(destination, iconWidget, selected, reduceMotion, _kSidebarIconSize),
            const SizedBox(width: _kSidebarLabelGap),
            Expanded(
              child: Opacity(
                opacity: labelOpacity,
                alwaysIncludeSemantics: true,
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        destination.label,
                        maxLines: 1,
                        softWrap: false,
                        overflow: TextOverflow.ellipsis,
                        style: style,
                      ),
                    ),
                    if (destination.badgeText != null &&
                        destination.badgeText!.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      _SidebarBadge(
                        text: destination.badgeText!,
                        accentColor: badgeAccent,
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(width: _kSidebarLabelGap),
          ],
        ),
      ),
    );
  }
}

Widget _sidebarMark(VenireSidebarDestination dest, Widget icon, bool selected,
    bool reduceMotion, double size) {
  final layers = dest.layers;
  if (layers == null || !dest.layeredIcon || dest.isAction) return icon;
  return VenireNavigationMark(
    layers: layers, family: dest.energyFamily ?? VenireEnergyAccentFamily.blue,
    size: size, selected: selected, reduceMotion: reduceMotion,
    iconBuilder: (side, color) => IconTheme.merge(
      data: IconThemeData(size: side, color: color),
      child: SizedBox.square(dimension: side, child: FittedBox(child: icon)),
    ),
  );
}

class _SidebarBadge extends StatelessWidget {
  const _SidebarBadge({required this.text, this.accentColor});

  final String text;
  final Color? accentColor;

  @override
  Widget build(BuildContext context) {
    final accent = accentColor ?? Theme.of(context).colorScheme.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(
        color: accent.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        text,
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: accent, fontWeight: FontWeight.w700),
      ),
    );
  }
}

class _VenireSelectionIndicator extends StatefulWidget {
  const _VenireSelectionIndicator({
    required this.color,
    required this.highlightColor,
    required this.glowColor,
    required this.isEnergy,
    required this.selectedIndex,
    required this.targetTop,
    required this.start,
    required this.reduceMotion,
  });

  final Color color;
  final Color highlightColor;
  final Color glowColor;
  final bool isEnergy;
  final int selectedIndex;
  final double targetTop;
  final double start;
  final bool reduceMotion;

  @override
  State<_VenireSelectionIndicator> createState() =>
      _VenireSelectionIndicatorState();
}

class _VenireSelectionIndicatorState extends State<_VenireSelectionIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: _kSidebarIndicatorDuration,
    value: 1,
  );
  late double _fromTop = widget.targetTop;
  late Color _fromColor = widget.color;
  late Color _fromHighlight = widget.highlightColor;
  late Color _fromGlow = widget.glowColor;

  @override
  void didUpdateWidget(covariant _VenireSelectionIndicator oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.selectedIndex != widget.selectedIndex) {
      if (widget.reduceMotion) {
        _fromTop = widget.targetTop;
        _fromColor = widget.color;
        _fromHighlight = widget.highlightColor;
        _fromGlow = widget.glowColor;
        _controller.value = 1;
      } else {
        _fromTop = oldWidget.targetTop;
        _fromColor = oldWidget.color;
        _fromHighlight = oldWidget.highlightColor;
        _fromGlow = oldWidget.glowColor;
        _controller.forward(from: 0);
      }
    } else if (_controller.isCompleted) {
      _fromTop = widget.targetTop;
      _fromColor = widget.color;
      _fromHighlight = widget.highlightColor;
      _fromGlow = widget.glowColor;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final t = _controller.value;
        final from = _fromTop;
        final to = widget.targetTop;
        final lead = Curves.easeOutCubic.transform(math.min(1, t / 0.6));
        final trail = Curves.easeInOutCubic.transform(
          math.max(0, (t - 0.35) / 0.65),
        );
        final (top, bottom) = to >= from
            ? (lerpDouble(from, to, trail)!, lerpDouble(from, to, lead)!)
            : (lerpDouble(from, to, lead)!, lerpDouble(from, to, trail)!);
        final color = Color.lerp(_fromColor, widget.color, t)!;
        final highlight = Color.lerp(_fromHighlight, widget.highlightColor, t)!;
        final glow = Color.lerp(_fromGlow, widget.glowColor, t)!;

        return PositionedDirectional(
          start: widget.start,
          top: top,
          width: widget.isEnergy ? 3.5 : _kSidebarIndicatorWidth,
          height: bottom - top + _kSidebarIndicatorHeight,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: widget.isEnergy
                  ? BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [highlight, color],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: glow.withValues(alpha: 0.76),
                          blurRadius: 10,
                          spreadRadius: 0.5,
                        ),
                      ],
                    )
                  : ShapeDecoration(
                      color: color,
                      shape: prism_shape.AppShape.full,
                    ),
            ),
          ),
        );
      },
    );
  }
}

class _VenireSidebarOverlay extends StatelessWidget {
  const _VenireSidebarOverlay({
    required this.anchor,
    required this.overlayWidth,
    required this.progress,
    required this.onDismiss,
    required this.builder,
  });

  final Rect anchor;
  final double overlayWidth;
  final Animation<double> progress;
  final VoidCallback onDismiss;
  final Widget Function(double progress) builder;

  @override
  Widget build(BuildContext context) {
    final isLtr = Directionality.of(context) == TextDirection.ltr;
    final scheme = Theme.of(context).colorScheme;
    final chromeSurface = scheme.brightness == Brightness.dark
        ? scheme.surfaceContainerLow
        : scheme.surfaceContainerHighest;

    return Stack(
      children: [
        Positioned.fill(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onDismiss,
          ),
        ),
        Positioned(
          left: isLtr ? anchor.left : null,
          right: isLtr ? null : overlayWidth - anchor.right,
          top: anchor.top,
          height: anchor.height,
          child: Shortcuts(
            shortcuts: const {
              SingleActivator(LogicalKeyboardKey.escape): DismissIntent(),
            },
            child: Actions(
              actions: {
                DismissIntent: CallbackAction<DismissIntent>(
                  onInvoke: (_) {
                    onDismiss();
                    return null;
                  },
                ),
              },
              child: FocusScope(
                autofocus: true,
                child: prism_surface.Surface(
                  color: chromeSurface,
                  shape: BorderDirectional(
                    end: prism_divider.Divider.createBorderSide(context),
                  ),
                  elevation: 8,
                  shadowColor: scheme.shadow,
                  child: Material(
                    type: MaterialType.transparency,
                    child: AnimatedBuilder(
                      animation: progress,
                      builder: (_, _) => builder(progress.value),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// 侧栏展开态纵向空间不足时的紧凑横排图标网格（5-8 项自动均分为 2 排，<=4 项 1 排，>8 项每排 4 个）。
class _CompactDestinationGrid extends StatelessWidget {
  const _CompactDestinationGrid({
    required this.entries,
    required this.selectedIndex,
    required this.geo,
    required this.colors,
    required this.onSelected,
  });

  final List<({int index, VenireSidebarDestination dest})> entries;
  final int selectedIndex;
  final _SidebarGeometry geo;
  final _SidebarColors colors;
  final ValueChanged<int> onSelected;

  int get _columns {
    final count = entries.length;
    if (count <= 4) return math.max(1, count);
    if (count <= 8) return (count / 2).ceil();
    return 4;
  }

  @override
  Widget build(BuildContext context) {
    final cols = _columns;
    final rows = <List<({int index, VenireSidebarDestination dest})>>[];
    for (var i = 0; i < entries.length; i += cols) {
      rows.add(entries.sublist(i, math.min(i + cols, entries.length)));
    }

    return Padding(
      key: const ValueKey('venire_sidebar_compact_grid'),
      padding: EdgeInsets.symmetric(
        horizontal: geo.sideInset,
        vertical: _kSidebarItemGap,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var r = 0; r < rows.length; r++) ...[
            if (r > 0) const SizedBox(height: _kSidebarItemGap),
            Row(
              children: [
                for (var c = 0; c < cols; c++) ...[
                  if (c > 0) const SizedBox(width: _kSidebarItemGap),
                  Expanded(
                    child: c < rows[r].length
                        ? _CompactGridTile(
                            entry: rows[r][c],
                            selected:
                                !rows[r][c].dest.isAction &&
                                rows[r][c].index == selectedIndex,
                            colors: colors,
                            onTap: () => onSelected(rows[r][c].index),
                          )
                        : const SizedBox(height: _kSidebarItemSize),
                  ),
                ],
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _CompactGridTile extends StatelessWidget {
  const _CompactGridTile({
    required this.entry,
    required this.selected,
    required this.colors,
    required this.onTap,
  });

  final ({int index, VenireSidebarDestination dest}) entry;
  final bool selected;
  final _SidebarColors colors;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final dest = entry.dest;
    final family = colors.familyFor(dest, entry.index);
    final isEnergySelected = colors.isEnergy && selected;
    final iconColor = colors.destinationInk(selected, family);

    final Widget iconWidget;
    if (dest.glyph != null) {
      iconWidget = VenireAnimatedGlyph(glyph: dest.glyph!, filled: selected);
    } else {
      iconWidget = prism_fade.FadeBox(
        child: KeyedSubtree(
          key: ValueKey('${dest.id}:$selected'),
          child: selected ? (dest.selectedIcon ?? dest.icon!) : dest.icon!,
        ),
      );
    }

    Widget tile = prism_press.PressRegion(
      onTap: onTap,
      shape: colors.itemShape,
      fill: selected ? colors.selectedFill : null,
      overlay: colors.overlay,
      mouseCursor: SystemMouseCursors.basic,
      child: SizedBox(
        height: _kSidebarItemSize,
        child: Stack(
          alignment: Alignment.center,
          children: [
            IconTheme.merge(
              data: IconThemeData(size: 22, color: iconColor),
              child: _sidebarMark(dest, iconWidget, selected, colors.reduceMotion, 22),
            ),
            if (selected)
              Positioned(
                bottom: 3,
                child: Container(
                  width: 14,
                  height: 2.5,
                  decoration: BoxDecoration(
                    color: family?.topColor ?? colors.indicator,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
          ],
        ),
      ),
    );

    if (!dest.isAction && dest.layers != null) {
      tile = VenireNavigationSelection(
        layers: dest.layers!,
        selected: selected,
        reduceMotion: colors.reduceMotion,
        tint: family?.midColor ?? Theme.of(context).colorScheme.primary,
        shape: colors.itemShape,
        child: tile,
      );
    }
    if (isEnergySelected) {
      tile = DecoratedBox(
        decoration: colors.selectionWash(family, compact: true),
        child: tile,
      );
    }

    return Tooltip(
      message: dest.tooltip ?? dest.label,
      child: Semantics(
        container: true,
        button: true,
        selected: dest.isAction ? null : selected,
        label: dest.label,
        child: prism_surface.FocusRing(
          shape: colors.itemShape,
          child: KeyedSubtree(
            key: ValueKey('venire_sidebar_item_${dest.id}'),
            child: tile,
          ),
        ),
      ),
    );
  }
}
