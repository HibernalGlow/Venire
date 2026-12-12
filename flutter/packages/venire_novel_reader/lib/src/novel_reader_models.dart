import 'dart:io';

import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'package:venire_design_system/venire_design_system.dart' show M3ELoadingIndicator;

/// 目录条目（来自 Rust `documentInfo.outline` 或 `[newpage]` 节）。
final class NovelOutlineEntry {
  const NovelOutlineEntry({
    required this.title,
    required this.offset,
    this.subtitle,
  });

  final String title;
  final int offset;
  final String? subtitle;
}

/// 书签 / 高亮 / 批注模型（ADR-0025 §3，基于 UTF-16 偏移锚定）。
final class NovelMarkItem {
  const NovelMarkItem({
    required this.id,
    required this.offset,
    this.endOffset,
    required this.quote,
    this.note = '',
    this.isHighlight = false,
    this.colorValue = 0xFFFFC857,
    required this.createdAt,
  });

  final String id;
  final int offset;
  final int? endOffset;
  final String quote;
  final String note;
  final bool isHighlight;
  final int colorValue;
  final DateTime createdAt;
}

/// 搜索命中项（来自 Rust `search`）。
final class NovelSearchHit {
  const NovelSearchHit({
    required this.start,
    required this.end,
    required this.snippet,
  });

  final int start;
  final int end;
  final String snippet;
}

/// 句级 TTS 朗读单元（来自 Rust `speechFrom`）。
final class NovelTtsSentence {
  const NovelTtsSentence({
    required this.start,
    required this.end,
    required this.text,
  });

  final int start;
  final int end;
  final String text;
}

enum NovelBlockKind { chapter, text, jump, image, pageBreak }

/// 带精确 UTF-16 源偏移的渲染块（支持 Pixiv 语法与通用 TXT）。
final class NovelContentBlock {
  const NovelContentBlock({
    required this.index,
    required this.kind,
    required this.startOffset,
    required this.endOffset,
    required this.text,
    this.targetPage,
    this.imageKind,
    this.imageId,
  });

  final int index;
  final NovelBlockKind kind;
  final int startOffset;
  final int endOffset;
  final String text;
  final int? targetPage;
  final String? imageKind;
  final String? imageId;
}

final RegExp _chapterTagRe = RegExp(
  r'^\[chapter:(.+?)\]$',
  caseSensitive: false,
);
final RegExp _newpageTagRe = RegExp(r'^\[newpage\]$', caseSensitive: false);
final RegExp _jumpTagRe = RegExp(r'^\[jump:(\d+)\]$', caseSensitive: false);
final RegExp _imageTagRe = RegExp(
  r'^\[(uploadedimage|pixivimage):([^\]]+)\]$',
  caseSensitive: false,
);
final RegExp _inlineMarkupRe = RegExp(
  r'\[\[(rb|jumpuri):([^>\]]+?)>([^\]]+?)\]\]',
  caseSensitive: false,
);

