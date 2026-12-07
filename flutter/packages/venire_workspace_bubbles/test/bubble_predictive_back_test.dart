import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

Future<void> _sendBackGesture(
  WidgetTester tester,
  String method, [
  Map<String, Object?>? arguments,
]) async {
  await tester.binding.defaultBinaryMessenger.handlePlatformMessage(
    SystemChannels.backGesture.name,
    const StandardMethodCodec().encodeMethodCall(MethodCall(method, arguments)),
    (ByteData? _) {},
  );
}

Map<String, Object?> _gestureEvent(double progress) => <String, Object?>{
  'touchOffset': <Object?>[10.0, 100.0],
  'progress': progress,
  'swipeEdge': 0,
};

void main() {
  testWidgets('WorkspaceFloatingStage 接入预测性返回：侧滑预览并提交退回主界面', (
    tester,
  ) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'artist:123',
        displayTitle: '白面鸮画师',
        kind: WorkspaceBubbleKind.artist,
      ),
    );
    controller.setWindowMode(WorkspaceWindowMode.floating);
    expect(controller.isWorkspaceFocused, isTrue);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: WorkspaceFloatingStage(
            controller: controller,
            isPhone: true,
            child: const Center(child: Text('Artist Bubble Content')),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.2));
    await tester.pump();
    await _sendBackGesture(
      tester,
      'updateBackGestureProgress',
      _gestureEvent(0.55),
    );
    await tester.pump();
    expect(controller.isWorkspaceFocused, isTrue);

    await _sendBackGesture(tester, 'commitBackGesture');
    await tester.pumpAndSettle();
    expect(controller.isWorkspaceFocused, isFalse);
  });

  testWidgets('WorkspaceBubbleBarOverlay 展开态接入预测性返回：侧滑提交收起气泡栏', (
    tester,
  ) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'artist:456',
        displayTitle: '墨叶',
        kind: WorkspaceBubbleKind.artist,
      ),
    );
    controller.unfocusToMain();
    controller.setBarState(BubbleBarVisualState.expanded);
    expect(controller.barState, BubbleBarVisualState.expanded);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: WorkspaceBubbleBarOverlay(
            controller: controller,
            isPhone: true,
            onSelectWorkspace: (_) {},
            onDismissWorkspace: (_) {},
            onOpenDiscoverFeed: () {},
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.2));
    await tester.pump();
    await _sendBackGesture(tester, 'commitBackGesture');
    await tester.pumpAndSettle();

    expect(controller.barState, BubbleBarVisualState.collapsed);
  });
}
