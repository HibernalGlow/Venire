import 'dart:async';

import 'package:easy_refresh/easy_refresh.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _listKey = ValueKey('top_edge_refresh_list');
const _horizontalStripKey = ValueKey('nested_horizontal_strip');

void main() {
  testWidgets('one drag cannot scroll back to the top and refresh', (
    tester,
  ) async {
    var refreshes = 0;
    await _pumpList(tester, onRefresh: () async => refreshes++);
    final position = _scrollPosition(tester);
    position.jumpTo(120);
    await tester.pump();

    final gesture = await _pullDown(tester, 480);
    await gesture.up();
    await tester.pumpAndSettle();
    expect(position.pixels, position.minScrollExtent);
    expect(refreshes, 0);

    // A fresh drag starting at the top edge can refresh.
    final fresh = await _pullDown(tester, 420);
    expect(refreshes, 0);
    await fresh.up();
    await tester.pumpAndSettle();
    expect(refreshes, 1);
  }, variant: _platforms);

  testWidgets(
    'pulling down then dragging up retracts indicator and cancels without dropping',
    (tester) async {
      var refreshes = 0;
      await _pumpList(tester, onRefresh: () async => refreshes++);
      final data = _easyRefreshData(tester);

      // Pull down past arm threshold.
      final gesture = await _pullDown(tester, 360);
      final peakOffset = data.headerNotifier.offset;
      expect(peakOffset, greaterThan(0));

      // Drag back up to cancel while keeping finger down.
      for (var moved = 0; moved < 420; moved += 12) {
        await gesture.moveBy(const Offset(0, -12));
        await tester.pump(const Duration(milliseconds: 16));
      }
      // Indicator must retract back to 0 instead of getting stuck.
      expect(data.headerNotifier.offset, closeTo(0, 0.5));

      // Releasing must NOT drop the indicator back down or trigger refresh.
      await gesture.up();
      for (var i = 0; i < 10; i++) {
        await tester.pump(const Duration(milliseconds: 16));
        expect(data.headerNotifier.offset, closeTo(0, 0.5));
      }
      await tester.pumpAndSettle();
      expect(refreshes, 0);
    },
    variant: _platforms,
  );

  testWidgets(
    'short accidental pull retracts monotonically on release without dropping',
    (tester) async {
      var refreshes = 0;
      await _pumpList(tester, onRefresh: () async => refreshes++);
      final data = _easyRefreshData(tester);

      final gesture = await _pullDown(tester, 90);
      await tester.pump(const Duration(milliseconds: 50));
      final releaseOffset = data.headerNotifier.offset;
      expect(releaseOffset, greaterThan(0));
      expect(releaseOffset, lessThan(100));

      await gesture.up();
      var previous = releaseOffset;
      for (var i = 0; i < 15; i++) {
        await tester.pump(const Duration(milliseconds: 16));
        final current = data.headerNotifier.offset;
        expect(current, lessThanOrEqualTo(previous + 1.0));
        previous = current;
      }
      await tester.pumpAndSettle();
      expect(data.headerNotifier.offset, closeTo(0, 0.5));
      expect(refreshes, 0);
    },
    variant: _platforms,
  );

  testWidgets('desktop wheel scrolling back to the top does not refresh', (
    tester,
  ) async {
    var refreshes = 0;
    await _pumpList(tester, onRefresh: () async => refreshes++);
    final position = _scrollPosition(tester);
    position.jumpTo(120);
    await tester.pump();

    for (var i = 0; i < 4; i++) {
      tester.binding.handlePointerEvent(
        PointerScrollEvent(
          position: tester.getCenter(find.byKey(_listKey)),
          scrollDelta: const Offset(0, -160),
        ),
      );
      await tester.pump();
    }
    await tester.pumpAndSettle();
    expect(position.pixels, position.minScrollExtent);
    expect(refreshes, 0);
  }, variant: const TargetPlatformVariant({TargetPlatform.macOS}));

  testWidgets(
    'nested horizontal scrollable dragged right at left edge never triggers refresh or left-edge indicator',
    (tester) async {
      var refreshes = 0;
      await _pumpList(
        tester,
        onRefresh: () async => refreshes++,
        includeHorizontalStrip: true,
      );
      final data = _easyRefreshData(tester);

      // Drag rightward on the nested horizontal carousel / filter strip while
      // already at its left edge (minScrollExtent).
      final strip = find.byKey(_horizontalStripKey);
      expect(strip, findsOneWidget);
      final gesture = await tester.startGesture(
        tester.getCenter(strip),
        kind: Theme.of(tester.element(strip)).platform == TargetPlatform.macOS
            ? PointerDeviceKind.trackpad
            : PointerDeviceKind.touch,
      );
      for (var dragged = 0; dragged < 260; dragged += 12) {
        await gesture.moveBy(const Offset(12, 0));
        await tester.pump(const Duration(milliseconds: 16));
        expect(data.headerNotifier.offset, closeTo(0, 0.5));
        expect(find.byType(VenireRefreshIndicatorVisual), findsNothing);
      }
      await gesture.up();
      await tester.pumpAndSettle();

      expect(data.headerNotifier.offset, closeTo(0, 0.5));
      expect(data.headerNotifier.mode, IndicatorMode.inactive);
      expect(refreshes, 0);

      // Vertical pull on the outer scroll view still works cleanly.
      final verticalGesture = await _pullDown(tester, 420);
      await verticalGesture.up();
      await tester.pumpAndSettle();
      expect(refreshes, 1);
    },
    variant: _platforms,
  );

  testWidgets('auto style follows Expressive vs EnergyUI theme pack', (
    tester,
  ) async {
    final completer = Completer<void>();
    await _pumpList(
      tester,
      onRefresh: () => completer.future,
      theme: VenireTheme.build(brightness: Brightness.dark),
      refreshStyle: VenireRefreshStyle.auto,
    );

    final gesture = await _pullDown(tester, 360);
    expect(
      find.byKey(const ValueKey('venire_refresh_visual_expressiveMorph')),
      findsOneWidget,
    );
    await gesture.up();
    await tester.pump(const Duration(milliseconds: 120));
    expect(find.byType(M3ELoadingIndicator), findsOneWidget);
    completer.complete();
    await tester.pumpAndSettle();

    // Switch to EnergyUI theme pack -> auto resolves to energyHalo.
    final energyCompleter = Completer<void>();
    await _pumpList(
      tester,
      onRefresh: () => energyCompleter.future,
      theme: VenireTheme.build(
        brightness: Brightness.dark,
        themePackId: EnergyThemePack.packId,
      ),
      refreshStyle: VenireRefreshStyle.auto,
    );
    final energyGesture = await _pullDown(tester, 360);
    expect(
      find.byKey(const ValueKey('venire_refresh_visual_energyHalo')),
      findsOneWidget,
    );
    await energyGesture.up();
    await tester.pump(const Duration(milliseconds: 120));
    energyCompleter.complete();
    await tester.pumpAndSettle();
  });

  testWidgets('explicit refresh styles render via VenireRefreshStyleScope', (
    tester,
  ) async {
    for (final style in const [
      VenireRefreshStyle.expressiveMorph,
      VenireRefreshStyle.energyHalo,
      VenireRefreshStyle.polygonOrbit,
      VenireRefreshStyle.wavyPulse,
      VenireRefreshStyle.minimalPill,
    ]) {
      await _pumpList(tester, onRefresh: () async {}, refreshStyle: style);
      final gesture = await _pullDown(tester, 260);
      expect(
        find.byKey(ValueKey('venire_refresh_visual_${style.name}')),
        findsOneWidget,
      );
      await gesture.up();
      await tester.pumpAndSettle();
    }
  });

  test('VenireRefreshStyle.parse handles canonical names and aliases', () {
    expect(VenireRefreshStyle.parse('auto'), VenireRefreshStyle.auto);
    expect(
      VenireRefreshStyle.parse('expressive_morph'),
      VenireRefreshStyle.expressiveMorph,
    );
    expect(
      VenireRefreshStyle.parse('energyHalo'),
      VenireRefreshStyle.energyHalo,
    );
    expect(
      VenireRefreshStyle.parse('polygon_orbit'),
      VenireRefreshStyle.polygonOrbit,
    );
    expect(VenireRefreshStyle.parse('wavyPulse'), VenireRefreshStyle.wavyPulse);
    expect(
      VenireRefreshStyle.parse('minimal_pill'),
      VenireRefreshStyle.minimalPill,
    );
    expect(VenireRefreshStyle.parse('unknown'), VenireRefreshStyle.auto);
  });
}

