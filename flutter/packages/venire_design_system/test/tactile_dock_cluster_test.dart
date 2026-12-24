import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  Widget buildHarness({
    required Size viewport,
    required bool active,
    VenireTactileDockMode mode = VenireTactileDockMode.auto,
    VoidCallback? onPrimary,
    VoidCallback? onLeading,
    VoidCallback? onTrailing,
    VoidCallback? onThumbnail,
  }) {
    return MediaQuery(
      data: MediaQueryData(size: viewport),
      child: MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.dark),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: mode == VenireTactileDockMode.sidebarDocked ? 240 : null,
              child: VenireTactileDockCluster(
                active: active,
                mode: mode,
                sidebarTitle: 'Active Bubble',
                sidebarSubtitle: 'Artist Workspace',
                thumbnail: const ColoredBox(color: Colors.teal),
                thumbnailTooltip: 'Expand workspace',
                onThumbnailTap: onThumbnail,
                leadingAction: VenireTactileDockAction(
                  key: const ValueKey('dock_leading'),
                  icon: Icons.replay_10_rounded,
                  tooltip: 'Rewind',
                  onPressed: onLeading ?? () {},
                ),
                primaryAction: VenireTactileDockAction(
                  key: const ValueKey('dock_primary'),
                  icon: Icons.play_arrow_rounded,
                  tooltip: 'Play',
                  onPressed: onPrimary ?? () {},
                ),
                trailingAction: VenireTactileDockAction(
                  key: const ValueKey('dock_trailing'),
                  icon: Icons.forward_10_rounded,
                  tooltip: 'Forward',
                  onPressed: onTrailing ?? () {},
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  testWidgets('renders nothing when active is false', (tester) async {
    await tester.pumpWidget(
      buildHarness(viewport: const Size(390, 844), active: false),
    );

    expect(find.byKey(const ValueKey('venire_tactile_dock_compact')), findsNothing);
    expect(find.byKey(const ValueKey('venire_tactile_dock_rail')), findsNothing);
    expect(find.byKey(const ValueKey('venire_tactile_dock_sidebar')), findsNothing);
  });

  testWidgets(
    'phone compact width renders unboxed 4-piece tactile cluster with >=44dp targets',
    (tester) async {
      var primaryTapped = 0;
      var thumbTapped = 0;

      await tester.pumpWidget(
        buildHarness(
          viewport: const Size(390, 844),
          active: true,
          onPrimary: () => primaryTapped++,
          onThumbnail: () => thumbTapped++,
        ),
      );

      expect(
        find.byKey(const ValueKey('venire_tactile_dock_compact')),
        findsOneWidget,
      );

      for (final key in const [
        ValueKey('dock_leading'),
        ValueKey('dock_primary'),
        ValueKey('dock_trailing'),
      ]) {
        final size = tester.getSize(find.byKey(key));
        expect(size.width, greaterThanOrEqualTo(44.0));
        expect(size.height, greaterThanOrEqualTo(44.0));
      }

      await tester.tap(find.byKey(const ValueKey('dock_primary')));
      await tester.tap(find.byTooltip('Expand workspace'));
      await tester.pump();
      expect(primaryTapped, 1);
      expect(thumbTapped, 1);
    },
  );

  testWidgets('tablet width auto-collapses into railDocked with VenireDesktopStateLayer', (
    tester,
  ) async {
    await tester.pumpWidget(
      buildHarness(viewport: const Size(768, 1024), active: true),
    );

    expect(find.byKey(const ValueKey('venire_tactile_dock_rail')), findsOneWidget);
    expect(find.byKey(const ValueKey('venire_tactile_dock_compact')), findsNothing);
    expect(find.byType(VenireDesktopStateLayer), findsWidgets);
  });

  testWidgets('desktop width auto-collapses into sidebarDocked with static labels', (
    tester,
  ) async {
    await tester.pumpWidget(
      buildHarness(
        viewport: const Size(1280, 800),
        active: true,
        mode: VenireTactileDockMode.sidebarDocked,
      ),
    );

    expect(
      find.byKey(const ValueKey('venire_tactile_dock_sidebar')),
      findsOneWidget,
    );
    expect(find.text('Active Bubble'), findsOneWidget);
    expect(find.byType(VenireDesktopStateLayer), findsWidgets);
  });
}
