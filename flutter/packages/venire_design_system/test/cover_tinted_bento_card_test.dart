import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets(
    'renders cover-tinted Bento card with Cookie12 rank badge and Glyph Connected Group',
    (tester) async {
      var cardTapped = 0;
      var shareTapped = 0;
      var likeTapped = 0;

      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.from(
            colorScheme: ColorScheme.fromSeed(
              seedColor: const Color(0xFF5D7A44),
            ),
          ),
          home: Scaffold(
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: VenireCoverTintedBentoCard(
                variant: VenireCoverTintedBentoVariant.rankHero,
                coverSeedColor: const Color(0xFFE86655),
                rankBadgeText: '1',
                durationBadgeText: '05:06',
                title: 'Noodle Street Episode 1',
                subtitle: 'Creator Studio',
                metrics: const [Text('3.7M views'), Text('332K likes')],
                cover: const ColoredBox(color: Color(0xFF2E5B75)),
                onTap: () => cardTapped++,
                actions: [
                  VenireCoverTintedBentoAction(
                    icon: const GlyphIcon(AppGlyphs.export, size: 16),
                    label: 'Share',
                    onPressed: () => shareTapped++,
                  ),
                  VenireCoverTintedBentoAction(
                    icon: const GlyphIcon(AppGlyphs.checkCircle, size: 16),
                    label: '27',
                    selected: true,
                    onPressed: () => likeTapped++,
                  ),
                ],
              ),
            ),
          ),
        ),
      );

      expect(find.text('1'), findsOneWidget);
      expect(find.text('05:06'), findsOneWidget);
      expect(find.text('Noodle Street Episode 1'), findsOneWidget);
      expect(find.byType(ConnectedButtonGroup), findsOneWidget);
      expect(find.byType(GlyphIcon), findsNWidgets(2));

      await tester.tap(find.text('Share'));
      await tester.pump();
      expect(shareTapped, 1);

      await tester.tap(find.text('27'));
      await tester.pump();
      expect(likeTapped, 1);

      await tester.tap(find.text('Noodle Street Episode 1'));
      await tester.pump();
      expect(cardTapped, 1);
    },
  );

  testWidgets('uses VenireDesktopStateLayer when inside VenireDesktopFeelScope', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: VenireDesktopFeelScope(
          enabled: true,
          child: Scaffold(
            body: VenireCoverTintedBentoCard(
              variant: VenireCoverTintedBentoVariant.rankSubCard,
              coverSeedColor: const Color(0xFF2B8CEE),
              rankBadgeText: '2',
              title: 'Desktop Tinted Card',
              cover: const ColoredBox(color: Color(0xFF3E5BA9)),
              onTap: () {},
            ),
          ),
        ),
      ),
    );

    expect(find.byType(VenireDesktopStateLayer), findsOneWidget);
  });
}
