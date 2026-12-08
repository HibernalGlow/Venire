import 'package:easy_refresh/easy_refresh.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _listKey = ValueKey('top_edge_refresh_list');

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
}

const _platforms = TargetPlatformVariant({
  TargetPlatform.android,
  TargetPlatform.iOS,
  TargetPlatform.macOS,
});

Future<void> _pumpList(
  WidgetTester tester, {
  required Future<void> Function() onRefresh,
}) async {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = const Size(400, 640);
  addTearDown(tester.view.resetDevicePixelRatio);
  addTearDown(tester.view.resetPhysicalSize);
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: VenireTopEdgeRefresh(
          onRefresh: onRefresh,
          child: CustomScrollView(
            key: _listKey,
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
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
    kind:
        Theme.of(tester.element(target)).platform == TargetPlatform.macOS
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
