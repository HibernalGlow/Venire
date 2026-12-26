import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  setUpAll(() async {
    await ensureVenireBubblesRustInitialized();
  });

  test('原生 Rust 核心 FRB 已激活，且支持 Rossi/第三方自定义工作区与滑动快切', () {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);

    expect(controller.isRustBackendActive, isTrue);

    controller.openCustomWorkspace(
      workspaceId: 'manga:42',
      displayTitle: '迷宫饭',
      kind: WorkspaceBubbleKind.manga,
      customKind: 'rossi_reader',
      progress: 0.65,
      chapterCount: 97,
      metadata: const {'source': 'rossi'},
    );
    controller.openArtist(artistId: '101', artistName: '画师甲');

    expect(controller.selectedWorkspaceId, 'ws-1');
    expect(controller.swipeCycleWorkspace(1), isTrue);
    expect(controller.selectedWorkspaceId, 'manga:42');
    expect(controller.activeWorkspace?.metadata['source'], 'rossi');

    // 持久化往返
    final snapshot = controller.toJson();
    final restored = WorkspaceBubbleController();
    addTearDown(restored.dispose);
    restored.restoreFromJson(snapshot);
    expect(restored.isRustBackendActive, isTrue);
    expect(restored.workspaces.length, 2);
    expect(restored.selectedWorkspaceId, 'manga:42');
  });

  test('Rust bridge keeps fullscreen across old floating targets and series', () {
    final c = WorkspaceBubbleController();
    addTearDown(c.dispose);
    expect(c.isRustBackendActive, isTrue);
    final old = c.openSpecialPanel(
      SpecialPanelKind.search,
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    c.collapseToFeed();
    c.openNovelSeries(seriesId: '42', seriesTitle: 'Series');
    expect(c.windowMode, WorkspaceWindowMode.fullscreen);
    c.selectWorkspace(old.workspaceId, collapseBar: true);
    expect(c.windowMode, WorkspaceWindowMode.fullscreen);
    expect(c.activeWorkspace?.preferredWindowMode, WorkspaceWindowMode.fullscreen);
  });

  test('多气泡减少到单气泡时 Rust 核心默认全屏，设置可改回悬浮', () {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(
      artistId: '301',
      artistName: '画师丙',
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    controller.openArtist(
      artistId: '302',
      artistName: '画师丁',
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    expect(controller.windowMode, WorkspaceWindowMode.floating);

    controller.dismissWorkspace(controller.selectedWorkspaceId!);
    expect(controller.workspaces.length, 1);
    expect(controller.windowMode, WorkspaceWindowMode.fullscreen);
    expect(
      controller.activeWorkspace?.preferredWindowMode,
      WorkspaceWindowMode.fullscreen,
    );

    final floating = WorkspaceBubbleController();
    addTearDown(floating.dispose);
    floating.setSingleBubbleWindowMode(WorkspaceWindowMode.floating);
    floating.openArtist(
      artistId: '303',
      artistName: '画师戊',
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    floating.openArtist(
      artistId: '304',
      artistName: '画师己',
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    floating.dismissWorkspace(floating.selectedWorkspaceId!);
    expect(floating.workspaces.length, 1);
    expect(floating.windowMode, WorkspaceWindowMode.floating);
  });

  test('Rust 原生文件持久化往返、启动收起窗口与可开关恢复语义', () async {
    final dir = await Directory.systemTemp.createTemp('venire_bubbles_dart_');
    addTearDown(() async {
      if (await dir.exists()) await dir.delete(recursive: true);
    });
    final filePath = '${dir.path}/bubbles_state.json';

    final writer = WorkspaceBubbleController();
    writer.configurePersistence(
      filePath: filePath,
      restoreOnStartup: true,
    );
    writer.openArtist(
      artistId: '777',
      artistName: '持久化画师',
      initialWindowMode: WorkspaceWindowMode.fullscreen,
    );
    writer.openCustomWorkspace(
      workspaceId: 'manga:88',
      displayTitle: '芙莉莲',
      kind: WorkspaceBubbleKind.manga,
      customKind: 'rossi_reader',
      progress: 0.8,
    );
    // dispose 会自动冲刷防抖队列到磁盘
    writer.dispose();
    expect(File(filePath).existsSync(), isTrue);

    // 1. 启动恢复开关关闭：不加载气泡，保持空态
    final disabledReader = WorkspaceBubbleController();
    addTearDown(disabledReader.dispose);
    disabledReader.configurePersistence(
      filePath: filePath,
      restoreOnStartup: false,
      loadImmediately: true,
    );
    expect(disabledReader.workspaces, isEmpty);
    expect(disabledReader.restoreOnStartup, isFalse);

    // 2. 启动恢复开关开启：恢复全部气泡，且窗口复位为 collapsed 不覆盖首页
    final enabledReader = WorkspaceBubbleController();
    addTearDown(enabledReader.dispose);
    enabledReader.configurePersistence(
      filePath: filePath,
      restoreOnStartup: true,
      loadImmediately: true,
      collapseWindowOnRestore: true,
    );
    expect(enabledReader.workspaces.length, 2);
    expect(enabledReader.windowMode, WorkspaceWindowMode.collapsed);
    expect(enabledReader.barState, BubbleBarVisualState.collapsed);
    expect(enabledReader.isWorkspaceFocused, isFalse);

    // 3. 关闭开关并清理本地快照文件
    enabledReader.setRestoreOnStartup(false, clearFileWhenDisabled: true);
    expect(enabledReader.restoreOnStartup, isFalse);
    expect(File(filePath).existsSync(), isFalse);
  });

  testWidgets('TopBarInPlaceWorkspaceBubble 支持点击原地展开与竖屏工具条呈现', (
    tester,
  ) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    controller.openArtist(artistId: '2', artistName: '画师B');

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          appBar: AppBar(
            actions: [
              TopBarInPlaceWorkspaceBubble(controller: controller),
            ],
          ),
          body: const SizedBox.expand(),
        ),
      ),
    );

    expect(find.byType(TopBarInPlaceWorkspaceBubble), findsOneWidget);
    expect(
      find.byKey(const ValueKey('top_bar_inplace_workspace_toolbar')),
      findsNothing,
    );

    await tester.tap(find.byType(TopBarInPlaceWorkspaceBubble));
    await tester.pumpAndSettle();

    expect(controller.barState, BubbleBarVisualState.expanded);
    expect(
      find.byKey(const ValueKey('top_bar_inplace_workspace_toolbar')),
      findsOneWidget,
    );
  });

  testWidgets('BottomBarWorkspaceChip 支持左右滑动快切工作区', (tester) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    controller.openArtist(artistId: '2', artistName: '画师B');
    final initialId = controller.selectedWorkspaceId;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: BottomBarWorkspaceChip(controller: controller),
          ),
        ),
      ),
    );

    await tester.drag(
      find.byType(BottomBarWorkspaceChip),
      const Offset(-60, 0),
    );
    await tester.pumpAndSettle();

    expect(controller.selectedWorkspaceId, isNot(initialId));
  });

  testWidgets('FusedCornerCapsule 顶栏折叠时融合工具与工作区气泡', (tester) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    var expanded = false;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: FusedCornerCapsule(
              controller: controller,
              collapsedTopBarTools: CollapsedTopBarToolsConfig(
                items: [
                  CollapsedTopBarToolItem(
                    id: 'search',
                    label: '搜索',
                    icon: Icons.search_rounded,
                    onTap: () {},
                  ),
                ],
                onRestoreTopBar: () {},
              ),
              onExpand: () => expanded = true,
            ),
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('workspace_fused_capsule')), findsOneWidget);
    expect(
      find.byWidgetPredicate(
        (w) => w is VenireAutoGlyphIcon && w.iconData == Icons.search_rounded,
      ),
      findsOneWidget,
    );

    await tester.tap(find.byKey(const ValueKey('workspace_fused_capsule')));
    await tester.pump();
    expect(expanded, isTrue);
  });
}
