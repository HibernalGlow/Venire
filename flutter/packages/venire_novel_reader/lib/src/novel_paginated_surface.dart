import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'kernel_measurer.dart';
import 'novel_reader_controller.dart';
import 'novel_reader_models.dart';
import 'novel_typography.dart';

const _fallbackParagraphLayout = ReaderParagraphLayout();
const _fallbackLineEngine = VisualLineLayoutEngine(
  paragraphLayout: _fallbackParagraphLayout,
);

/// 分页/双页阅读面控制器：供外层视图翻页与按偏移跳转。
final class NovelPaginatedSurfaceController {
  _NovelPaginatedSurfaceState? _state;

  bool turnPage({required bool forward}) =>
      _state?._turnPage(forward: forward) ?? false;

  void jumpToOffset(int utf16Offset) => _state?._jumpToOffset(utf16Offset);

  void jumpToProgress(double progress) => _state?._jumpToProgress(progress);
}

/// 分页/双页阅读面（ADR-0025 §3）：
/// - 优先复用 Rust `venire_novel_core` + Night Reader `nightReaderMeasurer`；
/// - 当平台未加载 Rust 动态库（例如 Android 独立包或首帧未就绪）时，无缝回落到纯 Dart
///   Night Reader 内核分页引擎，彻底消除「Rust 小说核心未加载」报错。
class NovelPaginatedSurface extends StatefulWidget {
  const NovelPaginatedSurface({
    super.key,
    required this.sourceText,
    required this.blocks,
    required this.controller,
    required this.blockTexts,
    required this.preferences,
    required this.paperColor,
    required this.inkColor,
    required this.dualPage,
    required this.surfaceController,
    required this.onTapZone,
    required this.onPageChanged,
    this.request,
    this.initialOffset = 0,
  });

  final String sourceText;
  final List<NovelContentBlock> blocks;
  final NovelReaderController? controller;
  final Map<int, String> blockTexts;
  final NovelReaderTypographyPreferences preferences;
  final Color paperColor;
  final Color inkColor;
  final bool dualPage;
  final NovelPaginatedSurfaceController surfaceController;
  final void Function(ReaderTapAction action) onTapZone;
  final void Function(int offset, int pageIndex, int totalPages) onPageChanged;
  final OpenNovelRequest? request;
  final int initialOffset;

  @override
  State<NovelPaginatedSurface> createState() => _NovelPaginatedSurfaceState();
}

class _NovelPaginatedSurfaceState extends State<NovelPaginatedSurface> {
  final PageController _pageController = PageController();
  List<Map<String, Object?>> _pages = const [];
  Size? _laidOutFor;
  int? _laidOutKey;
  String? _anchor;
  int _lastOffset = 0;
  int _currentSpread = 0;
  DateTime _lastWheelTurn = DateTime.fromMillisecondsSinceEpoch(0);

  int get _pagesPerSpread => widget.dualPage ? 2 : 1;

  int get _spreadCount => _pages.isEmpty
      ? 0
      : (_pages.length + _pagesPerSpread - 1) ~/ _pagesPerSpread;

  @override
  void initState() {
    super.initState();
    _lastOffset = widget.initialOffset;
    widget.surfaceController._state = this;
  }

