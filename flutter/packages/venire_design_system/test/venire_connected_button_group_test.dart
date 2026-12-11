import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _wrap(Widget child, {double width = 600}) {
  return MaterialApp(
    home: Scaffold(
      body: Center(
        child: SizedBox(width: width, child: child),
      ),
    ),
  );
}

void main() {
  group('ConnectedButtonGroup displayMode & auto-collapse', () {
    testWidgets('expanded mode shows all icons and labels', (tester) async {
      await tester.pumpWidget(
        _wrap(
          ConnectedButtonGroup.singleSelect<String>(
            displayMode: ConnectedButtonDisplayMode.expanded,
            selected: 'a',
            onChanged: (_) {},
            options: const [
              ConnectedButtonOption(
                value: 'a',
                icon: GlyphIcon(AppGlyphs.fire, size: 16),
                label: Text('热门'),
              ),
              ConnectedButtonOption(
                value: 'b',
                icon: GlyphIcon(AppGlyphs.clock, size: 16),
                label: Text('最新'),
              ),
              ConnectedButtonOption(
                value: 'c',
                icon: GlyphIcon(AppGlyphs.sortAlpha, size: 16),
                label: Text('名称'),
              ),
            ],
          ),
        ),
      );

      expect(find.text('热门'), findsOneWidget);
      expect(find.text('最新'), findsOneWidget);
      expect(find.text('名称'), findsOneWidget);
      expect(find.byType(GlyphIcon), findsNWidgets(3));
    });

    testWidgets('iconOnly mode hides labels and keeps icons with tooltips', (
      tester,
    ) async {
      await tester.pumpWidget(
        _wrap(
          ConnectedButtonGroup.singleSelect<String>(
            displayMode: ConnectedButtonDisplayMode.iconOnly,
            selected: 'a',
            onChanged: (_) {},
            options: const [
              ConnectedButtonOption(
                value: 'a',
                icon: GlyphIcon(AppGlyphs.fire, size: 16),
                label: Text('热门'),
              ),
              ConnectedButtonOption(
                value: 'b',
                icon: GlyphIcon(AppGlyphs.clock, size: 16),
                label: Text('最新'),
              ),
            ],
          ),
        ),
      );

      expect(find.text('热门'), findsNothing);
      expect(find.text('最新'), findsNothing);
      expect(find.byType(GlyphIcon), findsNWidgets(2));
      expect(
        find.byWidgetPredicate(
          (w) => w is Tooltip && w.message == '热门',
        ),
        findsOneWidget,
      );
      expect(
        find.byWidgetPredicate(
          (w) => w is Tooltip && w.message == '最新',
        ),
        findsOneWidget,
      );
    });

    testWidgets('selectedLabel mode shows label only for selected item', (
      tester,
    ) async {
      var selected = 'a';
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) {
            return _wrap(
              ConnectedButtonGroup.singleSelect<String>(
                displayMode: ConnectedButtonDisplayMode.selectedLabel,
                selected: selected,
                onChanged: (v) => setState(() => selected = v),
                options: const [
                  ConnectedButtonOption(
                    value: 'a',
                    icon: GlyphIcon(AppGlyphs.fire, size: 16),
                    label: Text('热门'),
                  ),
                  ConnectedButtonOption(
                    value: 'b',
                    icon: GlyphIcon(AppGlyphs.clock, size: 16),
                    label: Text('最新'),
                  ),
                ],
              ),
            );
          },
        ),
      );

      expect(find.text('热门'), findsOneWidget);
      expect(find.text('最新'), findsNothing);

      await tester.tap(find.byType(GlyphIcon).at(1));
      await tester.pumpAndSettle();

      expect(find.text('热门'), findsNothing);
      expect(find.text('最新'), findsOneWidget);
    });

    testWidgets('auto-collapses labels to iconOnly when width is insufficient', (
      tester,
    ) async {
      final group = ConnectedButtonGroup.singleSelect<String>(
        displayMode: ConnectedButtonDisplayMode.expanded,
        selected: 'a',
        onChanged: (_) {},
        options: const [
          ConnectedButtonOption(
            value: 'a',
            icon: GlyphIcon(AppGlyphs.fire, size: 16),
            label: Text('非常长的第一个标签名称'),
          ),
          ConnectedButtonOption(
            value: 'b',
            icon: GlyphIcon(AppGlyphs.clock, size: 16),
            label: Text('非常长的第二个标签名称'),
          ),
          ConnectedButtonOption(
            value: 'c',
            icon: GlyphIcon(AppGlyphs.sortAlpha, size: 16),
            label: Text('非常长的第三个标签名称'),
          ),
        ],
      );

      // Narrow width: should collapse labels and keep all icons
      await tester.pumpWidget(_wrap(group, width: 180));
      expect(find.text('非常长的第一个标签名称'), findsNothing);
      expect(find.text('非常长的第二个标签名称'), findsNothing);
      expect(find.text('非常长的第三个标签名称'), findsNothing);
      expect(find.byType(GlyphIcon), findsNWidgets(3));

      // Wide width: should show all labels
      await tester.pumpWidget(_wrap(group, width: 720));
      expect(find.text('非常长的第一个标签名称'), findsOneWidget);
      expect(find.text('非常长的第二个标签名称'), findsOneWidget);
      expect(find.text('非常长的第三个标签名称'), findsOneWidget);
    });
  });

  group('Customization config JSON serialization for display modes', () {
    test('VenireTopWorkspaceConfig round-trips actionDisplayMode', () {
      const config = VenireTopWorkspaceConfig(
        tabDisplayMode: VenireTopWorkspaceTabMode.selectedOnly,
        actionDisplayMode: ConnectedButtonDisplayMode.selectedLabel,
      );
      final json = config.toJson();
      final decoded = VenireTopWorkspaceConfig.fromJson(json);
      expect(decoded.tabDisplayMode, VenireTopWorkspaceTabMode.selectedOnly);
      expect(
        decoded.actionDisplayMode,
        ConnectedButtonDisplayMode.selectedLabel,
      );
    });

    test('VenireControlDialBindings round-trips barDisplayMode', () {
      final defaults = VenireControlDialBindings<String>(
        placement: VenireControlDialPlacement.auto,
        tapAction: 'tap',
        radialActions: const ['a', 'b'],
      );
      final bindings = defaults.copyWith(
        barDisplayMode: ConnectedButtonDisplayMode.iconOnly,
      );
      final json = bindings.toJson(encodeAction: (a) => a);
      final decoded = VenireControlDialBindings.fromJson<String>(
        json,
        defaults: defaults,
        decodeAction: (raw, fallback) => raw ?? fallback,
        noneAction: 'none',
      );
      expect(decoded.barDisplayMode, ConnectedButtonDisplayMode.iconOnly);
    });
  });
}
