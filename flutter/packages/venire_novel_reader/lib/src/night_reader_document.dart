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
        _HostChapter(i, starts[i], groups[i]),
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
          wordCount: '${page.withoutImages.displayText.length}',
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
  _HostChapter(this.index, this.sourceStart, List<NovelContentBlock> blocks) {
    final raw = StringBuffer();
    for (final block in blocks) {
      if (block.kind == NovelBlockKind.image) {
        if (imageKeys.length >= IllustrationMarkers.maxPerChapter) continue;
        raw.writeln(IllustrationMarkers.placeholder(imageKeys.length));
        imageKeys.add('${block.imageKind}:${block.imageId ?? block.text}');
      } else {
        final text = stripPixivInlineMarkup(block.text);
        if (text.isEmpty) continue;
        raw.writeln(text);
        raw.writeln();
        _sourceRuns.add((block: block, text: text));
      }
    }
    _raw = raw.toString();
    withoutImages = content(
      List<ReaderIllustrationSlot?>.filled(imageKeys.length, null),
    );
    var cursor = 0;
    for (final (block: block, text: text) in _sourceRuns) {
      final start = withoutImages.displayText.indexOf(text, cursor);
      if (start < 0) continue;
      _runs.add((block: block, start: start, end: start + text.length));
      cursor = start + text.length;
    }
  }

  final int index;
  final int sourceStart;
  final imageKeys = <String>[];
  final _sourceRuns = <({NovelContentBlock block, String text})>[];
  final _runs = <({NovelContentBlock block, int start, int end})>[];
  late final String _raw;
  late final ReaderContent withoutImages;

  ReaderContent content(List<ReaderIllustrationSlot?> slots) =>
      ReaderContent.fromRaw(
        chapterIndex: index,
        title: '',
        rawText: _raw,
        repairBrokenLines: false,
        illustrationSlots: slots,
      );

  int displayOffsetOf(int source) {
    for (final run in _runs) {
      if (source < run.block.endOffset) {
        return run.start +
            (source - run.block.startOffset).clamp(0, run.end - run.start);
      }
    }
    return withoutImages.displayText.length;
  }

  int sourceOffsetOf(int charOffset) {
    var source = sourceStart;
    for (final run in _runs) {
      if (charOffset < run.start) return source;
      if (charOffset <= run.end) {
        return (run.block.startOffset + charOffset - run.start).clamp(
          run.block.startOffset,
          run.block.endOffset,
        );
      }
      source = run.block.endOffset;
    }
    return source;
  }
}
