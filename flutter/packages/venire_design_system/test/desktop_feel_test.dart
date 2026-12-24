import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('VenireDesktopFeelTokens & VenireDesktopFeelScope', () {
    test('defaults match venire.DESIGN tokens.desktop_feel', () {
      const tokens = VenireDesktopFeelTokens.defaults();
      expect(tokens.hoverAlpha, 0.08);
      expect(tokens.pressAlpha, 0.12);
      expect(tokens.rippleEnabled, isFalse);
      expect(tokens.hoverBounceEnabled, isFalse);
      expect(tokens.scrollbarThickness, 8.0);
      expect(tokens.scrollbarMinHeight, 32.0);
      expect(tokens.scrollbarUnhoverAlpha, 0.25);
      expect(tokens.scrollbarHoverAlpha, 0.50);
      expect(tokens.contextMenuWidth, 248.0);
      expect(tokens.contextMenuRowHeight, 32.0);
      expect(tokens.contextMenuRowRadius, 10.0);
      expect(tokens.dynamicSeedSnapOnDesktop, isTrue);
      expect(tokens.bottomSheetDisallowed, isTrue);
    });

    testWidgets(
      'strips Material ripple and snaps dynamic seed duration on desktop',
      (tester) async {
        late ThemeData scopedTheme;
        late Duration seedDuration;
        late bool bottomSheetDisallowed;

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.light),
            home: VenireDesktopFeelScope(
              enabled: true,
              child: Builder(
                builder: (context) {
                  scopedTheme = Theme.of(context);
                  seedDuration =
                      VenireDesktopFeelScope.themeSeedTransitionDuration(
                        context,
                        fallback: VenireMotion.defaultEffects,
                      );
                  bottomSheetDisallowed =
                      VenireDesktopFeelScope.isBottomSheetDisallowed(context);
                  return const SizedBox.shrink();
                },
              ),
            ),
          ),
        );

        expect(scopedTheme.splashFactory, same(NoSplash.splashFactory));
        expect(scopedTheme.splashColor, Colors.transparent);
        expect(scopedTheme.highlightColor, Colors.transparent);
        expect(seedDuration, Duration.zero);
        expect(bottomSheetDisallowed, isTrue);
      },
    );

    testWidgets('preserves fallback seed duration when desktop feel is off', (
      tester,
    ) async {
      late Duration seedDuration;
      late bool bottomSheetDisallowed;

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: VenireDesktopFeelScope(
            enabled: false,
            child: Builder(
              builder: (context) {
                seedDuration =
                    VenireDesktopFeelScope.themeSeedTransitionDuration(
                      context,
                      fallback: VenireMotion.defaultEffects,
                    );
                bottomSheetDisallowed =
                    VenireDesktopFeelScope.isBottomSheetDisallowed(context);
                return const SizedBox.shrink();
              },
            ),
          ),
        ),
      );

      expect(seedDuration, VenireMotion.defaultEffects);
      expect(bottomSheetDisallowed, isFalse);
    });
  });

  group('VenireDesktopStateLayer', () {
    testWidgets(
      'paints instant 0.08 hover and 0.12 press without changing layout size',
      (tester) async {
        var hoverStates = <bool>[];
        var pressStates = <bool>[];
        var tapCount = 0;

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.dark),
            home: Scaffold(
              body: Center(
                child: VenireDesktopFeelScope(
                  enabled: true,
                  child: VenireDesktopStateLayer(
                    key: const ValueKey('state_layer'),
                    expandInsets: const EdgeInsets.all(6),
                    onTap: () => tapCount++,
                    onHoverChanged: hoverStates.add,
                    onPressedChanged: pressStates.add,
                    child: const SizedBox(
                      width: 120,
                      height: 40,
                      child: Center(child: Text('Cover Title')),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );

        final finder = find.byKey(const ValueKey('state_layer'));
        final initialSize = tester.getSize(finder);
        expect(initialSize, const Size(120, 40));

        // Hover enters immediately without scaling or shifting layout.
        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: Offset.zero);
        addTearDown(mouse.removePointer);

        await mouse.moveTo(tester.getCenter(finder));
        await tester.pump();
        expect(hoverStates, [true]);
        expect(tester.getSize(finder), initialSize);

        // Press and release.
        final gesture = await tester.startGesture(tester.getCenter(finder));
        await tester.pump();
        expect(pressStates, [true]);

        await gesture.up();
        await tester.pump();
        expect(pressStates, [true, false]);
        expect(tapCount, 1);

        // Hover exits.
        await mouse.moveTo(const Offset(1, 1));
        await tester.pump();
        expect(hoverStates, [true, false]);
      },
    );

    testWidgets('supports keyboard Enter activation and ignores taps when disabled', (
      tester,
    ) async {
      var activated = 0;
      final focusNode = FocusNode();
      addTearDown(focusNode.dispose);

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: VenireDesktopFeelScope(
              enabled: true,
              child: Column(
                children: [
                  VenireDesktopStateLayer(
                    focusNode: focusNode,
                    onTap: () => activated++,
                    child: const Text('Active'),
                  ),
                  VenireDesktopStateLayer(
                    enabled: false,
                    onTap: () => activated += 100,
                    child: const Text('Disabled'),
                  ),
                ],
              ),
            ),
          ),
        ),
      );

      focusNode.requestFocus();
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(activated, 1);

      await tester.tap(find.text('Disabled'));
      await tester.pump();
      expect(activated, 1);
    });
  });

  group('VenireDesktopScrollbar', () {
    testWidgets(
      'uses 8dp capsule thumb with instant 0.25 -> 0.50 hover opacity switch',
      (tester) async {
        final controller = ScrollController();
        addTearDown(controller.dispose);

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.light),
            home: Scaffold(
              body: VenireDesktopFeelScope(
                enabled: true,
                child: SizedBox(
                  width: 300,
                  height: 200,
                  child: VenireDesktopScrollbar(
                    controller: controller,
                    child: ListView.builder(
                      controller: controller,
                      itemCount: 50,
                      itemBuilder: (_, index) =>
                          SizedBox(height: 40, child: Text('Row $index')),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );

        RawScrollbar readScrollbar() =>
            tester.widget<RawScrollbar>(find.byType(RawScrollbar));

        final resting = readScrollbar();
        expect(resting.thickness, 8.0);
        expect(resting.minThumbLength, 32.0);
        expect(resting.thumbVisibility, isTrue);
        expect(resting.fadeDuration, Duration.zero);
        expect(resting.timeToFade, Duration.zero);
        expect(resting.radius, const Radius.circular(VenireShapes.full));
        expect(resting.thumbColor!.a, closeTo(0.25, 0.01));

        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: Offset.zero);
        addTearDown(mouse.removePointer);

        await mouse.moveTo(tester.getCenter(find.byType(VenireDesktopScrollbar)));
        await tester.pump();
        expect(readScrollbar().thumbColor!.a, closeTo(0.50, 0.01));

        await mouse.moveTo(const Offset(500, 500));
        await tester.pump();
        expect(readScrollbar().thumbColor!.a, closeTo(0.25, 0.01));
      },
    );
  });
}
