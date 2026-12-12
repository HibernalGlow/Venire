import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  testWidgets('顶栏堆叠气泡可在同一次拖动中先选中再关闭', (tester) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    controller.openArtist(artistId: '2', artistName: '画师B');
    final dismissed = <String>[];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          appBar: AppBar(
            actions: [
              TopBarInPlaceWorkspaceBubble(
                controller: controller,
                onDismissWorkspace: dismissed.add,
              ),
            ],
          ),
          body: const SizedBox.expand(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final bubble = find.byKey(const ValueKey('top_bar_workspace_bubble_ws-1'));
    expect(bubble, findsOneWidget);

    final position = tester.getCenter(bubble);
    final gesture = await tester.startGesture(position);
    await gesture.moveBy(const Offset(0, 20));
    await tester.pump();
    await gesture.moveBy(const Offset(0, 80));
    await tester.pump();
    await gesture.up();
    await tester.pumpAndSettle();

    expect(dismissed, ['ws-1']);
  });

  testWidgets('侧栏气泡无需展开气泡栏即可向外拖动关闭', (tester) async {
    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    final dismissed = <String>[];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Align(
            alignment: Alignment.centerLeft,
            child: SidebarWorkspaceBubbles(
              controller: controller,
              sidebarExpanded: false,
              onSelectWorkspace: controller.selectWorkspace,
              onDismissWorkspace: dismissed.add,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final bubble = find.byKey(const ValueKey('sidebar_workspace_bubble_ws-1'));
    expect(bubble, findsOneWidget);

    await tester.drag(bubble, const Offset(-100, 0));
    await tester.pumpAndSettle();

    expect(dismissed, ['ws-1']);
  });
}