/// 将源文本按行切分为带精确 UTF-16 偏移的 [NovelContentBlock] 列表。
List<NovelContentBlock> parseNovelContentBlocks(String source) {
  if (source.isEmpty) {
    return const [
      NovelContentBlock(
        index: 0,
        kind: NovelBlockKind.text,
        startOffset: 0,
        endOffset: 0,
        text: '（正文为空）',
      ),
    ];
  }
  final blocks = <NovelContentBlock>[];
  var cursor = 0;
  final len = source.length;
  while (cursor < len) {
    var nl = source.indexOf('\n', cursor);
    if (nl < 0) nl = len;
    final rawEnd = nl > cursor && source.codeUnitAt(nl - 1) == 0x0D
        ? nl - 1
        : nl;
    final line = source.substring(cursor, rawEnd).trim();
    final blockEnd = nl < len ? nl + 1 : len;
    if (line.isNotEmpty) {
      final idx = blocks.length;
      if (_newpageTagRe.hasMatch(line)) {
        blocks.add(
          NovelContentBlock(
            index: idx,
            kind: NovelBlockKind.pageBreak,
            startOffset: cursor,
            endOffset: blockEnd,
            text: '',
          ),
        );
      } else if (_chapterTagRe.firstMatch(line) case final cm?) {
        blocks.add(
          NovelContentBlock(
            index: idx,
            kind: NovelBlockKind.chapter,
            startOffset: cursor,
            endOffset: blockEnd,
            text: (cm.group(1) ?? '').trim(),
          ),
        );
      } else if (_jumpTagRe.firstMatch(line) case final jm?) {
        blocks.add(
          NovelContentBlock(
            index: idx,
            kind: NovelBlockKind.jump,
            startOffset: cursor,
            endOffset: blockEnd,
            text: line,
            targetPage: int.tryParse(jm.group(1) ?? '') ?? 1,
          ),
        );
      } else if (_imageTagRe.firstMatch(line) case final im?) {
        blocks.add(
          NovelContentBlock(
            index: idx,
            kind: NovelBlockKind.image,
            startOffset: cursor,
            endOffset: blockEnd,
            text: line,
            imageKind: (im.group(1) ?? '').toLowerCase(),
            imageId: (im.group(2) ?? '').trim(),
          ),
        );
      } else {
        blocks.add(
          NovelContentBlock(
            index: idx,
            kind: NovelBlockKind.text,
            startOffset: cursor,
            endOffset: blockEnd,
            text: line,
          ),
        );
      }
    }
    cursor = blockEnd;
  }
  if (blocks.isEmpty) {
    return const [
      NovelContentBlock(
        index: 0,
        kind: NovelBlockKind.text,
        startOffset: 0,
        endOffset: 0,
        text: '（正文为空）',
      ),
    ];
  }
  return blocks;
}

/// 渲染 Pixiv 行内标记 `[[rb:原文>注音]]` 与 `[[jumpuri:标题>URL]]`。
TextSpan buildPixivInlineSpan(
  String text, {
  required TextStyle baseStyle,
  required ColorScheme scheme,
}) {
  if (!_inlineMarkupRe.hasMatch(text)) {
    return TextSpan(text: text, style: baseStyle);
  }
  final spans = <InlineSpan>[];
  var cursor = 0;
  for (final m in _inlineMarkupRe.allMatches(text)) {
    if (m.start > cursor) {
      spans.add(TextSpan(text: text.substring(cursor, m.start)));
    }
    final kind = (m.group(1) ?? '').toLowerCase();
    final primary = (m.group(2) ?? '').trim();
    final secondary = (m.group(3) ?? '').trim();
    if (kind == 'rb') {
      spans.add(TextSpan(text: primary));
      if (secondary.isNotEmpty) {
        spans.add(
          TextSpan(
            text: '（$secondary）',
            style: baseStyle.copyWith(
              fontSize: (baseStyle.fontSize ?? 18) * 0.78,
              color: scheme.primary,
            ),
          ),
        );
      }
    } else {
      spans.add(
        TextSpan(
          text: primary.isNotEmpty ? primary : secondary,
          style: baseStyle.copyWith(
            color: scheme.primary,
            decoration: TextDecoration.underline,
          ),
        ),
      );
    }
    cursor = m.end;
  }
  if (cursor < text.length) {
    spans.add(TextSpan(text: text.substring(cursor)));
  }
  return TextSpan(style: baseStyle, children: spans);
}

/// Visible pieces of a Pixiv line, with UTF-16 positions in the unexpanded line.
Iterable<({String text, int start})> pixivInlineTextRuns(String text) sync* {
  var cursor = 0;
  for (final match in _inlineMarkupRe.allMatches(text)) {
    if (match.start > cursor) {
      yield (text: text.substring(cursor, match.start), start: cursor);
    }
    final kind = match.group(1)!;
    final label = match.group(2)!;
    final target = match.group(3)!;
    final labelStart = match.start + 3 + kind.length;
    final targetStart = labelStart + label.length + 1;
    final primary = label.trim();
    final secondary = target.trim();
    if (primary.isNotEmpty) {
      yield (text: primary, start: labelStart + label.indexOf(primary));
    }
    if (secondary.isNotEmpty) {
      if (kind.toLowerCase() == 'rb') {
        yield (text: '（', start: targetStart - 1);
        yield (text: secondary, start: targetStart + target.indexOf(secondary));
        yield (text: '）', start: match.end - 2);
      } else if (primary.isEmpty) {
        yield (text: secondary, start: targetStart + target.indexOf(secondary));
      }
    }
    cursor = match.end;
  }
  if (cursor < text.length) yield (text: text.substring(cursor), start: cursor);
}

