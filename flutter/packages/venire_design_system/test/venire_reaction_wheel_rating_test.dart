// VenireTheme and its hosts still use Flutter SDK ThemeData.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test('computeVenireReactionWheelLayout mirrors rating bar to left near right edge', () {
    const viewport = Size(420, 800);
    final leftLayout = computeVenireReactionWheelLayout(
      anchorCenter: const Offset(40, 400),
      viewportSize: viewport,
      innerCount: 6,
      innerRadius: 78,
      outerRadius: 132,
      slotSize: 44,
      hasRatingBar: true,
    );
    expect(leftLayout.ratingOnLeft, isFalse);
    expect(leftLayout.ratingBarRect, isNotNull);
    expect(leftLayout.ratingBarRect!.right, lessThanOrEqualTo(viewport.width));

    final rightLayout = computeVenireReactionWheelLayout(
      anchorCenter: const Offset(390, 400),
      viewportSize: viewport,
      innerCount: 6,
      innerRadius: 78,
      outerRadius: 132,
      slotSize: 44,
      hasRatingBar: true,
    );
    expect(rightLayout.ratingOnLeft, isTrue);
    expect(rightLayout.ratingBarRect!.left, greaterThanOrEqualTo(0));
    expect(
      rightLayout.ratingClearRect!.bottom,
      lessThanOrEqualTo(viewport.height),
    );
  });

  testWidgets(
    'wheel side rating dock supports sticky continuous rating without closing',
    (tester) async {
      double? rating = 5.0;
      final toggled = <String>[];

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.dark),
          home: Scaffold(
            body: Center(
              child: StatefulBuilder(
                builder: (context, setState) => VenireReactionWheelTrigger(
                  innerItems: const [
                    VenireReactionSlotItem(
                      id: 'heart',
                      glyph: '❤️',
                      label: 'Like',
                    ),
                    VenireReactionSlotItem(
                      id: 'fire',
                      glyph: '🔥',
                      label: 'Fire',
                    ),
                    VenireReactionSlotItem(
                      id: 'style',
                      glyph: '🎨',
                      label: 'Style',
                    ),
                    VenireReactionSlotItem(
                      id: 'comp',
                      glyph: '✨',
                      label: 'Comp',
                    ),
                  ],
                  ratingSpec: VenireReactionWheelRatingSpec(
                    initialRating: rating,
                    onCommitRating: (v) => setState(() => rating = v),
                    onClearRating: () => setState(() => rating = null),
                  ),
                  onToggleSlot: toggled.add,
                  child: const SizedBox(
                    key: ValueKey('anchor'),
                    width: 48,
                    height: 48,
                    child: Icon(Icons.favorite_border),
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.byKey(const ValueKey('anchor')));
      await tester.pumpAndSettle();

      final bar = find.byKey(const ValueKey('venire_vertical_rating_bar'));
      expect(bar, findsOneWidget);
      final rect = tester.getRect(bar);
      await tester.tapAt(Offset(rect.center.dx, rect.top + rect.height * 0.2));
      await tester.pumpAndSettle();
      expect(rating, 8.0);
      // Wheel remains open in sticky mode.
      expect(bar, findsOneWidget);
    },
  );

  testWidgets(
    'wheel hold-drag commits score directly and clears via Cookie9 slot',
    (tester) async {
      double? rating = 7.0;
      var cleared = 0;
      final controller = VenireReactionWheelController();
      addTearDown(controller.dispose);

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.dark),
          home: Scaffold(
            body: Center(
              child: VenireReactionWheelTrigger(
                controller: controller,
                config: const VenireReactionWheelConfig(longPressDelayMs: 120),
                innerItems: const [
                  VenireReactionSlotItem(
                    id: 'heart',
                    glyph: '❤️',
                    label: 'Like',
                  ),
                  VenireReactionSlotItem(
                    id: 'fire',
                    glyph: '🔥',
                    label: 'Fire',
                  ),
                  VenireReactionSlotItem(
                    id: 'style',
                    glyph: '🎨',
                    label: 'Style',
                  ),
                  VenireReactionSlotItem(id: 'comp', glyph: '✨', label: 'Comp'),
                ],
                ratingSpec: VenireReactionWheelRatingSpec(
                  initialRating: rating,
                  onCommitRating: (v) => rating = v,
                  onClearRating: () {
                    cleared++;
                    rating = null;
                  },
                ),
                onToggleSlot: (_) {},
                child: const SizedBox(
                  key: ValueKey('hold_anchor'),
                  width: 48,
                  height: 48,
                  child: Icon(Icons.favorite_border),
                ),
              ),
            ),
          ),
        ),
      );

      final anchorCenter = tester.getCenter(
        find.byKey(const ValueKey('hold_anchor')),
      );
      final g1 = await tester.startGesture(anchorCenter);
      await tester.pump(const Duration(milliseconds: 220));
      await tester.pumpAndSettle();
      final barRect = tester.getRect(
        find.byKey(const ValueKey('venire_vertical_rating_bar')),
      );
      await g1.moveTo(
        Offset(barRect.center.dx, barRect.top + barRect.height * 0.1),
      );
      await tester.pump();
      await g1.up();
      await tester.pumpAndSettle();
      expect(rating, 9.0);
      expect(controller.isOpen, isFalse);

      final g2 = await tester.startGesture(anchorCenter);
      await tester.pump(const Duration(milliseconds: 220));
      await tester.pumpAndSettle();
      final clearRect = tester.getRect(
        find.byKey(const ValueKey('venire_rating_clear_badge')),
      );
      await g2.moveTo(clearRect.center);
      await tester.pump();
      await g2.up();
      await tester.pumpAndSettle();
      expect(cleared, 1);
      expect(rating, isNull);
      expect(controller.isOpen, isFalse);
    },
  );
}
