import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('AnimatedGlyphIcon 在未选中描边与选中实心之间平滑过渡', (tester) async {
    Widget buildHost({required bool filled}) => MaterialApp(
      home: Scaffold(
        body: Center(
          child: AnimatedGlyphIcon(
            AppGlyphs.heart,
            filled: filled,
            size: 22,
            color: const Color(0xFF123456),
          ),
        ),
      ),
    );

    double currentFill() =>
        tester.widget<GlyphIcon>(find.byType(GlyphIcon)).fill!;

    await tester.pumpWidget(buildHost(filled: false));
    await tester.pumpAndSettle();
    expect(currentFill(), 0.0);

    await tester.pumpWidget(buildHost(filled: true));
    await tester.pump(const Duration(milliseconds: 100));
    expect(currentFill(), greaterThan(0.0));
    expect(currentFill(), lessThan(1.0));

    await tester.pumpAndSettle();
    expect(currentFill(), 1.0);

    await tester.pumpWidget(buildHost(filled: false));
    await tester.pumpAndSettle();
    expect(currentFill(), 0.0);
  });

  testWidgets('VenireGlyphIcon 按选中态渲染未选中描边与选中填充', (tester) async {
    const navIcon = VenireGlyphIcon(AppGlyphs.leaderboard);

    await tester.pumpWidget(
      MaterialApp(
        home: VenireMotionScope(
          tier: VenireMotionTier.off,
          child: Scaffold(
            body: Row(
              children: [
                navIcon.resolve(selected: false, size: 24, color: Colors.black),
                navIcon.resolve(selected: true, size: 24, color: Colors.black),
              ],
            ),
          ),
        ),
      ),
    );

    final icons = tester.widgetList<GlyphIcon>(find.byType(GlyphIcon)).toList();
    expect(icons, hasLength(2));
    expect(icons[0].glyph, same(AppGlyphs.leaderboard));
    expect(icons[0].fill, 0.0);
    expect(icons[1].glyph, same(AppGlyphs.leaderboard));
    expect(icons[1].fill, 1.0);
  });
}
