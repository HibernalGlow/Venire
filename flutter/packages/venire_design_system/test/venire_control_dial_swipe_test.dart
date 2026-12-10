import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pie_menu/pie_menu.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _dial = ValueKey('swipe-test-dial');

void main() {
  Future<void> mount(
    WidgetTester tester,
    List<String> actions, {
    required bool right,
    String? disabled,
  }) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PieCanvas(
            child: VenireControlDial<String>(
              dialKey: _dial,
              isPhone: true,
              bindings: VenireControlDialBindings(
                placement: right
                    ? VenireControlDialPlacement.dialBottomRight
                    : VenireControlDialPlacement.dialBottomLeft,
                tapAction: 'tap',
                horizontalAction: 'horizontal',
                diagonalAction: 'diagonal',
                upAction: 'up',
                extraAction: 'extra',
                longPressDelayMs: 200,
                hapticsEnabled: false,
              ),
              actionSpecBuilder: (action) => VenireControlDialActionSpec(
                value: action,
                label: action,
                icon: Icons.circle_outlined,
                enabled: action != disabled,
              ),
              onDispatchAction: actions.add,
              bottomBarBuilder: (_, {required compactCorner}) =>
                  const SizedBox(),
            ),
          ),
        ),
      ),
    );
  }

  for (final right in [false, true]) {
    testWidgets('swipe without holding selects the bound slot (right=$right)', (
      tester,
    ) async {
      final actions = <String>[];
      await mount(tester, actions, right: right);
      final sign = right ? -1.0 : 1.0;
      for (final (offset, action) in [
        (Offset(sign * 90, 0), 'horizontal'),
        (Offset(sign * 64, -64), 'diagonal'),
        (const Offset(0, -90), 'up'),
      ]) {
        final drag = await tester.startGesture(
          tester.getCenter(find.byKey(_dial)),
        );
        await drag.moveBy(offset * 0.7);
        await tester.pump(const Duration(milliseconds: 30));
        expect(actions, isNot(contains(action)));
        expect(find.byKey(_dial).hitTestable(), findsNothing);
        expect(find.byIcon(Icons.circle_outlined), findsAtLeastNWidgets(4));
        await drag.moveBy(offset * 0.3);
        await drag.up();
        await tester.pumpAndSettle();
        expect(actions.last, action);
      }
      expect(actions, ['horizontal', 'diagonal', 'up']);
    });
  }

  testWidgets(
    'fast flick, cancelled and outward swipes, disabled slot, tap and hold',
    (tester) async {
      final actions = <String>[];
      await mount(tester, actions, right: false, disabled: 'diagonal');
      final dial = find.byKey(_dial);
      final center = tester.getCenter(dial);
      final fast = await tester.startGesture(center);
      await fast.moveBy(const Offset(70, 0));
      await fast.up();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pumpAndSettle();
      expect(actions, ['horizontal']);
      expect(dial.hitTestable(), findsOneWidget);

      final cancelled = await tester.startGesture(center);
      await cancelled.moveBy(const Offset(0, -70));
      await tester.pump(const Duration(milliseconds: 30));
      await cancelled.cancel();
      await tester.pumpAndSettle();
      await tester.dragFrom(center, const Offset(-55, 0));
      await tester.pumpAndSettle();
      await tester.dragFrom(center, const Offset(70, -70));
      await tester.pumpAndSettle();
      expect(actions, ['horizontal']);

      await tester.tap(dial);
      await tester.pumpAndSettle();
      expect(actions, ['horizontal', 'tap']);
      final press = await tester.startGesture(center);
      await tester.pump(const Duration(milliseconds: 220));
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.circle_outlined), findsAtLeastNWidgets(4));
      await press.up();
      await tester.pumpAndSettle();
      expect(actions, ['horizontal', 'tap']);
    },
  );

  testWidgets('supports expanding beyond 4 radial slots (6-slot swipe)', (
    tester,
  ) async {
    final actions = <String>[];
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VenireControlDialCanvas(
            child: VenireControlDial<String>(
              dialKey: _dial,
              isPhone: true,
              bindings: VenireControlDialBindings(
                placement: VenireControlDialPlacement.dialBottomLeft,
                tapAction: 'tap',
                radialActions: const [
                  'slot_0',
                  'slot_1',
                  'slot_2',
                  'slot_3',
                  'slot_4',
                  'slot_5',
                ],
                longPressDelayMs: 200,
                hapticsEnabled: false,
              ),
              actionSpecBuilder: (action) => VenireControlDialActionSpec(
                value: action,
                label: action,
                icon: Icons.circle_outlined,
              ),
              onDispatchAction: actions.add,
              bottomBarBuilder: (_, {required compactCorner}) =>
                  const SizedBox(),
            ),
          ),
        ),
      ),
    );

    final center = tester.getCenter(find.byKey(_dial));
    for (final (offset, expected) in const [
      (Offset(85, 14), 'slot_0'),
      (Offset(0, -85), 'slot_4'),
      (Offset(-42, -74), 'slot_5'),
    ]) {
      final drag = await tester.startGesture(center);
      await drag.moveBy(offset);
      await drag.up();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      await tester.pumpAndSettle();
      expect(actions.last, expected);
    }
    expect(actions, ['slot_0', 'slot_4', 'slot_5']);
  });
}