  @override
  void didUpdateWidget(covariant NovelPaginatedSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.surfaceController != widget.surfaceController) {
      if (oldWidget.surfaceController._state == this) {
        oldWidget.surfaceController._state = null;
      }
      widget.surfaceController._state = this;
    }
    if (oldWidget.dualPage != widget.dualPage ||
        oldWidget.sourceText != widget.sourceText ||
        !identical(oldWidget.controller, widget.controller)) {
      _laidOutFor = null;
    }
  }

  @override
  void dispose() {
    if (widget.surfaceController._state == this) {
      widget.surfaceController._state = null;
    }
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _layout(Size size, bool useDual, EdgeInsets padding) async {
    final c = widget.controller;
    final hasRust = c != null && !c.isDisposed;
    final prefs = widget.preferences;
    final typo = prefs.typography;
    final hPad = prefs.horizontalPadding;
    final colWidth = useDual
        ? math.max(120.0, (size.width - hPad * 3) / 2)
        : math.max(
            120.0,
            math.min(size.width - hPad * 2, prefs.maxContentWidth),
          );
    final colHeight = math.max(120.0, size.height - padding.vertical);
    final key = Object.hash(
      typo.styleKey,
      hPad,
      prefs.indentChars,
      prefs.paragraphSpacing,
      useDual,
      hasRust,
      colWidth.round(),
      colHeight.round(),
    );
    if (size == _laidOutFor && key == _laidOutKey) return;
    _laidOutFor = size;
    _laidOutKey = key;

    if (!hasRust) {
      final pages = _paginateWithNightReaderKernel(
        sourceText: widget.sourceText,
        blocks: widget.blocks,
        preferences: prefs,
        colWidth: colWidth,
        colHeight: colHeight,
      );
      final pageIdx = _pageFor(pages, _lastOffset);
      final spreadIdx = pageIdx ~/ (useDual ? 2 : 1);
      _pages = pages;
      _currentSpread = spreadIdx;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || key != _laidOutKey) return;
        if (_pageController.hasClients) {
          _pageController.jumpToPage(
            spreadIdx.clamp(0, math.max(0, _spreadCount - 1)),
          );
        }
        _emitPage(spreadIdx);
      });
      return;
    }

    List<Map<String, Object?>> pages = const [];
    try {
      pages = await c.paginate(
        width: colWidth,
        height: colHeight,
        styleKey: typo.styleKey,
        measure: nightReaderMeasurer(
          texts: widget.blockTexts,
          typography: typo,
          indentChars: prefs.indentChars,
        ),
      );
    } catch (_) {
      pages = const [];
    }
    if (pages.isEmpty) {
      pages = _paginateWithNightReaderKernel(
        sourceText: widget.sourceText,
        blocks: widget.blocks,
        preferences: prefs,
        colWidth: colWidth,
        colHeight: colHeight,
      );
    }
    if (!mounted || key != _laidOutKey) return;

    var targetOffset = _lastOffset;
    if (_anchor != null && !c.isDisposed) {
      final resolved = await c.resolveAnchor(_anchor!);
      if (resolved >= 0) targetOffset = resolved;
    }
    if (!mounted) return;
    final pageIdx = _pageFor(pages, targetOffset);
    final spreadIdx = pageIdx ~/ (useDual ? 2 : 1);
    setState(() {
      _pages = pages;
      _currentSpread = spreadIdx;
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_pageController.hasClients) {
        _pageController.jumpToPage(
          spreadIdx.clamp(0, math.max(0, _spreadCount - 1)),
        );
      }
      _emitPage(spreadIdx);
    });
  }

  /// 纯 Dart Night Reader 排版内核分页器（无 Rust 动态库时的全功能回退）：
  /// 复用 `VisualLineLayoutEngine` 进行禁则折行并按视口高度切页，精确保留 UTF-16 偏移。
  static List<Map<String, Object?>> _paginateWithNightReaderKernel({
    required String sourceText,
    required List<NovelContentBlock> blocks,
    required NovelReaderTypographyPreferences preferences,
    required double colWidth,
    required double colHeight,
  }) {
    if (sourceText.isEmpty) {
      return const [
        {'start': 0, 'end': 0},
      ];
    }
    final typo = preferences.typography;
    final style = BlockTextStyle(
      fontSize: typo.fontSize,
      lineHeight: typo.lineHeight,
      letterSpacing: typo.letterSpacing,
    );
    final cell = _fallbackParagraphLayout.measureCellWidth(
      fontSize: style.fontSize,
      letterSpacing: style.letterSpacing,
      bold: false,
    );
    final lineExtent = typo.fontSize * typo.lineHeight;
    final paraGap = math.max(4.0, typo.fontSize * preferences.paragraphSpacing);
    final maxLinesPerPage = math.max(1, (colHeight / lineExtent).floor());

    final pages = <Map<String, Object?>>[];
    int? pageStart;
    int pageEnd = 0;
    double usedHeight = 0.0;

    void flushPage() {
      if (pageStart != null && pageEnd >= pageStart!) {
        pages.add({'start': pageStart!, 'end': pageEnd});
      }
      pageStart = null;
      usedHeight = 0.0;
    }

    final effectiveBlocks = blocks.isNotEmpty
        ? blocks
        : [
            NovelContentBlock(
              index: 0,
              kind: NovelBlockKind.text,
              text: sourceText,
              startOffset: 0,
              endOffset: sourceText.length,
            ),
          ];

    for (final block in effectiveBlocks) {
      if (block.kind == NovelBlockKind.pageBreak) {
        flushPage();
        continue;
      }
      if (block.kind == NovelBlockKind.image) {
        final imageSlotHeight = math.min(colHeight, 180.0);
        if (pageStart != null && usedHeight + imageSlotHeight > colHeight) {
          flushPage();
        }
        pageStart ??= block.startOffset;
        pageEnd = block.endOffset;
        usedHeight += imageSlotHeight + paraGap;
        continue;
      }

      final text = block.text;
      if (text.trim().isEmpty) continue;
      final isChapter = block.kind == NovelBlockKind.chapter;
      final blockLineExtent = isChapter ? lineExtent * 1.25 : lineExtent;

      final breaks = <int>[0];
      var cursor = 0;
      while (cursor < text.length) {
        final plan = _fallbackLineEngine.planBlock(
          text: text,
          start: cursor,
          maxBlockChars: text.length - cursor,
          textStyle: style,
          contentWidth: colWidth,
          cellWidth: cell,
          indentChars: !isChapter && cursor == 0 ? preferences.indentChars : 0,
        );
        for (final o in plan.visualLineBreakOffsets) {
          if (o > breaks.last && o < plan.end) breaks.add(o);
        }
        if (plan.end <= cursor) break;
        cursor = plan.end;
        if (cursor < text.length && cursor > breaks.last) breaks.add(cursor);
      }

      final lineStarts = breaks;
      final spanLen = math.max(1, block.endOffset - block.startOffset);
      int mapOffset(int localPos) {
        if (text.isEmpty) return block.startOffset;
        final mapped =
            block.startOffset + ((localPos / text.length) * spanLen).round();
        return mapped.clamp(block.startOffset, block.endOffset);
      }

      var lineIdx = 0;
      while (lineIdx < lineStarts.length) {
        final remainingHeight = colHeight - usedHeight;
        final fitLines = (remainingHeight / blockLineExtent).floor();
        if (fitLines <= 0) {
          if (pageStart != null) {
            flushPage();
            continue;
          }
        }
        final take = math.max(
          1,
          math.min(
            fitLines > 0 ? fitLines : maxLinesPerPage,
            lineStarts.length - lineIdx,
          ),
        );
        final chunkLocalStart = lineStarts[lineIdx];
        final chunkLocalEnd = (lineIdx + take < lineStarts.length)
            ? lineStarts[lineIdx + take]
            : text.length;
        pageStart ??= mapOffset(chunkLocalStart);
        pageEnd = mapOffset(chunkLocalEnd);
        usedHeight += take * blockLineExtent;
        lineIdx += take;
        if (lineIdx < lineStarts.length) {
          flushPage();
        }
      }
      usedHeight += paraGap;
    }

    flushPage();
    if (pages.isEmpty) {
      pages.add({'start': 0, 'end': sourceText.length});
    }
    return pages;
  }

  static int _pageFor(List<Map<String, Object?>> pages, int offset) {
    for (var i = 0; i < pages.length; i++) {
      if (offset < ((pages[i]['end'] as num?)?.toInt() ?? 0)) return i;
    }
    return pages.isEmpty ? 0 : pages.length - 1;
  }

  bool _turnPage({required bool forward}) {
    if (!_pageController.hasClients || _spreadCount <= 0) return false;
    final next = _currentSpread + (forward ? 1 : -1);
    if (next < 0 || next >= _spreadCount) return false;
    _pageController.animateToPage(
      next,
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
    );
    return true;
  }

  void _jumpToOffset(int utf16Offset) {
    _lastOffset = utf16Offset;
    if (_pages.isEmpty || !_pageController.hasClients) return;
    final pageIdx = _pageFor(_pages, utf16Offset);
    final spreadIdx = pageIdx ~/ _pagesPerSpread;
    _pageController.jumpToPage(spreadIdx.clamp(0, _spreadCount - 1));
  }

  void _jumpToProgress(double progress) {
    if (_spreadCount <= 0 || !_pageController.hasClients) return;
    final idx = ((_spreadCount - 1) * progress.clamp(0.0, 1.0)).round();
    _pageController.jumpToPage(idx.clamp(0, _spreadCount - 1));
  }

  Future<void> _emitPage(int spreadIndex) async {
    _currentSpread = spreadIndex;
    if (_pages.isEmpty) return;
    final pageIdx = (spreadIndex * _pagesPerSpread).clamp(0, _pages.length - 1);
    final start = (_pages[pageIdx]['start'] as num?)?.toInt() ?? 0;
    _lastOffset = start;
    final c = widget.controller;
    if (c != null && !c.isDisposed) {
      _anchor = await c.anchorAt(start);
    }
    widget.onPageChanged(start, pageIdx, _pages.length);
  }

  String _pageText(int pageIndex) {
    final page = _pages[pageIndex];
    final src = widget.sourceText;
    final start = ((page['start'] as num?)?.toInt() ?? 0).clamp(0, src.length);
    final end = ((page['end'] as num?)?.toInt() ?? 0).clamp(start, src.length);
    return stripPixivInlineMarkup(src.substring(start, end)).trim();
  }

  void _handlePointerSignal(PointerSignalEvent event) {
    if (event is! PointerScrollEvent) return;
    final now = DateTime.now();
    if (now.difference(_lastWheelTurn).inMilliseconds < 180) return;
    final dy = event.scrollDelta.dy;
    final dx = event.scrollDelta.dx;
    final delta = dy.abs() >= dx.abs() ? dy : dx;
    if (delta.abs() < 6) return;
    _lastWheelTurn = now;
    _turnPage(forward: delta > 0);
  }

  void _handleTapUp(TapUpDetails details, double width) {
    if (width <= 0) return;
    final ratio = details.localPosition.dx / width;
    if (ratio < 0.28) {
      widget.onTapZone(ReaderTapAction.prevPage);
    } else if (ratio > 0.72) {
      widget.onTapZone(ReaderTapAction.nextPage);
    } else {
      widget.onTapZone(ReaderTapAction.menu);
    }
  }

  @override
  Widget build(BuildContext context) {
    final prefs = widget.preferences;
    final typo = prefs.typography;
    final scheme = Theme.of(context).colorScheme;
    final safe = MediaQuery.paddingOf(context);
    final vertical = EdgeInsets.only(
      top: safe.top + 26,
      bottom: safe.bottom + 24,
    );

    return LayoutBuilder(
      builder: (context, constraints) {
        final useDual = widget.dualPage && constraints.maxWidth >= 820;
        _layout(constraints.biggest, useDual, vertical);
        if (_pages.isEmpty) {
          return const Center(child: CircularProgressIndicator());
        }
        final hPad = prefs.horizontalPadding;
        final colWidth = useDual
            ? math.max(120.0, (constraints.maxWidth - hPad * 3) / 2)
            : math.max(
                120.0,
                math.min(
                  constraints.maxWidth - hPad * 2,
                  prefs.maxContentWidth,
                ),
              );
        final sidePad = useDual
            ? hPad
            : math.max(hPad, (constraints.maxWidth - colWidth) / 2);

        return Listener(
          onPointerSignal: _handlePointerSignal,
          child: ReaderPointerTapLayer(
            onTapUp: (d) => _handleTapUp(d, constraints.maxWidth),
            child: PageView.builder(
              key: const ValueKey('novel_reader_pages'),
              controller: _pageController,
              itemCount: _spreadCount,
              onPageChanged: _emitPage,
              itemBuilder: (context, spreadIdx) {
                if (!useDual) {
                  return Padding(
                    padding: EdgeInsets.fromLTRB(
                      sidePad,
                      vertical.top,
                      sidePad,
                      vertical.bottom,
                    ),
                    child: Text.rich(
                      buildPixivInlineSpan(
                        _pageText(spreadIdx),
                        baseStyle: typo.textStyle(widget.inkColor),
                        scheme: scheme,
                      ),
                      strutStyle: typo.strutStyle(),
                    ),
                  );
                }
                final leftIdx = spreadIdx * 2;
                final rightIdx = leftIdx + 1;
                return Padding(
                  padding: EdgeInsets.fromLTRB(
                    sidePad,
                    vertical.top,
                    sidePad,
                    vertical.bottom,
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text.rich(
                          buildPixivInlineSpan(
                            _pageText(leftIdx),
                            baseStyle: typo.textStyle(widget.inkColor),
                            scheme: scheme,
                          ),
                          strutStyle: typo.strutStyle(),
                        ),
                      ),
                      VerticalDivider(
                        width: hPad,
                        color: widget.inkColor.withValues(alpha: 0.12),
                      ),
                      Expanded(
                        child: rightIdx < _pages.length
                            ? Text.rich(
                                buildPixivInlineSpan(
                                  _pageText(rightIdx),
                                  baseStyle: typo.textStyle(widget.inkColor),
                                  scheme: scheme,
                                ),
                                strutStyle: typo.strutStyle(),
                              )
                            : const SizedBox.shrink(),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }
}
