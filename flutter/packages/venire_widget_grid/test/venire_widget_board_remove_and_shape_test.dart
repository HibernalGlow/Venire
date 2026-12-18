import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

void main() {
  group('VenireWidgetBoard 删除/隐藏恢复与 Expressive 1:1 等比形状', () {
    testWidgets('编辑态删除动态设置小组件直接移除，删除内置小组件隐藏并支持一键恢复', (tester) async {
      tester.view.physicalSize = const Size(900, 800);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      var editing = true;
      late StateSetter update;
      var placements = <VenireWidgetPlacement>[
        const VenireWidgetPlacement(id: 'stats', span: WidgetSpan.compact1x1),
        const VenireWidgetPlacement(
          id: 'setting:cards.title',
          span: WidgetSpan.compact1x1,
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                update = setState;
                return VenireWidgetBoard(
                  slotKeyPrefix: 'test_slot_',
                  placements: placements,
                  isEditing: editing,
                  columns: 2,
                  cellHeight: 156,
                  spacing: 12,
                  titleResolver: (id) => id == 'stats' ? '数据中心' : '显示作品标题',
                  onUpdatePlacements: (next) =>
                      setState(() => placements = next),
                  onToggleEditing: () {},
                  itemBuilder: (context, scope, editControls) =>
                      VenireWidgetCardShell(
                        title: scope.id == 'stats' ? '数据中心' : '显示作品标题',
                        icon: Icons.widgets_rounded,
                        accentRole: WidgetAccentRole.primary,
                        isEditing: scope.isEditing,
                        editControls: editControls,
                        child: const SizedBox.shrink(),
                      ),
                );
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 1. 删除动态设置小组件 -> 从 placements 中彻底移除，不出现在隐藏恢复条
      await tester.tap(
        find.byKey(const ValueKey('widget_remove_setting:cards.title')),
      );
      await tester.pumpAndSettle();

      expect(placements.any((p) => p.id == 'setting:cards.title'), isFalse);
      expect(
        find.byKey(const ValueKey('widget_board_hidden_restore_bar')),
        findsNothing,
      );

      // 2. 删除内置小组件 -> 标记 visible=false 并出现在隐藏恢复条，点击恢复重新显示
      await tester.tap(find.byKey(const ValueKey('widget_remove_stats')));
      await tester.pumpAndSettle();

      expect(placements.firstWhere((p) => p.id == 'stats').visible, isFalse);
      expect(
        find.byKey(const ValueKey('widget_board_hidden_restore_bar')),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const ValueKey('widget_restore_stats')));
      await tester.pumpAndSettle();

      expect(placements.firstWhere((p) => p.id == 'stats').visible, isTrue);
      expect(
        find.byKey(const ValueKey('widget_board_hidden_restore_bar')),
        findsNothing,
      );
      final undo = find.byKey(const ValueKey('widget_board_undo'));
      for (final (count, visible) in [(1, false), (1, true), (2, true)]) {
        await tester.tap(undo);
        await tester.pumpAndSettle();
        expect(placements, hasLength(count));
        expect(placements.first.visible, visible);
      }
      expect(tester.widget<IconButton>(undo).onPressed, isNull);

      await tester.tap(find.byKey(const ValueKey('widget_remove_stats')));
      await tester.pumpAndSettle();
      expect(tester.widget<IconButton>(undo).onPressed, isNotNull);
      update(() => editing = false);
      await tester.pumpAndSettle();
      expect(undo, findsNothing);
      update(() => editing = true);
      await tester.pumpAndSettle();
      expect(tester.widget<IconButton>(undo).onPressed, isNull);

      await tester.tap(find.byKey(const ValueKey('widget_restore_stats')));
      await tester.pumpAndSettle();
      expect(tester.widget<IconButton>(undo).onPressed, isNotNull);
      update(() => placements = placements.reversed.toList());
      await tester.pumpAndSettle();
      expect(tester.widget<IconButton>(undo).onPressed, isNull);
    });

    testWidgets('Expressive 异形在宽 1×1 槽位中保持 1:1 等比居中不被横向拉伸', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 260,
                height: 156,
                child: VenireWidgetCardShell(
                  title: '数据中心',
                  icon: Icons.bar_chart_rounded,
                  accentRole: WidgetAccentRole.primary,
                  surfaceStyle: WidgetSurfaceStyle.expressiveShape,
                  chromeMode: WidgetChromeMode.ambient,
                  surfaceShape: M3EShapeKind.sunny,
                  child: Center(child: Text('30')),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final shapeSize = tester.getSize(find.byType(M3EShapeContainer));
      expect(shapeSize.width, closeTo(156.0, 0.5));
      expect(shapeSize.height, closeTo(156.0, 0.5));
      expect(shapeSize.width, equals(shapeSize.height));
    });
  });
}
