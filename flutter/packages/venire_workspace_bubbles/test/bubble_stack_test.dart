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
}
