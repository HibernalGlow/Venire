import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('grouped settings have joined corners and morph on touch', (
    tester,
  ) async {
    const group = ValueKey('settings group');
    final changes = <(int, bool)>[];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => VenireSettingsToggleList(
              key: group,
              toggles: List.generate(
                3,
                (i) => VenireSettingToggle(
                  title: 'Setting $i',
                  value: i == 1 && changes.length.isOdd,
                  onChanged: i == 2
                      ? null
                      : (value) => setState(() => changes.add((i, value))),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final cards = find.descendant(
      of: find.byKey(group),
      matching: find.byType(M3ECard),
    );
    BorderRadius radiusAt(int index) {
      final surface = find.descendant(
        of: cards.at(index),
        matching: find.byWidgetPredicate(
          (w) =>
              w is DecoratedBox &&
              w.decoration is BoxDecoration &&
              (w.decoration as BoxDecoration).boxShadow != null,
        ),
      );
      final box = tester.widget<DecoratedBox>(surface.first);
      return (box.decoration as BoxDecoration).borderRadius!.resolve(
        TextDirection.ltr,
      );
    }

    void expectRadiusClose(BorderRadius actual, BorderRadius expected) {
      expect(actual.topLeft.x, closeTo(expected.topLeft.x, 0.05));
      expect(actual.topRight.x, closeTo(expected.topRight.x, 0.05));
      expect(actual.bottomLeft.x, closeTo(expected.bottomLeft.x, 0.05));
      expect(actual.bottomRight.x, closeTo(expected.bottomRight.x, 0.05));
    }

    final first = radiusAt(0);
    final middle = radiusAt(1);
    final last = radiusAt(2);
    expect(first.topLeft.x, greaterThan(first.bottomLeft.x));
    expect(last.bottomLeft.x, greaterThan(last.topLeft.x));
    expect(middle.topLeft, middle.bottomLeft);

    final press = await tester.startGesture(
      tester.getCenter(find.text('Setting 1')),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(radiusAt(1).topLeft.x, greaterThan(middle.topLeft.x));
    expect(radiusAt(0).bottomLeft.x, greaterThan(first.bottomLeft.x));
    expect(radiusAt(0).bottomRight.x, greaterThan(first.bottomRight.x));
    expect(radiusAt(0).topLeft, first.topLeft);
    expect(radiusAt(2).topLeft.x, greaterThan(last.topLeft.x));
    expect(radiusAt(2).topRight.x, greaterThan(last.topRight.x));
    expect(radiusAt(2).bottomLeft, last.bottomLeft);
    expect(changes, isEmpty);
    await press.up();
    await tester.pumpAndSettle();
    expectRadiusClose(radiusAt(0), first);
    expectRadiusClose(radiusAt(1), middle);
    expectRadiusClose(radiusAt(2), last);
    expect(changes, [(1, true)]);

    await tester.tap(find.byType(VenireSwitch).at(1));
    await tester.pumpAndSettle();
    final disabledPress = await tester.startGesture(
      tester.getCenter(find.text('Setting 2')),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expectRadiusClose(radiusAt(2), last);
    expectRadiusClose(radiusAt(1), middle);
    await disabledPress.up();
    await tester.pumpAndSettle();
    expect(changes, [(1, true), (1, false)]);

    await tester.drag(find.byType(VenireSwitch).at(1), const Offset(38, 0));
    await tester.pumpAndSettle();
    expect(changes, [(1, true), (1, false), (1, true)]);

    final topPress = await tester.startGesture(
      tester.getCenter(find.text('Setting 0')),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(radiusAt(1).topLeft.x, greaterThan(middle.topLeft.x));
    expectRadiusClose(radiusAt(1), BorderRadius.only(
      topLeft: radiusAt(1).topLeft,
      topRight: radiusAt(1).topRight,
      bottomLeft: middle.bottomLeft,
      bottomRight: middle.bottomRight,
    ));
    expectRadiusClose(radiusAt(2), last);
    await topPress.up();
    await tester.pumpAndSettle();
    expectRadiusClose(radiusAt(0), first);
    expectRadiusClose(radiusAt(1), middle);
    expect(changes, [(1, true), (1, false), (1, true), (0, true)]);
  });
}
