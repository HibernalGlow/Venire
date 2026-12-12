import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('VenireImageLoadFrameScope controls enabled and center indicator',
      (tester) async {
    Future<void> pumpWith(VenireImageLoadFrameConfig config) =>
        tester.pumpWidget(
          MaterialApp(
            home: VenireImageLoadFrameScope(
              config: config,
              child: const Center(
                child: SizedBox(
                  width: 120,
                  height: 120,
                  child: VenireImageLoadFrame(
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

    // 关闭时直接透传子组件，不叠加 CustomPaint 或 M3ELoadingIndicator。
    await pumpWith(const VenireImageLoadFrameConfig(enabled: false));
    expect(find.byKey(const ValueKey('inner_box')), findsOneWidget);
    expect(find.byType(M3ELoadingIndicator), findsNothing);
    expect(
      find.descendant(
        of: find.byType(VenireImageLoadFrame),
        matching: find.byType(CustomPaint),
      ),
      findsNothing,
    );

    // 开启 + 静态描边 + 中心指示器。
    await pumpWith(
      const VenireImageLoadFrameConfig(
        enabled: true,
        style: VenireImageLoadFrameStyle.staticBorder,
        showCenterIndicator: true,
      ),
    );
    expect(find.byKey(const ValueKey('inner_box')), findsOneWidget);
    expect(find.byType(M3ELoadingIndicator), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(VenireImageLoadFrame),
        matching: find.byType(CustomPaint),
      ),
      findsOneWidget,
    );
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
            width: 120,
            height: 120,
            child: VenireImageLoadFrame(
              enabled: true,
              style: VenireImageLoadFrameStyle.staticBorder,
              showCenterIndicator: true,
              child: SizedBox.expand(),
            ),
          ),
        ),
      ),
    );

    expect(find.byType(M3ELoadingIndicator), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(VenireImageLoadFrame),
        matching: find.byType(CustomPaint),
      ),
      findsOneWidget,
    );
  });
}
