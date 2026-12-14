import 'package:test/test.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  test('逐级回退栈：在画师气泡内打开搜索气泡后关闭，精确退回画师气泡', () {
    final controller = WorkspaceBubbleController();
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'artist:1001',
        displayTitle: '白面鸮画师',
        kind: WorkspaceBubbleKind.artist,
        itemCount: 12,
      ),
    );
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'search:tag-arknights',
        displayTitle: '搜索：明日方舟',
        kind: WorkspaceBubbleKind.specialPanel,
      ),
    );

    expect(controller.selectedWorkspaceId, 'search:tag-arknights');
    expect(controller.popOneLevel(), isTrue);
    expect(controller.selectedWorkspaceId, 'artist:1001');
    expect(controller.isWorkspaceFocused, isTrue);

    expect(controller.popOneLevel(), isTrue);
    expect(controller.isWorkspaceFocused, isFalse);
    expect(controller.workspaces.length, 2);
  });

  test('显式关闭顶层气泡时，焦点自动交还上一层气泡', () {
    final controller = WorkspaceBubbleController();
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'artist:1',
        displayTitle: 'A',
        kind: WorkspaceBubbleKind.artist,
      ),
    );
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'novel:2',
        displayTitle: '轻小说',
        kind: WorkspaceBubbleKind.novel,
        progress: 0.42,
      ),
    );

    expect(controller.workspaces.first.isSquare, isTrue);
    expect(controller.workspaces.first.subtitle, '小说 42%');

    controller.dismissWorkspace('novel:2');
    expect(controller.selectedWorkspaceId, 'artist:1');
    expect(controller.workspaces.length, 1);
  });

  test('多气泡减少到单气泡时默认全屏，并同步剩余气泡首选模式', () {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    final artist = controller.openArtist(
      artistId: '1',
      artistName: '画师A',
      initialWindowMode: WorkspaceWindowMode.fullscreen,
    );
    controller.openSpecialPanel(
      SpecialPanelKind.search,
      singleInstance: false,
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
    expect(controller.selectedWorkspaceId, artist.workspaceId);
  });

  test('单气泡窗口模式可配置为悬浮，关闭其余气泡后保持悬浮', () {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.setSingleBubbleWindowMode(WorkspaceWindowMode.floating);
    controller.openArtist(
      artistId: '1',
      artistName: '画师A',
      initialWindowMode: WorkspaceWindowMode.floating,
    );
    controller.openArtist(
      artistId: '2',
      artistName: '画师B',
      initialWindowMode: WorkspaceWindowMode.floating,
    );

    controller.dismissWorkspace(controller.selectedWorkspaceId!);

    expect(controller.workspaces.length, 1);
    expect(controller.windowMode, WorkspaceWindowMode.floating);
    expect(
      controller.activeWorkspace?.preferredWindowMode,
      WorkspaceWindowMode.floating,
    );
  });

  test('三态窗口模式、气泡栏三态、溢出与内存水位休眠回收对齐 CMP WorkspaceManager', () {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);

    for (var i = 1; i <= 7; i++) {
      controller.openArtist(artistId: '$i', artistName: '画师$i');
    }

    expect(controller.visibleCollapsedBubbles().length, 2);
    expect(controller.visibleExpandedBubbles().length, 5);
    expect(controller.overflowWorkspaces().length, 2);
    expect(
      controller.liveWorkspaceCount(),
      lessThanOrEqualTo(WorkspaceBubbleController.lruActiveLimit),
    );

    // 窗口三态切换：FULLSCREEN <-> FLOATING <-> COLLAPSED
    expect(controller.windowMode, WorkspaceWindowMode.fullscreen);
    controller.toggleFloatingMode();
    expect(controller.windowMode, WorkspaceWindowMode.floating);
    controller.collapseToFeed();
    expect(controller.windowMode, WorkspaceWindowMode.collapsed);
    expect(controller.isWorkspaceFocused, isFalse);

    // 气泡栏三态与溢出开关
    controller.setBarState(BubbleBarVisualState.expanded);
    expect(controller.barState, BubbleBarVisualState.expanded);
    controller.toggleOverflow();
    expect(controller.overflowOpen, isTrue);
    controller.setBarState(BubbleBarVisualState.stashed);
    expect(controller.overflowOpen, isFalse);

    // 高内存水位触发后台休眠回收
    final recycled = controller.trimUnderMemoryPressure(
      const WorkspaceMemorySnapshot(
        usedBytes: 950,
        maxBytes: 1000,
      ),
    );
    expect(recycled, greaterThanOrEqualTo(0));
    expect(
      controller.liveWorkspaceCount(),
      lessThanOrEqualTo(defaultCriticalMemoryLiveCount),
    );

    // 估算缓存占用纯函数验证
    expect(
      estimateArtistWorkspaceBytes(
        worksCount: 20,
        bookmarksCount: 8,
        artworkTabsCount: 2,
      ),
      greaterThan(defaultWorkspaceBaseBytes),
    );
    expect(
      estimateNovelWorkspaceBytes(textChars: 5000, imageCount: 2),
      greaterThan(defaultWorkspaceBaseBytes),
    );
    expect(
      estimateSpecialPanelBytes(itemCount: 30, hasDetailOpen: false),
      greaterThan(defaultWorkspaceBaseBytes),
    );
  });
}
