import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('VenireHoverRevealOverlay reveals floating header on top-zone hover', (
    tester,
  ) async {
    var pinned = true;
    var tappedChild = 0;

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.dark),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => SizedBox(
              width: 420,
              height: 600,
              child: VenireHoverRevealOverlay(
                triggerHeight: 88,
                overlay: VenireExpressiveFloatingHeader(
                  title: 'Details',
                  icon: Icons.article_rounded,
                  actions: [
                    ConnectedButtonItem(
                      key: const ValueKey('pin_btn'),
                      icon: Icon(
                        pinned
                            ? Icons.push_pin_rounded
                            : Icons.push_pin_outlined,
                      ),
                      label: Text(pinned ? 'Pinned' : 'Floating'),
                      selected: pinned,
                      onPressed: () => setState(() => pinned = !pinned),
                    ),
                  ],
                ),
                child: GestureDetector(
                  key: const ValueKey('content_canvas'),
                  behavior: HitTestBehavior.opaque,
                  onTap: () => tappedChild++,
                  child: const SizedBox.expand(),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    // At rest: overlay is transparent and taps pass through to the content.
    expect(
      tester.widget<AnimatedOpacity>(find.byType(AnimatedOpacity)).opacity,
      0.0,
    );
    await tester.tapAt(const Offset(210, 30));
    await tester.pump();
    expect(tappedChild, 1);

    // Hovering the top trigger band reveals the floating header.
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: const Offset(210, 300));
    addTearDown(mouse.removePointer);
    await tester.pumpAndSettle();
    expect(
      tester.widget<AnimatedOpacity>(find.byType(AnimatedOpacity)).opacity,
      0.0,
    );

    await mouse.moveTo(const Offset(210, 24));
    await tester.pumpAndSettle();
    expect(
      tester.widget<AnimatedOpacity>(find.byType(AnimatedOpacity)).opacity,
      1.0,
    );

    await tester.tap(find.byKey(const ValueKey('pin_btn')));
    await tester.pumpAndSettle();
    expect(pinned, isFalse);
  });

  testWidgets('VenireHoverBackPill invokes onTap when hovered', (tester) async {
    var backed = 0;

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.dark),
        home: Scaffold(
          body: SizedBox(
            width: 400,
            height: 400,
            child: VenireHoverRevealOverlay(
              alignment: Alignment.topLeft,
              overlay: VenireHoverBackPill(
                key: const ValueKey('back_pill'),
                label: 'Back',
                onTap: () => backed++,
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
      ),
    );

    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: const Offset(200, 200));
    addTearDown(mouse.removePointer);
    await tester.pumpAndSettle();

    expect(
      tester.widget<AnimatedOpacity>(find.byType(AnimatedOpacity)).opacity,
      1.0,
    );
    await tester.tap(find.byKey(const ValueKey('back_pill')));
    await tester.pumpAndSettle();
    expect(backed, 1);
  });
}
