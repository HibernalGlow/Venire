import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

void main() {
  testWidgets('finishing edit discards only the unfinished drag or resize', (
    tester,
  ) async {
    final firstTitle = GlobalKey();
    final secondTitle = GlobalKey();
    final editing = ValueNotifier(true);
    addTearDown(editing.dispose);
    var reorderCommits = 0;
    var resizeCommits = 0;
    const first = ValueKey('first');
    const second = ValueKey('second');
    final children = [
      for (final (key, titleKey) in [
        (first, firstTitle),
        (second, secondTitle),
      ])
        GridItem(
          key: key,
          crossAxisCellCount: 2,
          mainAxisCellCount: 1,
          child: Builder(
            builder: (context) {
              final scope = CardLayoutScope.maybeOf(context)!;
              return Stack(
                children: [
                  scope.wrapHeader(
                    Text(key.value, key: titleKey),
                    dragLabel: key.value,
                  ),
                  if (scope.resizeHandle case final handle?)
                    Positioned(right: 0, bottom: 0, child: handle),
                ],
              );
            },
          ),
        ),
    ];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ValueListenableBuilder(
            valueListenable: editing,
            builder: (context, isEditing, _) => SuperGrid(
              editing: isEditing,
              onChanged: (_) => reorderCommits++,
              onResizeCard: (_, _, _) => resizeCommits++,
              children: children,
            ),
          ),
        ),
      ),
    );

    final grid = tester.state<SuperGridState>(find.byType(SuperGrid));
    List<Key?> order() => grid.items.map((item) => item.key).toList();
    final title = find.byKey(firstTitle);
    final drag = await tester.startGesture(tester.getCenter(title));
    await tester.pump(const Duration(milliseconds: 120));
    await drag.moveTo(tester.getCenter(find.byKey(secondTitle)));
    await tester.pump(const Duration(milliseconds: 150));
    expect(tester.takeException(), isNull);
    expect(title, findsOneWidget);
    expect(order(), [second, first]);
    expect(reorderCommits, 0);

    editing.value = false;
    await tester.pumpAndSettle();
    expect(order(), [first, second]);
    // This release belongs to the previous editing session.
    editing.value = true;
    await tester.pumpAndSettle();
    await drag.up();
    await tester.pumpAndSettle();
    expect(order(), [first, second]);
    expect(reorderCommits, 0);

    final resize = await tester.startGesture(
      tester.getCenter(find.byType(CardResizeHandle).first),
    );
    await resize.moveBy(const Offset(8, 112));
    await tester.pump();
    expect(
      find.byKey(const ValueKey("super_grid_resize_badge_[<'first'>]")),
      findsOneWidget,
    );
    editing.value = false;
    await tester.pumpAndSettle();
    await resize.up();
    await tester.pumpAndSettle();
    expect(resizeCommits, 0);
    expect(find.byType(CardResizeHandle), findsNothing);
    expect(tester.takeException(), isNull);
  });

  for (final style in [
    WidgetSurfaceStyle.transparent,
    WidgetSurfaceStyle.expressiveShape,
  ]) {
    testWidgets('ambient card keeps its $style body mounted across Done', (
      tester,
    ) async {
      final bodyKey = GlobalKey();
      final focusNode = FocusNode();
      addTearDown(focusNode.dispose);
      var taps = 0;
      Future<void> pumpCard({required bool editing}) async {
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: SizedBox(
                width: 320,
                height: 200,
                child: VenireWidgetCardShell(
                  icon: Icons.dashboard,
                  title: 'Card layout controls',
                  accentRole: WidgetAccentRole.primary,
                  chromeMode: WidgetChromeMode.ambient,
                  surfaceStyle: style,
                  isEditing: editing,
                  onInspect: () {},
                  child: Center(
                    child: TextButton(
                      key: bodyKey,
                      focusNode: focusNode,
                      onPressed: () => taps++,
                      child: const Text('Live card button'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
      }

      bool hasSemantics(String label) => tester.semantics
          .simulatedAccessibilityTraversal()
          .any((node) => node.label.contains(label));
      final body = find.byKey(bodyKey);
      await pumpCard(editing: false);
      final element = tester.element(body);
      expect(hasSemantics('Live card button'), isTrue);
      await pumpCard(editing: true);
      expect(tester.element(body), same(element));
      expect(hasSemantics('Live card button'), isFalse);
      expect(hasSemantics('Card layout controls'), isTrue);
      expect(focusNode.canRequestFocus, isFalse);
      await pumpCard(editing: false);
      expect(tester.element(body), same(element));
      expect(hasSemantics('Live card button'), isTrue);
      expect(focusNode.canRequestFocus, isTrue);
      await tester.tap(body);
      expect(taps, 1);
      expect(tester.takeException(), isNull);
    });
  }
}
