import 'dart:ui' show PointerDeviceKind;

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _trigger = ValueKey('wheel_mouse_trigger');
const _more = ValueKey('venire_reaction_wheel_more_btn');
const _heart = ValueKey('venire_reaction_slot_0_heart');
const _color = ValueKey('venire_reaction_slot_1_color');

List<VenireReactionSlotItem> _items(List<String> ids) => [
  for (final id in ids) VenireReactionSlotItem(id: id, glyph: '⭐', label: id),
];

Widget _app(List<String> actions, {bool show = true}) {
  const config = VenireReactionWheelConfig(secondRingEnabled: true);
  return MaterialApp(
    theme: const ExpressiveThemePack().buildTheme(brightness: Brightness.light),
    home: Scaffold(
      body: Center(
        child: show
            ? VenireReactionWheelTrigger(
                innerItems: _items(config.innerSlotIds),
                outerItems: _items(config.outerSlotIds),
                config: config,
                onToggleSlot: actions.add,
                onOpenMore: () => actions.add('more'),
                child: const Icon(Icons.add, key: _trigger, size: 44),
              )
            : null,
      ),
    ),
  );
}

void main() {
  testWidgets(
    'mouse holds, crosses rings, releases, and reopens for multi-select',
    (tester) async {
      final actions = <String>[];
      await tester.pumpWidget(_app(actions));
      final center = tester.getCenter(find.byKey(_trigger));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: center);
      addTearDown(mouse.removePointer);
      for (var i = 0; i < 3; i++) {
        await mouse.moveTo(center);
        await mouse.down(center);
        await tester.pump(const Duration(milliseconds: 180));
        await tester.pumpAndSettle();
        for (final key in [_heart, _color, _heart]) {
          await mouse.moveTo(tester.getCenter(find.byKey(key)));
          await tester.pump(const Duration(milliseconds: 600));
          await tester.pumpAndSettle();
        }
        await mouse.up();
        await tester.pumpAndSettle();
        expect(find.byKey(_more), findsNothing);

        for (final key in [_trigger, _heart, _color, _more]) {
          final point = tester.getCenter(find.byKey(key));
          await mouse.moveTo(point);
          await tester.pump(const Duration(milliseconds: 600));
          await tester.pumpAndSettle();
          await mouse.down(point);
          await mouse.up();
          await tester.pumpAndSettle();
        }
        expect(actions, ['heart', 'heart', 'color', 'more']);
        actions.clear();
      }
    },
  );

  testWidgets(
    'unmounting the trigger with a visible tooltip removes the wheel',
    (tester) async {
      final actions = <String>[];
      await tester.pumpWidget(_app(actions));
      await tester.tap(find.byKey(_trigger));
      await tester.pumpAndSettle();
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(find.byKey(_heart)));
      addTearDown(mouse.removePointer);
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(find.text('heart', findRichText: true), findsNWidgets(2));
      await tester.pumpWidget(_app(actions, show: false));
      await mouse.moveTo(Offset.zero);
      await tester.pumpAndSettle();
      expect(find.byKey(_more), findsNothing);
      expect(find.text('heart', findRichText: true), findsNothing);
      expect(actions, isEmpty);
    },
  );
}
