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

  testWidgets('嵌入右侧分屏泳道时拖动关闭区锚定在气泡旁而非窗口最左侧', (tester) async {
    tester.view.physicalSize = const Size(1200, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openArtist(artistId: '1', artistName: '画师A');
    final dismissed = <String>[];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Row(
            children: [
              const SizedBox(width: 600),
              Expanded(
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: SidebarWorkspaceBubbles(
                    controller: controller,
                    sidebarExpanded: false,
                    onSelectWorkspace: controller.selectWorkspace,
                    onDismissWorkspace: dismissed.add,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final bubble = find.byKey(const ValueKey('sidebar_workspace_bubble_ws-1'));
    expect(bubble, findsOneWidget);

    final bubbleRect = tester.getRect(bubble);
    final gesture = await tester.startGesture(bubbleRect.center);
    // The first move wins the drag gesture. The next update inserts the overlay.
    await gesture.moveBy(const Offset(-24, 0));
    await gesture.moveBy(const Offset(-4, 0));
    await tester.pump();

    final zoneFinder = find.byKey(
      const ValueKey('workspace_bubble_dismiss_zone'),
    );
    expect(zoneFinder, findsOneWidget);
    // Measure the layout anchor outside the hot target's 1.06x transform.
    final zoneRect = tester.getRect(find.ancestor(
      of: zoneFinder,
      matching: find.byType(AnimatedScale),
    ).first);
    expect(zoneRect.left, greaterThan(300));
    expect(bubbleRect.left - zoneRect.right, closeTo(20, 4));
    expect(zoneRect.width, greaterThanOrEqualTo(180));

    await gesture.moveBy(const Offset(-80, 0));
    await tester.pump();
    await gesture.up();
    await tester.pumpAndSettle();

    expect(dismissed, ['ws-1']);
  });

  testWidgets('向上拖动关闭区锚定在气泡上方而非窗口顶部边缘', (tester) async {
    tester.view.physicalSize = const Size(800, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    var dismissed = false;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Align(
            alignment: Alignment.bottomCenter,
            child: Padding(
              padding: const EdgeInsets.only(bottom: 32),
              child: WorkspaceBubbleDragDismiss(
                key: const ValueKey('bottom_drag_bubble'),
                direction: WorkspaceBubbleDismissDirection.up,
                onDismiss: () => dismissed = true,
                feedbackBuilder: (_) => const SizedBox(width: 44, height: 44),
                child: const SizedBox(width: 44, height: 44),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final bubble = find.byKey(const ValueKey('bottom_drag_bubble'));
    final bubbleRect = tester.getRect(bubble);
    final gesture = await tester.startGesture(bubbleRect.center);
    await gesture.moveBy(const Offset(0, -24));
    await tester.pump();

    final zoneFinder = find.byKey(
      const ValueKey('workspace_bubble_dismiss_zone'),
    );
    expect(zoneFinder, findsOneWidget);
    final zoneRect = tester.getRect(zoneFinder);
    expect(zoneRect.top, greaterThan(500));
    expect(bubbleRect.top - zoneRect.bottom, closeTo(20, 4));

    await gesture.moveBy(const Offset(0, -80));
    await tester.pump();
    await gesture.up();
    await tester.pumpAndSettle();

    expect(dismissed, isTrue);
  });
}
