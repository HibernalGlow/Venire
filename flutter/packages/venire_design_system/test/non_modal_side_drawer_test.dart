import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets(
    'slides drawer from right, yields main content left, and renders zero modal scrim',
    (tester) async {
      tester.view.physicalSize = const Size(960, 540);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      var isOpen = false;
      var mainTapped = 0;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                return VenireNonModalSideDrawer(
                  isOpen: isOpen,
                  drawerWidth: 320,
                  onDismiss: () => setState(() => isOpen = false),
                  drawer: const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('Speed Inspector'),
                  ),
                  child: Container(
                    key: const Key('main_stage'),
                    color: Colors.blueGrey.shade900,
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          ElevatedButton(
                            onPressed: () => setState(() => mainTapped++),
                            child: const Text('Play Toggle'),
                          ),
                          ElevatedButton(
                            onPressed: () => setState(() => isOpen = !isOpen),
                            child: const Text('Toggle Drawer'),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      );

      final closedWidth =
          tester.getSize(find.byKey(const Key('main_stage'))).width;
      expect(closedWidth, 960);
      expect(find.text('Speed Inspector'), findsNothing);

      // Open drawer.
      await tester.tap(find.text('Toggle Drawer'));
      await tester.pumpAndSettle();

      expect(find.text('Speed Inspector'), findsOneWidget);
      // Verify zero ModalBarrier is added over the main viewport (only root Navigator's).
      expect(find.byType(ModalBarrier), findsOneWidget);

      // Main stage yielded to the left (width reduced by drawer + padding + gap).
      final openRect = tester.getRect(find.byKey(const Key('main_stage')));
      expect(openRect.left, 0);
      expect(openRect.width, lessThan(closedWidth - 300));

      // Main stage remains interactive non-modally while drawer is open!
      await tester.tap(find.text('Play Toggle'));
      await tester.pump();
      expect(mainTapped, 1);
    },
  );

  testWidgets(
    'desktopInspector keeps scale 1.0 and snaps cleanly under reduced motion',
    (tester) async {
      tester.view.physicalSize = const Size(1000, 600);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: MaterialApp(
            home: Scaffold(
              body: VenireNonModalSideDrawer(
                isOpen: true,
                variant: VenireNonModalSideDrawerVariant.desktopInspector,
                drawerWidth: 340,
                drawer: const Center(child: Text('Inspector Panel')),
                child: const ColoredBox(
                  key: Key('desktop_stage'),
                  color: Colors.black12,
                ),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Inspector Panel'), findsOneWidget);
      final stageRect = tester.getRect(find.byKey(const Key('desktop_stage')));
      // 1000 - 340 (drawer) - 12 (right padding) - 12 (content gap) = 636
      expect(stageRect.width, closeTo(636, 1.0));
    },
  );
}
