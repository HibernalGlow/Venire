import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/src/ptilo_action_controls.dart';
import 'package:module_ptilo/src/ptilo_feed_cards.dart';
import 'package:module_ptilo/src/ptilo_vector_icons.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:module_ptilo/i18n/strings.g.dart';

void main() {
  setUpAll(() => LocaleSettings.setLocale(AppLocale.zhCn));
  testWidgets('discover section header delegates tap to a standard tile', (
    tester,
  ) async {
    var calls = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PtiloDiscoverSectionCard(
            icon: Icons.insights,
            title: '热度标签',
            subtitle: '查看全部',
            onActionTap: () => calls++,
            child: const Text('标签卡片'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('标签卡片'));
    expect(calls, 0);
    await tester.tap(find.widgetWithText(ListTile, '热度标签'));
    expect(calls, 1);
  });

  testWidgets('discover library group preserves its controlled selection', (
    tester,
  ) async {
    var selected = 0;
    var changes = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Align(
            alignment: Alignment.topCenter,
            child: SizedBox(
              width: 320,
              child: StatefulBuilder(
                builder: (context, setState) => PtiloDiscoverSegments(
                  selectedIndex: selected,
                  onChanged: (value) => setState(() {
                    selected = value;
                    changes++;
                  }),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final group = find.byType(M3EButtonGroup);
    expect(tester.widget<M3EButtonGroup>(group).selectedIndex, 0);
    final tags = find.text('热门标签').hitTestable();
    expect(tags, findsOneWidget);
    await tester.tap(tags);
    await tester.pumpAndSettle();
    expect(tester.widget<M3EButtonGroup>(group).selectedIndex, 1);
    await tester.tap(tags);
    await tester.pumpAndSettle();
    expect(selected, 1);
    expect(changes, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'toolbar buttons preserve tap and long press as separate actions',
    (tester) async {
      var taps = 0;
      var longPresses = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Row(
              children: [
                PtiloStandaloneIconSquare(
                  vectorIcon: PtiloVectorIconData.search,
                  onTap: () => taps++,
                ),
                PtiloStandaloneIconSquare(
                  vectorIcon: PtiloVectorIconData.listView,
                  onTap: () => taps++,
                  onLongPress: () => longPresses++,
                ),
              ],
            ),
          ),
        ),
      );
      await tester.tap(find.byType(M3EIconButton));
      await tester.longPress(find.byType(M3EButton));
      await tester.pumpAndSettle();
      expect(taps, 1);
      expect(longPresses, 1);
    },
  );
}
