import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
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
}
