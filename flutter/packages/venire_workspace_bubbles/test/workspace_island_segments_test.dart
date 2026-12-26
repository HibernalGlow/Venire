import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

const _body = ValueKey('content');
Finder _segment(String id) => find.byKey(ValueKey('workspace_segment_$id'));
Finder _mark(String id) => find.byKey(ValueKey('workspace_mark_$id'));
BoxDecoration _paint(WidgetTester t, String id) =>
    t.widget<Container>(_mark(id)).decoration! as BoxDecoration;

WorkspaceBubbleController _controller(int count) {
  final c = WorkspaceBubbleController();
  addTearDown(c.dispose);
  for (var i = 0; i < count; i++) {
    c.openCustomWorkspace(
      workspaceId: 'w$i',
      displayTitle: 'Page $i',
      customKind: 'demo',
    );
  }
  return c;
}

Widget _host(
  WorkspaceBubbleController c, {
  VenireMotionTier tier = VenireMotionTier.rich,
  WorkspaceIslandPresentation presentation = WorkspaceIslandPresentation.pill,
  ValueChanged<String>? onSelect,
}) => MaterialApp(
  home: Scaffold(
    body: VenireMotionScope(
      tier: tier,
      child: WorkspaceFloatingStage(
        controller: c,
        isPhone: true,
        islandPresentation: presentation,
        onSelectWorkspace: onSelect,
        child: const SizedBox.expand(key: _body),
      ),
    ),
  ),
);

