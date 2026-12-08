import 'dart:ui' as ui;

import 'novel_reader_controller.dart';

/// 基于 `ui.Paragraph` 的宿主测量器：按块显示文本排版，返回显示偏移行首与行高。
NovelMeasurer paragraphMeasurer({
  required Map<int, String> texts,
  required ui.TextStyle style,
  required ui.ParagraphStyle paragraphStyle,
}) {
  return (req) {
    final index = (req['block_index'] as num).toInt();
    final from = (req['display_from'] as num?)?.toInt() ?? 0;
    final width = (req['width'] as num).toDouble();
    final full = texts[index] ?? '';
    final text = from < full.length ? full.substring(from) : '';
    final builder = ui.ParagraphBuilder(paragraphStyle)
      ..pushStyle(style)
      ..addText(text.isEmpty ? ' ' : text);
    final paragraph = builder.build()
      ..layout(ui.ParagraphConstraints(width: width));
    final metrics = paragraph.computeLineMetrics();
    final breaks = <int>[];
    final heights = <double>[];
    for (final m in metrics) {
      final pos = paragraph.getPositionForOffset(
        ui.Offset(0, m.baseline - m.ascent + 1),
      );
      final start = text.isEmpty ? 0 : pos.offset.clamp(0, text.length);
      if (breaks.isEmpty || start > breaks.last - from) {
        breaks.add(from + start);
        heights.add(m.height);
      }
    }
    if (breaks.isEmpty) {
      breaks.add(from);
      heights.add(paragraph.height);
    }
    breaks[0] = from;
    final height = paragraph.height;
    paragraph.dispose();
    return {'lineBreaks': breaks, 'lineHeights': heights, 'height': height};
  };
}
