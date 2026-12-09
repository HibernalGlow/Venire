import 'dart:async';

import 'package:night_reader/core/database/dao/bookmark_dao.dart';
import 'package:night_reader/core/database/dao/highlight_dao.dart';
import 'package:night_reader/core/models/book/book.dart';
import 'package:night_reader/core/models/reading/bookmark.dart';
import 'package:night_reader/core/models/reading/highlight.dart';
import 'package:venire_contracts/venire_contracts.dart';

/// Bridges Night Reader's embedded (in-memory) bookmark / highlight DAOs to a
/// content source backend via [ReaderMarksSync]. Seeds the DAOs from the
/// backend once, then mirrors every add / update / delete back.
final class NightReaderMarksBridge {
  NightReaderMarksBridge({
    required this.sync,
    required this.book,
    required this.bookmarkDao,
    required this.highlightDao,
  });

  final ReaderMarksSync sync;
  final Book book;
  final BookmarkDao? bookmarkDao;
  final HighlightDao? highlightDao;

  final _subs = <StreamSubscription<Object?>>[];
  Map<int, Bookmark> _bookmarks = {};
  Map<int, Highlight> _highlights = {};
  bool _disposed = false;

  Future<void> start() async {
    final bDao = bookmarkDao;
    final hDao = highlightDao;
    try {
      if (bDao != null) {
        final seeded = [
          for (final m in await sync.loadBookmarks())
            Bookmark.fromJson(Map<String, dynamic>.from(m)),
        ];
        _bookmarks = {for (final b in seeded) b.id: b};
        if (seeded.isNotEmpty) await bDao.upsertAll(seeded);
      }
      if (hDao != null) {
        final seeded = [
          for (final m in await sync.loadHighlights())
            Highlight.fromJson(Map<String, dynamic>.from(m)),
        ];
        _highlights = {for (final h in seeded) h.id: h};
        if (seeded.isNotEmpty) await hDao.upsertAll(seeded);
      }
    } catch (_) {
      // Backend unavailable: marks still work for this session.
    }
    if (_disposed) return;
    if (bDao != null) {
      _subs.add(
        bDao.watchByBook(book.recordName, book.author).listen(_onBookmarks),
      );
    }
    if (hDao != null) {
      _subs.add(
        hDao.watchByBook(book.recordName, book.author).listen(_onHighlights),
      );
    }
  }

  void _onBookmarks(List<Bookmark> items) {
    final next = {for (final b in items) b.id: b};
    for (final b in items) {
      final old = _bookmarks[b.id];
      if (old == null || !_sameJson(old.toJson(), b.toJson())) {
        unawaited(sync.saveBookmark(b.toJson()).catchError((_) {}));
      }
    }
    for (final id in _bookmarks.keys) {
      if (!next.containsKey(id)) {
        unawaited(sync.removeBookmark(id).catchError((_) {}));
      }
    }
    _bookmarks = next;
  }

  void _onHighlights(List<Highlight> items) {
    final next = {for (final h in items) h.id: h};
    for (final h in items) {
      final old = _highlights[h.id];
      if (old == null || !_sameJson(old.toJson(), h.toJson())) {
        unawaited(sync.saveHighlight(h.toJson()).catchError((_) {}));
      }
    }
    for (final id in _highlights.keys) {
      if (!next.containsKey(id)) {
        unawaited(sync.removeHighlight(id).catchError((_) {}));
      }
    }
    _highlights = next;
  }

  static bool _sameJson(Map<String, dynamic> a, Map<String, dynamic> b) {
    if (a.length != b.length) return false;
    for (final e in a.entries) {
      if (b[e.key] != e.value) return false;
    }
    return true;
  }

  void dispose() {
    _disposed = true;
    for (final s in _subs) {
      unawaited(s.cancel());
    }
    _subs.clear();
  }
}
