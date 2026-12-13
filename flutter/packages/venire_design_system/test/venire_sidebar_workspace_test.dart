import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  const destinations = [
    VenireSidebarDestination(
      id: 'discover',
      label: '发现',
      icon: Icon(Icons.explore_outlined),
      selectedIcon: Icon(Icons.explore),
    ),
    VenireSidebarDestination(
      id: 'search',
      label: '搜索',
      icon: Icon(Icons.search),
    ),
  ];

  const workspaces = [
    VenireSidebarWorkspaceItem(
      id: 'ptilo',
      name: 'Ptilo',
      iconText: 'PT',
      subtitle: 'Pixiv 独立空间',
      accentColor: Color(0xFF3E6B48),
      pinned: true,
    ),
    VenireSidebarWorkspaceItem(
      id: 'booruflow',
      name: 'BooruFlow',
      iconText: 'BF',
      subtitle: 'Booru 多图源空间',
      accentColor: Color(0xFF2B6CB0),
    ),
    VenireSidebarWorkspaceItem(
      id: 'unified',
      name: 'Unified',
      iconText: 'UN',
      subtitle: 'Pixiv + Booru 混合空间',
    ),
  ];

  testWidgets(
    'VenireSidebar renders workspace header + quick strip and switches workspaces',
    (tester) async {
      String activeId = 'ptilo';
      var manageTapped = 0;

      await tester.pumpWidget(
        MaterialApp(
          home: StatefulBuilder(
            builder: (context, setState) {
              return Scaffold(
                body: Row(
                  children: [
                    VenireSidebar(
                      destinations: destinations,
                      selectedIndex: 0,
                      expanded: true,
                      onSelected: (_) {},
                      workspaceConfig: VenireSidebarWorkspaceConfig(
                        workspaces: workspaces,
                        activeWorkspaceId: activeId,
                        onSelectWorkspace: (id) =>
                            setState(() => activeId = id),
                        onManageWorkspaces: () => manageTapped++,
                      ),
                    ),
                    const Expanded(child: SizedBox.shrink()),
                  ],
                ),
              );
            },
          ),
        ),
      );

      expect(
        find.byKey(const ValueKey('venire_sidebar_workspace_header')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('venire_sidebar_workspace_quick_strip')),
        findsOneWidget,
      );
      expect(find.text('Ptilo ★'), findsOneWidget);

      // Click quick-switch pill to switch directly to BooruFlow
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_quick_booruflow')),
      );
      await tester.pumpAndSettle();
      expect(activeId, 'booruflow');
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('venire_sidebar_workspace_header')),
          matching: find.text('BooruFlow'),
        ),
        findsOneWidget,
      );

      // Tap workspace header to open popover and select Unified
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_workspace_header')),
      );
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_menu_unified')),
      );
      await tester.pumpAndSettle();
      expect(activeId, 'unified');

      // Quick strip '+' button invokes manager callback
      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_ws_quick_manage')),
      );
      await tester.pumpAndSettle();
      expect(manageTapped, 1);
    },
  );

  testWidgets(
    'VenireSidebar hides quick strip when collapsed and keeps header accessible',
    (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Row(
              children: [
                VenireSidebar(
                  destinations: destinations,
                  selectedIndex: 0,
                  expanded: false,
                  onSelected: (_) {},
                  workspaceConfig: VenireSidebarWorkspaceConfig(
                    workspaces: workspaces,
                    activeWorkspaceId: 'ptilo',
                    onSelectWorkspace: (_) {},
                  ),
                ),
                const Expanded(child: SizedBox.shrink()),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey('venire_sidebar_workspace_header')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('venire_sidebar_workspace_quick_strip')),
        findsNothing,
      );
    },
  );

  testWidgets(
    'VenireMobileWorkspaceDockButton supports swipe cycling and M3E mobile sheet',
    (tester) async {
      String activeId = 'ptilo';
      var manageTapped = 0;

      await tester.pumpWidget(
        MaterialApp(
          home: StatefulBuilder(
            builder: (context, setState) {
              return Scaffold(
                body: Center(
                  child: VenireMobileWorkspaceDockButton(
                    config: VenireSidebarWorkspaceConfig(
                      workspaces: workspaces,
                      activeWorkspaceId: activeId,
                      onSelectWorkspace: (id) => setState(() => activeId = id),
                      onManageWorkspaces: () => manageTapped++,
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      );

      final buttonFinder = find.byKey(
        const ValueKey('venire_mobile_workspace_dock_button'),
      );
      expect(buttonFinder, findsOneWidget);

      // Left swipe cycles to next workspace (BooruFlow)
      await tester.drag(buttonFinder, const Offset(-60, 0));
      await tester.pumpAndSettle();
      expect(activeId, 'booruflow');

      // Tap opens lightweight M3E mobile sheet and switches to Unified
      await tester.tap(buttonFinder);
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('venire_mobile_workspace_sheet')),
        findsOneWidget,
      );
      await tester.tap(
        find.byKey(const ValueKey('venire_mobile_ws_card_unified')),
      );
      await tester.pumpAndSettle();
      expect(activeId, 'unified');

      // Long-press invokes manager callback directly
      await tester.longPress(buttonFinder);
      await tester.pumpAndSettle();
      expect(manageTapped, 1);
    },
  );
}
