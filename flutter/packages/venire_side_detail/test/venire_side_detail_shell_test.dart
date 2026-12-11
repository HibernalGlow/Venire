import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

Widget _wrap(Widget child) => MaterialApp(
  theme: ThemeData(),
  home: Scaffold(body: child),
);

void main() {
  testWidgets('同页数切换 mediaKey 时按 initialPage 重置当前页', (tester) async {
    Widget buildFor(String mediaKey, int initialPage) => _wrap(
      Center(
        child: SizedBox(
          width: 400,
          height: 480,
          child: VenireDetailMediaView(
            key: const ValueKey('reused_pager'),
            mediaKey: mediaKey,
            initialPage: initialPage,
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
    );

    await tester.pumpWidget(buildFor('work_A', 0));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_thumb_2')));
    await tester.pumpAndSettle();
    expect(find.text('3/3'), findsOneWidget);

    await tester.pumpWidget(buildFor('work_B', 0));
    await tester.pumpAndSettle();
    expect(find.text('1/3'), findsOneWidget);
  });

  testWidgets('VenireSideDetailShell 单标签隐藏标签条、多标签内嵌显示并支持切换与关闭', (
    tester,
  ) async {
    String? selected;
    String? closed;

    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [VenireSideDetailTab(id: 'a', label: '作品 A')],
          activeTabId: 'a',
          onSelectTab: (id) => selected = id,
          body: const Text('BODY'),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_embedded_tab_strip')),
      findsNothing,
    );
    expect(find.text('BODY'), findsOneWidget);

    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '作品 A', closable: true),
            VenireSideDetailTab(id: 'b', label: '作品 B', closable: true),
          ],
          activeTabId: 'a',
          onSelectTab: (id) => selected = id,
          onCloseTab: (id) => closed = id,
          body: const Text('BODY'),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_embedded_tab_strip')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_tab_b')));
    expect(selected, 'b');
    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_tab_close_a')),
    );
    expect(closed, 'a');
  });
}
