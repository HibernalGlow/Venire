import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _viewport = ValueKey('carousel_viewport');
Finder _page(int index) => find.byKey(ValueKey(index));
Finder _activePage(int index) => find.byKey(ValueKey('active_$index'));

Widget _host({
  Object? mediaKey,
  int count = 3,
  int initialPage = 1,
  int? activePage,
  double width = 400,
  MediaCarouselLayout layout = MediaCarouselLayout.centered,
  bool wheelScrollsHorizontally = true,
  VenireCarouselSwipeConfig swipeConfig = const VenireCarouselSwipeConfig(),
  ValueChanged<int>? onPageChanged,
  ValueChanged<int>? onPageTap,
}) => MaterialApp(
  home: Center(
    child: SizedBox(
      key: _viewport,
      width: width,
      height: 300,
      child: CenteredMediaCarousel(
        mediaKey: mediaKey,
        pageCount: count,
        initialPage: initialPage,
        activePage: activePage,
        layout: layout,
        wheelScrollsHorizontally: wheelScrollsHorizontally,
        swipeConfig: swipeConfig,
        showThumbnailStrip: false,
        focusBeforeOpen: true,
        onPageChanged: onPageChanged,
        onPageTap: onPageTap,
        pageBuilder: (_, index, active) => ColoredBox(
          key: ValueKey(index),
          color: Colors.blue,
          child: active ? SizedBox(key: ValueKey('active_$index')) : null,
        ),
      ),
    ),
  ),
);

Rect _rect(WidgetTester tester, int index) => tester.getRect(_page(index));

void _expectCentered(WidgetTester tester, int index) {
  final viewport = tester.getRect(find.byKey(_viewport));
  final main = _rect(tester, index);
  final previous = _rect(tester, index - 1).intersect(viewport);
  final next = _rect(tester, index + 1).intersect(viewport);
  expect(main.center.dx, closeTo(viewport.center.dx, 0.5));
  expect(main.width, greaterThan(previous.width));
  expect(main.width, greaterThan(next.width));
  expect(previous.width, greaterThan(0));
  expect(next.width, greaterThan(0));
  expect(_activePage(index), findsOneWidget);
}

