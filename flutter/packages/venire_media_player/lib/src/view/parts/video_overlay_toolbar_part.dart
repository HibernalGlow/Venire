part of '../video_control_overlay.dart';

Widget _buildVideoFloatingIsland(
  BuildContext context, {
  required Widget child,
  EdgeInsetsGeometry padding = const EdgeInsets.all(4),
}) {
  final colors = Theme.of(context).colorScheme;
  return Material(
    color: colors.surfaceContainerLow,
    surfaceTintColor: Colors.transparent,
    elevation: 3,
    borderRadius: BorderRadius.circular(28),
    clipBehavior: Clip.antiAlias,
    child: Padding(padding: padding, child: child),
  );
}

class _ToolbarItem {
  const _ToolbarItem({
    this.child,
    this.connectedBuilder,
    this.connectedItem,
    this.textLabel,
    this.extraWidth = 24.0,
  }) : assert(
         child != null || connectedBuilder != null || connectedItem != null,
       );

  final Widget? child;
  final Widget Function(ConnectedButtonPosition position)? connectedBuilder;
  final ConnectedButtonItem? connectedItem;
  final String? textLabel;
  final double extraWidth;

  Widget buildStandalone() {
    if (child != null) return child!;
    if (connectedBuilder != null) {
      return connectedBuilder!(ConnectedButtonPosition.single);
    }
    return ConnectedButtonGroup(
      height: 36,
      size: ConnectedButtonSize.s,
      style: ConnectedButtonStyle.tonal,
      spacing: 2,
      items: <ConnectedButtonItem>[connectedItem!],
    );
  }
}

class _AdaptiveVideoToolbar extends StatelessWidget {
  const _AdaptiveVideoToolbar({
    required this.transportGroup,
    required this.clockWidget,
    required this.backendItems,
    required this.tuningItems,
    required this.windowItems,
    required this.moreButton,
    required this.clockText,
  });

  final Widget transportGroup;
  final Widget clockWidget;
  final List<_ToolbarItem> backendItems;
  final List<_ToolbarItem> tuningItems;
  final List<_ToolbarItem> windowItems;
  final Widget moreButton;
  final String clockText;

  static const double _islandGap = 8.0;
  static const double _islandPad = 8.0;

  double _itemWidth(BuildContext context, _ToolbarItem item) {
    final label = item.textLabel;
    if (label == null) return 44.0;
    final painter = TextPainter(
      text: TextSpan(
        text: label,
        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
      ),
      textDirection: Directionality.of(context),
      textScaler: MediaQuery.textScalerOf(context),
    )..layout();
    final width = painter.width + item.extraWidth + 6.0;
    painter.dispose();
    return width;
  }

  double _groupIslandWidth(BuildContext context, List<_ToolbarItem> items) {
    if (items.isEmpty) return 0;
    var total = _islandPad;
    for (var i = 0; i < items.length; i++) {
      if (i > 0) total += 4.0;
      total += _itemWidth(context, items[i]);
    }
    return total;
  }

