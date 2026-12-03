import 'package:test/test.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

void main() {
  group('WorkspaceBoardLayout (Rossi 底座)', () {
    test('跨面板搬运、跨度缩放与容错 JSON 往返', () {
      var board = const WorkspaceBoardLayout();
      board = board.placeCard(
        cardId: 'ptilo_artists',
        panelId: 'discover',
        siblingCardIds: const ['rossi_heatmap'],
        insertIndex: 0,
        fallbackFor: (id) => CardLayout(panelId: 'discover', visible: true, order: 0),
      );
      board = board.resizeCard(
        cardId: 'ptilo_artists',
        panelId: 'discover',
        order: 0,
        widthSpan: 2,
        heightSpan: 2,
      );

      final restored = WorkspaceBoardLayout.fromJson(board.toJson());
      expect(restored.cardLayout('ptilo_artists')?.panelId, 'discover');
      expect(restored.cardLayout('ptilo_artists')?.widthSpan, 2);
      expect(restored.cardLayout('ptilo_artists')?.heightSpan, 2);
      expect(restored.cardLayout('rossi_heatmap')?.order, 1);

      // 非法项自动丢弃，不破坏其余合法记账
      final corrupted = WorkspaceBoardLayout.fromJson({
        'panels': {'bad': {'visible': 'nope'}},
        'cards': {
          'bad': {'panelId': 123},
          'good': {'panelId': 'info', 'visible': true, 'order': 0},
        },
      });
      expect(corrupted.panels, isEmpty);
      expect(corrupted.cards.keys, ['good']);
    });
  });

  group('WidgetSizeClass 与 supportedSpans (Ptilo 契约)', () {
    test('四级响应式尺寸分类准确', () {
      expect(resolveWidgetSizeClass(WidgetSpan.compact1x1), WidgetSizeClass.compact);
      expect(resolveWidgetSizeClass(WidgetSpan.wide2x1), WidgetSizeClass.wide);
      expect(resolveWidgetSizeClass(WidgetSpan.medium2x2), WidgetSizeClass.medium);
      expect(resolveWidgetSizeClass(WidgetSpan.expanded4x2), WidgetSizeClass.expanded);
    });

    test('手机 2 列自动过滤 4 列尺寸档位并去重排序', () {
      final phoneSpans = availableSpansForColumns(
        supportedSpans: const [
          WidgetSpan.expanded4x2,
          WidgetSpan.compact1x1,
          WidgetSpan.wide2x1,
          WidgetSpan.medium2x2,
        ],
        columns: 2,
      );
      expect(phoneSpans, [
        WidgetSpan.compact1x1,
        WidgetSpan.wide2x1,
        WidgetSpan.medium2x2,
      ]);
    });
  });

  group('单调阅读序派生排布与网格跨度', () {
    test('packWidgetSlots 保持单调顺序并在窄列下自动压缩超宽跨度', () {
      final packed = packWidgetSlots(
        items: const [
          (id: 'a', span: WidgetSpan.wide2x1),
          (id: 'b', span: WidgetSpan.expanded4x2),
          (id: 'c', span: WidgetSpan.compact1x1),
        ],
        columns: 2,
      );
      expect(packed.rects[0].row, 0);
      expect(packed.rects[0].colSpan, 2);
      expect(packed.rects[1].row, 1);
      expect(packed.rects[1].colSpan, 2); // 4x2 自动压成 2x2
      expect(packed.rects[2].row, 3);
      expect(packed.totalRows, 4);

      final targetIdx = resolveWidgetDragTargetIndex(
        dragCenterX: 50,
        dragCenterY: 160,
        rects: packed.rects,
        cellWidthPx: 100,
        cellHeightPx: 100,
        spacingPx: 8,
        currentIndex: 0,
      );
      expect(targetIdx, 1);
    });

    test('resolveCrossAxisCellCount 在窄面板按 minimumWidth 自动升列', () {
      final cells = resolveCrossAxisCellCount(
        widthSpan: 1,
        band: WorkspaceGridBand.medium,
        availableWidth: 600,
        minimumWidth: 260,
      );
      // 600px 下 2/8 列仅 ~144px < 260px，自动升为 4/8 列 (~296px)
      expect(cells, 4);
    });
  });
}
