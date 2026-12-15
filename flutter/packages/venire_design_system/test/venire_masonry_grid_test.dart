import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test('computes adaptive columns and keeps stream single-column', () {
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 400,
        layoutMode: VenireFeedLayoutMode.grid,
      ),
      2,
    );
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 600,
        layoutMode: VenireFeedLayoutMode.masonry,
      ),
      3,
    );
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 1000,
        layoutMode: VenireFeedLayoutMode.grid,
      ),
      4,
    );
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 1000,
        layoutMode: VenireFeedLayoutMode.stream,
        densityOffset: 3,
      ),
      1,
    );
  });

  testWidgets('all layouts use the host sequence without reordering', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(480, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    const items = <({String id, double height})>[
      (id: 'zeta', height: 80),
      (id: 'alpha', height: 120),
      (id: 'omega', height: 64),
    ];

    for (final mode in VenireFeedLayoutMode.values) {
      final builtItems = <int, String>{};
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CustomScrollView(
              slivers: [
                VenireAdaptiveContentSliver<({String id, double height})>(
                  items: items,
                  layoutMode: mode,
                  itemBuilder: (context, item, index) {
                    builtItems[index] = item.id;
                    return SizedBox(
                      key: ValueKey('${mode.name}-${item.id}'),
                      height: item.height,
                      child: Text(item.id),
                    );
                  },
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(builtItems, {0: 'zeta', 1: 'alpha', 2: 'omega'});
      final first = tester.getTopLeft(
        find.byKey(ValueKey('${mode.name}-zeta')),
      );
      final second = tester.getTopLeft(
        find.byKey(ValueKey('${mode.name}-alpha')),
      );
      if (mode == VenireFeedLayoutMode.stream) {
        expect(first.dy, lessThan(second.dy));
      } else {
        expect(first.dx, lessThan(second.dx));
      }
    }
  });

  testWidgets('uses the host empty state for an empty sequence', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: CustomScrollView(
            slivers: [
              VenireAdaptiveContentSliver<String>(
                items: [],
                layoutMode: VenireFeedLayoutMode.grid,
                itemBuilder: _emptyItemBuilder,
                emptyBuilder: _emptyStateBuilder,
              ),
            ],
          ),
        ),
      ),
    );

    expect(find.text('Nothing here'), findsOneWidget);
  });
}

Widget _emptyItemBuilder(BuildContext context, String item, int index) =>
    Text('$index $item');

Widget _emptyStateBuilder(BuildContext context) => const Text('Nothing here');
