import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _wrap(Widget child) {
  final theme = VenireTheme.build(
    brightness: Brightness.dark,
    preset: VenirePalettePreset.fuyunjian,
  );
  return MaterialApp(
    theme: theme,
    home: Scaffold(body: SingleChildScrollView(child: child)),
  );
}

void main() {
  testWidgets('VenireBentoDetailSurface inline 模式宽屏双栏与窄屏单栏响应式排布', (
    tester,
  ) async {
    var closed = 0;

    Widget buildSubject() => VenireBentoDetailSurface(
      mode: VenireBentoDetailMode.inline,
      title: '作品与操作',
      onClose: () => closed++,
      showBottomCollapse: true,
      collapseLabel: '收起详情',
      heroModule: const DetailBentoSurface(
        variant: DetailBentoVariant.hero,
        child: Text('主操作区'),
      ),
      primaryModules: const [
        VenireBentoDetailModuleCard(
          variant: DetailBentoVariant.tags,
          title: '标签',
          countText: '2',
          child: Wrap(
            spacing: 6,
            children: [
              VenireDetailTagChip(label: '白面鸮', tone: VenireDetailTagTone.accent),
              VenireDetailTagChip(label: '明日方舟', tone: VenireDetailTagTone.favorite),
            ],
          ),
        ),
      ],
      secondaryModules: const [
        VenireBentoDetailModuleCard(
          variant: DetailBentoVariant.gallery,
          title: '画面预览',
          countText: '4',
          child: SizedBox(height: 120, child: Center(child: Text('预览画布'))),
        ),
      ],
      fullWidthModules: const [
        VenireBentoDetailModuleCard(
          variant: DetailBentoVariant.extension,
          title: '章节目录',
          countText: '12',
          collapsible: true,
          child: Text('第 1 话'),
        ),
      ],
    );

    // 宽屏（>= 760）：主信息与预览横向并排（dy 相同，dx 不同）
    tester.view.physicalSize = const Size(1100, 900);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(_wrap(buildSubject()));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    final tagsRectWide = tester.getRect(find.text('标签'));
    final previewRectWide = tester.getRect(find.text('画面预览'));
    expect(previewRectWide.left, greaterThan(tagsRectWide.right));

    // 模块可折叠
    expect(find.text('第 1 话'), findsOneWidget);
    await tester.tap(find.text('收起'));
    await tester.pumpAndSettle();
    expect(find.text('第 1 话'), findsNothing);

    // 底部统一收起胶囊可用
    await tester.tap(find.byKey(const ValueKey('venire_bento_detail_bottom_collapse')));
    expect(closed, 1);

    // 窄屏（< 760）：主信息与预览纵向堆叠
    tester.view.physicalSize = const Size(420, 900);
    await tester.pumpWidget(_wrap(buildSubject()));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    final tagsRectNarrow = tester.getRect(find.text('标签'));
    final previewRectNarrow = tester.getRect(find.text('画面预览'));
    expect(previewRectNarrow.top, greaterThan(tagsRectNarrow.bottom));
  });

  testWidgets('VenireBentoDetailSurface panel 模式不套外层 inline 卡片壳', (
    tester,
  ) async {
    await tester.pumpWidget(
      _wrap(
        const VenireBentoDetailSurface(
          mode: VenireBentoDetailMode.panel,
          showTopClose: false,
          primaryModules: [
            DetailBentoSurface(
              variant: DetailBentoVariant.tags,
              child: Text('Ptilo 面板标签'),
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire_bento_detail_inline_surface')),
      findsNothing,
    );
    expect(find.text('Ptilo 面板标签'), findsOneWidget);
  });

  testWidgets('VenireDetailTagChip 点击、长按与选中态语义完整', (tester) async {
    var tapped = 0;
    var longPressed = 0;
    await tester.pumpWidget(
      _wrap(
        VenireDetailTagChip(
          label: '白面鸮',
          tone: VenireDetailTagTone.favorite,
          selectable: true,
          selected: true,
          onTap: () => tapped++,
          onLongPress: () => longPressed++,
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('白面鸮'));
    await tester.longPress(find.text('白面鸮'));
    expect(tapped, 1);
    expect(longPressed, 1);
    expect(tester.takeException(), isNull);
  });
}
