import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

void main() {
  testWidgets('Grid 与 MotionGrid 支持多跨度排列与尺寸度量透传', (tester) async {
    double? resolvedHeight;
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: SizedBox(
            width: 400,
            child: WorkspaceCardMetrics(
              unitHeight: 96,
              crossAxisCount: 4,
              child: MotionGrid(
                crossAxisCount: 4,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
                mainAxisExtent: 96,
                children: [
                  GridItem(
                    key: const ValueKey('item_a'),
                    crossAxisCellCount: 2,
                    mainAxisCellCount: 1,
                    child: Builder(
                      builder: (context) {
                        resolvedHeight = WorkspaceCardMetrics.heightOf(
                          context,
                          heightSpan: 2,
                        );
                        return const ColoredBox(color: Colors.amber);
                      },
                    ),
                  ),
                  const GridItem(
                    key: ValueKey('item_b'),
                    crossAxisCellCount: 2,
                    mainAxisCellCount: 2,
                    child: ColoredBox(color: Colors.teal),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(resolvedHeight, 192);
    final boxA = tester.renderObject<RenderBox>(
      find.byKey(const ValueKey('item_a')),
    );
    final boxB = tester.renderObject<RenderBox>(
      find.byKey(const ValueKey('item_b')),
    );
    expect(boxA.size.width, closeTo(196, 1.0));
    expect(boxA.size.height, closeTo(88, 1.0));
    expect(boxB.size.height, closeTo(184, 1.0));
  });

  testWidgets('SuperGrid 编辑态向 CardLayoutScope 注入 resizeHandle 与拖拽手柄', (
    tester,
  ) async {
    CardLayoutScope? capturedScope;
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: SizedBox(
            width: 480,
            child: SuperGrid(
              editing: true,
              crossAxisCount: 4,
              onResizeCard: (_, __, ___) {},
              children: [
                GridItem(
                  key: const ValueKey('card_1'),
                  crossAxisCellCount: 2,
                  mainAxisCellCount: 1,
                  logicalWidthSpan: 2,
                  child: Builder(
                    builder: (context) {
                      capturedScope = CardLayoutScope.maybeOf(context);
                      return const VenireWidgetCardShell(
                        icon: Icons.widgets_rounded,
                        title: 'Library',
                        accentRole: WidgetAccentRole.primary,
                        useCardLayoutScope: true,
                        child: Text('Body'),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(capturedScope, isNotNull);
    expect(capturedScope!.editing, isTrue);
    expect(capturedScope!.resizeHandle, isNotNull);
    expect(find.byType(CardResizeHandle), findsOneWidget);
    expect(find.text('Library'), findsOneWidget);
    expect(find.text('Body'), findsOneWidget);
  });

  testWidgets('VenireWidgetCardShell 支持超椭圆外框及两种高度模式', (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: Column(
            children: [
              SizedBox(
                width: 300,
                height: 180,
                child: VenireWidgetCardShell(
                  cardKey: const ValueKey('shell_fixed'),
                  icon: Icons.bookmark_rounded,
                  title: 'Fixed Slot',
                  badgeText: '12',
                  accentRole: WidgetAccentRole.secondary,
                  onCardTap: () => tapped = true,
                  child: const Text('Expanded Body'),
                ),
              ),
              SizedBox(
                width: 300,
                child: VenireWidgetCardShell(
                  cardKey: const ValueKey('shell_flex'),
                  icon: Icons.search_rounded,
                  title: 'Flex Slot',
                  badgeText: 'Live',
                  accentRole: WidgetAccentRole.tertiary,
                  iconShape: null,
                  badgeUsesAccent: true,
                  expandBody: false,
                  child: const Text('Compact Body'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fixedMat = tester.widget<Material>(
      find.byKey(const ValueKey('shell_fixed')),
    );
    expect(fixedMat.shape, isA<RoundedSuperellipseBorder>());
    await tester.tap(find.text('Expanded Body'));
    expect(tapped, isTrue);

    expect(find.text('Compact Body'), findsOneWidget);
    expect(find.text('Live'), findsOneWidget);
  });

  testWidgets('DeferredPointerHandler 与 DeferPointer 正常挂载并命中测试', (tester) async {
    var pressed = false;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: DeferredPointerHandler(
            child: Center(
              child: DeferPointer(
                child: GestureDetector(
                  onTap: () => pressed = true,
                  child: const SizedBox(
                    width: 48,
                    height: 48,
                    child: Text('Tap'),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Tap'));
    expect(pressed, isTrue);
  });

  testWidgets('SuperGrid 右下角拖拽手柄触发实时尺寸吸附预览并回调 onResizeCard', (
    tester,
  ) async {
    Key? resizedKey;
    int? resizedW;
    int? resizedH;

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: SizedBox(
            width: 480,
            child: SuperGrid(
              editing: true,
              crossAxisCount: 4,
              mainAxisExtent: 100,
              onResizeCard: (k, w, h) {
                resizedKey = k;
                resizedW = w;
                resizedH = h;
              },
              children: const [
                GridItem(
                  key: ValueKey('card_resize'),
                  crossAxisCellCount: 2,
                  mainAxisCellCount: 1,
                  logicalWidthSpan: 2,
                  child: VenireWidgetCardShell(
                    icon: Icons.widgets_rounded,
                    title: 'Resizable',
                    accentRole: WidgetAccentRole.primary,
                    useCardLayoutScope: true,
                    child: Text('Body'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final handle = find.byType(CardResizeHandle);
    expect(handle, findsOneWidget);

    final gesture = await tester.startGesture(tester.getCenter(handle));
    await gesture.moveBy(const Offset(130, 110));
    await tester.pump();

    expect(
      find.byKey(const ValueKey("super_grid_resize_badge_[<'card_resize'>]")),
      findsOneWidget,
    );

    await gesture.up();
    await tester.pumpAndSettle();

    expect(resizedKey, const ValueKey('card_resize'));
    expect(resizedW, greaterThanOrEqualTo(3));
    expect(resizedH, greaterThanOrEqualTo(2));
  });

  testWidgets('SuperGrid 标题拖拽移动展示实时落点预览并回调 onChanged 重排', (
    tester,
  ) async {
    List<Key?>? reorderedKeys;

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: SizedBox(
            width: 480,
            child: SuperGrid(
              editing: true,
              crossAxisCount: 4,
              mainAxisExtent: 100,
              onChanged: (items) {
                reorderedKeys = [for (final i in items) i.key];
              },
              onResizeCard: (_, __, ___) {},
              children: const [
                GridItem(
                  key: ValueKey('first'),
                  crossAxisCellCount: 2,
                  mainAxisCellCount: 1,
                  logicalWidthSpan: 2,
                  child: VenireWidgetCardShell(
                    icon: Icons.looks_one_rounded,
                    title: 'Card One',
                    accentRole: WidgetAccentRole.primary,
                    useCardLayoutScope: true,
                    child: Text('1'),
                  ),
                ),
                GridItem(
                  key: ValueKey('second'),
                  crossAxisCellCount: 2,
                  mainAxisCellCount: 1,
                  logicalWidthSpan: 2,
                  child: VenireWidgetCardShell(
                    icon: Icons.looks_two_rounded,
                    title: 'Card Two',
                    accentRole: WidgetAccentRole.secondary,
                    useCardLayoutScope: true,
                    child: Text('2'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final firstCenter = tester.getCenter(find.text('Card One'));
    final secondCenter = tester.getCenter(find.text('Card Two'));
    final gesture = await tester.startGesture(firstCenter);
    await tester.pump(const Duration(milliseconds: 120));
    await gesture.moveTo(secondCenter);
    await tester.pump(const Duration(milliseconds: 150));

    expect(
      find.byKey(const ValueKey("super_grid_drop_preview_[<'first'>]")),
      findsOneWidget,
    );

    await gesture.up();
    await tester.pumpAndSettle();

    expect(
      reorderedKeys,
      equals(const [ValueKey('second'), ValueKey('first')]),
    );
  });

  testWidgets('2列窄屏下纵向缩放 4 列满宽小组件时保留 cols=4 不缩水为 2', (
    tester,
  ) async {
    List<VenireWidgetPlacement>? updated;
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: SizedBox(
            width: 520,
            child: VenireWidgetBoard(
              slotKeyPrefix: 'slot_',
              placements: const [
                VenireWidgetPlacement(
                  id: 'following_recommended_artists',
                  span: WidgetSpan.full4x1,
                  surfaceStyle: WidgetSurfaceStyle.transparent,
                  chromeMode: WidgetChromeMode.ambient,
                ),
              ],
              isEditing: true,
              columns: 4,
              cellHeight: 216,
              spacing: 12,
              onUpdatePlacements: (next) => updated = next,
              onToggleEditing: () {},
              itemBuilder: (context, scope, editControls) =>
                  VenireWidgetCardShell(
                    icon: Icons.people_outline_rounded,
                    title: '推荐画师',
                    accentRole: WidgetAccentRole.secondary,
                    isEditing: scope.isEditing,
                    useCardLayoutScope: true,
                    editControls: editControls,
                    child: const SizedBox.expand(),
                  ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final handle = find.byType(CardResizeHandle);
    expect(handle, findsOneWidget);

    final gesture = await tester.startGesture(tester.getCenter(handle));
    await gesture.moveBy(const Offset(0, 48));
    await tester.pump();
    await gesture.up();
    await tester.pumpAndSettle();

    expect(updated, isNotNull);
    expect(updated!.single.span.cols, 4);
    expect(updated!.single.customHeightDp, isNotNull);
  });
}
