import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'kernel_measurer.dart';
import 'novel_reader_controller.dart';
import 'novel_reader_models.dart';
import 'novel_typography.dart';

/// 分页/双页阅读面控制器：供外层视图翻页与按偏移跳转。
final class NovelPaginatedSurfaceController {
  _NovelPaginatedSurfaceState? _state;

  bool turnPage({required bool forward}) =>
      _state?._turnPage(forward: forward) ?? false;

  void jumpToOffset(int utf16Offset) => _state?._jumpToOffset(utf16Offset);

  void jumpToProgress(double progress) => _state?._jumpToProgress(progress);
}

/// Rust `venire_novel_core` 分页 + Night Reader `nightReaderMeasurer` 阅读面：
/// 支持单页与宽屏双页（ADR-0025 §3）、桌面滚轮翻页与点击分区翻页。
class NovelPaginatedSurface extends StatefulWidget {
  const NovelPaginatedSurface({
    super.key,
    required this.sourceText,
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
  final NovelReaderController controller;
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
  static const _verticalPad = 68.0;

  final PageController _pageController = PageController();
  List<Map<String, Object?>> _pages = const [];
  Size? _laidOutFor;
  int? _laidOutKey;
  String? _anchor;
  int _currentSpread = 0;
  DateTime _lastWheelTurn = DateTime.fromMillisecondsSinceEpoch(0);

  int get _pagesPerSpread => widget.dualPage ? 2 : 1;

  int get _spreadCount =>
      _pages.isEmpty ? 0 : (_pages.length + _pagesPerSpread - 1) ~/ _pagesPerSpread;

  @override
  void initState() {
    super.initState();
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
        oldWidget.sourceText != widget.sourceText) {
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

  Future<void> _layout(Size size, bool useDual) async {
    final c = widget.controller;
    if (c.isDisposed) return;
    final prefs = widget.preferences;
    final typo = prefs.typography;
    final hPad = prefs.horizontalPadding;
    final colWidth = useDual
        ? math.max(120.0, (size.width - hPad * 3) / 2)
        : math.max(120.0, math.min(size.width - hPad * 2, prefs.maxContentWidth));
    final colHeight = math.max(120.0, size.height - _verticalPad * 2);
    final key = Object.hash(
      typo.styleKey,
      hPad,
      prefs.indentChars,
      useDual,
      colWidth.round(),
      colHeight.round(),
    );
    if (size == _laidOutFor && key == _laidOutKey) return;
    _laidOutFor = size;
    _laidOutKey = key;

    final pages = await c.paginate(
      width: colWidth,
      height: colHeight,
      styleKey: typo.styleKey,
      measure: nightReaderMeasurer(
        texts: widget.blockTexts,
        typography: typo,
        indentChars: prefs.indentChars,
      ),
    );
    if (!mounted || c.isDisposed || key != _laidOutKey) return;

    var targetOffset = widget.initialOffset;
    if (_anchor != null) {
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
        _pageController.jumpToPage(spreadIdx.clamp(0, math.max(0, _spreadCount - 1)));
      }
      _emitPage(spreadIdx);
    });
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
    if (!widget.controller.isDisposed) {
      _anchor = await widget.controller.anchorAt(start);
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

    return LayoutBuilder(
      builder: (context, constraints) {
        final useDual = widget.dualPage && constraints.maxWidth >= 820;
        _layout(constraints.biggest, useDual);
        if (_pages.isEmpty) {
          return const Center(child: CircularProgressIndicator());
        }
        final hPad = prefs.horizontalPadding;
        final colWidth = useDual
            ? math.max(120.0, (constraints.maxWidth - hPad * 3) / 2)
            : math.max(
                120.0,
                math.min(constraints.maxWidth - hPad * 2, prefs.maxContentWidth),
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
                      _verticalPad,
                      sidePad,
                      _verticalPad,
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
                    _verticalPad,
                    sidePad,
                    _verticalPad,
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