  Widget _buildConnectedRow(List<_ToolbarItem> items) {
    final allConnectedItems = items.every((e) => e.connectedItem != null);
    if (allConnectedItems) {
      return ConnectedButtonGroup(
        height: 36,
        size: ConnectedButtonSize.s,
        style: ConnectedButtonStyle.tonal,
        spacing: 2,
        items: <ConnectedButtonItem>[
          for (final item in items) item.connectedItem!,
        ],
      );
    }
    final count = items.length;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        for (var i = 0; i < count; i++) ...<Widget>[
          if (i > 0) const SizedBox(width: 2),
          if (items[i].connectedBuilder != null)
            items[i].connectedBuilder!(ConnectedButtonGroup.positionFor(i, count))
          else
            items[i].buildStandalone(),
        ],
      ],
    );
  }

  Widget _buildMixedRowIsland(BuildContext context, List<_ToolbarItem> row) {
    final children = <Widget>[];
    var i = 0;
    while (i < row.length) {
      if (row[i].connectedItem != null) {
        final batch = <ConnectedButtonItem>[];
        while (i < row.length && row[i].connectedItem != null) {
          batch.add(row[i].connectedItem!);
          i++;
        }
        if (children.isNotEmpty) children.add(const SizedBox(width: 4));
        children.add(
          ConnectedButtonGroup(
            height: 36,
            size: ConnectedButtonSize.s,
            style: ConnectedButtonStyle.tonal,
            spacing: 2,
            items: batch,
          ),
        );
      } else if (row[i].connectedBuilder != null) {
        final batch = <_ToolbarItem>[];
        while (i < row.length && row[i].connectedBuilder != null) {
          batch.add(row[i]);
          i++;
        }
        if (children.isNotEmpty) children.add(const SizedBox(width: 4));
        children.add(_buildConnectedRow(batch));
      } else {
        if (children.isNotEmpty) children.add(const SizedBox(width: 4));
        children.add(row[i].buildStandalone());
        i++;
      }
    }
    return _buildVideoFloatingIsland(
      context,
      child: Row(mainAxisSize: MainAxisSize.min, children: children),
    );
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final maxWidth = constraints.maxWidth;
      final clockPainter = TextPainter(
        text: TextSpan(
          text: clockText,
          style: Theme.of(context).textTheme.labelMedium?.copyWith(
            fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
          ),
        ),
        textDirection: Directionality.of(context),
        textScaler: MediaQuery.textScalerOf(context),
      )..layout();
      final clockIslandWidth = clockPainter.width + 26.0;
      clockPainter.dispose();

      const transportIslandWidth = 136.0;
      const moreIslandWidth = 48.0;

      final backendIsland = backendItems.isEmpty
          ? null
          : _buildMixedRowIsland(context, backendItems);
      final tuningIsland = tuningItems.isEmpty
          ? null
          : _buildVideoFloatingIsland(
              context,
              child: _buildConnectedRow(tuningItems),
            );
      final windowIsland = windowItems.isEmpty
          ? null
          : _buildVideoFloatingIsland(
              context,
              child: _buildConnectedRow(windowItems),
            );

      final transportIsland = _buildVideoFloatingIsland(
        context,
        child: transportGroup,
      );
      final moreIsland = _buildVideoFloatingIsland(
        context,
        child: moreButton,
      );
      final clockIsland = _buildVideoFloatingIsland(
        context,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        child: SizedBox(
          height: 36,
          child: Center(widthFactor: 1.0, child: clockWidget),
        ),
      );

      final backendWidth = _groupIslandWidth(context, backendItems);
      final tuningWidth = _groupIslandWidth(context, tuningItems);
      final windowWidth = _groupIslandWidth(context, windowItems);

      final wideIslands = <Widget>[
        ?backendIsland,
        transportIsland,
        ?tuningIsland,
        ?windowIsland,
        moreIsland,
        clockIsland,
      ];
      final wideTotalWidth =
          backendWidth +
          transportIslandWidth +
          tuningWidth +
          windowWidth +
          moreIslandWidth +
          clockIslandWidth +
          (wideIslands.length - 1) * _islandGap;

      if (maxWidth >= wideTotalWidth) {
        return Center(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              for (var i = 0; i < wideIslands.length; i++) ...<Widget>[
                if (i > 0) const SizedBox(width: _islandGap),
                wideIslands[i],
              ],
            ],
          ),
        );
      }

      final primaryRow = Center(
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            moreIsland,
            const SizedBox(width: _islandGap),
            transportIsland,
            const SizedBox(width: _islandGap),
            Flexible(child: clockIsland),
          ],
        ),
      );

      final secondaryIslands = <Widget>[
        ?backendIsland,
        ?tuningIsland,
        ?windowIsland,
      ];
      final secondaryTotalWidth =
          backendWidth +
          tuningWidth +
          windowWidth +
          (secondaryIslands.length > 1
              ? (secondaryIslands.length - 1) * _islandGap
              : 0.0);

      if (secondaryIslands.isNotEmpty && maxWidth >= secondaryTotalWidth) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            primaryRow,
            const SizedBox(height: 6),
            Center(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  for (var i = 0; i < secondaryIslands.length; i++) ...<Widget>[
                    if (i > 0) const SizedBox(width: _islandGap),
                    secondaryIslands[i],
                  ],
                ],
              ),
            ),
          ],
        );
      }

      // 窄屏或大字号折行：按内容紧凑分组并保持每行至少 2 颗（防孤儿项）。
      final allSettings = <_ToolbarItem>[
        ...backendItems,
        ...tuningItems,
        ...windowItems,
      ];
      final rows = <List<_ToolbarItem>>[<_ToolbarItem>[]];
      var usedWidth = _islandPad;
      for (final item in allSettings) {
        final w = math.min(maxWidth - _islandPad, _itemWidth(context, item));
        final add = rows.last.isEmpty ? w : w + 4.0;
        if (rows.last.isNotEmpty && usedWidth + add > maxWidth) {
          rows.add(<_ToolbarItem>[]);
          usedWidth = _islandPad;
        }
        rows.last.add(item);
        usedWidth += add;
      }
      if (rows.length > 1 &&
          rows.last.length == 1 &&
          rows[rows.length - 2].length > 2) {
        rows.last.insert(0, rows[rows.length - 2].removeLast());
      }

      return Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          primaryRow,
          for (final row in rows)
            if (row.isNotEmpty) ...<Widget>[
              const SizedBox(height: 6),
              Center(child: _buildMixedRowIsland(context, row)),
            ],
        ],
      );
    },
  );
}

class _VideoClock extends StatelessWidget {
  const _VideoClock({required this.current, required this.duration});

  final Duration current;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme.labelMedium?.copyWith(
      color: Theme.of(context).colorScheme.onSurfaceVariant,
      fontWeight: FontWeight.w600,
      fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
    );
    final currentText = formatVideoTime(current);
    final durationText = formatVideoTime(duration);
    final fullText = '$currentText / $durationText';
    return Semantics(
      readOnly: true,
      label: fullText,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.center,
        child: Text(
          fullText,
          key: const ValueKey('video-progress-time'),
          maxLines: 1,
          softWrap: false,
          style: style,
        ),
      ),
    );
  }
}
