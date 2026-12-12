import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('computeVenireMagneticWave', () {
    test('returns identity outside influence radius or at center', () {
      final far = computeVenireMagneticWave(
        itemCenter: const Offset(500, 0),
        focalCenter: Offset.zero,
        influenceRadius: 380,
      );
      expect(far.displacement, Offset.zero);
      expect(far.scale, 1.0);
      expect(far.intensity, 0.0);

      final same = computeVenireMagneticWave(
        itemCenter: const Offset(100, 100),
        focalCenter: const Offset(100, 100),
      );
      expect(same.displacement, Offset.zero);
      expect(same.scale, 1.0);
    });

    test('pushes opposite neighbors radially outward symmetrically', () {
      final right = computeVenireMagneticWave(
        itemCenter: const Offset(220, 100),
        focalCenter: const Offset(100, 100),
        influenceRadius: 380,
        maxRepulsion: 16,
      );
      final left = computeVenireMagneticWave(
        itemCenter: const Offset(-20, 100),
        focalCenter: const Offset(100, 100),
        influenceRadius: 380,
        maxRepulsion: 16,
      );

      expect(right.displacement.dx, greaterThan(0));
      expect(right.displacement.dy, closeTo(0, 1e-6));
      expect(left.displacement.dx, closeTo(-right.displacement.dx, 1e-6));
      expect(right.tiltY, closeTo(-left.tiltY, 1e-6));
      expect(right.intensity, greaterThan(0));
    });
  });

  group('computeVenireLensPlacement', () {
    test('clamps edge cards inside viewport margins', () {
      final topLeft = computeVenireLensPlacement(
        originRect: const Rect.fromLTWH(4, 4, 180, 220),
        viewportSize: const Size(1280, 800),
      );
      expect(topLeft.left, greaterThanOrEqualTo(16));
      expect(topLeft.top, greaterThanOrEqualTo(16));
      expect(topLeft.width, greaterThan(180));

      final bottomRight = computeVenireLensPlacement(
        originRect: const Rect.fromLTWH(1090, 560, 180, 220),
        viewportSize: const Size(1280, 800),
      );
      expect(bottomRight.left + bottomRight.width, lessThanOrEqualTo(1280 - 16));
      expect(bottomRight.top, lessThan(560));
    });
  });

  group('VenireMagneticLensScope widget behavior', () {
    Widget buildGrid({required bool enabled}) {
      return MaterialApp(
        home: Scaffold(
          body: VenireMagneticLensScope(
            enabled: enabled,
            child: Center(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 180,
                    height: 220,
                    child: VenireMagneticLensItem(
                      itemKey: 'card_a',
                      lensBuilder: (context, width) => Container(
                        key: const ValueKey('lens_card_a'),
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Text('Expanded Card A'),
                            TextButton(
                              onPressed: () =>
                                  VenireMagneticLensScope.dismiss(context),
                              child: const Text('Dismiss A'),
                            ),
                          ],
                        ),
                      ),
                      child: Container(
                        key: const ValueKey('base_card_a'),
                        color: Colors.blueGrey,
                        child: const Center(child: Text('Card A')),
                      ),
                    ),
                  ),
                  const SizedBox(width: 80),
                  SizedBox(
                    width: 180,
                    height: 220,
                    child: VenireMagneticLensItem(
                      itemKey: 'card_b',
                      lensBuilder: (context, width) => Container(
                        key: const ValueKey('lens_card_b'),
                        padding: const EdgeInsets.all(12),
                        child: const Text('Expanded Card B'),
                      ),
                      child: Container(
                        key: const ValueKey('base_card_b'),
                        color: Colors.teal,
                        child: const Center(child: Text('Card B')),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    testWidgets(
      'opens lens on hover without flickering, hands off to neighbor, and dismisses cleanly on macOS',
      (tester) async {
        debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
        addTearDown(() => debugDefaultTargetPlatformOverride = null);

        await tester.pumpWidget(buildGrid(enabled: true));
        await tester.pumpAndSettle();

        final gesture = await tester.createGesture(
          kind: PointerDeviceKind.mouse,
        );
        addTearDown(gesture.removePointer);

        await gesture.addPointer(location: Offset.zero);
        await tester.pump();

        expect(find.byKey(const ValueKey('lens_card_a')), findsNothing);

        final centerA = tester.getCenter(
          find.byKey(const ValueKey('base_card_a')),
        );
        await gesture.moveTo(centerA);
        await tester.pump();
        expect(find.byKey(const ValueKey('lens_card_a')), findsOneWidget);

        // Moving pointer repeatedly inside the magnified overlay must NOT flicker or dismiss.
        for (var i = 1; i <= 6; i++) {
          await gesture.moveTo(centerA + Offset(i * 3.0, i * 2.0));
          await tester.pump(const Duration(milliseconds: 30));
          expect(find.byKey(const ValueKey('lens_card_a')), findsOneWidget);
        }
        await tester.pump(const Duration(milliseconds: 200));
        expect(find.byKey(const ValueKey('lens_card_a')), findsOneWidget);
        expect(find.text('Expanded Card A'), findsOneWidget);

        // Calling VenireMagneticLensScope.dismiss from inside lensBuilder works.
        await tester.tap(find.text('Dismiss A'));
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('lens_card_a')), findsNothing);

        // Re-hover Card A, then glide to neighbor Card B.
        await gesture.moveTo(centerA);
        await tester.pump(const Duration(milliseconds: 100));
        expect(find.byKey(const ValueKey('lens_card_a')), findsOneWidget);

        final centerB = tester.getCenter(
          find.byKey(const ValueKey('base_card_b')),
        );
        await gesture.moveTo(centerB);
        await tester.pump(const Duration(milliseconds: 260));
        expect(find.byKey(const ValueKey('lens_card_a')), findsNothing);
        expect(find.byKey(const ValueKey('lens_card_b')), findsOneWidget);

        // Move to empty corner outside cards: lens clears cleanly after exit grace.
        await gesture.moveTo(const Offset(5, 5));
        await tester.pump(const Duration(milliseconds: 260));
        expect(find.byKey(const ValueKey('lens_card_b')), findsNothing);
      },
    );

    testWidgets(
      'dismisses immediately on retained tab switch and never bleeds through onto settings tab',
      (tester) async {
        debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
        addTearDown(() => debugDefaultTargetPlatformOverride = null);

        var activeTab = 0;
        late StateSetter setHostState;

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: StatefulBuilder(
                builder: (context, setState) {
                  setHostState = setState;
                  return VenireMagneticLensScope(
                    enabled: true,
                    child: VenireRetainedTabSwitcher(
                      index: activeTab,
                      reduceMotion: true,
                      children: [
                        Center(
                          child: SizedBox(
                            width: 180,
                            height: 220,
                            child: VenireMagneticLensItem(
                              itemKey: 'feed_card',
                              lensBuilder: (context, width) => Container(
                                key: const ValueKey('feed_lens_overlay'),
                                height: 240,
                                color: Colors.indigo,
                                child: const Text('Feed Lens'),
                              ),
                              child: Container(
                                key: const ValueKey('feed_base_card'),
                                color: Colors.blueGrey,
                                child: const Text('Feed Card'),
                              ),
                            ),
                          ),
                        ),
                        Container(
                          key: const ValueKey('settings_page'),
                          color: Colors.white,
                          child: const Center(child: Text('Settings Page')),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final gesture = await tester.createGesture(
          kind: PointerDeviceKind.mouse,
        );
        addTearDown(gesture.removePointer);
        await gesture.addPointer(location: Offset.zero);

        final cardCenter = tester.getCenter(
          find.byKey(const ValueKey('feed_base_card')),
        );
        await gesture.moveTo(cardCenter);
        await tester.pump(const Duration(milliseconds: 120));
        expect(find.byKey(const ValueKey('feed_lens_overlay')), findsOneWidget);

        // Switch to Settings tab while the feed tab stays mounted offstage.
        setHostState(() => activeTab = 1);
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('feed_lens_overlay')), findsNothing);

        // Hover over the exact coordinates of the hidden feed card on Settings:
        // must NEVER trigger the hidden tab's magnetic lens.
        await gesture.moveTo(cardCenter + const Offset(4, 4));
        await tester.pump(const Duration(milliseconds: 160));
        await gesture.moveTo(cardCenter);
        await tester.pump(const Duration(milliseconds: 160));
        expect(find.byKey(const ValueKey('feed_lens_overlay')), findsNothing);
      },
    );

    testWidgets('stays inert when disabled or on mobile platform', (
      tester,
    ) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      await tester.pumpWidget(buildGrid(enabled: false));
      final gesture = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(gesture.removePointer);
      await gesture.addPointer(location: Offset.zero);
      await gesture.moveTo(
        tester.getCenter(find.byKey(const ValueKey('base_card_a'))),
      );
      await tester.pump(const Duration(milliseconds: 260));
      expect(find.byKey(const ValueKey('lens_card_a')), findsNothing);

      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      await tester.pumpWidget(buildGrid(enabled: true));
      await gesture.moveTo(
        tester.getCenter(find.byKey(const ValueKey('base_card_a'))),
      );
      await tester.pump(const Duration(milliseconds: 260));
      expect(find.byKey(const ValueKey('lens_card_a')), findsNothing);
    });
  });
}
