import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets(
    'Default VenireImageLoadFrameConfig renders wavy bar, circular ring, and percentage',
    (tester) async {
      const defaults = VenireImageLoadFrameConfig();
      expect(defaults.enabled, isTrue);
      expect(defaults.showCenterIndicator, isTrue);
      expect(
        defaults.indicatorStyle,
        VenireImageLoadIndicatorStyle.wavyAndCircularPercent,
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
      expect(
        find.byKey(const ValueKey('venire_image_load_circular_indicator')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('venire_image_load_wavy_indicator')),
        findsOneWidget,
      );
      expect(find.text('42%'), findsOneWidget);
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

  testWidgets('VenireImageLoadProgressBadge renders wavy, circular, and percent',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Center(
            child: VenireImageLoadProgressBadge(progress: 0.88),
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
}
