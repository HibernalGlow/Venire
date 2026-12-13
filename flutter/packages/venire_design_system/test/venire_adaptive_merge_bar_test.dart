import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  Widget wrap(double width, Widget child) {
    return MaterialApp(
      home: Scaffold(
        body: Align(
          alignment: Alignment.topLeft,
          child: SizedBox(width: width, child: child),
        ),
      ),
    );
  }

  group('VenireAdaptiveMergeBar', () {
    testWidgets('A long title yields to tabs until its minimum width', (
      tester,
    ) async {
      const bar = VenireAdaptiveMergeBar(
        leading: Text(
          'A long workspace name',
          key: ValueKey('title'),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        primary: SizedBox(key: ValueKey('tabs'), width: 120, height: 40),
        secondary: SizedBox(key: ValueKey('actions'), width: 80, height: 40),
        trailing: SizedBox(key: ValueKey('menu'), width: 40, height: 44),
      );
      Rect rect(String id) => tester.getRect(find.byKey(ValueKey(id)));
      // 72 + 120 + 80 + 40 + three 8dp gaps.
      for (final width in [336.0, 335.0, 336.0]) {
        await tester.pumpWidget(wrap(width, bar));
        expect(rect('menu').right, width);
        expect(rect('actions').right + 8, rect('menu').left);
        expect(rect('title').center.dy, rect('menu').center.dy);
        if (width == 336) {
          expect(rect('title').width, 72);
          expect(rect('tabs').center.dy, rect('menu').center.dy);
          expect(rect('tabs').right + 8, rect('actions').left);
        } else {
          expect(rect('tabs').top, rect('menu').bottom + 8);
        }
      }
    });

    testWidgets('实测宽度足够时自动合并为单行（不再受 480dp 硬编码断点限制）', (tester) async {
      await tester.pumpWidget(
        wrap(
          440,
          VenireAdaptiveMergeBar(
            leading: const SizedBox(
              key: ValueKey('leading'),
              width: 80,
              height: 36,
            ),
            primary: const SizedBox(
              key: ValueKey('primary'),
              width: 150,
              height: 38,
            ),
            secondary: const SizedBox(
              key: ValueKey('secondary'),
              width: 120,
              height: 38,
            ),
            trailing: const SizedBox(
              key: ValueKey('trailing'),
              width: 38,
              height: 38,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final rL = tester.getRect(find.byKey(const ValueKey('leading')));
      final rP = tester.getRect(find.byKey(const ValueKey('primary')));
      final rS = tester.getRect(find.byKey(const ValueKey('secondary')));
      final rT = tester.getRect(find.byKey(const ValueKey('trailing')));

      // 所有四组控件位于同一水平中心线，且整体高度仅为单行高度 38dp。
      expect((rL.center.dy - rP.center.dy).abs(), lessThanOrEqualTo(0.5));
      expect((rP.center.dy - rS.center.dy).abs(), lessThanOrEqualTo(0.5));
      expect((rS.center.dy - rT.center.dy).abs(), lessThanOrEqualTo(0.5));
      expect(rL.right, lessThan(rP.left));
      expect(rP.right, lessThan(rS.left));
      expect(rS.right, lessThan(rT.left));
      expect(rT.right, closeTo(440, 0.5));
    });

    testWidgets('宽度真正不足时自动拆行，且标题与动作组对齐在第一行无跨行悬空错位', (tester) async {
      await tester.pumpWidget(
        wrap(
          300,
          VenireAdaptiveMergeBar(
            leading: const SizedBox(
              key: ValueKey('leading'),
              width: 90,
              height: 32,
            ),
            primary: const SizedBox(
              key: ValueKey('primary'),
              width: 180,
              height: 38,
            ),
            secondary: const SizedBox(
              key: ValueKey('secondary'),
              width: 130,
              height: 38,
            ),
            runSpacing: 8,
          ),
        ),
      );
      await tester.pumpAndSettle();

      final rL = tester.getRect(find.byKey(const ValueKey('leading')));
      final rS = tester.getRect(find.byKey(const ValueKey('secondary')));
      final rP = tester.getRect(find.byKey(const ValueKey('primary')));

      // 行 1：leading 与 secondary 垂直居中对齐；行 2：primary 位于下方。
      expect((rL.center.dy - rS.center.dy).abs(), lessThanOrEqualTo(0.5));
      expect(rP.top, closeTo(rS.bottom + 8, 0.5));
      expect(rP.left, closeTo(0, 0.5));
      expect(rS.right, closeTo(300, 0.5));
    });

    testWidgets('完全兼容内部含 LayoutBuilder 的 ConnectedButtonGroup', (tester) async {
      await tester.pumpWidget(
        wrap(
          460,
          VenireAdaptiveMergeBar(
            leading: const Text('Pawchive', key: ValueKey('title')),
            primary: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: ConnectedButtonGroup.singleSelect<int>(
                size: ConnectedButtonSize.s,
                height: 38,
                displayMode: ConnectedButtonDisplayMode.iconOnly,
                selected: 0,
                options: const [
                  ConnectedButtonOption(
                    value: 0,
                    icon: GlyphIcon(AppGlyphs.clock, size: 17),
                    label: Text('最新'),
                  ),
                  ConnectedButtonOption(
                    value: 1,
                    icon: GlyphIcon(AppGlyphs.calendar, size: 17),
                    label: Text('日榜'),
                  ),
                  ConnectedButtonOption(
                    value: 2,
                    icon: GlyphIcon(AppGlyphs.calendar, size: 17),
                    label: Text('周榜'),
                  ),
                ],
                onChanged: (_) {},
              ),
            ),
            secondary: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: ConnectedButtonGroup(
                size: ConnectedButtonSize.s,
                height: 38,
                autoOverflow: true,
                items: [
                  ConnectedButtonItem(
                    icon: const GlyphIcon(AppGlyphs.apps, size: 17),
                    onPressed: () {},
                  ),
                  ConnectedButtonItem(
                    icon: const GlyphIcon(AppGlyphs.refresh, size: 17),
                    onPressed: () {},
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final barRect = tester.getRect(find.byType(VenireAdaptiveMergeBar));
      // 单行合并高度应 <= 42dp（而不是拆两行后的 ~84dp）。
      expect(barRect.height, lessThanOrEqualTo(42));
    });
  });
}
