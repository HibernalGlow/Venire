import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

void main() {
  group('VenireSettingSearchEngine', () {
    const categories = [
      VenireSettingSearchCategory<String>(
        id: 'backup',
        title: '同步与备份',
        subtitle: 'WebDAV / GitHub 云同步与 JSON 导入导出',
        icon: Icons.backup_rounded,
        keywords: ['cloud', 'sync', 'backup'],
        sections: [
          VenireSettingSectionSpec(
            id: 'backup.sync',
            title: '同步配置',
            subtitle: 'WebDAV 与 GitHub 私有仓库',
            icon: Icons.public_rounded,
            keywords: ['WebDAV', 'GitHub', '坚果云'],
          ),
        ],
      ),
      VenireSettingSearchCategory<String>(
        id: 'cards',
        title: '画框与卡片',
        subtitle: '画框比例、信息叠层与密度',
        icon: Icons.grid_view_rounded,
        sections: [
          VenireSettingSectionSpec(
            id: 'cards.aspect',
            title: '裁剪比例与密度',
            icon: Icons.grid_view_rounded,
            keywords: ['瀑布流', 'masonry', 'density'],
          ),
        ],
      ),
    ];

    const fields = [
      VenireSettingSearchFieldItem<String>(
        categoryId: 'cards',
        entryId: 'cards.cardCornerRadiusDp',
        title: '卡片圆角半径',
        subtitle: 'cards.cardCornerRadiusDp · Int',
        keywords: ['radius', 'corner', '圆角'],
        sectionId: 'cards.schema',
      ),
    ];

    test('支持多词分词搜索二级分组与具体字段并按相关度排序', () {
      final webdavHits = VenireSettingSearchEngine.search<String>(
        query: 'webdav 坚果云',
        categories: categories,
        fieldItems: fields,
      );
      expect(webdavHits, isNotEmpty);
      expect(webdavHits.first.categoryId, 'backup');
      expect(webdavHits.first.sectionId, 'backup.sync');

      final fieldHits = VenireSettingSearchEngine.search<String>(
        query: 'cardCornerRadiusDp',
        categories: categories,
        fieldItems: fields,
      );
      expect(fieldHits, hasLength(1));
      expect(fieldHits.first.isFieldHit, isTrue);
      expect(fieldHits.first.entryId, 'cards.cardCornerRadiusDp');
      expect(fieldHits.first.sectionId, 'cards.schema');
    });
  });

  group('VenireSettingStickyOutlineBar & ScrollSpy', () {
    testWidgets('吸顶目录胶囊展示当前进度、展开菜单并响应跳转与字段回调', (tester) async {
      final focusedEntries = <String>[];
      const sections = [
        VenireSettingSectionSpec(
          id: 'sec.a',
          title: '分组甲',
          icon: Icons.palette_rounded,
        ),
        VenireSettingSectionSpec(
          id: 'sec.b',
          title: '分组乙',
          icon: Icons.tune_rounded,
        ),
        VenireSettingSectionSpec(
          id: 'sec.c',
          title: '分组丙',
          icon: Icons.backup_rounded,
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: VenireSettingScrollSpyScope(
              pageId: 'demo',
              declaredSections: sections,
              instantTransitions: true,
              onFocusEntry: focusedEntries.add,
              child: CustomScrollView(
                slivers: [
                  const VenireSettingStickyOutlineSliver(
                    maxWidth: 600,
                    backgroundColor: Colors.white,
                    instantTransitions: true,
                  ),
                  SliverList.list(
                    children: [
                      for (final sec in sections)
                        VenireSettingSectionAnchor(
                          sectionId: sec.id,
                          title: sec.title,
                          icon: sec.icon,
                          child: SizedBox(
                            height: 420,
                            child: Text('Body ${sec.title}'),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey('setting-sticky-outline-pill')),
        findsOneWidget,
      );
      expect(find.text('1/3'), findsOneWidget);
      expect(find.text('· 分组甲'), findsOneWidget);

      // 点击吸顶目录胶囊展开浮层并跳转到分组丙
      await tester.tap(find.byKey(const ValueKey('setting-sticky-outline-pill')));
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('setting-sticky-outline-menu')),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const ValueKey('outline-item:sec.c')));
      await tester.pumpAndSettle();
      expect(find.text('3/3'), findsOneWidget);

      // 通过全局信箱触发跨栏字段跳转
      requestVenireSettingSectionJump(
        pageId: 'demo',
        sectionId: 'sec.b',
        entryId: 'demo.fieldKey',
      );
      await tester.pumpAndSettle();
      expect(focusedEntries, contains('demo.fieldKey'));
      expect(find.text('2/3'), findsOneWidget);
    });
  });
}
