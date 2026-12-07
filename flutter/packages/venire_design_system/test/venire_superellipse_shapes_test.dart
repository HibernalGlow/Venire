import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Venire 形状规范门禁：所有公开形状令牌必须是超椭圆（superellipse），
/// 对齐 FlClash prism_ui `AppShape` 与仓库「禁圆弧圆角」规则。
void main() {
  test('VenireShapes 形状令牌全部使用 RoundedSuperellipseBorder', () {
    expect(VenireShapes.islandShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.cardShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.stackCardShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.pillShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.topListItemShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.middleListItemShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.bottomListItemShape, isA<RoundedSuperellipseBorder>());
    expect(VenireShapes.singleListItemShape, isA<RoundedSuperellipseBorder>());
  });

  test('shapeOf / allShape 生成超椭圆并保留圆角值', () {
    final shape = VenireShapes.allShape(VenireShapes.large);
    expect(shape, isA<RoundedSuperellipseBorder>());
    final of = VenireShapes.shapeOf(VenireShapes.cardRadius);
    expect(of, isA<RoundedSuperellipseBorder>());
    expect(of.borderRadius, VenireShapes.cardRadius);
  });

  test('主题 dialogTheme 与 cardTheme 使用超椭圆形状', () {
    final theme = VenireTheme.build(brightness: Brightness.light);
    expect(theme.dialogTheme.shape, isA<RoundedSuperellipseBorder>());
    expect(theme.cardTheme.shape, isA<RoundedSuperellipseBorder>());
  });

  testWidgets('VenireSurfaceCard 以超椭圆边界渲染并响应点击', (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: VenireExpressiveThemeBridge(
          child: Scaffold(
            body: Center(
              child: VenireSurfaceCard(
                key: const ValueKey('superellipse_surface'),
                onTap: () => tapped = true,
                child: const Text('超椭圆卡片'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final materialFinder = find.descendant(
      of: find.byKey(const ValueKey('superellipse_surface')),
      matching: find.byType(Material),
    );
    final material = tester.widget<Material>(materialFinder.first);
    expect(material.shape, isA<RoundedSuperellipseBorder>());

    await tester.tap(find.text('超椭圆卡片'));
    await tester.pumpAndSettle();
    expect(tapped, isTrue);
  });
}