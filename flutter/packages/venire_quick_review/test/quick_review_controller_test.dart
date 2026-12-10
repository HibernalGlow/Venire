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

    test('GAP-REV-006 外站作品使用复合已读键，pixiv 插画保持裸 id', () {
      expect(
        QuickReviewController.compositeWorkKey('42', sourceId: 'danbooru'),
        'danbooru:illust:42',
      );
      expect(
        QuickReviewController.compositeWorkKey('danbooru:illust:42',
            sourceId: 'pixiv'),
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
