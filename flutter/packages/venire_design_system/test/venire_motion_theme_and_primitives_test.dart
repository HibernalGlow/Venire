import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('VenireMotionTheme & VenireTheme 自动注入', () {
    test('VenireTheme.build 自动挂载 VenireMotionTheme 与全平台 PageTransitionsTheme', () {
      final theme = VenireTheme.build(
        brightness: Brightness.light,
        motionTier: VenireMotionTier.standard,
      );

      final motion = theme.extension<VenireMotionTheme>();
      expect(motion, isNotNull);
      expect(motion!.tier, VenireMotionTier.standard);
      expect(motion.enableSpatial, isTrue);
      expect(motion.enableElasticPress, isFalse);

      final builders = theme.pageTransitionsTheme.builders;
      expect(
        builders[TargetPlatform.android],
        isA<VenirePredictiveBackPageTransitionsBuilder>(),
      );
      expect(
        builders[TargetPlatform.iOS],
        isA<VenirePageTransitionsBuilder>(),
      );
      expect(
        builders[TargetPlatform.macOS],
        isA<VenirePageTransitionsBuilder>(),
      );
      expect(
        builders[TargetPlatform.windows],
        isA<VenirePageTransitionsBuilder>(),
      );
      expect(
        builders[TargetPlatform.linux],
        isA<VenirePageTransitionsBuilder>(),
      );
    });

    testWidgets('VenireMotionTheme.of 同步响应 VenireMotionScope 与无障碍降级', (
      tester,
    ) async {
      late VenireMotionTheme resolvedRich;
      late VenireMotionTheme resolvedReduced;
      late VenireMotionTheme resolvedOff;
      late Duration spatialRich;
      late Duration spatialReduced;
      late Duration spatialOff;

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Column(
            children: [
              Builder(
                builder: (context) {
                  resolvedRich = VenireMotionTheme.of(context);
                  spatialRich = resolvedRich.effectiveSpatial(context);
                  return const SizedBox.shrink();
                },
              ),
              VenireMotionScope(
                tier: VenireMotionTier.reduced,
                child: Builder(
                  builder: (context) {
                    resolvedReduced = VenireMotionTheme.of(context);
                    spatialReduced = resolvedReduced.effectiveSpatial(context);
                    return const SizedBox.shrink();
                  },
                ),
              ),
              VenireMotionScope(
                tier: VenireMotionTier.off,
                child: Builder(
                  builder: (context) {
                    resolvedOff = VenireMotionTheme.of(context);
                    spatialOff = resolvedOff.effectiveSpatial(context);
                    return const SizedBox.shrink();
                  },
                ),
              ),
            ],
          ),
        ),
      );

      expect(resolvedRich.tier, VenireMotionTier.rich);
      expect(spatialRich, const Duration(milliseconds: 280));
      expect(resolvedReduced.tier, VenireMotionTier.reduced);
      expect(spatialReduced, const Duration(milliseconds: 180));
      expect(resolvedOff.tier, VenireMotionTier.off);
      expect(spatialOff, Duration.zero);
    });
  });

  group('三大动效基座组件', () {
    testWidgets('VenireInteractiveSurface 在 rich 档挂载弹性按压，低档零开销', (
      tester,
    ) async {
      var tapped = false;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: VenireInteractiveSurface(
              onTap: () => tapped = true,
              child: const Text('Card'),
            ),
          ),
        ),
      );

      expect(find.byType(VenireElasticPress), findsOneWidget);
      await tester.tap(find.text('Card'));
      await tester.pumpAndSettle();
      expect(tapped, isTrue);

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.light,
            motionTier: VenireMotionTier.standard,
          ),
          home: Scaffold(
            body: VenireInteractiveSurface(
              onTap: () {},
              child: const Text('CardStandard'),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(VenireElasticPress), findsNothing);
    });

    testWidgets('VenireSelectablePill 在未选/选中态间切换 12dp <-> 24dp 超椭圆圆角', (
      tester,
    ) async {
      var selected = false;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) => VenireSelectablePill(
                selected: selected,
                label: 'Filter',
                icon: Icons.filter_list_rounded,
                onTap: () => setState(() => selected = !selected),
              ),
            ),
          ),
        ),
      );

      RoundedSuperellipseBorder readShape() {
        final container = tester.widget<AnimatedContainer>(
          find.descendant(
            of: find.byType(VenireSelectablePill),
            matching: find.byType(AnimatedContainer),
          ),
        );
        final dec = container.decoration! as ShapeDecoration;
        return dec.shape as RoundedSuperellipseBorder;
      }

      expect(readShape().borderRadius, BorderRadius.circular(12));
      await tester.tap(find.text('Filter'));
      await tester.pumpAndSettle();
      expect(readShape().borderRadius, BorderRadius.circular(24));
    });

    testWidgets('VenireStateSwitcher 在 rich 走 PageTransitionSwitcher，在 off 直出', (
      tester,
    ) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: const VenireStateSwitcher(
            child: Text('A', key: ValueKey('a')),
          ),
        ),
      );
      expect(find.byType(PageTransitionSwitcher), findsOneWidget);

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.light,
            motionTier: VenireMotionTier.off,
          ),
          home: const VenireStateSwitcher(
            child: Text('B', key: ValueKey('b')),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(PageTransitionSwitcher), findsNothing);
      expect(find.text('B'), findsOneWidget);
    });

    testWidgets('showVenireOverlay 在 rich 与 off 档位均可正常弹出与关闭', (
      tester,
    ) async {
      for (final tier in [VenireMotionTier.rich, VenireMotionTier.off]) {
        await tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(
              brightness: Brightness.light,
              motionTier: tier,
            ),
            home: Scaffold(
              body: Builder(
                builder: (context) => FilledButton(
                  onPressed: () => showVenireOverlay<void>(
                    context: context,
                    builder: (overlayContext) => Material(
                      child: TextButton(
                        onPressed: () => Navigator.of(overlayContext).pop(),
                        child: Text('Overlay_${tier.name}'),
                      ),
                    ),
                  ),
                  child: const Text('Open'),
                ),
              ),
            ),
          ),
        );

        await tester.tap(find.text('Open'));
        await tester.pumpAndSettle();
        expect(find.text('Overlay_${tier.name}'), findsOneWidget);

        await tester.tap(find.text('Overlay_${tier.name}'));
        await tester.pumpAndSettle();
        expect(find.text('Overlay_${tier.name}'), findsNothing);
      }
    });
  });
}
