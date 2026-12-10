import 'dart:ui' as ui;

import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:night_reader/core/models/book/book.dart';
import 'package:night_reader/core/models/book/book_chapter.dart';
import 'package:night_reader/core/utils/illustration_markers.dart';
import 'package:night_reader/features/reader/chapter/reader_content.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart'
    show ReaderLocation;
import 'package:venire_contracts/venire_contracts.dart';

import 'novel_reader_models.dart';

/// Translates the host document into Night Reader's UTF-16 chapter space.
/// Ptilo's page breaks own logical progress; viewport/physical pages do not.
final class NightReaderDocument {
  NightReaderDocument({
    required String source,
    required List<NovelContentBlock> blocks,
    required this.request,
  }) : sourceLength = source.length {
    final groups = <List<NovelContentBlock>>[[]];
    final starts = <int>[0];
    for (final block in blocks) {
      if (block.kind == NovelBlockKind.pageBreak) {
        groups.add([]);
        starts.add(block.endOffset);
      } else {
        groups.last.add(block);
      }
    }
    pages = [
      for (var i = 0; i < groups.length; i++)
        _HostChapter(i, starts[i], groups[i], source),
    ];
    final uri = request?.uri ?? 'venire:novel';
    book = Book(
      bookUrl: uri,
      origin: 'venire',
      name: request?.title ?? '',
      author: request?.authorName ?? '',
      totalChapterNum: pages.length,
    );
    chapters = [
      for (final page in pages)
        BookChapter(
          url: '$uri#${page.index}',
          bookUrl: uri,
          index: page.index,
          start: page.sourceStart,
          end: page.index + 1 < pages.length
              ? pages[page.index + 1].sourceStart
              : sourceLength,
          wordCount: '${page.estimatedLength}',
        ),
    ];
  }

  final OpenNovelRequest? request;
  final int sourceLength;
  late final List<_HostChapter> pages;
  late final Book book;
  late final List<BookChapter> chapters;
  final _images = <String, Future<ReaderIllustrationSlot?>>{};

  ReaderLocation locationOf(int sourceOffset) {
    final offset = sourceOffset.clamp(0, sourceLength);
    final page = pages.lastWhere((page) => page.sourceStart <= offset);
    return ReaderLocation(
      chapterIndex: page.index,
      charOffset: page.displayOffsetOf(offset),
    );
  }

  int offsetOf(ReaderLocation location) =>
      pages[location.chapterIndex.clamp(0, pages.length - 1)]
          .sourceOffsetOf(location.charOffset)
          .clamp(0, sourceLength);

  Future<ReaderContent> load(int index, BookChapter _) async {
    final page = pages[index];
    if (page.imageKeys.isEmpty) return page.withoutImages;
    final slots = await Future.wait([
      for (final key in page.imageKeys)
        _images.putIfAbsent(key, () => _image(key)),
    ]);
    return page.content(slots);
  }

  Future<ReaderIllustrationSlot?> _image(String key) async {
    final req = request;
    final url =
        req?.embeddedImageUrls[key] ??
        req?.embeddedImageUrls[key.split(':').last];
    if (req == null || url == null) return null;
    try {
      final importedPath = await req.imageFileResolver?.call(url);
      final path = importedPath?.isNotEmpty == true
          ? importedPath!
          : (await DefaultCacheManager().getSingleFile(
              url,
              headers: req.headers,
            )).path;
      final buffer = await ui.ImmutableBuffer.fromFilePath(path);
      try {
        final description = await ui.ImageDescriptor.encoded(buffer);
        try {
          return (
            src: url,
            path: path,
            pixelWidth: description.width,
            pixelHeight: description.height,
          );
        } finally {
          description.dispose();
        }
      } finally {
        buffer.dispose();
      }
    } catch (_) {
      return null;
    }
  }
}

final class _HostChapter {
  _HostChapter(this.index, this.sourceStart, this._blocks, this._source)
    : estimatedLength = _blocks.fold<int>(
        0,
        (sum, b) => b.kind == NovelBlockKind.image ? sum : sum + b.text.length,
      );

