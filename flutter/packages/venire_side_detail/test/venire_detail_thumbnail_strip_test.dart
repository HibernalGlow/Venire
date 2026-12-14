// ignore: deprecated_member_use
import 'package:flutter/material.dart'
    as flutter_material
    show DefaultMaterialLocalizations;
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

Widget _wrap(Widget child) => MaterialApp(
  theme: ThemeData(),
  home: Scaffold(
    body: Center(child: SizedBox(width: 600, child: child)),
  ),
);

void main() {
  group('venireThumbnailWindow', () {
    test('0 或超过总数时返回全部', () {
      expect(venireThumbnailWindow(count: 4, active: 2, maxVisible: 0), [
        0,
        1,
        2,
        3,
      ]);
      expect(venireThumbnailWindow(count: 4, active: 2, maxVisible: 4), [
        0,
        1,
        2,
        3,
      ]);
    });
    test('围绕当前页居中并在两端夹紧（同 CMP）', () {
      expect(venireThumbnailWindow(count: 10, active: 5, maxVisible: 5), [
        3,
        4,
        5,
        6,
        7,
      ]);
      expect(venireThumbnailWindow(count: 10, active: 0, maxVisible: 5), [
        0,
        1,
        2,
        3,
        4,
      ]);
      expect(venireThumbnailWindow(count: 10, active: 9, maxVisible: 5), [
        5,
        6,
        7,
        8,
        9,
      ]);
    });
    test('越界 active 与空列表', () {
      expect(
        venireThumbnailWindow(count: 0, active: 3, maxVisible: 2),
        isEmpty,
      );
      expect(venireThumbnailWindow(count: 5, active: 99, maxVisible: 3), [
        2,
        3,
        4,
      ]);
    });
  });

  test('设置默认值对齐 CMP，copyWith/== 正确', () {
    const d = VenireThumbnailBarSettings();
    expect(d.indicatorPosition, VenireThumbnailIndicatorPosition.right);
    expect(d.containerStyle, VenireThumbnailContainerStyle.capsule);
    expect(d.itemShape, VenireThumbnailItemShape.expressiveMorph);
    expect(d.thumbnailSize, 40);
    expect(d.maxVisibleThumbnails, 0);
    expect(d.showPageIndicator, isTrue);
    expect(d.enableSpringMorph, isTrue);
    expect(d.copyWith(), d);
    expect(d.copyWith(maxVisibleThumbnails: 5) == d, isFalse);
  });

  testWidgets('单页不渲染', (tester) async {
    await tester.pumpWidget(
      _wrap(
        VenireDetailThumbnailStrip(
          pageCount: 1,
          activePage: 0,
          onSelectPage: (_) {},
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumbnail_strip')),
      findsNothing,
    );
  });

  testWidgets('点击缩略图选页；角标点击/长按分别触发全部页与自定义', (tester) async {
    int? picked;
    var all = 0, custom = 0;
    await tester.pumpWidget(
      _wrap(
        VenireDetailThumbnailStrip(
          pageCount: 4,
          activePage: 0,
          onSelectPage: (i) => picked = i,
          onOpenAllPages: () => all++,
          onOpenCustomization: () => custom++,
        ),
      ),
    );
    expect(find.text('1/4'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_thumb_2')));
    expect(picked, 2);
    final badge = find.byKey(
      const ValueKey('venire_side_detail_strip_indicator'),
    );
    await tester.tap(badge);
    expect(all, 1);
    await tester.longPress(badge);
    expect(custom, 1);
    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_strip_customize')),
    );
    expect(custom, 2);
  });

  testWidgets('maxVisible 限制项数；left 时角标在缩略图左侧', (tester) async {
    await tester.pumpWidget(
      _wrap(
        VenireDetailThumbnailStrip(
          pageCount: 10,
          activePage: 5,
          onSelectPage: (_) {},
          settings: const VenireThumbnailBarSettings(
            maxVisibleThumbnails: 3,
            indicatorPosition: VenireThumbnailIndicatorPosition.left,
          ),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumb_4')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumb_6')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumb_3')),
      findsNothing,
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumb_7')),
      findsNothing,
    );
    final badgeX = tester
        .getCenter(
          find.byKey(const ValueKey('venire_side_detail_strip_indicator')),
        )
        .dx;
    final thumbX = tester
        .getCenter(find.byKey(const ValueKey('venire_side_detail_thumb_4')))
        .dx;
    expect(badgeX, lessThan(thumbX));
  });

  testWidgets('关闭角标时不显示计数文字', (tester) async {
    await tester.pumpWidget(
      _wrap(
        VenireDetailThumbnailStrip(
          pageCount: 3,
          activePage: 1,
          onSelectPage: (_) {},
          settings: const VenireThumbnailBarSettings(showPageIndicator: false),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_strip_indicator')),
      findsNothing,
    );
    expect(find.text('2/3'), findsNothing);
  });

  testWidgets('媒体视图 strip 模式：用新缩略条，且不重复右上角计数', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 400,
              height: 480,
              child: VenireDetailMediaView(
                config: const VenireSideDetailConfig(tabsMinWidth: 640),
                pageCount: 3,
                pageLabel: (i) => 'P${i + 1}',
                pageBuilder: (_, i, _) => ColoredBox(
                  key: ValueKey('page_$i'),
                  color: const Color(0xFF808080),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire_side_detail_thumbnail_strip')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_page_counter')),
      findsNothing,
    );
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_thumb_1')));
    await tester.pumpAndSettle();
    expect(find.text('2/3'), findsOneWidget);
  });

  // 全部页网格经 VenireAdaptiveSheet 弹出，需要 Flutter 的
  // MaterialLocalizations（material_ui 的 MaterialApp 只提供自己那份）。
  Widget mediaView() => MaterialApp(
    theme: ThemeData(),
    localizationsDelegates: const [
      flutter_material.DefaultMaterialLocalizations.delegate,
    ],
    home: Scaffold(
      body: Center(
        child: SizedBox(
          width: 400,
          height: 480,
          child: VenireDetailMediaView(
            config: const VenireSideDetailConfig(tabsMinWidth: 640),
            pageCount: 3,
            pageLabel: (i) => 'P${i + 1}',
            pageBuilder: (_, i, _) => ColoredBox(
              key: ValueKey('page_$i'),
              color: const Color(0xFF808080),
            ),
          ),
        ),
      ),
    ),
  );

  testWidgets('宿主未传 thumbnailBuilder：缩略图复用页面内容而非页码', (tester) async {
    await tester.pumpWidget(mediaView());
    await tester.pumpAndSettle();
    final thumb = find.byKey(const ValueKey('venire_side_detail_thumb_2'));
    expect(
      find.descendant(of: thumb, matching: find.byKey(const ValueKey('page_2'))),
      findsOneWidget,
    );
    expect(
      find.descendant(of: thumb, matching: find.text('3')),
      findsNothing,
    );
  });

  testWidgets('宿主未传 onOpenAllPages：点角标弹出全部页网格，点选切页', (tester) async {
    await tester.pumpWidget(mediaView());
    await tester.pumpAndSettle();
    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_strip_indicator')),
    );
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire_side_detail_all_pages_grid')),
      findsOneWidget,
    );
    for (var i = 0; i < 3; i++) {
      expect(
        find.byKey(ValueKey('venire_side_detail_all_pages_$i')),
        findsOneWidget,
      );
    }
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_all_pages_2')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire_side_detail_all_pages_grid')),
      findsNothing,
    );
    expect(find.text('3/3'), findsOneWidget);
  });
}
