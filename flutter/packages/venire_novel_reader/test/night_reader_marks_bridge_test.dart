import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:night_reader/core/database/app_database.dart';
import 'package:night_reader/core/database/dao/bookmark_dao.dart';
import 'package:night_reader/core/database/dao/highlight_dao.dart';
import 'package:night_reader/core/models/book/book.dart';
import 'package:night_reader/core/models/reading/bookmark.dart';
import 'package:night_reader/core/models/reading/highlight.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/src/night_reader_marks_bridge.dart';

final class _FakeSync {
  _FakeSync({this.bookmarks = const []});

  final List<Map<String, Object?>> bookmarks;
  final List<Map<String, Object?>> highlights = const [];
  final savedBookmarks = <Map<String, Object?>>[];
  final removedBookmarks = <int>[];
  final savedHighlights = <Map<String, Object?>>[];
  final removedHighlights = <int>[];

  ReaderMarksSync get contract => ReaderMarksSync(
    loadBookmarks: () async => bookmarks,
    loadHighlights: () async => highlights,
    saveBookmark: (m) async => savedBookmarks.add(m),
    removeBookmark: (id) async => removedBookmarks.add(id),
    saveHighlight: (m) async => savedHighlights.add(m),
    removeHighlight: (id) async => removedHighlights.add(id),
  );
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  late AppDatabase db;
  late BookmarkDao bookmarks;
  late HighlightDao highlights;
  final book = Book(bookUrl: 'novel:1', name: '夜航', author: '某人');

  setUp(() {
    db = AppDatabase.forTesting(NativeDatabase.memory());
    bookmarks = BookmarkDao(db);
    highlights = HighlightDao(db);
  });
  tearDown(() => db.close());

  Future<void> settle() =>
      Future<void>.delayed(const Duration(milliseconds: 50));

  Bookmark mark(int offset) => Bookmark(
    id: 0,
    bookName: book.recordName,
    bookAuthor: book.author,
    chapterTitle: 'c1',
    charOffset: offset,
  );

  test('seeds DAOs from the backend without echoing seeds back', () async {
    final seed = Bookmark(
      id: 7,
      bookName: book.recordName,
      bookAuthor: book.author,
      chapterTitle: 'c1',
      charOffset: 3,
    );
    final fake = _FakeSync(bookmarks: [seed.toJson()]);
    final bridge = NightReaderMarksBridge(
      sync: fake.contract,
      book: book,
      bookmarkDao: bookmarks,
      highlightDao: highlights,
    );
    await bridge.start();
    await settle();
    expect((await bookmarks.getAll()).single.id, 7);
    expect(fake.savedBookmarks, isEmpty);
    bridge.dispose();
  });

  test('mirrors bookmark add and delete to the backend', () async {
    final fake = _FakeSync();
    final bridge = NightReaderMarksBridge(
      sync: fake.contract,
      book: book,
      bookmarkDao: bookmarks,
      highlightDao: highlights,
    );
    await bridge.start();
    final added = await bookmarks.add(mark(12));
    await settle();
    expect(fake.savedBookmarks.single['id'], added.id);
    await bookmarks.deleteByIds([added.id]);
    await settle();
    expect(fake.removedBookmarks, [added.id]);
    bridge.dispose();
  });

  test('mirrors highlight add, update and delete', () async {
    final fake = _FakeSync();
    final bridge = NightReaderMarksBridge(
      sync: fake.contract,
      book: book,
      bookmarkDao: bookmarks,
      highlightDao: highlights,
    );
    await bridge.start();
    final added = await highlights.add(
      Highlight(
        id: 0,
        bookName: book.recordName,
        bookAuthor: book.author,
        chapterTitle: 'c1',
        charOffset: 0,
        quote: '夜雨',
      ),
    );
    await settle();
    expect(fake.savedHighlights, hasLength(1));
    await highlights.upsertAll([
      added.copyWith(color: HighlightColor.values.last),
    ]);
    await settle();
    expect(fake.savedHighlights, hasLength(2));
    await highlights.deleteByIds([added.id]);
    await settle();
    expect(fake.removedHighlights, [added.id]);
    bridge.dispose();
  });

  test('backend failures do not break local marks', () async {
    final bridge = NightReaderMarksBridge(
      sync: ReaderMarksSync(
        loadBookmarks: () async => throw StateError('offline'),
        loadHighlights: () async => throw StateError('offline'),
        saveBookmark: (_) async => throw StateError('offline'),
        removeBookmark: (_) async => throw StateError('offline'),
        saveHighlight: (_) async => throw StateError('offline'),
        removeHighlight: (_) async => throw StateError('offline'),
      ),
      book: book,
      bookmarkDao: bookmarks,
      highlightDao: highlights,
    );
    await bridge.start();
    await bookmarks.add(mark(1));
    await settle();
    expect(await bookmarks.getAll(), hasLength(1));
    bridge.dispose();
  });
}
