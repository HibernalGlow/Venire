// ignore: deprecated_member_use
import 'package:flutter/material.dart'
    as flutter_material
    show DefaultMaterialLocalizations;
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

Widget _host(double width, ValueChanged<int> onChanged) => MaterialApp(
  theme: ThemeData(),
  home: Scaffold(
    body: Center(
      child: SizedBox(
        width: width,
        height: 480,
        child: VenireDetailMediaView(
          config: const VenireSideDetailConfig(tabsMinWidth: 640),
          pageCount: 3,
          pageLabel: (i) => 'P${i + 1}',
          onPageChanged: onChanged,
          pageBuilder: (_, i, _) => ColoredBox(
            key: ValueKey('page_$i'),
            color: const Color(0xFF808080),
          ),
        ),
      ),
    ),
  ),
);

void main() {
  testWidgets('宽屏 tabs、窄屏 strip，切换后选中页保持', (tester) async {
    var page = 0;
    await tester.pumpWidget(_host(800, (i) => page = i));
    expect(
      find.byKey(const ValueKey('venire_side_detail_tabs')),
      findsOneWidget,
    );

    await tester.tap(find.text('P3'));
    await tester.pumpAndSettle();
    expect(page, 2);

    await tester.pumpWidget(_host(400, (i) => page = i));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire_side_detail_tabs')), findsNothing);
    expect(page, 2);
  });

  testWidgets('键盘左右切页，中间页默认左右露边', (tester) async {
    var page = 0;
    await tester.pumpWidget(_host(800, (i) => page = i));
    await tester.tap(find.text('P1'));
    await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pumpAndSettle();
    expect(page, 1);

    final viewport = tester.getRect(
      find.byKey(const ValueKey('venire_side_detail_carousel')),
    );
    Rect pageRect(int index) =>
        tester.getRect(find.byKey(ValueKey('page_$index')));
    expect(pageRect(1).center.dx, closeTo(viewport.center.dx, 0.5));
    final left = pageRect(0).intersect(viewport).width;
    expect(left, greaterThan(0));
    expect(pageRect(2).intersect(viewport).width, closeTo(left, 0.5));

    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    await tester.pumpAndSettle();
    expect(page, 0);
  });

  testWidgets('多图轮播默认单页滑动，开启按距离翻页后按阈值连续切页', (tester) async {
    Widget buildMedia(VenireCarouselSwipeConfig swipe) => MaterialApp(
      theme: ThemeData(),
      home: Scaffold(
        body: Center(
          child: SizedBox(
            width: 400,
            height: 480,
            child: VenireDetailMediaView(
              config: VenireSideDetailConfig(
                tabsMinWidth: 640,
                carouselSwipe: swipe,
              ),
              pageCount: 10,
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

    await tester.pumpWidget(buildMedia(const VenireCarouselSwipeConfig()));
    await tester.pumpAndSettle();
    expect(find.text('1/10'), findsOneWidget);

    await tester.drag(
      find.byKey(const ValueKey('venire_side_detail_carousel')),
      const Offset(-400, 0),
    );
    await tester.pumpAndSettle();
    expect(find.text('2/10'), findsOneWidget);

    await tester.pumpWidget(
      buildMedia(
        const VenireCarouselSwipeConfig(
          distancePaging: true,
          distancePerPageFraction: 0.25,
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.drag(
      find.byKey(const ValueKey('venire_side_detail_carousel')),
      const Offset(-400, 0),
    );
    await tester.pumpAndSettle();
    expect(find.text('6/10'), findsOneWidget);
  });

  testWidgets('共享外观自定义弹窗支持轮播距离翻页开关、阈值调整与恢复默认', (tester) async {
    VenireSideDetailAppearance? latest;
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(),
        // VenireAdaptiveSheet（venire_design_system）依赖 Flutter 的
        // MaterialLocalizations；material_ui 的 MaterialApp 只提供自己那份，
        // 这里补上 Flutter 委托，避免测试宿主与生产宿主（flutter/material）不一致。
        localizationsDelegates: const [
          flutter_material.DefaultMaterialLocalizations.delegate,
        ],
        home: Scaffold(
          body: Builder(
            builder: (context) => Center(
              child: FilledButton(
                key: const ValueKey('open_customize'),
                onPressed: () => showVenireSideDetailCustomizeSheet(
                  context,
                  initialConfig: const VenireSideDetailConfig(
                    tabsMinWidth: 640,
                  ),
                  initialThumbnailSettings: const VenireThumbnailBarSettings(),
                  onChanged: (next) => latest = next,
                ),
                child: const Text('Open'),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const ValueKey('open_customize')));
    // 弹窗内含实时缩略条预览，存在持续重绘，pumpAndSettle 会超时；用有界 pump。
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));

    final toggle = find.byKey(
      const ValueKey('venire_side_detail_carousel_distance_paging_switch'),
    );
    final slider = find.byKey(
      const ValueKey('venire_side_detail_carousel_distance_threshold_slider'),
    );
    await tester.ensureVisible(toggle);
    expect(toggle, findsOneWidget);
    expect(slider, findsNothing);

    await tester.tap(toggle);
    await tester.pump();

    expect(latest?.config.carouselSwipe.distancePaging, isTrue);
    expect(latest?.config.carouselSwipe.distanceThresholdPercent, 35);
    expect(slider, findsOneWidget);

    await tester.ensureVisible(slider);
    final sliderWidget = tester.widget<VenireSlider>(slider);
    sliderWidget.onChanged!(25);
    await tester.pump();
    expect(latest?.config.carouselSwipe.distanceThresholdPercent, 25);

    await tester.ensureVisible(find.text('恢复默认'));
    await tester.tap(find.text('恢复默认'));
    await tester.pump();

    expect(latest?.config.carouselSwipe.distancePaging, isFalse);
    expect(latest?.config.carouselSwipe.distanceThresholdPercent, 35);
    expect(slider, findsNothing);
  });
}
