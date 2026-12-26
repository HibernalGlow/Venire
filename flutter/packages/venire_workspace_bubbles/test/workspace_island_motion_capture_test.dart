import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  testWidgets('capture workspace island expansion motion frames', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(520, 520));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final controller = WorkspaceBubbleController();
    addTearDown(controller.dispose);
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'search:motion-demo',
        displayTitle: '搜索工作区',
        kind: WorkspaceBubbleKind.specialPanel,
        specialPanelKind: SpecialPanelKind.search,
      ),
    );
    controller.openOrFocus(
      const WorkspaceBubbleItem(
        workspaceId: 'artist:motion-demo',
        displayTitle: '画师工作区',
        kind: WorkspaceBubbleKind.artist,
        artistId: 'motion-demo',
      ),
    );
    controller.setWindowMode(WorkspaceWindowMode.floating);

    final boundaryKey = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.dark),
        home: RepaintBoundary(
          key: boundaryKey,
          child: Scaffold(
            backgroundColor: const Color(0xFF11131A),
            body: Center(
              child: SizedBox(
                width: 460,
                height: 460,
                child: WorkspaceFloatingStage(
                  controller: controller,
                  isPhone: true,
                  child: const Center(
                    child: Text('搜索结果画布', style: TextStyle(fontSize: 18)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 1));

    const frameNames = ['00-pill', '01-early', '02-mid', '03-late', '04-rest'];
    Future<void> capture(String name) async => expectLater(
      find.byKey(boundaryKey),
      matchesGoldenFile('goldens/workspace_island_motion_$name.png'),
    );

    await capture(frameNames.first);
    await tester.tap(find.byKey(const ValueKey('workspace_island_compact')));
    // The floating pill accepts double taps before the panel starts opening.
    await tester.pump(kDoubleTapTimeout);
    await tester.pump();
    for (final (name, duration) in [
      (frameNames[1], const Duration(milliseconds: 30)),
      (frameNames[2], const Duration(milliseconds: 60)),
      (frameNames[3], const Duration(milliseconds: 90)),
      (frameNames[4], const Duration(milliseconds: 140)),
    ]) {
      await tester.pump(duration);
      await capture(name);
    }

    expect(
      find.byKey(const ValueKey('workspace_island_expanded')),
      findsOneWidget,
    );
  });
}
