import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets(
    'Default frame centers expressive percentage in one wavy ring',
    (tester) async {
      const defaults = VenireImageLoadFrameConfig();
      expect(defaults.enabled, isTrue);
      expect(defaults.showCenterIndicator, isTrue);
      expect(
        defaults.indicatorStyle,
        VenireImageLoadIndicatorStyle.wavyRing,
      );
      expect(defaults.showPercentage, isTrue);

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 180,
                height: 140,
                child: VenireImageLoadFrame(
                  progress: 0.42,
                  style: VenireImageLoadFrameStyle.staticBorder,
                  child: ColoredBox(
                    key: ValueKey('inner_box'),
                    color: Colors.blueGrey,
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      expect(find.byKey(const ValueKey('inner_box')), findsOneWidget);
      final ring = find.byKey(const ValueKey('venire_image_load_wavy_ring'));
      expect(find.byType(M3EProgressIndicator), findsOneWidget);
      final indicator = tester.widget<M3EProgressIndicator>(ring);
      expect(indicator.wavelength, isNotNull);
      expect(indicator.value, 0.42);
      final digits = find.text('42%');
      expect(tester.getCenter(digits), tester.getCenter(ring));
      final label = tester.widget<Text>(digits);
      final suffix = (label.textSpan! as TextSpan).children!.single as TextSpan;
      expect(suffix.text, '%');
      expect(suffix.style!.fontSize, lessThan(label.style!.fontSize!));
      expect(suffix.style!.color, isNot(label.style!.color));
    },
  );

  testWidgets('VenireImageLoadFrameScope controls enabled and indicator styles',
      (tester) async {
    Future<void> pumpWith(
      VenireImageLoadFrameConfig config, {
      double? progress = 0.65,
    }) => tester.pumpWidget(
      MaterialApp(
        home: VenireImageLoadFrameScope(
          config: config,
          child: Center(
            child: SizedBox(
              width: 180,
              height: 140,
              child: VenireImageLoadFrame(
                progress: progress,
                child: const ColoredBox(
                  key: ValueKey('inner_box'),
                  color: Colors.blueGrey,
                ),
              ),
            ),
          ),
        ),
      ),
    );

    // 关闭时直接透传子组件，不叠加 CustomPaint 或进度指示器。
    await pumpWith(const VenireImageLoadFrameConfig(enabled: false));
    expect(find.byKey(const ValueKey('inner_box')), findsOneWidget);
    expect(find.byType(M3ELoadingIndicator), findsNothing);
    expect(find.byType(M3EProgressIndicator), findsNothing);
    expect(
      find.descendant(
        of: find.byType(VenireImageLoadFrame),
        matching: find.byType(CustomPaint),
      ),
      findsNothing,
    );

    // 切换为循环形状指示器 + 关闭百分比。
    await pumpWith(
      const VenireImageLoadFrameConfig(
        enabled: true,
        style: VenireImageLoadFrameStyle.staticBorder,
        showCenterIndicator: true,
        indicatorStyle: VenireImageLoadIndicatorStyle.morphShape,
        showPercentage: false,
      ),
    );
    expect(find.byType(M3ELoadingIndicator), findsOneWidget);
    expect(find.text('65%'), findsNothing);

    // 切换为仅波浪进度条 + 百分比。
    await pumpWith(
      const VenireImageLoadFrameConfig(
        enabled: true,
        style: VenireImageLoadFrameStyle.staticBorder,
        showCenterIndicator: true,
        indicatorStyle: VenireImageLoadIndicatorStyle.wavyBar,
        showPercentage: true,
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_image_load_wavy_indicator')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_image_load_circular_indicator')),
      findsNothing,
    );
    expect(find.text('65%'), findsOneWidget);

    // 切换为仅环形进度条 + 百分比。
    await pumpWith(
      const VenireImageLoadFrameConfig(
        enabled: true,
        style: VenireImageLoadFrameStyle.staticBorder,
        showCenterIndicator: true,
        indicatorStyle: VenireImageLoadIndicatorStyle.circularRing,
        showPercentage: true,
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_image_load_circular_indicator')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_image_load_wavy_indicator')),
      findsNothing,
    );
    expect(find.text('65%'), findsOneWidget);
  });

  testWidgets('Explicit widget parameters override VenireImageLoadFrameScope', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: VenireImageLoadFrameScope(
          config: VenireImageLoadFrameConfig(
            enabled: false,
            showCenterIndicator: false,
          ),
          child: SizedBox(
            width: 180,
            height: 140,
            child: VenireImageLoadFrame(
              enabled: true,
              style: VenireImageLoadFrameStyle.staticBorder,
              showCenterIndicator: true,
              indicatorStyle: VenireImageLoadIndicatorStyle.morphShape,
              showPercentage: true,
              progress: 0.75,
              child: SizedBox.expand(),
            ),
          ),
        ),
      ),
    );

    expect(find.byType(M3ELoadingIndicator), findsOneWidget);
    expect(find.text('75%'), findsOneWidget);
  });

  testWidgets('Legacy double indicator remains selectable',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Center(
            child: VenireImageLoadProgressBadge(
              progress: 0.88,
              indicatorStyle: VenireImageLoadIndicatorStyle.wavyAndCircularPercent,
            ),
          ),
        ),
      ),
    );

    expect(
      find.byKey(const ValueKey('venire_image_load_circular_indicator')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire_image_load_wavy_indicator')),
      findsOneWidget,
    );
    expect(find.text('88%'), findsOneWidget);
  });

  testWidgets('Corner badge follows progress and reduced motion', (tester) async {
    Future<void> pump(double? value, {bool animate = true}) =>
        tester.pumpWidget(MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: !animate),
            child: Center(
              child: SizedBox(
                width: 200,
                height: 120,
                child: VenireImageLoadFrame(
                  enabled: false,
                  showBadgeWhenDisabled: true,
                  progress: value,
                  child: const SizedBox.expand(),
                ),
              ),
            ),
          ),
        ));
    final ring = find.byKey(const ValueKey('venire_image_load_wavy_ring'));
    final digits = find.byKey(const ValueKey('venire_image_load_percent_text'));
    for (final value in [null, double.nan, double.infinity]) {
      await pump(value);
      expect(tester.widget<M3EProgressIndicator>(ring).value, isNull);
      expect(digits, findsNothing);
      expect(find.text('--%'), findsNothing);
    }
    await pump(0.25);
    expect(tester.getCenter(find.text('25%')), tester.getCenter(ring));
    final frame = tester.getRect(find.byType(VenireImageLoadFrame));
    final badge = tester.getRect(find.byType(VenireImageLoadProgressBadge));
    expect(badge.bottomRight, frame.bottomRight - const Offset(10, 10));
    await pump(0.75);
    await tester.pump(const Duration(milliseconds: 60));
    final span = tester.widget<Text>(digits).textSpan!;
    final intermediate = int.parse(span.toPlainText().replaceAll('%', ''));
    expect(intermediate, inExclusiveRange(25, 75));
    await pump(0.93, animate: false);
    expect(find.text('93%'), findsOneWidget);
    expect(TickerMode.valuesOf(tester.element(ring)).enabled, isFalse);
    await pump(1.2);
    expect(find.text('100%'), findsOneWidget);
    await pump(-1);
    expect(find.text('0%'), findsOneWidget);
  });
}
