import 'package:test/test.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

void main() {
  group('QuickReview 1:1 契约测试', () {
    test('parseReviewSize 对齐 Kotlin QuickReviewSettings.kt', () {
      expect(parseReviewSize(''), 0);
      expect(parseReviewSize('   '), 0);
      expect(parseReviewSize('40'), 40);
      expect(parseReviewSize('0'), isNull);
      expect(parseReviewSize('-12'), isNull);
      expect(parseReviewSize('abc'), isNull);
    });

    test('批次历史栈、已读过滤、撤销与重置作用域', () {
      final ctrl = QuickReviewController(
        initialPreferences: const QuickReviewPreferences(batchSize: 2),
      );
      addTearDown(ctrl.dispose);

      final pool = ['101', '102', '103', '104'];
      ctrl.startBatch(pool);
      expect(ctrl.currentBatch?.workIds, ['101', '102']);
      expect(ctrl.batchIndex, 1);
      expect(ctrl.batchHistoryCount, 1);

      ctrl.markWorkStatus('101', QuickReviewReadState.read);
      expect(ctrl.reviewedCount, 1);
      expect(ctrl.canUndo, isTrue);

      expect(ctrl.undoLast(), isTrue);
      expect(ctrl.reviewedCount, 0);
      expect(ctrl.canUndo, isFalse);

      // 完成当前批次并进入下一批（过滤已读）
      ctrl.setAutoAdvance(true);
      ctrl.completeBatch(pool);
      expect(ctrl.batchIndex, 2);
      expect(ctrl.currentBatch?.workIds, ['103', '104']);
      expect(ctrl.canGoPreviousBatch, isTrue);

      ctrl.previousBatch();
      expect(ctrl.batchIndex, 1);
      expect(ctrl.canGoNextSavedBatch, isTrue);

      // 仅重置当前批次不影响另一批
      ctrl.markWorkStatus('103', QuickReviewReadState.read);
      ctrl.resetRead(QuickReviewResetScope.currentBatch);
      expect(ctrl.statuses['101'], QuickReviewReadState.unread);
      expect(ctrl.statuses['103'], QuickReviewReadState.read);

      // 重置全部已读（保留 skipped）
      ctrl.markWorkStatus('104', QuickReviewReadState.skipped);
      ctrl.resetRead(QuickReviewResetScope.account);
      expect(ctrl.statuses['103'], QuickReviewReadState.unread);
      expect(ctrl.statuses['104'], QuickReviewReadState.skipped);
    });

    test('批次撤销跨快照保存，连续撤销还原单件状态和卡片位置', () {
      final ctrl = QuickReviewController(accountId: 11, autoAdvance: true);
      addTearDown(ctrl.dispose);
      ctrl.startBatch(['a', 'b', 'c', 'd']);
      final origin = ctrl.currentBatch!.id;
      ctrl.recordSeenPage('a', 0, pageCount: 3);
      ctrl.markWorkStatus('b', QuickReviewReadState.read);
      ctrl.markWorkStatus('c', QuickReviewReadState.skipped);
      ctrl.saveViewportForBatch(
        targetBatchId: origin,
        currentIndex: 2,
        scrollIndex: 2,
        scrollOffset: 285,
      );
      ctrl.completeBatch(['e']);
      final forward = ctrl.currentBatch!.id;
      final persisted = ctrl.toJson();
      final reopened = QuickReviewController(accountId: 11)
        ..restoreFromJson(persisted);
      addTearDown(reopened.dispose);
      reopened.saveViewportForBatch(
        targetBatchId: forward,
        scrollIndex: 0,
        scrollOffset: 53,
      );
      expect(reopened.toJson()['undoStack'], persisted['undoStack']);
      expect(reopened.undoLast(), isTrue);
      expect(reopened.currentBatch!.id, origin);
      expect(reopened.currentBatch!.currentIndex, 2);
      expect(reopened.currentBatch!.scrollOffset, 285);
      expect(reopened.statuses, {
        'a': QuickReviewReadState.viewed,
        'b': QuickReviewReadState.read,
        'c': QuickReviewReadState.skipped,
        'd': QuickReviewReadState.unread,
      });
      expect(reopened.seenPagesOf('a'), {0});
      expect(reopened.undoLast(), isTrue);
      expect(reopened.statuses['c'], QuickReviewReadState.unread);
      reopened.nextBatch([]);
      expect(reopened.currentBatch!.id, forward);
      expect(reopened.currentBatch!.scrollOffset, 53);
      reopened.restoreFromJson(null, accountId: 12);
      expect(reopened.canUndo, isFalse);
    });

    test('原地重复完成不增加撤销，已读换批只回退位置，重置和裁剪清理历史', () {
      final ctrl = QuickReviewController();
      addTearDown(ctrl.dispose);
      ctrl.startBatch(['a']);
      ctrl.completeBatch([]);
      ctrl.completeBatch([]);
      expect(ctrl.toJson()['undoStack'], hasLength(1));
      ctrl.completeBatch(['b'], autoAdvance: true);
      expect(ctrl.undoLast(), isTrue);
      expect(ctrl.batchIndex, 1);
      expect(ctrl.statuses['a'], QuickReviewReadState.read);
      ctrl.startBatch(['c']);
      for (var i = 0; i < QuickReviewController.maxBatchHistory; i++) {
        ctrl.startBatch(['item-$i']);
      }
      expect(ctrl.canUndo, isFalse);
      ctrl.completeBatch([]);
      ctrl.resetRead(QuickReviewResetScope.currentBatch);
      expect(ctrl.canUndo, isFalse);
      ctrl.completeBatch([]);
      ctrl.savePreferences(
        ctrl.preferences.copyWith(source: QuickReviewSource.history),
      );
      expect(ctrl.canUndo, isFalse);
    });

    test('GAP-REV-006 外站作品使用复合已读键，pixiv 插画保持裸 id', () {
      expect(
        QuickReviewController.compositeWorkKey('42', sourceId: 'danbooru'),
        'danbooru:illust:42',
      );
      expect(
        QuickReviewController.compositeWorkKey(
          'danbooru:illust:42',
          sourceId: 'pixiv',
        ),
        'danbooru:illust:42',
      );

      final ctrl = QuickReviewController();
      addTearDown(ctrl.dispose);

      final booru = ctrl.markPageSeen('42', 0, 1, sourceId: 'danbooru');
      expect(booru, QuickReviewReadState.read);
      expect(ctrl.statuses['danbooru:illust:42'], QuickReviewReadState.read);
      expect(ctrl.statuses.containsKey('42'), isFalse);

      final pixiv = ctrl.markPageSeen('42', 0, 1, sourceId: 'pixiv');
      expect(pixiv, QuickReviewReadState.read);
      expect(ctrl.statuses['42'], QuickReviewReadState.read);

      // 多页外站作品仅看首张 → 部分已看，不串到 pixiv 键
      final multi = ctrl.markPageSeen('7', 0, 3, sourceId: 'gelbooru');
      expect(multi, isNot(QuickReviewReadState.read));
      expect(ctrl.statuses.containsKey('7'), isFalse);
    });
  });
}
