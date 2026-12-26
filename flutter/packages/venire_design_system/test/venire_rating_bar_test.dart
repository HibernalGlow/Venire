// VenireTheme and its hosts still use Flutter SDK ThemeData.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test(
    'formatVenireRating and coordinate mapping follow Yoin 0.0-10.0 rules',
    () {
      expect(formatVenireRating(null), isNull);
      expect(formatVenireRating(0.0), '0.0');
      expect(formatVenireRating(8.64), '8.6');
      expect(formatVenireRating(10.0), '10');
      expect(formatVenireRating(12.5), '10');
      expect(venireRatingAtVertical(0, 100), 10.0);
      expect(venireRatingAtVertical(50, 100), 5.0);
      expect(venireRatingAtVertical(100, 100), 0.0);
      expect(venireRatingAtHorizontal(0, 200), 0.0);
      expect(venireRatingAtHorizontal(172, 200), 8.6);
      expect(venireRatingAtHorizontal(200, 200), 10.0);
    },
  );

  testWidgets(
    'VenireVerticalRatingColumn drags to commit and drags to Cookie9 clear slot',
    (tester) async {
      double? committed;
      var cleared = 0;

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.dark),
          home: Scaffold(
            body: Center(
              child: StatefulBuilder(
                builder: (context, setState) => VenireVerticalRatingColumn(
                  rating: committed,
                  width: 48,
                  height: 160,
                  clearSize: 40,
                  clearGap: 8,
                  onCommit: (score) => setState(() => committed = score),
                  onClear: () => setState(() {
                    cleared++;
                    committed = null;
                  }),
                ),
              ),
            ),
          ),
        ),
      );

      final bar = find.byKey(const ValueKey('venire_vertical_rating_bar'));
      final rect = tester.getRect(bar);

      // Drag to 25% from top -> 7.5
      final g1 = await tester.startGesture(
        Offset(rect.center.dx, rect.center.dy),
      );
      await g1.moveTo(Offset(rect.center.dx, rect.top + rect.height * 0.25));
      await tester.pump();
      await g1.up();
      await tester.pumpAndSettle();
      expect(committed, 7.5);
      expect(
        find.byKey(const ValueKey('venire_rating_clear_badge')),
        findsOneWidget,
      );

      // Drag from bar down onto clear badge -> clears score
      final clearRect = tester.getRect(
        find.byKey(const ValueKey('venire_rating_clear_badge')),
      );
      final g2 = await tester.startGesture(
        Offset(rect.center.dx, rect.center.dy),
      );
      await g2.moveTo(clearRect.center);
      await tester.pump();
      final clearMaterial = tester.widget<Material>(
        find.byKey(const ValueKey('venire_rating_clear_badge')),
      );
      expect(clearMaterial.shape, isA<VenireEntityShapeBorder>());
      expect(
        (clearMaterial.shape as VenireEntityShapeBorder).kind,
        M3EShapeKind.cookie9Sided,
      );
      await g2.up();
      await tester.pumpAndSettle();
      expect(cleared, 1);
      expect(committed, isNull);
    },
  );

  testWidgets(
    'VenireHorizontalRatingBar commits score and clears via clear badge',
    (tester) async {
      double? score = 6.0;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(24),
              child: StatefulBuilder(
                builder: (context, setState) => VenireHorizontalRatingBar(
                  rating: score,
                  onCommit: (v) => setState(() => score = v),
                  onClear: () => setState(() => score = null),
                ),
              ),
            ),
          ),
        ),
      );

      final bar = find.byKey(const ValueKey('venire_horizontal_rating_bar'));
      final rect = tester.getRect(bar);
      await tester.tapAt(Offset(rect.left + rect.width * 0.85, rect.center.dy));
      await tester.pumpAndSettle();
      expect(score, 8.5);

      await tester.tap(find.byKey(const ValueKey('venire_rating_clear_badge')));
      await tester.pumpAndSettle();
      expect(score, isNull);
    },
  );

  testWidgets(
    'VenireScoreCookieBadge renders Cookie12 when rated and hides when unrated by default',
    (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: const Scaffold(
            body: Column(
              children: [
                VenireScoreCookieBadge(rating: null),
                VenireScoreCookieBadge(rating: 9.4),
                VenireScoreCookieBadge(
                  rating: null,
                  showUnratedPlaceholder: true,
                ),
              ],
            ),
          ),
        ),
      );

      expect(find.text('9.4'), findsOneWidget);
      final rated = tester.widget<Material>(
        find.byKey(const ValueKey('venire_score_cookie_badge_rated')),
      );
      expect(
        (rated.shape as VenireEntityShapeBorder).kind,
        M3EShapeKind.cookie12Sided,
      );
      expect(
        find.byKey(const ValueKey('venire_score_cookie_badge_unrated')),
        findsOneWidget,
      );
    },
  );
}
