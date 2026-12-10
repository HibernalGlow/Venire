import 'package:night_reader_kernel/features/reader/text_view/core/text_view_types.dart';
import 'package:night_reader_kernel/features/reader/text_view/layout/reader_paragraph_layout.dart';
import 'package:night_reader_kernel/features/reader/text_view/layout/visual_line_layout_engine.dart';

import 'novel_reader_controller.dart';
import 'novel_typography.dart';

const _paragraphLayout = ReaderParagraphLayout();
const _engine = VisualLineLayoutEngine(paragraphLayout: _paragraphLayout);

/// 用 Night Reader 排版内核（禁则、半格、strut 行高）折行的宿主测量器（GPLv3 内核）。
NovelMeasurer nightReaderMeasurer({
  required Map<int, String> texts,
  required NovelTypography typography,
  int indentChars = 0,
}) {
  final style = BlockTextStyle(
    fontSize: typography.fontSize,
    lineHeight: typography.lineHeight,
    letterSpacing: typography.letterSpacing,
  );
  final cell = _paragraphLayout.measureCellWidth(
    fontSize: style.fontSize,
    letterSpacing: style.letterSpacing,
    bold: false,
  );
  final lineExtent = typography.fontSize * typography.lineHeight;
  return (req) {
    final index = (req['block_index'] as num).toInt();
    final full = texts[index] ?? '';
    final from = ((req['display_from'] as num?)?.toInt() ?? 0).clamp(
      0,
      full.length,
    );
    final width = (req['width'] as num).toDouble();
    final breaks = <int>[from];
    var cursor = from;
    while (cursor < full.length) {
      final plan = _engine.planBlock(
        text: full,
        start: cursor,
        maxBlockChars: full.length - cursor,
        textStyle: style,
        contentWidth: width,
        cellWidth: cell,
        indentChars: cursor == 0 ? indentChars : 0,
      );
      for (final o in plan.visualLineBreakOffsets) {
        if (o > breaks.last && o < plan.end) breaks.add(o);
      }
      if (plan.end <= cursor) break;
      cursor = plan.end;
      if (cursor < full.length && cursor > breaks.last) breaks.add(cursor);
    }
    final heights = List<double>.filled(breaks.length, lineExtent);
    return {
      'lineBreaks': breaks,
      'lineHeights': heights,
      'height': lineExtent * breaks.length,
    };
  };
}
