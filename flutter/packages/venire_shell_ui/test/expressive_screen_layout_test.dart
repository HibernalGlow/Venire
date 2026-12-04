import 'dart:ui' show DisplayFeature, DisplayFeatureState, DisplayFeatureType;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  group('resolveExpressiveLayoutMetrics 断点与铰链求解', () {
    test('手机窄屏（<600dp）返回 compact、隐藏侧栏并展示悬浮底栏', () {
      final layout = resolveExpressiveLayoutMetrics(
        viewportSize: const Size(412, 892),
        hasNavigationRail: true,
        hasFloatingBottomBar: true,
        hasSupportingPane: true,
      );

      expect(layout.formFactor, ExpressiveFormFactor.compact);
      expect(layout.showNavigationRail, isFalse);
      expect(layout.showFloatingBottomBar, isTrue);
      expect(layout.showDualPane, isFalse);
      expect(layout.outerGutter, ExpressiveLayoutRhythm.standard.compactGutter);
    });

    test('桌面宽屏（>=1440dp）返回 desktop、展示侧栏与主副双栏', () {
      final layout = resolveExpressiveLayoutMetrics(
        viewportSize: const Size(1440, 900),
        hasNavigationRail: true,
        hasFloatingBottomBar: true,
        hasSupportingPane: true,
        fixedSecondaryPaneWidth: 380,
      );

      expect(layout.formFactor, ExpressiveFormFactor.desktop);
      expect(layout.showNavigationRail, isTrue);
      expect(layout.showFloatingBottomBar, isFalse);
      expect(layout.showDualPane, isTrue);
      expect(layout.secondaryPaneWidth, 380);
      expect(layout.outerGutter, ExpressiveLayoutRhythm.standard.desktopGutter);
    });

    test('折叠屏垂直铰链触发 foldable 形态并避让物理折痕分屏', () {
      const hinge = DisplayFeature(
        bounds: Rect.fromLTWH(410, 0, 20, 880),
        type: DisplayFeatureType.hinge,
        state: DisplayFeatureState.postureHalfOpened,
      );
      final layout = resolveExpressiveLayoutMetrics(
        viewportSize: const Size(840, 880),
        displayFeatures: const [hinge],
        hasNavigationRail: true,
        hasSupportingPane: true,
      );

      expect(layout.formFactor, ExpressiveFormFactor.foldable);
      expect(layout.hasVerticalHinge, isTrue);
      expect(layout.showDualPane, isTrue);
      expect(layout.paneGap, 20);
      expect(layout.primaryPaneWidth, greaterThan(350));

      final summary = layout.toBlueprintSummary(
        screenTitle: 'Rossi / Ptilo',
        hasTopBar: true,
        hasSupportingPane: true,
        hasFab: true,
      );
      expect(summary, contains('HingeAwareSplit'));
      expect(summary, contains('Layout Rhythm:'));
    });
  });

  group('ExpressiveScreenLayout Widget 适配验证', () {
    Widget buildHarness(Size size) {
      return MediaQuery(
        data: MediaQueryData(size: size),
        child: MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.dark,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: ExpressiveScreenLayout(
            navigationRail: const SizedBox(width: 72, child: Text('NAV_RAIL')),
            topBar: const Text('TOP_BAR'),
            body: Builder(
              builder: (context) => Text(
                'PRIMARY:${context.expressiveLayout.formFactor.name}',
              ),
            ),
            supportingPane: const Text('SUPPORTING_PANE'),
            floatingBottomBar: const Text('FLOATING_BOTTOM'),
            floatingActionButton: const Text('FAB_SLOT'),
          ),
        ),
      );
    }

    testWidgets('窄屏仅渲染主栏与底部悬浮栏', (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      await tester.pumpWidget(buildHarness(const Size(390, 844)));
      await tester.pumpAndSettle();

      expect(find.text('PRIMARY:compact'), findsOneWidget);
      expect(find.text('FLOATING_BOTTOM'), findsOneWidget);
      expect(find.text('NAV_RAIL'), findsNothing);
      expect(find.text('SUPPORTING_PANE'), findsNothing);
    });

    testWidgets('宽屏渲染左侧轨与主副双栏并隐藏移动端底栏', (tester) async {
      tester.view.physicalSize = const Size(1440, 900);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      await tester.pumpWidget(buildHarness(const Size(1440, 900)));
      await tester.pumpAndSettle();

      expect(find.text('PRIMARY:desktop'), findsOneWidget);
      expect(find.text('NAV_RAIL'), findsOneWidget);
      expect(find.text('SUPPORTING_PANE'), findsOneWidget);
      expect(find.text('FLOATING_BOTTOM'), findsNothing);
    });
  });
}