void main() {
  test('restoring an old floating choice and opening a series default to fullscreen', () {
    final c = _controller(1);
    c.setWindowMode(WorkspaceWindowMode.floating);
    final restored = _controller(0);
    restored.restoreFromJson(c.toJson(), collapseWindowOnRestore: true);
    restored.selectWorkspace('w0', collapseBar: true);
    expect(restored.windowMode, WorkspaceWindowMode.fullscreen);
    restored.collapseToFeed();
    restored.openNovelSeries(seriesId: '67', seriesTitle: 'Archive');
    expect(restored.windowMode, WorkspaceWindowMode.fullscreen);
    restored.setBarState(BubbleBarVisualState.expanded);
    restored.openCustomWorkspace(
      workspaceId: 'x',
      displayTitle: 'X',
      customKind: 'demo',
    );
    expect(restored.barState, BubbleBarVisualState.collapsed);
  });

  testWidgets('a hosted phone handle suppresses the duplicate corner capsule', (
    t,
  ) async {
    final c = _controller(3);
    Widget shell() => MaterialApp(
      home: Scaffold(
        body: WorkspaceBubbleBarOverlay(
          isPhone: true,
          controller: c,
          hideCollapsedPhoneBubble: c.isWorkspaceFocused,
          onSelectWorkspace: c.selectWorkspace,
          onDismissWorkspace: c.dismissWorkspace,
          onOpenDiscoverFeed: () {},
        ),
      ),
    );
    await t.pumpWidget(shell());
    expect(find.byType(FusedCornerCapsule), findsNothing);
    c.collapseToFeed();
    await t.pumpWidget(shell());
    await t.pumpAndSettle();
    expect(find.byType(FusedCornerCapsule), findsOneWidget);
  });

  testWidgets(
    'safe edge overlay leaves the center of the toolbar interactive',
    (t) async {
      final c = _controller(5);
      var tapped = false;
      await t.pumpWidget(
        MaterialApp(
          home: MediaQuery(
            data: const MediaQueryData(padding: EdgeInsets.only(top: 32)),
            child: WorkspaceFloatingStage(
              controller: c,
              isPhone: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => tapped = true,
              ),
            ),
          ),
        ),
      );
      final target = t.getCenter(_mark('w2'));
      expect(target.dy, 38);
      await t.tapAt(Offset(target.dx, 32 + 30));
      await t.pumpAndSettle();
      expect(tapped, isTrue);
      expect(c.selectedWorkspaceId, 'w4');
      await t.tapAt(target);
      await t.pumpAndSettle();
      expect(c.selectedWorkspaceId, 'w2');
    },
  );

  testWidgets('one white mark overlays the entire viewport with no frame', (
    t,
  ) async {
    await t.binding.setSurfaceSize(const Size(400, 890));
    addTearDown(() => t.binding.setSurfaceSize(null));
    final c = _controller(1);
    await t.pumpWidget(_host(c));
    expect(t.getRect(find.byKey(_body)), const Rect.fromLTWH(0, 0, 400, 890));
    expect(t.getSize(_mark('w0')), const Size(40, 4));
    expect(_paint(t, 'w0').color, Colors.white);
    expect(find.byType(WorkspaceDynamicIsland), findsNothing);
    expect(
      find.byKey(const ValueKey('workspace_floating_window')),
      findsNothing,
    );
    expect(
      WorkspaceStageScope.maybeOf(t.element(find.byKey(_body)))!
          .hostsWindowActions,
      isTrue,
    );
  });

  testWidgets(
    'tap a distant segment immediately and retarget while in motion',
    (t) async {
      final c = _controller(4);
      final selected = <String>[];
      await t.pumpWidget(
        _host(
          c,
          onSelect: (id) {
            selected.add(id);
            c.selectWorkspace(id, collapseBar: true);
          },
        ),
      );
      final original = _paint(t, 'w0').gradient;
      expect(original, isNotNull);
      expect(original, isNot(_paint(t, 'w1').gradient));
      expect(t.getSize(_segment('w0')), const Size.square(44));
      expect(t.getSize(_mark('w0')), const Size(32, 4));
      await t.tap(_mark('w0'));
      expect(c.selectedWorkspaceId, 'w0');
      await t.pump();
      await t.pump(const Duration(milliseconds: 40));
      final mid = t.getSize(_mark('w0')).width;
      expect(mid, greaterThan(32));
      expect(mid, lessThan(40));
      await t.tap(_mark('w2'));
      await t.pumpAndSettle();
      expect(selected, ['w0', 'w2']);
      expect(t.getSize(_mark('w2')), const Size(40, 8));
      expect(c.windowMode, WorkspaceWindowMode.fullscreen);
      expect(
        find.byKey(const ValueKey('workspace_fullscreen_island_expanded')),
        findsNothing,
      );
      expect(find.text('Page 2'), findsNothing);
      expect(t.getSemantics(_segment('w2')).label, 'Page 2');
      c.dismissWorkspace('w1');
      await t.pumpAndSettle();
      expect(_segment('w1'), findsNothing);
      expect(_paint(t, 'w0').gradient, original);
      final restored = _controller(0);
      restored.restoreFromJson(c.toJson(), collapseWindowOnRestore: true);
      restored.selectWorkspace('w0');
      await t.pumpWidget(_host(restored));
      await t.pumpAndSettle();
      expect(_paint(t, 'w0').gradient, original);
    },
  );

  testWidgets(
    'reduced motion keeps the page still and shortens the mark tween',
    (t) async {
      final c = _controller(3);
      await t.pumpWidget(_host(c, tier: VenireMotionTier.reduced));
      await t.tap(_mark('w0'));
      await t.pump();
      expect(t.getTopLeft(find.byKey(_body)), Offset.zero);
      await t.pump(const Duration(milliseconds: 40));
      expect(t.getTopLeft(find.byKey(_body)), Offset.zero);
      expect(t.getSize(_mark('w0')).width, inExclusiveRange(32, 40));
      await t.pump(const Duration(milliseconds: 110));
      expect(t.getSize(_mark('w0')), const Size(40, 8));
      expect(c.selectedWorkspaceId, 'w0');
    },
  );

  testWidgets(
    'animation off applies the selected geometry on the first frame',
    (t) async {
      final c = _controller(3);
      await t.pumpWidget(_host(c, tier: VenireMotionTier.off));
      await t.tap(_mark('w0'));
      await t.pump();
      expect(t.getSize(_mark('w0')), const Size(40, 8));
      expect(t.getSize(_mark('w2')), const Size(32, 4));
    },
  );

  testWidgets(
    'a crowded strip scrolls to the active item and remains tappable',
    (t) async {
      await t.binding.setSurfaceSize(const Size(360, 780));
      addTearDown(() => t.binding.setSurfaceSize(null));
      final c = _controller(12);
      await t.pumpWidget(_host(c));
      await t.pumpAndSettle();
      expect(_segment('w11').hitTestable(), findsOneWidget);
      expect(_segment('w0').hitTestable(), findsNothing);
      await t.drag(
        find.byKey(const ValueKey('workspace_fullscreen_island_handle')),
        const Offset(-440, 0),
      );
      await t.pumpAndSettle();
      expect(_segment('w0').hitTestable(), findsOneWidget);
      await t.tap(_segment('w0'));
      await t.pumpAndSettle();
      expect(c.selectedWorkspaceId, 'w0');
      c.selectWorkspace('w11');
      await t.pumpAndSettle();
      expect(_segment('w11').hitTestable(), findsOneWidget);
      expect(t.takeException(), isNull);
    },
  );

  testWidgets('keyboard activation, vertical actions and opt-in full panel', (
    t,
  ) async {
    final c = _controller(2);
    await t.pumpWidget(_host(c));
    await t.sendKeyEvent(LogicalKeyboardKey.tab);
    await t.pump();
    await t.sendKeyEvent(LogicalKeyboardKey.tab);
    await t.pump();
    await t.sendKeyEvent(LogicalKeyboardKey.enter);
    await t.pumpAndSettle();
    expect(c.selectedWorkspaceId, 'w0');
    await t.drag(_segment('w0'), const Offset(0, -76));
    await t.pumpAndSettle();
    expect(c.workspaces.single.workspaceId, 'w1');
    await t.pumpWidget(
      _host(c, presentation: WorkspaceIslandPresentation.full),
    );
    await t.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('workspace_fullscreen_island_expanded')),
      findsOneWidget,
    );
    await t.pumpWidget(_host(c));
    await t.pumpAndSettle();
    await t.drag(_segment('w1'), const Offset(0, 76));
    await t.pumpAndSettle();
    expect(c.windowMode, WorkspaceWindowMode.collapsed);
  });
}
