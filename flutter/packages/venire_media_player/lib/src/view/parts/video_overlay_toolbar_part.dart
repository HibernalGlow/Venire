part of '../video_control_overlay.dart';

class _ToolbarItem {
  const _ToolbarItem({required this.child, this.textLabel});

  final Widget child;
  final String? textLabel;
}

class _AdaptiveVideoToolbar extends StatelessWidget {
  const _AdaptiveVideoToolbar({
    required this.transportItems,
    required this.clockItem,
    required this.settingItems,
    required this.moreItem,
    required this.clockText,
  });

  final List<_ToolbarItem> transportItems;
  final _ToolbarItem clockItem;
  final List<_ToolbarItem> settingItems;
  final _ToolbarItem moreItem;
  final String clockText;

  double _itemWidth(BuildContext context, _ToolbarItem item) {
    final label = item.textLabel;
    if (label == null) return 48;
    final painter = TextPainter(
      text: TextSpan(
        text: label,
        style: Theme.of(context).textTheme.labelLarge,
      ),
      textDirection: Directionality.of(context),
      textScaler: MediaQuery.textScalerOf(context),
    )..layout();
    final width = math.max(64.0, painter.width + 32);
    painter.dispose();
    return width;
  }

  Widget _group(BuildContext context, List<Widget> buttons) => M3ECard(
    variant: M3ECardVariant.filled,
    color: Theme.of(
      context,
    ).colorScheme.surfaceContainerHighest.withValues(alpha: 0.55),
    borderRadius: const BorderRadius.all(Radius.circular(28)),
    elevation: 0,
    padding: EdgeInsets.zero,
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        for (var index = 0; index < buttons.length; index++) ...<Widget>[
          if (index > 0) const SizedBox(width: 2),
          buttons[index],
        ],
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final transport = <Widget>[
        for (final item in transportItems) SizedBox(width: 48, child: item.child),
      ];
      const transportWidth = 148.0;
      final clockPainter = TextPainter(
        text: TextSpan(
          text: clockText,
          style: Theme.of(context).textTheme.labelLarge,
        ),
        textDirection: Directionality.of(context),
        textScaler: MediaQuery.textScalerOf(context),
      )..layout();
      final clockWidth = clockPainter.width + 16;
      clockPainter.dispose();

      final split = (settingItems.length / 2).ceil();
      final leftSettings = settingItems.take(split).toList();
      final rightSettings = <_ToolbarItem>[...settingItems.skip(split), moreItem];
      double groupWidth(List<_ToolbarItem> items) => items.fold<double>(
        0,
        (width, item) => width + _itemWidth(context, item) + 2,
      );
      final sideWidth = math.max(
        groupWidth(leftSettings),
        groupWidth(rightSettings) + clockWidth + 8,
      );
      Widget sizedGroup(List<_ToolbarItem> items) => _group(context, <Widget>[
        for (final item in items)
          SizedBox(width: _itemWidth(context, item), child: item.child),
      ]);
      if (constraints.maxWidth >= sideWidth * 2 + transportWidth + 16) {
        return Row(
          children: <Widget>[
            Expanded(
              child: Align(
                alignment: Alignment.centerLeft,
                child: sizedGroup(leftSettings),
              ),
            ),
            const SizedBox(width: 8),
            _group(context, transport),
            const SizedBox(width: 8),
            Expanded(
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: <Widget>[
                  sizedGroup(rightSettings),
                  const SizedBox(width: 8),
                  SizedBox(width: clockWidth, child: clockItem.child),
                ],
              ),
            ),
          ],
        );
      }

      final groups = <List<Widget>>[<Widget>[]];
      var usedWidth = 0.0;
      for (final setting in settingItems) {
        final width = math.min(
          constraints.maxWidth,
          _itemWidth(context, setting),
        );
        if (groups.last.isNotEmpty &&
            usedWidth + width + 2 > constraints.maxWidth) {
          groups.add(<Widget>[]);
          usedWidth = 0;
        }
        groups.last.add(SizedBox(width: width, child: setting.child));
        usedWidth += width + 2;
      }
      if (groups.length > 1 &&
          groups.last.length == 1 &&
          groups[groups.length - 2].length > 2) {
        groups.last.insert(0, groups[groups.length - 2].removeLast());
      }
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Row(
            children: <Widget>[
              Expanded(
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: moreItem.child,
                ),
              ),
              const SizedBox(width: 8),
              _group(context, transport),
              const SizedBox(width: 8),
              Expanded(
                child: Align(
                  alignment: Alignment.centerRight,
                  child: clockItem.child,
                ),
              ),
            ],
          ),
          for (final group in groups)
            if (group.isNotEmpty) ...<Widget>[
              const SizedBox(height: 6),
              Center(child: _group(context, group)),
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
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final style = Theme.of(context).textTheme.labelLarge?.copyWith(
        color: Theme.of(context).colorScheme.onSurfaceVariant,
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
      );
      final currentText = formatVideoTime(current);
      final durationText = formatVideoTime(duration);
      final fullText = '$currentText / $durationText';
      final painter = TextPainter(
        text: TextSpan(text: fullText, style: style),
        textDirection: Directionality.of(context),
        textScaler: MediaQuery.textScalerOf(context),
      )..layout();
      final stacked = painter.width > constraints.maxWidth;
      painter.dispose();
      return Semantics(
        readOnly: true,
        label: fullText,
        child: FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerRight,
          child: Text(
            stacked ? '$currentText\n/ $durationText' : fullText,
            key: const ValueKey('video-progress-time'),
            textAlign: TextAlign.right,
            style: style,
          ),
        ),
      );
    },
  );
}