const _platforms = TargetPlatformVariant({
  TargetPlatform.android,
  TargetPlatform.iOS,
  TargetPlatform.macOS,
});

Future<void> _pumpList(
  WidgetTester tester, {
  required Future<void> Function() onRefresh,
  bool includeHorizontalStrip = false,
  ThemeData? theme,
  VenireRefreshStyle refreshStyle = VenireRefreshStyle.auto,
}) async {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = const Size(400, 640);
  addTearDown(tester.view.resetDevicePixelRatio);
  addTearDown(tester.view.resetPhysicalSize);
  await tester.pumpWidget(
    MaterialApp(
      theme: theme ?? VenireTheme.build(brightness: Brightness.dark),
      home: VenireRefreshStyleScope(
        style: refreshStyle,
        child: Scaffold(
          body: VenireTopEdgeRefresh(
            onRefresh: onRefresh,
            child: CustomScrollView(
              key: _listKey,
              physics: const AlwaysScrollableScrollPhysics(),
              slivers: [
                if (includeHorizontalStrip)
                  SliverToBoxAdapter(
                    child: SizedBox(
                      height: 88,
                      child: ListView.builder(
                        key: _horizontalStripKey,
                        scrollDirection: Axis.horizontal,
                        itemCount: 10,
                        itemBuilder: (_, index) => SizedBox(
                          width: 110,
                          child: Center(child: Text('Chip $index')),
                        ),
                      ),
                    ),
                  ),
                SliverList.builder(
                  itemCount: 30,
                  itemBuilder: (_, index) =>
                      SizedBox(height: 60, child: Text('Item $index')),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

ScrollPosition _scrollPosition(WidgetTester tester) => tester
    .state<ScrollableState>(
      find
          .descendant(
            of: find.byKey(_listKey),
            matching: find.byType(Scrollable),
          )
          .first,
    )
    .position;

EasyRefreshData _easyRefreshData(WidgetTester tester) {
  final ctx = tester.element(find.byKey(_listKey));
  return EasyRefresh.of(ctx);
}

Future<TestGesture> _pullDown(WidgetTester tester, int distance) async {
  final target = find.byKey(_listKey);
  final gesture = await tester.startGesture(
    tester.getCenter(target),
    kind: Theme.of(tester.element(target)).platform == TargetPlatform.macOS
        ? PointerDeviceKind.trackpad
        : PointerDeviceKind.touch,
  );
  for (var pulled = 0; pulled < distance; pulled += 8) {
    final step = (distance - pulled).clamp(0, 8).toDouble();
    await gesture.moveBy(Offset(0, step));
    await tester.pump(const Duration(milliseconds: 16));
  }
  return gesture;
}
