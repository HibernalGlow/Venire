import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

void main() {
  Widget wrap(Widget child) => MaterialApp(
    theme: VenireTheme.build(brightness: Brightness.light),
    home: Scaffold(body: child),
  );

  testWidgets('VenireSettingsFocusAccordion 支持聚焦展开、自动折叠与全局搜索跳转', (
    tester,
  ) async {
    await tester.pumpWidget(
      wrap(
        VenireSettingsFocusAccordion(
          pageId: 'novel_typo',
          initialExpandedId: 'font',
          sections: [
            VenireFocusAccordionSection(
              id: 'font',
              title: '字体与字号',
              icon: Icons.text_fields_rounded,
              summary: '18 sp · 标题 24 sp',
              builder: (_) => const Text('Body Font'),
            ),
            VenireFocusAccordionSection(
              id: 'spacing',
              title: '行段与字距',
              icon: Icons.format_line_spacing_rounded,
              summary: '行距 1.75x',
              builder: (_) => const Text('Body Spacing'),
            ),
            VenireFocusAccordionSection(
              id: 'layout',
              title: '版心与缩进',
              icon: Icons.margin_rounded,
              summary: '缩进 2 字',
              builder: (_) => const Text('Body Layout'),
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Body Font'), findsOneWidget);
    expect(find.text('Body Spacing'), findsNothing);
    expect(find.text('行距 1.75x'), findsOneWidget);
    expect(find.text('缩进 2 字'), findsOneWidget);

    await tester.tap(find.text('行段与字距'));
    await tester.pumpAndSettle();
    expect(find.text('Body Font'), findsNothing);
    expect(find.text('Body Spacing'), findsOneWidget);
    expect(find.text('18 sp · 标题 24 sp'), findsOneWidget);

    requestVenireSettingSectionJump(pageId: 'novel_typo', sectionId: 'layout');
    await tester.pumpAndSettle();
    expect(find.text('Body Spacing'), findsNothing);
    expect(find.text('Body Layout'), findsOneWidget);
  });

  testWidgets('VenireSettingsHorizontalPager 支持顶部胶囊点击、左右滑动与全局搜索跳转', (
    tester,
  ) async {
    await tester.pumpWidget(
      wrap(
        const SizedBox(
          height: 500,
          child: VenireSettingsHorizontalPager(
            instantTransitions: true,
            pageId: 'cards',
            showIndexBadge: true,
            pages: [
              VenireSettingPageItem(
                id: 'cards.aspect',
                title: '比例与密度',
                icon: Icons.grid_view_rounded,
                child: Text('Page Aspect'),
              ),
              VenireSettingPageItem(
                id: 'cards.overlay',
                title: '信息叠层',
                icon: Icons.layers_rounded,
                child: Text('Page Overlay'),
              ),
              VenireSettingPageItem(
                id: 'cards.artists',
                title: '推荐画师',
                icon: Icons.people_rounded,
                child: Text('Page Artists'),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('1/3'), findsOneWidget);
    expect(find.text('Page Aspect'), findsOneWidget);
    expect(
      find.byKey(const ValueKey('settings_pager_connected_tabs')),
      findsOneWidget,
    );
    expect(find.byType(ConnectedButtonGroup), findsOneWidget);

    await tester.tap(find.text('信息叠层'));
    await tester.pumpAndSettle();
    expect(find.text('2/3'), findsOneWidget);
    expect(find.text('Page Overlay'), findsOneWidget);

    requestVenireSettingSectionJump(
      pageId: 'cards',
      sectionId: 'cards.artists',
    );
    await tester.pumpAndSettle();
    expect(find.text('3/3'), findsOneWidget);
    expect(find.text('Page Artists'), findsOneWidget);
  });

  testWidgets('VenireSettingsSectionDeck 在横向分页与聚焦折叠间切换并保持当前分组', (tester) async {
    await tester.pumpWidget(
      wrap(
        const SizedBox(
          height: 520,
          child: VenireSettingsSectionDeck(
            instantTransitions: true,
            pageId: 'backup',
            items: [
              VenireSettingDeckItem(
                id: 'backup.export',
                title: '导出',
                icon: Icons.backup_rounded,
                summary: 'ZIP · JSON',
                child: Text('Deck Export'),
              ),
              VenireSettingDeckItem(
                id: 'backup.sync',
                title: '同步配置',
                icon: Icons.public_rounded,
                summary: 'WebDAV',
                child: Text('Deck Sync'),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('同步配置'));
    await tester.pumpAndSettle();
    expect(find.text('Deck Sync'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('settings_deck_mode_toggle')));
    await tester.pumpAndSettle();
    expect(find.text('Deck Sync'), findsOneWidget);
    expect(find.text('Deck Export'), findsNothing);
    expect(find.text('ZIP · JSON'), findsOneWidget);
  });

  testWidgets('VenireSettingSliderCard 与 VenireSettingOptionCard 响应交互', (
    tester,
  ) async {
    var sliderVal = 18.0;
    var mode = 'a';
    await tester.pumpWidget(
      wrap(
        StatefulBuilder(
          builder: (context, setState) => Column(
            children: [
              VenireSettingSliderCard(
                label: '字号',
                valueText: '${sliderVal.round()} sp',
                value: sliderVal,
                min: 12,
                max: 32,
                onChanged: (v) => setState(() => sliderVal = v),
              ),
              VenireSettingOptionCard<String>(
                label: '模式',
                selected: mode,
                options: const [('a', '方案A'), ('b', '方案B')],
                onSelected: (v) => setState(() => mode = v),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('18 sp'), findsOneWidget);
    await tester.tap(find.text('方案B'));
    await tester.pumpAndSettle();
    expect(mode, 'b');
  });
}