void main() {
  testWidgets('middle page keeps both native expressive side peeks', (
    tester,
  ) async {
    await tester.pumpWidget(_host());
    await tester.pumpAndSettle();
    _expectCentered(tester, 1);

    await tester.pumpWidget(_host(width: 640));
    await tester.pumpAndSettle();
    _expectCentered(tester, 1);
  });

  testWidgets('native weighted carousel reaches an edge page', (tester) async {
    final changes = <int>[];
    await tester.pumpWidget(_host(onPageChanged: changes.add));
    await tester.pumpAndSettle();
    await tester.fling(find.byKey(_viewport), const Offset(-120, 0), 850);
    await tester.pumpAndSettle();

    expect(_activePage(2), findsOneWidget);
    expect(changes, contains(2));
    final viewport = tester.getRect(find.byKey(_viewport));
    final main = _rect(tester, 2).intersect(viewport);
    final previous = _rect(tester, 1).intersect(viewport);
    expect(main.width, greaterThan(previous.width));
    expect(previous.width, greaterThan(0));
  });

  testWidgets('left peek focuses before opening and activePage is controlled', (
    tester,
  ) async {
    final opened = <int>[];
    final changes = <int>[];
    await tester.pumpWidget(
      _host(count: 5, onPageTap: opened.add, onPageChanged: changes.add),
    );
    await tester.pumpWidget(
      _host(
        count: 5,
        activePage: 2,
        onPageTap: opened.add,
        onPageChanged: changes.add,
      ),
    );
    await tester.pumpAndSettle();
    _expectCentered(tester, 2);

    final viewport = tester.getRect(find.byKey(_viewport));
    await tester.tapAt(_rect(tester, 1).intersect(viewport).center);
    await tester.pumpAndSettle();
    expect(_activePage(1), findsOneWidget);
    expect(opened, isEmpty);
    expect(changes, contains(1));

    await tester.tapAt(_rect(tester, 1).center);
    expect(opened, [1]);
  });

  testWidgets('leading layout remains available as the one-sided mode', (
    tester,
  ) async {
    await tester.pumpWidget(
      _host(initialPage: 1, layout: MediaCarouselLayout.leading),
    );
    await tester.pumpAndSettle();
    final viewport = tester.getRect(find.byKey(_viewport));
    final main = _rect(tester, 1).intersect(viewport);
    final next = _rect(tester, 2).intersect(viewport);
    expect(main.left, closeTo(viewport.left + 4, 0.5));
    expect(main.width, greaterThan(next.width));
    expect(next.width, greaterThan(0));
  });

  testWidgets('single page fills and two pages use inward expressive peeks', (
    tester,
  ) async {
    await tester.pumpWidget(_host(count: 1, initialPage: 0));
    final viewport = tester.getRect(find.byKey(_viewport));
    expect(_rect(tester, 0), viewport);

    await tester.pumpWidget(_host(count: 2, initialPage: 1, activePage: 1));
    await tester.pumpAndSettle();
    final main = _rect(tester, 1).intersect(viewport);
    final previous = _rect(tester, 0).intersect(viewport);
    expect(main.right, closeTo(viewport.right - 4, 0.5));
    expect(main.width, greaterThan(previous.width));
    expect(previous.width, greaterThan(0));
  });

  testWidgets(
    'switching mediaKey with equal pageCount resets immediately without intermediate onPageChanged',
    (tester) async {
      final changes = <int>[];
      await tester.pumpWidget(
        _host(
          mediaKey: 'art-a',
          count: 10,
          initialPage: 5,
          activePage: 5,
          onPageChanged: changes.add,
        ),
      );
      await tester.pumpAndSettle();
      expect(_activePage(5), findsOneWidget);
      changes.clear();

      await tester.pumpWidget(
        _host(
          mediaKey: 'art-b',
          count: 10,
          initialPage: 0,
          activePage: 0,
          onPageChanged: changes.add,
        ),
      );
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);
      expect(changes, isEmpty);
    },
  );

  testWidgets(
    'isolated PageStorage prevents carousel from inheriting ancestor PageStorageKey scroll offset',
    (tester) async {
      final bucket = PageStorageBucket();
      final scrollController = ScrollController();
      addTearDown(scrollController.dispose);

      Widget buildFeed({required bool showSecondCard}) => MaterialApp(
        home: Scaffold(
          body: PageStorage(
            bucket: bucket,
            child: CustomScrollView(
              key: const PageStorageKey<String>('artist_works'),
              controller: scrollController,
              slivers: [
                const SliverToBoxAdapter(child: SizedBox(height: 1200)),
                if (showSecondCard)
                  SliverToBoxAdapter(
                    child: SizedBox(
                      key: _viewport,
                      width: 400,
                      height: 240,
                      child: CenteredMediaCarousel(
                        mediaKey: 'fresh-art',
                        pageCount: 30,
                        initialPage: 0,
                        showThumbnailStrip: false,
                        pageBuilder: (_, index, active) => ColoredBox(
                          key: ValueKey(index),
                          color: active ? Colors.blue : Colors.grey,
                          child: Center(
                            key: active ? ValueKey('active_$index') : null,
                            child: Text('$index'),
                          ),
                        ),
                      ),
                    ),
                  ),
                const SliverToBoxAdapter(child: SizedBox(height: 1200)),
              ],
            ),
          ),
        ),
      );

      await tester.pumpWidget(buildFeed(showSecondCard: false));
      scrollController.jumpTo(950);
      await tester.pumpAndSettle();

      await tester.pumpWidget(buildFeed(showSecondCard: true));
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);
      expect(find.text('0'), findsOneWidget);
    },
  );

  testWidgets(
    'vertical mouse wheel scrolls carousel horizontally when enabled and ignores when disabled',
    (tester) async {
      final changes = <int>[];
      await tester.pumpWidget(
        _host(
          count: 4,
          initialPage: 0,
          wheelScrollsHorizontally: true,
          onPageChanged: changes.add,
        ),
      );
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);

      await tester.sendEventToBinding(
        PointerScrollEvent(
          position: tester.getCenter(find.byKey(_viewport)),
          scrollDelta: const Offset(0, 200),
          kind: PointerDeviceKind.mouse,
        ),
      );
      await tester.pumpAndSettle();
      expect(changes, isNotEmpty);
      expect(_activePage(0), findsNothing);

      changes.clear();
      await tester.pumpWidget(
        _host(
          count: 4,
          initialPage: 0,
          mediaKey: 'disabled',
          wheelScrollsHorizontally: false,
          onPageChanged: changes.add,
        ),
      );
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);

      await tester.sendEventToBinding(
        PointerScrollEvent(
          position: tester.getCenter(find.byKey(_viewport)),
          scrollDelta: const Offset(0, 200),
          kind: PointerDeviceKind.mouse,
        ),
      );
      await tester.pumpAndSettle();
      expect(changes, isEmpty);
      expect(_activePage(0), findsOneWidget);
    },
  );

  testWidgets(
    'default swipe flips 1 page per screen width; distancePaging flips by threshold',
    (tester) async {
      await tester.pumpWidget(_host(count: 10, initialPage: 0));
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);

      await tester.drag(find.byKey(_viewport), const Offset(-400, 0));
      await tester.pumpAndSettle();
      expect(_activePage(1), findsOneWidget);

      await tester.pumpWidget(
        _host(
          count: 10,
          initialPage: 0,
          mediaKey: 'distance',
          swipeConfig: const VenireCarouselSwipeConfig(
            distancePaging: true,
            distancePerPageFraction: 0.25,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(_activePage(0), findsOneWidget);

      await tester.drag(find.byKey(_viewport), const Offset(-400, 0));
      await tester.pumpAndSettle();
      expect(_activePage(4), findsOneWidget);
    },
  );
}
