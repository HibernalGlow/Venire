import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_shapes/venire_shapes.dart';

void main() {
  test('VenireShapeTokens 全部使用 RoundedSuperellipseBorder', () {
    expect(VenireShapeTokens.islandShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapeTokens.cardShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapeTokens.stackCardShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapeTokens.pillShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapeTokens.all(20), isA<RoundedSuperellipseBorder>());
    expect(VenireShapeTokens.verticalTop(32), isA<RoundedSuperellipseBorder>());
  });

  test('VenireShapeConfig 按表面与触发策略解析几何形状', () {
    const fixed = VenireShapeConfig(
      morphEnabled: true,
      randomTrigger: VenireShapeRandomTrigger.fixed,
      fixedHeroPreset: VenireShapePreset.clover4Leaf,
      applyBadges: false,
    );
    expect(
      fixed.resolveKind(VenireShapeSurface.hero),
      M3EShapeKind.clover4Leaf,
    );
    expect(fixed.resolveKind(VenireShapeSurface.badge), isNull);

    const disabled = VenireShapeConfig(morphEnabled: false);
    expect(disabled.resolveKind(VenireShapeSurface.hero), isNull);
  });

  testWidgets('VenireShapeScope 向下传递全局形状并驱动 VenireShapedButton', (
    tester,
  ) async {
    var tapped = false;
    await tester.pumpWidget(
      MaterialApp(
        home: VenireShapeScope(
          config: const VenireShapeConfig(
            morphEnabled: true,
            randomTrigger: VenireShapeRandomTrigger.fixed,
            fixedHeroPreset: VenireShapePreset.sunny,
          ),
          child: Scaffold(
            body: Center(
              child: VenireShapedButton(
                key: const ValueKey('shaped_btn'),
                icon: const Icon(Icons.arrow_back_rounded),
                onPressed: () => tapped = true,
              ),
            ),
          ),
        ),
      ),
    );
    expect(find.byType(ClipPath), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('shaped_btn')));
    expect(tapped, isTrue);

    // 关闭形变后严格回退为超椭圆（RoundedSuperellipseBorder）而非普通圆角矩形
    await tester.pumpWidget(
      MaterialApp(
        home: VenireShapeScope(
          config: const VenireShapeConfig(morphEnabled: false),
          child: Scaffold(
            body: Center(
              child: VenireShapedButton(
                key: const ValueKey('shaped_btn_off'),
                icon: const Icon(Icons.arrow_back_rounded),
                onPressed: () {},
              ),
            ),
          ),
        ),
      ),
    );
    final mat = tester.widget<Material>(
      find.descendant(
        of: find.byKey(const ValueKey('shaped_btn_off')),
        matching: find.byType(Material),
      ),
    );
    expect(mat.shape, isA<RoundedSuperellipseBorder>());
  });
}
