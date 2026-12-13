part of 'venire_energy_dock.dart';

class _EnergyDockItem extends StatefulWidget {
  const _EnergyDockItem({
    required this.drag,
    required this.family,
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.reduceMotion,
    required this.brightness,
    required this.unselectedNeutral,
    required this.labelStyle,
    required this.onTap,
  });

  final VenireEnergyAccentFamily family;
  final ({Animation<double> position, int index})? drag;
  final VenireDockDestination destination;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final Brightness brightness;
  final Color unselectedNeutral;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  State<_EnergyDockItem> createState() => _EnergyDockItemState();
}

class _EnergyDockItemState extends State<_EnergyDockItem>
    with TickerProviderStateMixin {
  static const double _itemHeight = 48.0;
  static const Duration _morphDuration = Duration(milliseconds: 280);

  late final AnimationController _selectController;
  late final AnimationController _labelController;
  late final Listenable _itemAnimation;
  bool _pressed = false;

  bool get _showLabel => switch (widget.labelMode) {
    VenireDockLabelMode.iconOnly => false,
    VenireDockLabelMode.always => true,
    VenireDockLabelMode.selectedOnly => widget.selected,
  };

  @override
  void initState() {
    super.initState();
    _selectController = AnimationController(
      vsync: this,
      duration: _morphDuration,
      value: widget.selected ? 1.0 : 0.0,
    );
    _labelController = AnimationController(
      vsync: this,
      duration: _morphDuration,
      value: _showLabel ? 1.0 : 0.0,
    );
    _itemAnimation = Listenable.merge([_selectController, _labelController]);
  }

  @override
  void didUpdateWidget(covariant _EnergyDockItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    final targetSelect = widget.selected ? 1.0 : 0.0;
    final targetLabel = _showLabel ? 1.0 : 0.0;

    if (widget.reduceMotion) {
      _selectController.value = targetSelect;
      _labelController.value = targetLabel;
      return;
    }
    if (oldWidget.selected != widget.selected) {
      _selectController.animateTo(targetSelect, curve: Curves.easeOutCubic);
    }
    final oldShowLabel = switch (oldWidget.labelMode) {
      VenireDockLabelMode.iconOnly => false,
      VenireDockLabelMode.always => true,
      VenireDockLabelMode.selectedOnly => oldWidget.selected,
    };
    if (oldShowLabel != _showLabel) {
      _labelController.animateTo(targetLabel, curve: Curves.easeOutCubic);
    }
  }

  @override
  void dispose() {
    _selectController.dispose();
    _labelController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final family = widget.family;
    final isDark = widget.brightness == Brightness.dark;
    // Radical Muted Grayscale resting icons: pure neutral grayscale with only a
    // restrained whisper of the slot's dominant hue so the active Energy optical
    // capsule pops like real light instead of competing with rainbow idle tabs.
    final restingColor =
        Color.lerp(
          widget.unselectedNeutral,
          isDark ? family.midColor : family.topColor,
          isDark ? 0.18 : 0.14,
        ) ??
        widget.unselectedNeutral;
    final activeColor = family.onPillForeground;
    final badgeCount = widget.destination.badgeCount;
    final hasBadge = badgeCount != null && badgeCount > 0;

    return Tooltip(
      message: widget.destination.label,
      excludeFromSemantics: true,
      child: Semantics(
        button: true,
        selected: widget.selected,
        label: widget.destination.label,
        child: Material(
          type: MaterialType.transparency,
          shape: const StadiumBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            customBorder: const StadiumBorder(),
            splashFactory: NoSplash.splashFactory,
            highlightColor: family.topColor.withValues(alpha: 0.10),
            onTap: widget.onTap,
            onHighlightChanged: (v) {
              if (widget.reduceMotion || _pressed == v) return;
              setState(() => _pressed = v);
            },
            child: ExcludeSemantics(
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  minWidth: _itemHeight,
                  minHeight: _itemHeight,
                ),
                child: SizedBox(
                  height: _itemHeight,
                  child: AnimatedBuilder(
                    animation: _itemAnimation,
                    builder: (context, _) {
                      final selectT = _selectController.value.clamp(0.0, 1.0);
                      final labelT = _labelController.value.clamp(0.0, 1.0);
                      final fg = Color.lerp(
                        restingColor,
                        activeColor,
                        selectT,
                      )!;
                      final renderLabel = _showLabel || labelT > 0.005;
                      final horizontalPadding = lerpDouble(
                        12.0,
                        15.0,
                        renderLabel ? labelT : 0.0,
                      )!;
                      // Subtle arrival ignition pop on icon (never changes pill shape).
                      final iconScale = 1.0 + math.sin(selectT * math.pi) * 0.08;

                      return Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: horizontalPadding,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AnimatedScale(
                              scale: _pressed && !widget.reduceMotion ? 0.92 : 1,
                              duration: widget.reduceMotion
                                  ? Duration.zero
                                  : Duration(milliseconds: _pressed ? 85 : 175),
                              curve: Curves.easeOutCubic,
                              child: Transform.scale(
                                scale: iconScale,
                              child: widget.destination.buildNavigationIcon(
                                    drag: widget.drag,
                                    reduceMotion: widget.reduceMotion,
                                    progress: selectT,
                                    selected: widget.selected,
                                    size: 24,
                                    color: fg,
                                  ),
                              ),
                            ),
                            if (renderLabel)
                              ClipRect(
                                child: Align(
                                  alignment: AlignmentDirectional.centerStart,
                                  widthFactor: labelT,
                                  child: Padding(
                                    padding: const EdgeInsetsDirectional.only(
                                      start: 6,
                                    ),
                                    child: Text(
                                      widget.destination.label,
                                      maxLines: 1,
                                      softWrap: false,
                                      overflow: TextOverflow.clip,
                                      style: (widget.labelStyle ?? const TextStyle())
                                          .copyWith(
                                            color: fg,
                                            fontSize: 13,
                                            fontWeight: FontWeight.w700,
                                            shadows: selectT > 0.05
                                                ? [
                                                    Shadow(
                                                      color: family
                                                          .pillForegroundShadowColor
                                                          .withValues(
                                                            alpha:
                                                                family
                                                                    .pillForegroundShadowColor
                                                                    .a *
                                                                selectT,
                                                          ),
                                                      blurRadius: 3,
                                                      offset: const Offset(
                                                        0,
                                                        1,
                                                      ),
                                                    ),
                                                  ]
                                                : null,
                                          ),
                                    ),
                                  ),
                                ),
                              ),
                            if (hasBadge) ...[
                              const SizedBox(width: 4),
                              Container(
                                constraints: const BoxConstraints(
                                  minWidth: 16,
                                  minHeight: 16,
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                  vertical: 1,
                                ),
                                decoration: ShapeDecoration(
                                  color: Color.lerp(
                                    family.topColor,
                                    activeColor,
                                    selectT,
                                  )!,
                                  shape: VenireShapes.pillShape,
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  badgeCount > 99 ? '99+' : '$badgeCount',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    color: Color.lerp(
                                      activeColor,
                                      family.topColor,
                                      selectT,
                                    )!,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      );
                    },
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
