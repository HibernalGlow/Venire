import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

Widget _host(WorkspaceBubbleController controller, {bool isPhone = true}) {
  return MaterialApp(
    theme: VenireTheme.build(brightness: Brightness.dark),
    home: Scaffold(
      body: WorkspaceFloatingStage(
        controller: controller,
        isPhone: isPhone,
        child: const Center(child: Text('Stage Body')),
      ),
    ),
  );
}

Widget _hostWithPresentation(
  WorkspaceBubbleController controller,
  WorkspaceIslandPresentation presentation,
) => MaterialApp(
  theme: VenireTheme.build(brightness: Brightness.dark),
  home: Scaffold(
    body: WorkspaceFloatingStage(
      controller: controller,
      isPhone: true,
      islandPresentation: presentation,
      child: const Center(child: Text('Stage Body')),
    ),
  ),
);

WorkspaceBubbleController _twoFloatingBubbles() {
  final c = WorkspaceBubbleController();
  c.openOrFocus(
    const WorkspaceBubbleItem(
      workspaceId: 'search:nipple',
      displayTitle: '乳首',
      kind: WorkspaceBubbleKind.specialPanel,
      specialPanelKind: SpecialPanelKind.search,
    ),
  );
  c.openArtist(
    artistId: '42',
    artistName: '桃子画师',
    initialWindowMode: WorkspaceWindowMode.floating,
  );
  c.selectWorkspace('search:nipple', collapseBar: true);
  c.setWindowMode(WorkspaceWindowMode.floating);
  return c;
}

void main() {
  testWidgets('手机悬浮窗默认收起为灵动岛，单击展开且仅含 3 枚去重操作键，点外收起', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('workspace_island_compact')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('workspace_island_expanded')),
      findsNothing,
    );
    expect(find.byKey(const ValueKey('floating_strip_add_feed')), findsNothing);

    await tester.tap(find.byKey(const ValueKey('workspace_island_compact')));
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('workspace_island_expanded')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('floating_strip_fullscreen')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('floating_strip_collapse')),
      findsOneWidget,
    );
    expect(find.byKey(const ValueKey('floating_strip_close')), findsOneWidget);

    await tester.tapAt(const Offset(195, 500));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('workspace_island_compact')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('workspace_island_expanded')),
      findsNothing,
    );
  });

  testWidgets('完整气泡偏好直接展示操作面板', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(
      _hostWithPresentation(c, WorkspaceIslandPresentation.full),
    );
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('workspace_island_expanded')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('workspace_island_compact')),
      findsNothing,
    );
  });

  testWidgets('双击灵动岛进入全屏，双击当前段退回悬浮窗', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();

    final compact = find.byKey(const ValueKey('workspace_island_compact'));
    await tester.tap(compact);
    await tester.pump(const Duration(milliseconds: 60));
    await tester.tap(compact);
    await tester.pumpAndSettle();

    expect(c.windowMode, WorkspaceWindowMode.fullscreen);
    expect(
      find.byKey(const ValueKey('workspace_fullscreen_island_handle')),
      findsOneWidget,
    );

    final handle = find.byKey(
      ValueKey('workspace_segment_${c.selectedWorkspaceId}'),
    );
    await tester.tap(handle);
    await tester.pump(const Duration(milliseconds: 60));
    await tester.tap(handle);
    await tester.pumpAndSettle();

    expect(c.windowMode, WorkspaceWindowMode.floating);
    expect(
      find.byKey(const ValueKey('workspace_island_compact')),
      findsOneWidget,
    );
  });

  testWidgets('悬浮灵动岛支持左右滑切换气泡', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();
    final initialId = c.selectedWorkspaceId;

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(-80, 0),
    );
    await tester.pumpAndSettle();
    expect(c.selectedWorkspaceId, isNot(initialId));

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(80, 0),
    );
    await tester.pumpAndSettle();
    expect(c.selectedWorkspaceId, initialId);
  });

  testWidgets('悬浮灵动岛下拉 >= 36dp 收起，轻拉取消不收起', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(0, 15),
    );
    await tester.pumpAndSettle();
    expect(c.windowMode, WorkspaceWindowMode.floating);

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(0, 64),
    );
    await tester.pumpAndSettle();
    expect(c.windowMode, WorkspaceWindowMode.collapsed);
  });

  testWidgets('悬浮灵动岛上推 >= 36dp 关闭当前工作区，轻推取消不关闭', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();
    expect(c.workspaces.length, 2);

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(0, -15),
    );
    await tester.pumpAndSettle();
    expect(c.workspaces.length, 2);

    await tester.drag(
      find.byKey(const ValueKey('workspace_island_compact')),
      const Offset(0, -64),
    );
    await tester.pumpAndSettle();
    expect(c.workspaces.length, 1);
  });

  testWidgets('全屏点当前段管理，左右滑切换时保持分段且不弹出标题', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    c.setWindowMode(WorkspaceWindowMode.fullscreen);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();

    final handle = find.byKey(
      ValueKey('workspace_segment_${c.selectedWorkspaceId}'),
    );
    await tester.tap(handle);
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('workspace_fullscreen_island_expanded')),
      findsOneWidget,
    );

    await tester.tapAt(const Offset(195, 500));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('workspace_fullscreen_island_handle')),
      findsOneWidget,
    );

    final initialId = c.selectedWorkspaceId;
    await tester.drag(handle, const Offset(-80, 0));
    await tester.pump();
    expect(c.selectedWorkspaceId, isNot(initialId));
    expect(find.text('桃子画师'), findsNothing);
    expect(
      find.byKey(const ValueKey('workspace_floating_window')),
      findsNothing,
    );
    expect(c.windowMode, WorkspaceWindowMode.fullscreen);
    await tester.pumpAndSettle();
  });

  testWidgets('悬浮灵动岛长按打开工作区右键菜单', (tester) async {
    final c = _twoFloatingBubbles();
    addTearDown(c.dispose);
    await tester.pumpWidget(_host(c));
    await tester.pumpAndSettle();

    await tester.longPress(
      find.byKey(const ValueKey('workspace_island_compact')),
    );
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('bubble_ctx_close_others')),
      findsOneWidget,
    );
    expect(find.byKey(const ValueKey('bubble_ctx_close_all')), findsOneWidget);
  });
}
