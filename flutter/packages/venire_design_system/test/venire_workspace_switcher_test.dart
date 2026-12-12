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
}
