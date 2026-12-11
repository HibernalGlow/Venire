import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

Widget _host(VenireDetailTabsPlacement placement, {Widget Function(BuildContext, Widget, Widget)? slot}) => MaterialApp(
  home: Scaffold(
    body: Center(
      child: SizedBox(
        width: 800,
        height: 480,
        child: VenireDetailMediaView(
          config: VenireSideDetailConfig(tabsMinWidth: 640, tabsPlacement: placement),
          pageCount: 3,
          pageLabel: (i) => 'P${i + 1}',
          outsideTabsBuilder: slot,
          pageBuilder: (_, i, _) => ColoredBox(key: ValueKey('page_$i'), color: const Color(0xFF808080)),
        ),
      ),
    ),
  ),
);

void main() {
  testWidgets('overlay：标签在图片区内部，不额外占行', (tester) async {
    await tester.pumpWidget(_host(VenireDetailTabsPlacement.overlay));
    final tabs = tester.getRect(find.byKey(const ValueKey('venire_side_detail_tabs')));
    final carousel = tester.getRect(find.byKey(const ValueKey('venire_side_detail_carousel')));
    expect(carousel.contains(tabs.topLeft), isTrue);
    expect(carousel.contains(tabs.bottomRight - const Offset(1, 1)), isTrue);
  });

  testWidgets('outside 默认：标签在图片下方', (tester) async {
    await tester.pumpWidget(_host(VenireDetailTabsPlacement.outside));
    final tabs = tester.getRect(find.byKey(const ValueKey('venire_side_detail_tabs')));
    final carousel = tester.getRect(find.byKey(const ValueKey('venire_side_detail_carousel')));
    expect(tabs.top, greaterThanOrEqualTo(carousel.bottom));
    expect(find.byKey(const ValueKey('venire_side_detail_tabs_overlay')), findsNothing);
  });

  testWidgets('outside 插槽：宿主接管标签位置且切页仍生效', (tester) async {
    await tester.pumpWidget(_host(
      VenireDetailTabsPlacement.outside,
      slot: (ctx, media, tabs) => Column(children: [KeyedSubtree(key: const ValueKey('host_slot'), child: tabs), Expanded(child: media)]),
    ));
    expect(find.descendant(of: find.byKey(const ValueKey('host_slot')), matching: find.byKey(const ValueKey('venire_side_detail_tabs'))), findsOneWidget);
    await tester.tap(find.text('P2'));
    await tester.pumpAndSettle();
    expect(find.text('2/3'), findsOneWidget);
  });
}