/// 将行内标记展开为纯显示文本（用于 Night Reader `ui.Paragraph` 排版绘制）。
String stripPixivInlineMarkup(String text) =>
    pixivInlineTextRuns(text).map((run) => run.text).join();

/// 解析内嵌插图（优先 Rust 本地缓存 `imageFileResolver`，回退带 `headers` 网络图）。
Widget buildNovelEmbeddedImage(
  BuildContext context, {
  required OpenNovelRequest? request,
  required String keyId,
  required String url,
  required Map<String, Future<String?>> cacheFutures,
  VoidCallback? onTapPreview,
}) {
  final scheme = Theme.of(context).colorScheme;
  final resolver = request?.imageFileResolver;

  Widget wrap(Widget img) => GestureDetector(
    onTap: onTapPreview,
    child: ClipRRect(borderRadius: BorderRadius.circular(14), child: img),
  );

  Widget buildNetworkFallback() => wrap(
    Image.network(
      url,
      headers: (request?.headers.isEmpty ?? true) ? null : request!.headers,
      fit: BoxFit.contain,
      errorBuilder: (_, _, _) => Container(
        padding: const EdgeInsets.all(14),
        color: scheme.surfaceContainerHigh,
        child: Text(
          '插图加载失败 ($keyId)',
          style: TextStyle(color: scheme.onSurfaceVariant),
        ),
      ),
    ),
  );

  if (resolver == null) return buildNetworkFallback();
  final future = cacheFutures.putIfAbsent(url, () => resolver(url));
  return FutureBuilder<String?>(
    future: future,
    builder: (context, snapshot) {
      final localPath = snapshot.data;
      if (localPath != null && localPath.isNotEmpty) {
        return wrap(
          Image.file(
            File(localPath),
            fit: BoxFit.contain,
            errorBuilder: (_, _, _) => buildNetworkFallback(),
          ),
        );
      }
      if (snapshot.connectionState == ConnectionState.waiting) {
        return Container(
          height: 160,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: scheme.surfaceContainerLow,
            borderRadius: BorderRadius.circular(14),
          ),
          child: const M3ELoadingIndicator(size: 20),
        );
      }
      return buildNetworkFallback();
    },
  );
}

/// 纯 Dart 回退搜索（当 Rust 原生库未加载时用于单测或降级环境）。
List<NovelSearchHit> searchNovelFallback(
  String src,
  String query, {
  required bool caseSensitive,
}) {
  final hits = <NovelSearchHit>[];
  final target = caseSensitive ? src : src.toLowerCase();
  final needle = caseSensitive ? query : query.toLowerCase();
  var pos = 0;
  while (hits.length < 200) {
    final idx = target.indexOf(needle, pos);
    if (idx < 0) break;
    final s = idx > 16 ? idx - 16 : 0;
    final e = idx + query.length + 28 < src.length
        ? idx + query.length + 28
        : src.length;
    hits.add(
      NovelSearchHit(
        start: idx,
        end: idx + query.length,
        snippet: src.substring(s, e).replaceAll('\n', ' '),
      ),
    );
    pos = idx + (needle.isEmpty ? 1 : needle.length);
  }
  return hits;
}

/// 生成导出用纯文本或 Markdown 内容。
String formatNovelExportText({
  required OpenNovelRequest? request,
  required String contentText,
  required List<NovelContentBlock> blocks,
  required bool markdown,
}) {
  final buf = StringBuffer();
  if (markdown) {
    buf.writeln('# ${request?.title ?? '小说'}');
    if ((request?.authorName ?? '').trim().isNotEmpty) {
      buf.writeln('\n> 作者：${request!.authorName}');
    }
    if ((request?.seriesTitle ?? '').trim().isNotEmpty) {
      buf.writeln('> 系列：${request!.seriesTitle}');
    }
    buf.writeln();
    for (final b in blocks) {
      if (b.kind == NovelBlockKind.chapter) {
        buf.writeln('## ${b.text}\n');
      } else if (b.kind == NovelBlockKind.text) {
        buf.writeln('${stripPixivInlineMarkup(b.text)}\n');
      }
    }
  } else {
    if ((request?.title ?? '').isNotEmpty) buf.writeln(request!.title);
    buf.write(contentText);
  }
  return buf.toString();
}
