import 'package:test/test.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  group('ReaderSessionDelegate (ADR-0015)', () {
    test('默认不污染宿主本地历史库，并支持页码与源动作回调', () async {
      var lastPage = -1;
      var lastTotal = -1;
      var bookmarked = false;
      var kept = false;
      var authorOpened = false;
      var readerClosed = false;

      final delegate = ReaderSessionDelegate(
        onProgressChanged: (page, total) {
          lastPage = page;
          lastTotal = total;
        },
        onToggleBookmark: () async {
          bookmarked = !bookmarked;
          return bookmarked;
        },
        onToggleKeep: () async {
          kept = !kept;
          return kept;
        },
        onOpenAuthor: () => authorOpened = true,
        onReaderClosed: () async => readerClosed = true,
      );

      expect(delegate.persistInHostHistory, isFalse);
      expect(delegate.initialBookmarked, isFalse);
      expect(delegate.initialKept, isFalse);

      delegate.onProgressChanged?.call(3, 12);
      expect(lastPage, 3);
      expect(lastTotal, 12);

      expect(await delegate.onToggleBookmark?.call(), isTrue);
      expect(await delegate.onToggleKeep?.call(), isTrue);
      delegate.onOpenAuthor?.call();
      expect(authorOpened, isTrue);
      await delegate.onReaderClosed?.call();
      expect(readerClosed, isTrue);

      final mediaReq = OpenMediaRequest(
        sourceId: 'pixiv',
        uri: 'ptilo://illust/123',
        sessionDelegate: delegate,
      );
      expect(mediaReq.sessionDelegate?.persistInHostHistory, isFalse);

      final novelReq = OpenNovelRequest(
        sourceId: 'pixiv',
        uri: 'ptilo://novel/456',
        title: '测试小说',
        contentText: '正文',
        sessionDelegate: delegate,
      );
      expect(novelReq.sessionDelegate?.persistInHostHistory, isFalse);
    });
  });
}
