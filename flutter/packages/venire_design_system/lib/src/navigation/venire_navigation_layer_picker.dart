part of 'venire_navigation_customization_dialog.dart';

Widget _entryMark(
  VenireNavigationEntrySpec entry,
  VenireNavigationLayers layers,
  double size,
  bool layered,
) {
  if (!layered) {
    return entry.glyph == null
        ? entry.icon
        : prism_icons.GlyphIcon(entry.glyph!, size: size);
  }
  return VenireNavigationMark(
    layers: layers,
    family: entry.energyFamily ?? VenireEnergyAccentFamily.blue,
    selected: true,
    size: size,
    iconBuilder: (side, color) => entry.glyph != null
        ? prism_icons.GlyphIcon(entry.glyph!, size: side, fill: 1, color: color)
        : IconTheme.merge(
            data: IconThemeData(size: side, color: color),
            child: entry.selectedIcon ?? entry.icon,
          ),
  );
}

class _NavigationLayerPicker extends StatefulWidget {
  const _NavigationLayerPicker({
    required this.entry,
    required this.initial,
    required this.labels,
    required this.layeredIcons,
  });

  final VenireNavigationEntrySpec entry;
  final VenireNavigationLayers initial;
  final VenireNavigationCustomizationLabels labels;
  final bool layeredIcons;

  @override
  State<_NavigationLayerPicker> createState() => _NavigationLayerPickerState();
}

class _NavigationLayerPickerState extends State<_NavigationLayerPicker> {
  late VenireNavigationLayers _layers = widget.initial;
  bool _front = false;

  void _shuffle() {
    setState(() => _layers = _layers.shuffled(widget.entry.id));
  }

  void _select(M3EShapeKind kind) {
    setState(() {
      _layers = _front
          ? _layers.copyWith(front: kind, randomOnSelect: false)
          : _layers.copyWith(back: kind, randomOnSelect: false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final labels = widget.labels;
    final scheme = Theme.of(context).colorScheme;
    final isChinese = Localizations.localeOf(context).languageCode == 'zh';
    String name(M3EShapeKind kind) => isChinese
        ? VenireExpressiveShapes.labelOf(kind)
        : kind.name.replaceAllMapped(RegExp('[A-Z0-9]+'), (m) => ' ${m[0]}');
    final active = _front ? _layers.front : _layers.back;
    return AlertDialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      contentPadding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      titlePadding: const EdgeInsets.fromLTRB(24, 14, 12, 0),
      title: SizedBox(
        width: 360,
        height: 48,
        child: Row(
          children: [
            Expanded(
              child: Text(
                widget.entry.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            M3EButton(
              key: const ValueKey('layers/shuffle'),
              label: Text(labels.shuffle),
              style: M3EButtonStyle.tonal,
              onPressed: _shuffle,
              icon: const GlyphIcon(AppGlyphs.shuffle, size: 20),
            ),
          ],
        ),
      ),
      content: SizedBox(
        width: 360,
        height: math.min(535, MediaQuery.sizeOf(context).height * 0.66),
        child: Column(
          children: [
            IgnorePointer(
              child: VenireFloatingNavigation(
                key: const ValueKey('layers/preview'),
                destinations: [
                  VenireFloatingDestination(
                    label: widget.entry.label,
                    icon: widget.entry.icon,
                    glyph: widget.entry.glyph,
                    energyFamily: widget.entry.energyFamily,
                    selectedIcon: widget.entry.selectedIcon,
                    layers: _layers,
                    layeredIcon: widget.layeredIcons,
                  ),
                ],
                selectedIndex: 0,
                labelMode: VenireDockLabelMode.always,
                onDestinationSelected: (_) {},
              ),
            ),
            ConnectedButtonGroup.singleSelect<bool>(
              equalWidth: true,
              height: 48,
              selected: _layers.overlap,
              onChanged: (overlap) => setState(() {
                _front = false;
                _layers = _layers.copyWith(overlap: overlap);
              }),
              options: [
                ConnectedButtonOption(
                  key: const ValueKey('layers/single'),
                  label: Text(labels.single),
                  value: false,
                ),
                ConnectedButtonOption(
                  key: const ValueKey('layers/double'),
                  label: Text(labels.doubleShape),
                  value: true,
                ),
              ],
            ),
            VenireSwitchListTile(
              key: const ValueKey('layers/randomOnSelect'),
              title: Text(labels.randomOnSelect),
              value: _layers.randomOnSelect,
              dense: true,
              contentPadding: const EdgeInsets.symmetric(horizontal: 8),
              onChanged: (value) => setState(() {
                _layers = _layers.copyWith(randomOnSelect: value);
                if (value) _layers = _layers.shuffled(widget.entry.id);
              }),
            ),
            if (_layers.overlap) ...[
              const SizedBox(height: 8),
              ConnectedButtonGroup.singleSelect<bool>(
                equalWidth: true,
                height: 48,
                selected: _front,
                onChanged: (front) => setState(() => _front = front),
                options: [
                  ConnectedButtonOption(
                    key: const ValueKey('layers/back'),
                    label: Text(labels.back),
                    icon: _swatch(_layers.back, scheme),
                    value: false,
                  ),
                  ConnectedButtonOption(
                    key: const ValueKey('layers/front'),
                    label: Text(labels.front),
                    icon: _swatch(_layers.front, scheme),
                    value: true,
                  ),
                ],
              ),
            ],
            const SizedBox(height: 12),
            Expanded(
              child: LayoutBuilder(
                builder: (context, constraints) => GridView.builder(
                  primary: false,
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: math.max(1, constraints.maxWidth ~/ 48),
                    mainAxisExtent: 48,
                  ),
                  itemCount: VenireExpressiveShapes.catalog.length,
                  itemBuilder: (context, index) {
                    final shape = VenireExpressiveShapes.catalog[index];
                    final selected = shape.kind == active;
                    return Center(
                      child: M3EIconButton(
                        key: ValueKey('layers/shape/${shape.token}'),
                        variant: M3EIconButtonVariant.standard,
                        tooltip: name(shape.kind),
                        isSelected: selected,
                        onPressed: () => _select(shape.kind),
                        icon: M3EShapeContainer(
                          kind: shape.kind,
                          width: 26,
                          height: 26,
                          color: selected
                              ? scheme.primary
                              : scheme.onSurfaceVariant,
                          child: selected
                              ? GlyphIcon(
                                  AppGlyphs.check,
                                  size: 16,
                                  color: scheme.onPrimary,
                                )
                              : const SizedBox.shrink(),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ],
        ),
      ),
      actionsPadding: const EdgeInsets.all(12),
      actions: [
        TextButton(
          key: const ValueKey('layers/reset'),
          onPressed: () => setState(() {
            _front = false;
            _layers = widget.entry.defaultLayers!;
          }),
          child: Text(labels.reset),
        ),
        TextButton(
          key: const ValueKey('layers/cancel'),
          onPressed: () => Navigator.of(context).pop(),
          child: Text(labels.cancel),
        ),
        FilledButton(
          key: const ValueKey('layers/done'),
          onPressed: () => Navigator.of(context).pop(_layers),
          child: Text(labels.done),
        ),
      ],
    );
  }

  Widget _swatch(M3EShapeKind shape, ColorScheme scheme) => M3EShapeContainer(
    kind: shape,
    width: 18,
    height: 18,
    color: scheme.onSecondaryContainer,
    child: const SizedBox.shrink(),
  );
}
