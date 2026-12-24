import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('resolveVenireAnchoredPopoverRect', () {
    test('flips above when overflowing bottom edge and clamps within viewport', () {
      final rect = resolveVenireAnchoredPopoverRect(
        anchor: const Rect.fromLTWH(20, 560, 100, 32),
        popoverSize: const Size(248, 180),
        viewportSize: const Size(800, 600),
        preferredPlacement: VenirePopoverPlacement.belowStart,
      );

      expect(rect.bottom, lessThanOrEqualTo(560));
      expect(rect.top, greaterThanOrEqualTo(8));
      expect(rect.left, 20);
      expect(rect.width, 248);
    });

    test('flips horizontally when overflowing right edge', () {
      final rect = resolveVenireAnchoredPopoverRect(
        anchor: const Rect.fromLTWH(720, 40, 60, 32),
        popoverSize: const Size(248, 120),
        viewportSize: const Size(800, 600),
        preferredPlacement: VenirePopoverPlacement.belowStart,
      );

      expect(rect.right, lessThanOrEqualTo(792));
      expect(rect.left, greaterThanOrEqualTo(8));
      expect(rect.top, 78);
    });

    test('flips left when rightStart overflows right viewport edge', () {
      final rect = resolveVenireAnchoredPopoverRect(
        anchor: const Rect.fromLTWH(680, 100, 40, 32),
        popoverSize: const Size(200, 120),
        viewportSize: const Size(800, 600),
        preferredPlacement: VenirePopoverPlacement.rightStart,
      );

      expect(rect.right, lessThanOrEqualTo(680));
      expect(rect.left, greaterThanOrEqualTo(8));
    });
  });

  group('VenireAnchoredPopover & VenireDesktopCompactContextMenu', () {
    testWidgets('opens anchored popover on trigger tap and dismisses on outside tap', (
      tester,
    ) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: VenireDesktopFeelScope(
              enabled: true,
              child: Align(
                alignment: Alignment.topLeft,
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: VenireAnchoredPopover(
                    triggerBuilder: (_, open) => ElevatedButton(
                      onPressed: open,
                      child: const Text('Open Popover'),
                    ),
                    popoverBuilder: (_) => const Padding(
                      padding: EdgeInsets.all(12),
                      child: Text('Popover Content'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Popover Content'), findsNothing);
      await tester.tap(find.text('Open Popover'));
      await tester.pumpAndSettle();
      expect(find.text('Popover Content'), findsOneWidget);

      await tester.tapAt(const Offset(700, 500));
      await tester.pumpAndSettle();
      expect(find.text('Popover Content'), findsNothing);
    });

    testWidgets(
      'compact desktop context menu uses 248dp width, 32dp rows, and triggers action',
      (tester) async {
        var clicked = false;

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.dark),
            home: Scaffold(
              body: VenireDesktopFeelScope(
                enabled: true,
                child: Builder(
                  builder: (context) => TextButton(
                    onPressed: () {
                      showVenireDesktopCompactContextMenu(
                        context: context,
                        anchorRect: const Rect.fromLTWH(40, 40, 100, 32),
                        items: [
                          VenireMoreMenuItem(
                            key: const ValueKey('menu_copy'),
                            label: 'Copy Link',
                            icon: Icons.link_rounded,
                            onPressed: () => clicked = true,
                          ),
                          const VenireMoreMenuItem(
                            key: const ValueKey('menu_disabled'),
                            label: 'Unavailable',
                            dividerBefore: true,
                          ),
                        ],
                      );
                    },
                    child: const Text('Show Menu'),
                  ),
                ),
              ),
            ),
          ),
        );

        await tester.tap(find.text('Show Menu'));
        await tester.pumpAndSettle();

        final menuSize = tester.getSize(
          find.byType(VenireDesktopCompactContextMenu),
        );
        expect(menuSize.width, 248.0);

        final rowSize = tester.getSize(find.byKey(const ValueKey('menu_copy')));
        expect(rowSize.height, greaterThanOrEqualTo(32.0));

        await tester.tap(find.byKey(const ValueKey('menu_copy')));
        await tester.pumpAndSettle();
        expect(clicked, isTrue);
        expect(find.byType(VenireDesktopCompactContextMenu), findsNothing);
      },
    );

    testWidgets(
      'showVenireAdaptivePanel never opens BottomSheet on desktop feel',
      (tester) async {
        var mobileSheetCalled = false;

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.light),
            home: Scaffold(
              body: VenireDesktopFeelScope(
                enabled: true,
                child: Builder(
                  builder: (context) => ElevatedButton(
                    onPressed: () {
                      showVenireAdaptivePanel<void>(
                        context: context,
                        anchorRect: const Rect.fromLTWH(20, 20, 80, 32),
                        mobileSheetBuilder: (_, __) async {
                          mobileSheetCalled = true;
                        },
                        builder: (_) => const Padding(
                          padding: EdgeInsets.all(16),
                          child: Text('Desktop Anchored Panel'),
                        ),
                      );
                    },
                    child: const Text('Trigger Panel'),
                  ),
                ),
              ),
            ),
          ),
        );

        await tester.tap(find.text('Trigger Panel'));
        await tester.pumpAndSettle();

        expect(mobileSheetCalled, isFalse);
        expect(find.text('Desktop Anchored Panel'), findsOneWidget);
      },
    );

    testWidgets(
      'showVenireAdaptivePanel routes to mobile sheet when desktop feel is off',
      (tester) async {
        var mobileSheetCalled = false;

        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.light),
            home: Scaffold(
              body: VenireDesktopFeelScope(
                enabled: false,
                child: Builder(
                  builder: (context) => ElevatedButton(
                    onPressed: () {
                      showVenireAdaptivePanel<void>(
                        context: context,
                        anchorRect: const Rect.fromLTWH(20, 20, 80, 32),
                        mobileSheetBuilder: (_, __) async {
                          mobileSheetCalled = true;
                        },
                        builder: (_) => const Text('Should Not Popover'),
                      );
                    },
                    child: const Text('Trigger Mobile'),
                  ),
                ),
              ),
            ),
          ),
        );

        await tester.tap(find.text('Trigger Mobile'));
        await tester.pumpAndSettle();

        expect(mobileSheetCalled, isTrue);
        expect(find.text('Should Not Popover'), findsNothing);
      },
    );
  });
}
