import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  const sampleWorkspaces = [
    VenireSidebarWorkspaceItem(
      id: 'ptilo',
      name: 'Ptilo',
      iconText: 'PT',
      subtitle: 'Pixiv 独立空间',
      badgeText: '1源',
      accentColor: Color(0xFF3E6B48),
      pinned: true,
    ),
    VenireSidebarWorkspaceItem(
      id: 'booruflow',
      name: 'BooruFlow',
      iconText: 'BF',
      subtitle: 'Booru 多图源空间',
      badgeText: '6源',
      accentColor: Color(0xFF2B6CB0),
    ),
    VenireSidebarWorkspaceItem(
      id: 'unified',
      name: '全源聚合',
      iconText: 'UN',
      subtitle: 'Pixiv + Booru 混合空间',
      badgeText: '14源',
      accentColor: Color(0xFF8B4F9E),
    ),
  ];

  testWidgets(
    'Fullscreen landscape portal renders 3D arc carousel, toggles to compact mode, and switches workspace',
    (tester) async {
      tester.view.physicalSize = const Size(1280, 800);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      String? selectedId;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.dark,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: FilledButton(
                  onPressed: () async {
                    final res = await showVenireWorkspaceSwitcher(
                      context,
                      workspaces: sampleWorkspaces,
                      activeWorkspaceId: 'ptilo',
                      initialMode: VenireWorkspaceSwitcherMode.fullscreen,
                    );
                    selectedId = res?.selectedWorkspaceId;
                  },
                  child: const Text('打开舞台'),
                ),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('打开舞台'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey('venire_ws_landscape_carousel')),
        findsOneWidget,
      );
      expect(find.text('Ptilo ★'), findsOneWidget);

      // Toggle live to compact local mode
      await tester.tap(
        find.byKey(const ValueKey('venire_ws_switcher_mode_toggle')),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('venire_ws_compact_panel')),
        findsOneWidget,
      );

      // Select unified workspace from compact panel
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_menu_unified')),
      );
      await tester.pumpAndSettle();
      expect(selectedId, 'unified');
    },
  );

  testWidgets(
    'Fullscreen portrait portal renders vertical deck and supports keyboard navigation',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      String? selectedId;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.light,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: FilledButton(
                  onPressed: () async {
                    final res = await showVenireWorkspaceSwitcher(
                      context,
                      workspaces: sampleWorkspaces,
                      activeWorkspaceId: 'ptilo',
                      initialMode: VenireWorkspaceSwitcherMode.fullscreen,
                    );
                    selectedId = res?.selectedWorkspaceId;
                  },
                  child: const Text('打开竖屏舞台'),
                ),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('打开竖屏舞台'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey('venire_ws_portrait_deck')),
        findsOneWidget,
      );
      expect(find.text('BooruFlow'), findsOneWidget);

      // Keyboard navigation: ArrowRight -> focuses BooruFlow, Enter -> commits
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(selectedId, 'booruflow');
    },
  );

  testWidgets('workspace edit action runs without selecting its card', (
    tester,
  ) async {
    String? editedId;
    String? selectedId;
    final workspaces = [
      sampleWorkspaces.first,
      VenireSidebarWorkspaceItem(
        id: 'danbooru',
        name: 'Danbooru',
        iconText: 'DB',
        badgeText: 'Booru',
        onEdit: () => editedId = 'danbooru',
        editTooltip: '编辑网络设置',
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(
          brightness: Brightness.light,
          preset: VenirePalettePreset.ptiloSage,
        ),
        home: Builder(
          builder: (context) => Scaffold(
            body: Center(
              child: FilledButton(
                onPressed: () async {
                  final result = await showVenireWorkspaceSwitcher(
                    context,
                    workspaces: workspaces,
                    activeWorkspaceId: 'ptilo',
                    initialMode: VenireWorkspaceSwitcherMode.compact,
                    reduceMotion: true,
                  );
                  selectedId = result?.selectedWorkspaceId;
                },
                child: const Text('打开站点切换'),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开站点切换'));
    await tester.pumpAndSettle();
    await tester.tap(
      find.byKey(const ValueKey('venire_sidebar_ws_edit_danbooru')),
    );
    await tester.pumpAndSettle();

    expect(editedId, 'danbooru');
    expect(selectedId, isNull);
    expect(
      find.byKey(const ValueKey('venire_ws_compact_panel')),
      findsOneWidget,
    );
  });

  testWidgets('mobile workspace edit action leaves the sheet open', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    String? editedId;
    String? selectedId;
    final workspaces = [
      sampleWorkspaces.first,
      VenireSidebarWorkspaceItem(
        id: 'danbooru',
        name: 'Danbooru',
        iconText: 'DB',
        badgeText: 'Booru',
        onEdit: () => editedId = 'danbooru',
        editTooltip: '编辑网络设置',
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(
          brightness: Brightness.light,
          preset: VenirePalettePreset.ptiloSage,
        ),
        home: Builder(
          builder: (context) => Scaffold(
            body: Center(
              child: FilledButton(
                onPressed: () async {
                  final result = await showVenireMobileWorkspaceSheet(
                    context,
                    workspaces: workspaces,
                    activeWorkspaceId: 'ptilo',
                  );
                  selectedId = result?.selectedWorkspaceId;
                },
                child: const Text('打开移动站点切换'),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开移动站点切换'));
    await tester.pumpAndSettle();
    await tester.tap(
      find.byKey(const ValueKey('venire_sidebar_ws_edit_danbooru')),
    );
    await tester.pumpAndSettle();

    expect(editedId, 'danbooru');
    expect(selectedId, isNull);
    expect(
      find.byKey(const ValueKey('venire_mobile_workspace_sheet')),
      findsOneWidget,
    );
  });

  testWidgets(
    'VenireWorkspaceSwitcherWidget adapts across compact/wide/medium/expanded densities and switches directly',
    (tester) async {
      String activeId = 'ptilo';

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.dark,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: StatefulBuilder(
            builder: (context, setState) => Scaffold(
              body: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  spacing: 16,
                  children: [
                    SizedBox(
                      width: 160,
                      height: 150,
                      child: VenireWorkspaceSwitcherWidget(
                        workspaces: sampleWorkspaces,
                        activeWorkspaceId: activeId,
                        density: VenireWorkspaceWidgetDensity.compact,
                        onSelectWorkspace: (id) =>
                            setState(() => activeId = id),
                      ),
                    ),
                    SizedBox(
                      width: 340,
                      height: 112,
                      child: VenireWorkspaceSwitcherWidget(
                        workspaces: sampleWorkspaces,
                        activeWorkspaceId: activeId,
                        density: VenireWorkspaceWidgetDensity.wide,
                        onSelectWorkspace: (id) =>
                            setState(() => activeId = id),
                      ),
                    ),
                    SizedBox(
                      width: 340,
                      height: 220,
                      child: VenireWorkspaceSwitcherWidget(
                        workspaces: sampleWorkspaces,
                        activeWorkspaceId: activeId,
                        density: VenireWorkspaceWidgetDensity.medium,
                        onSelectWorkspace: (id) =>
                            setState(() => activeId = id),
                      ),
                    ),
                    SizedBox(
                      width: 680,
                      height: 240,
                      child: VenireWorkspaceSwitcherWidget(
                        workspaces: sampleWorkspaces,
                        activeWorkspaceId: activeId,
                        density: VenireWorkspaceWidgetDensity.expanded,
                        onSelectWorkspace: (id) =>
                            setState(() => activeId = id),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap direct pill on wide widget to switch to BooruFlow
      await tester.tap(
        find.byKey(const ValueKey('venire_ws_widget_pill_booruflow')).first,
      );
      await tester.pumpAndSettle();
      expect(activeId, 'booruflow');

      // Tap fullscreen portal launch button on compact widget and select unified
      await tester.tap(
        find.byKey(const ValueKey('venire_ws_widget_open_portal')).first,
      );
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_menu_unified')),
      );
      await tester.pumpAndSettle();
      expect(activeId, 'unified');
    },
  );

  testWidgets(
    'Multi-category sites stage renders asymmetric Bento without overflow and filters via bottom category dock & search',
    (tester) async {
      tester.view.physicalSize = const Size(1280, 820);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      const manySites = [
        VenireSidebarWorkspaceItem(
          id: 'ptilo',
          name: 'Ptilo',
          iconText: 'PT',
          subtitle: 'Pixiv 独立空间',
          badgeText: 'Pixiv',
          accentColor: Color(0xFF3E6B48),
          pinned: true,
        ),
        VenireSidebarWorkspaceItem(
          id: 'pawchive',
          name: 'Pawchive',
          iconText: 'PA',
          subtitle: '创作者归档 · Fanbox / Patreon',
          badgeText: '归档',
          accentColor: Color(0xFFC05621),
        ),
        VenireSidebarWorkspaceItem(
          id: 'danbooru',
          name: 'Danbooru',
          iconText: 'DB',
          subtitle: '高精度标签 · 图集池',
          badgeText: 'Booru',
          accentColor: Color(0xFF2B6CB0),
        ),
        VenireSidebarWorkspaceItem(
          id: 'yandere',
          name: 'Yande.re',
          iconText: 'YD',
          subtitle: '高清原图 · 扫图归档',
          badgeText: 'Booru',
          accentColor: Color(0xFFB83254),
        ),
        VenireSidebarWorkspaceItem(
          id: 'kemono',
          name: 'Kemono',
          iconText: 'KM',
          subtitle: '创作者归档 · Patreon / Pixiv Fanbox 长描述测试',
          badgeText: '归档',
          accentColor: Color(0xFFC05621),
        ),
        VenireSidebarWorkspaceItem(
          id: 'coomer',
          name: 'Coomer',
          iconText: 'CO',
          subtitle: 'Coomer 创作者归档适配器（支持自定义镜像与多行描述）',
          badgeText: '归档',
          accentColor: Color(0xFF5A748A),
        ),
        VenireSidebarWorkspaceItem(
          id: 'e621',
          name: 'e621 / e926',
          iconText: 'E6',
          subtitle: 'e621/e926 JSON API（评分与收藏数排序、自动 rating:s 映射）',
          badgeText: 'Booru',
          accentColor: Color(0xFF2B6CB0),
        ),
        VenireSidebarWorkspaceItem(
          id: 'safebooru',
          name: 'Safebooru',
          iconText: 'SA',
          subtitle: 'Safebooru 全年龄精选二次元图站（免登录直连）',
          badgeText: 'Booru',
          accentColor: Color(0xFF3E6B48),
        ),
      ];

      String? selectedId;
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.dark,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: FilledButton(
                  onPressed: () async {
                    final res = await showVenireWorkspaceSwitcher(
                      context,
                      workspaces: manySites,
                      activeWorkspaceId: 'pawchive',
                      initialMode: VenireWorkspaceSwitcherMode.fullscreen,
                      manageLabel: '管理',
                    );
                    selectedId = res?.selectedWorkspaceId;
                  },
                  child: const Text('打开多站舞台'),
                ),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('打开多站舞台'));
      await tester.pumpAndSettle();

      expect(tester.takeException(), isNull);
      final manageFinder = find.byKey(
        const ValueKey('venire_sidebar_ws_menu_manage'),
      );
      expect(manageFinder, findsOneWidget);
      expect(tester.getRect(manageFinder).right, lessThanOrEqualTo(1280));

      // Filter by category "归档" via bottom connected dock
      await tester.tap(find.byKey(const ValueKey('venire_ws_filter_归档')));
      await tester.pumpAndSettle();
      expect(find.text('Kemono'), findsOneWidget);
      expect(find.text('Safebooru'), findsNothing);

      // Filter further via top search pill and select Coomer
      await tester.enterText(
        find.byKey(const ValueKey('venire_ws_switcher_search')),
        'coomer',
      );
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_menu_coomer')),
      );
      await tester.pumpAndSettle();
      expect(selectedId, 'coomer');
    },
  );
}