  final List<NovelContentBlock> _blocks;
  final String _source;

  /// 不展开正文就能给出的字数估计（目录 / 进度用）。
  final int estimatedLength;
  bool _built = false;

  /// 首次用到这一页时才构建显示文本与偏移表；打开书时不再全书预建。
  void _ensureBuilt() {
    if (_built) return;
    _built = true;
    final blocks = _blocks;
    final source = _source;
    final raw = StringBuffer();
    var display = 0;
    var paragraphCount = 0;
    var pendingImages = <NovelContentBlock>[];
    for (final block in blocks) {
      if (block.kind == NovelBlockKind.image) {
        if (_imageKeys.length >= IllustrationMarkers.maxPerChapter) continue;
        raw.writeln(IllustrationMarkers.placeholder(_imageKeys.length));
        _imageKeys.add('${block.imageKind}:${block.imageId ?? block.text}');
        pendingImages.add(block);
        continue;
      }
      final pieces = pixivInlineTextRuns(block.text).toList();
      final expanded = pieces.map((piece) => piece.text).join();
      final text = expanded.trim();
      if (text.isEmpty) continue;
      final first = expanded.length - expanded.trimLeft().length;
      final last = first + text.length;
      final rawLine = source.substring(block.startOffset, block.endOffset);
      // The parser returns trimmed text (and only the label for a chapter).
      final searchFrom = block.kind == NovelBlockKind.chapter
          ? rawLine.indexOf(':') + 1
          : 0;
      final inLine = rawLine.indexOf(block.text, searchFrom);
      if (paragraphCount++ != 0) display += 2;
      for (final image in pendingImages) {
        _runs.add((source: image.startOffset, display: display, length: 0));
      }
      pendingImages = [];
      var cursor = 0;
      for (final piece in pieces) {
        final end = cursor + piece.text.length;
        final from = first.clamp(cursor, end);
        final to = last.clamp(cursor, end);
        if (inLine >= 0 && from < to) {
          _runs.add((
            source: block.startOffset + inLine + piece.start + from - cursor,
            display: display + from - first,
            length: to - from,
          ));
        }
        cursor = end;
      }
      raw.write(text);
      raw.write('\n\n');
      display += text.length;
    }
    for (final image in pendingImages) {
      _runs.add((source: image.startOffset, display: display, length: 0));
    }
    _raw = raw.toString();
  }

  final int index;
  final int sourceStart;
  final _imageKeys = <String>[];
  final _runs = <({int source, int display, int length})>[];
  late final String _raw;
  ReaderContent? _withoutImages;

  List<String> get imageKeys {
    _ensureBuilt();
    return _imageKeys;
  }

  ReaderContent get withoutImages {
    _ensureBuilt();
    return _withoutImages ??= content(
      List<ReaderIllustrationSlot?>.filled(_imageKeys.length, null),
    );
  }

  ReaderContent content(List<ReaderIllustrationSlot?> slots) {
    _ensureBuilt();
    return ReaderContent.fromRaw(
      chapterIndex: index,
      title: '',
      rawText: _raw,
      repairBrokenLines: false,
      illustrationSlots: slots,
    );
  }

  int displayOffsetOf(int source) {
    _ensureBuilt();
    for (final run in _runs) {
      if (source <= run.source + run.length) {
        return run.display + (source - run.source).clamp(0, run.length);
      }
    }
    return withoutImages.displayText.length;
  }

  int sourceOffsetOf(int charOffset) {
    _ensureBuilt();
    var source = sourceStart;
    for (final run in _runs) {
      if (charOffset < run.display) return source;
      // A native text location at an illustration boundary is also the
      // beginning of the following text. Prefer the visible text character.
      if (charOffset < run.display + run.length) {
        return run.source + charOffset - run.display;
      }
      source = run.source + run.length;
    }
    return source;
  }
}
