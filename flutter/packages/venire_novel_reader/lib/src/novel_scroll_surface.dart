import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'novel_reader_models.dart';
import 'novel_typography.dart';

/// 滚动阅读面控制器：供外层视图执行平滑翻页、锚点跳转与自动滚动。
final class NovelScrollSurfaceController {
  _NovelScrollSurfaceState? _state;

  Future<bool> turnPage({required bool forward}) =>
      _state?._turnPage(forward: forward) ?? Future<bool>.value(false);

  void jumpToOffset(int utf16Offset) => _state?._jumpToOffset(utf16Offset);

  bool scrollBy(double delta) => _state?._scrollBy(delta) ?? false;

  void jumpToProgress(double progress) => _state?._jumpToProgress(progress);
}

/// 连续滚动阅读面：直接复用 Night Reader 内核
/// (`ReaderScrollController`, `ReaderScrollPhysics`, `DocumentIndex`,
/// `MeasurementStore`, `ParagraphCache`, `BlockSliver`, `CachedBlockWidget`,
/// `ReaderParagraphLayout`, `VisualLineLayoutEngine`, `ReaderPointerTapLayer`)。
class NovelScrollSurface extends StatefulWidget {
  const NovelScrollSurface({
    super.key,
    required this.blocks,
    required this.preferences,
    required this.paperColor,
    required this.inkColor,
    required this.surfaceController,
    required this.onTapZone,
    required this.onOffsetChanged,
    this.request,
    this.initialOffset = 0,
    this.ttsHighlightOffset,
    this.onJumpToPageNumber,
    this.onTapParagraphTranslate,
    this.onImageTapPreview,
  });

  final List<NovelContentBlock> blocks;
  final NovelReaderTypographyPreferences preferences;
  final Color paperColor;
  final Color inkColor;
  final NovelScrollSurfaceController surfaceController;
  final void Function(ReaderTapAction action) onTapZone;
  final void Function(int utf16Offset, double progress) onOffsetChanged;
  final OpenNovelRequest? request;
  final int initialOffset;
  final int? ttsHighlightOffset;
  final ValueChanged<int>? onJumpToPageNumber;
  final ValueChanged<String>? onTapParagraphTranslate;
  final void Function(String url, String keyId)? onImageTapPreview;

  @override
  State<NovelScrollSurface> createState() => _NovelScrollSurfaceState();
}

class _NovelScrollSurfaceState extends State<NovelScrollSurface> {
  static const _paragraphLayout = ReaderParagraphLayout();
  static const _lineEngine = VisualLineLayoutEngine(
    paragraphLayout: _paragraphLayout,
  );
  static const _blockGap = 10.0;

  final ReaderScrollController _scrollController = ReaderScrollController();
  final DocumentIndex _documentIndex = DocumentIndex(
    centerKey: const BlockKey(chapterIndex: 0, blockIndex: 0),
  );
  final MeasurementStore _measurementStore = MeasurementStore();
  final ParagraphCache _paragraphCache = ParagraphCache(capacity: 512);
  final Map<String, Future<String?>> _imagePathFutures = {};

  int _epochValue = 1;
  int? _layoutSignature;
  double _lastContentWidth = 0;
  double _viewportHeight = 0;
  bool _introExpanded = false;
  bool _appliedInitialOffset = false;

  LayoutEpoch get _epoch => LayoutEpoch(_epochValue);

  StyleFingerprint _currentFingerprint(double contentWidth) {
    final p = widget.preferences;
    return StyleFingerprint(
      contentWidth: contentWidth,
      fontSize: p.fontSize,
      lineHeight: p.lineHeight,
      letterSpacing: p.letterSpacing,
      paragraphSpacing: p.paragraphSpacing,
      textIndent: p.indentChars,
      bold: false,
      textScaleFactor: 1.0,
      fontFamilySignature: 'system',
      platformFontSignature: 'default',
    );
  }

  MeasurementNamespace get _namespace => MeasurementNamespace(
    epoch: _epoch,
    fingerprint: _currentFingerprint(
      _lastContentWidth > 0 ? _lastContentWidth : 360.0,
    ),
  );

  @override
  void initState() {
    super.initState();
    widget.surfaceController._state = this;
  }

  @override
  void didUpdateWidget(covariant NovelScrollSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.surfaceController != widget.surfaceController) {
      if (oldWidget.surfaceController._state == this) {
        oldWidget.surfaceController._state = null;
      }
      widget.surfaceController._state = this;
    }
    if (!identical(oldWidget.blocks, widget.blocks) ||
        oldWidget.inkColor != widget.inkColor) {
      _layoutSignature = null;
      if (!identical(oldWidget.blocks, widget.blocks)) {
        _imagePathFutures.clear();
        _appliedInitialOffset = false;
      }
    }
  }

  @override
  void dispose() {
    if (widget.surfaceController._state == this) {
      widget.surfaceController._state = null;
    }
    _scrollController.dispose();
    _paragraphCache.dispose();
    super.dispose();
  }

  final Set<int> _builtParagraphIndices = {};
  double? _bodyCellWidth;
  double? _titleCellWidth;

  void _ensureLaidOut(double contentWidth) {
    if (contentWidth <= 0) return;
    final prefs = widget.preferences;
    final typo = prefs.typography;
    final sig = Object.hash(
      widget.blocks.length,
      contentWidth.round(),
      typo.styleKey,
      prefs.paragraphSpacing,
      prefs.indentChars,
      widget.inkColor.toARGB32(),
    );
    if (sig == _layoutSignature &&
        (contentWidth - _lastContentWidth).abs() < 0.5) {
      return;
    }
    _layoutSignature = sig;
    _lastContentWidth = contentWidth;
    _epochValue += 1;
    _builtParagraphIndices.clear();

    _documentIndex.reset(
      centerKey: const BlockKey(chapterIndex: 0, blockIndex: 0),
    );
    _measurementStore.invalidateFor(cause: MetricsInvalidationCause.style);

    final bodyStyle = typo.toKernelBlockStyle();
    final titleStyle = BlockTextStyle(
      fontSize: typo.fontSize * 1.28,
      lineHeight: math.max(1.3, typo.lineHeight * 0.9),
      letterSpacing: typo.letterSpacing,
      bold: true,
    );
    _bodyCellWidth = _paragraphLayout.measureCellWidth(
      fontSize: bodyStyle.fontSize,
      letterSpacing: bodyStyle.letterSpacing,
      bold: false,
    );
    _titleCellWidth = _paragraphLayout.measureCellWidth(
      fontSize: titleStyle.fontSize,
      letterSpacing: titleStyle.letterSpacing,
      bold: true,
    );
    final paraGap = typo.fontSize * prefs.paragraphSpacing + _blockGap;
    final ns = _namespace;

    // 首帧仅同步精确排版前 24 块保证瞬间出字，其余段落以 O(N) 轻量估算注册高度，
    // 滚动到可见视口时再按需实时构建 ui.Paragraph（消除长篇小说首帧主线程卡顿）。
    const eagerCount = 24;
    for (var i = 0; i < widget.blocks.length; i++) {
      final block = widget.blocks[i];
      final key = BlockKey(chapterIndex: 0, blockIndex: i);
      if (block.kind == NovelBlockKind.text ||
          block.kind == NovelBlockKind.chapter) {
        if (i < eagerCount) {
          _buildAndCacheParagraph(i, contentWidth);
          continue;
        }
        final isChapter = block.kind == NovelBlockKind.chapter;
        final style = isChapter ? titleStyle : bodyStyle;
        final rawCell = (isChapter ? _titleCellWidth : _bodyCellWidth) ?? style.fontSize;
        final cell = math.max(8.0, rawCell);
        final charsPerLine = math.max(1, (contentWidth / cell).floor());
        final estChars = block.text.length + (isChapter ? 0 : prefs.indentChars);
        final estLines = math.max(1, (estChars / charsPerLine).ceil());
        final estHeight =
            estLines * style.fontSize * style.lineHeight +
            (isChapter ? paraGap * 1.3 : paraGap);
        final metrics = BlockMetrics(height: estHeight, lineCount: estLines);
        _measurementStore.put(ns, key, metrics);
        _documentIndex.admit(key, metrics);
        continue;
      }
      final height = switch (block.kind) {
        NovelBlockKind.pageBreak => 36.0,
        NovelBlockKind.jump => 54.0,
        _ => 240.0,
      };
      final metrics = BlockMetrics(height: height, lineCount: 1);
      _measurementStore.put(ns, key, metrics);
      _documentIndex.admit(key, metrics);
    }

    if (!_appliedInitialOffset && widget.initialOffset > 0) {
      _appliedInitialOffset = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _jumpToOffset(widget.initialOffset);
      });
    }
  }

  void _buildAndCacheParagraph(int index, double contentWidth) {
    if (_builtParagraphIndices.contains(index) || contentWidth <= 0) return;
    _builtParagraphIndices.add(index);
    final block = widget.blocks[index];
    if (block.kind != NovelBlockKind.text &&
        block.kind != NovelBlockKind.chapter) {
      return;
    }
    final prefs = widget.preferences;
    final typo = prefs.typography;
    final isChapter = block.kind == NovelBlockKind.chapter;
    final style = isChapter
        ? BlockTextStyle(
            fontSize: typo.fontSize * 1.28,
            lineHeight: math.max(1.3, typo.lineHeight * 0.9),
            letterSpacing: typo.letterSpacing,
            bold: true,
          )
        : typo.toKernelBlockStyle();
    final cell = isChapter ? _titleCellWidth : _bodyCellWidth;
    final display = stripPixivInlineMarkup(block.text);
    final indentLen = isChapter ? 0 : prefs.indentChars;
    final plan = _lineEngine.planBlock(
      text: display,
      start: 0,
      maxBlockChars: display.length,
      textStyle: style,
      contentWidth: contentWidth,
      cellWidth: cell,
      indentChars: indentLen,
    );
    final textMap = ParagraphTextMap(
      sourceLength: display.length,
      indentLength: indentLen,
      visualLineBreakOffsets: plan.visualLineBreakOffsets,
      spacers: plan.spacers,
    );
    final para = _paragraphLayout.build(
      sourceText: display,
      textMap: textMap,
      textStyle: style,
      contentWidth: contentWidth,
      cellWidth: cell,
      textColor: widget.inkColor,
    );
    final key = BlockKey(chapterIndex: 0, blockIndex: index);
    _paragraphCache.put(key, _epoch, para, bakedColor: widget.inkColor);
    final paraGap = typo.fontSize * prefs.paragraphSpacing + _blockGap;
    final height = math.max(
      style.fontSize * style.lineHeight,
      para.height + (isChapter ? paraGap * 1.3 : paraGap),
    );
    final metrics = BlockMetrics(
      height: height,
      lineCount: plan.visualLineBreakOffsets.length + 1,
    );
    _measurementStore.put(_namespace, key, metrics);
    _documentIndex.admit(key, metrics);
  }

  Future<bool> _turnPage({required bool forward}) async {
    if (!_scrollController.hasClients || _viewportHeight <= 0) return false;
    final pos = _scrollController.position;
    final lineExtent = widget.preferences.fontSize * widget.preferences.lineHeight;
    final overlap = math.max(24.0, lineExtent);
    final dist = math.max(_viewportHeight * 0.5, _viewportHeight - overlap - 8);
    final before = pos.pixels;
    final target = (before + (forward ? dist : -dist))
        .clamp(pos.minScrollExtent, pos.maxScrollExtent)
        .toDouble();
    if ((target - before).abs() < 0.5) return false;
    await pos.animatePageTo(
      target,
      duration: const Duration(milliseconds: 240),
      curve: Curves.easeOutCubic,
    );
    _reportCurrentOffset();
    return true;
  }

  bool _scrollBy(double delta) {
    if (!_scrollController.hasClients || delta == 0) return false;
    final pos = _scrollController.position;
    final target = (pos.pixels + delta)
        .clamp(pos.minScrollExtent, pos.maxScrollExtent)
        .toDouble();
    if ((target - pos.pixels).abs() < 0.1) return false;
    pos.jumpTo(target);
    _reportCurrentOffset();
    return true;
  }

  void _jumpToProgress(double progress) {
    if (!_scrollController.hasClients) return;
    final pos = _scrollController.position;
    final target = (pos.maxScrollExtent * progress.clamp(0.0, 1.0))
        .clamp(pos.minScrollExtent, pos.maxScrollExtent)
        .toDouble();
    pos.jumpTo(target);
    _reportCurrentOffset();
  }

  void _jumpToOffset(int utf16Offset) {
    if (!_scrollController.hasClients || widget.blocks.isEmpty) return;
    var blockIdx = 0;
    for (var i = 0; i < widget.blocks.length; i++) {
      if (widget.blocks[i].endOffset >= utf16Offset) {
        blockIdx = i;
        break;
      }
      blockIdx = i;
    }
    final top =
        _documentIndex.topOf(BlockKey(chapterIndex: 0, blockIndex: blockIdx)) ??
        0.0;
    final pos = _scrollController.position;
    pos.jumpTo(top.clamp(pos.minScrollExtent, pos.maxScrollExtent).toDouble());
    _reportCurrentOffset();
  }

  void _reportCurrentOffset() {
    if (!_scrollController.hasClients || widget.blocks.isEmpty) return;
    final pos = _scrollController.position;
    final pixels = pos.pixels;
    final maxExtent = pos.maxScrollExtent;
    final progress = maxExtent <= 0 ? 1.0 : (pixels / maxExtent).clamp(0.0, 1.0);
    final hit = _documentIndex.hitTest(math.max(0.0, pixels));
    final idx = (hit?.key.blockIndex ?? 0).clamp(0, widget.blocks.length - 1);
    widget.onOffsetChanged(widget.blocks[idx].startOffset, progress);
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
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;
    final req = widget.request;

    return LayoutBuilder(
      builder: (context, constraints) {
        _viewportHeight = constraints.maxHeight;
        final maxW = constraints.maxWidth;
        final effectiveColW = math.min(
          maxW - prefs.horizontalPadding * 2,
          prefs.maxContentWidth,
        );
        final contentWidth = math.max(120.0, effectiveColW);
        final sidePad = math.max(
          prefs.horizontalPadding,
          (maxW - contentWidth) / 2,
        );
        _ensureLaidOut(contentWidth);

        final hasIntro = req != null &&
            ((req.description ?? '').trim().isNotEmpty || req.tags.isNotEmpty);
        final hasChapterNav = req != null &&
            (req.onOpenPrevChapter != null || req.onOpenNextChapter != null);

        return ReaderPointerTapLayer(
          onTapUp: (d) => _handleTapUp(d, maxW),
          child: NotificationListener<ScrollNotification>(
            onNotification: (n) {
              if (n is ScrollUpdateNotification || n is ScrollEndNotification) {
                _reportCurrentOffset();
              }
              return false;
            },
            child: CustomScrollView(
              key: const ValueKey('novel_reader_scroll_view'),
              controller: _scrollController,
              physics: const ReaderScrollPhysics(),
              slivers: [
                SliverToBoxAdapter(
                  child: SizedBox(height: 68 + MediaQuery.paddingOf(context).top),
                ),
                if (hasIntro)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(sidePad, 0, sidePad, 20),
                      child: _buildIntroCard(context, req, scheme),
                    ),
                  ),
                BlockSliver(
                  documentIndex: _documentIndex,
                  beforeCenter: false,
                  delegate: SliverChildBuilderDelegate(
                    (context, index) => _buildBlockWidget(
                      context,
                      index: index,
                      sidePad: sidePad,
                      scheme: scheme,
                    ),
                    childCount: widget.blocks.length,
                  ),
                  itemExtentBuilder: (index, _) {
                    final key = BlockKey(chapterIndex: 0, blockIndex: index);
                    final h = _documentIndex.metricsFor(key)?.height;
                    return (h != null && h.isFinite && h > 0) ? h : 24.0;
                  },
                ),
                if (hasChapterNav)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(sidePad, 24, sidePad, 12),
                      child: _buildChapterNavCard(context, req, scheme),
                    ),
                  ),
                SliverToBoxAdapter(
                  child: SizedBox(
                    height: 112 + MediaQuery.paddingOf(context).bottom,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildBlockWidget(
    BuildContext context, {
    required int index,
    required double sidePad,
    required ColorScheme scheme,
  }) {
    final block = widget.blocks[index];
    final key = BlockKey(chapterIndex: 0, blockIndex: index);
    final isTtsHit = widget.ttsHighlightOffset != null &&
        widget.ttsHighlightOffset! >= block.startOffset &&
        widget.ttsHighlightOffset! < block.endOffset;

    if (block.kind == NovelBlockKind.pageBreak) {
      return Padding(
        padding: EdgeInsets.symmetric(horizontal: sidePad),
        child: Center(
          child: Row(
            children: [
              Expanded(
                child: Divider(
                  color: widget.inkColor.withValues(alpha: 0.14),
                  height: 1,
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                child: Icon(
                  Icons.auto_stories_outlined,
                  size: 14,
                  color: widget.inkColor.withValues(alpha: 0.35),
                ),
              ),
              Expanded(
                child: Divider(
                  color: widget.inkColor.withValues(alpha: 0.14),
                  height: 1,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (block.kind == NovelBlockKind.jump) {
      final pageNum = block.targetPage ?? 1;
      return Padding(
        padding: EdgeInsets.symmetric(horizontal: sidePad, vertical: 6),
        child: Align(
          alignment: Alignment.centerLeft,
          child: ActionChip(
            avatar: const Icon(Icons.subdirectory_arrow_right_rounded, size: 16),
            label: Text('跳转到第 $pageNum 页'),
            onPressed: () => widget.onJumpToPageNumber?.call(pageNum),
          ),
        ),
      );
    }

    if (block.kind == NovelBlockKind.image) {
      final urls = widget.request?.embeddedImageUrls ?? const {};
      final id = block.imageId ?? '';
      final kind = block.imageKind ?? 'uploadedimage';
      final url = urls['$kind:$id'] ?? urls[id];
      return Padding(
        padding: EdgeInsets.symmetric(horizontal: sidePad, vertical: 8),
        child: url != null && url.isNotEmpty
            ? Center(
                child: buildNovelEmbeddedImage(
                  context,
                  request: widget.request,
                  keyId: id,
                  url: url,
                  cacheFutures: _imagePathFutures,
                  onTapPreview: () => widget.onImageTapPreview?.call(url, id),
                ),
              )
            : Center(
                child: Text(
                  '[插图 $id]',
                  style: TextStyle(
                    color: widget.inkColor.withValues(alpha: 0.55),
                  ),
                ),
              ),
      );
    }

    _buildAndCacheParagraph(index, _lastContentWidth);
    Widget child = CachedBlockWidget(
      blockKey: key,
      epoch: _epoch,
      namespace: _namespace,
      measurementStore: _measurementStore,
      paragraphCache: _paragraphCache,
      textColor: widget.inkColor,
    );

    if (isTtsHit) {
      child = DecoratedBox(
        decoration: BoxDecoration(
          color: scheme.primaryContainer.withValues(alpha: 0.36),
          borderRadius: BorderRadius.circular(8),
        ),
        child: child,
      );
    }

    if (widget.preferences.tapToTranslateEnabled &&
        widget.onTapParagraphTranslate != null) {
      child = GestureDetector(
        onDoubleTap: () => widget.onTapParagraphTranslate!(block.text),
        child: child,
      );
    }

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: sidePad),
      child: child,
    );
  }

  Widget _buildIntroCard(
    BuildContext context,
    OpenNovelRequest req,
    ColorScheme scheme,
  ) {
    final desc = (req.description ?? '').trim();
    final delegate = req.sessionDelegate;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: widget.inkColor.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (req.tags.isNotEmpty) ...[
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final tag in req.tags.take(12))
                  ActionChip(
                    visualDensity: VisualDensity.compact,
                    label: Text('#$tag'),
                    onPressed: delegate?.onOpenTag == null
                        ? null
                        : () => delegate!.onOpenTag!(tag),
                  ),
              ],
            ),
            if (desc.isNotEmpty) const SizedBox(height: 10),
          ],
          if (desc.isNotEmpty)
            InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: () => setState(() => _introExpanded = !_introExpanded),
              child: Text(
                desc,
                maxLines: _introExpanded ? null : 3,
                overflow: _introExpanded
                    ? TextOverflow.visible
                    : TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: widget.inkColor.withValues(alpha: 0.78),
                  height: 1.55,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildChapterNavCard(
    BuildContext context,
    OpenNovelRequest req,
    ColorScheme scheme,
  ) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: widget.inkColor.withValues(alpha: 0.07),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          if (req.onOpenPrevChapter != null)
            Expanded(
              child: OutlinedButton.icon(
                key: const ValueKey('novel_reader_prev_chapter_btn'),
                onPressed: req.onOpenPrevChapter,
                icon: const Icon(Icons.chevron_left_rounded, size: 18),
                label: Text(
                  (req.prevChapterTitle ?? '').isNotEmpty
                      ? req.prevChapterTitle!
                      : '上一章',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          if (req.onOpenPrevChapter != null && req.onOpenNextChapter != null)
            const SizedBox(width: 10),
          if (req.onOpenNextChapter != null)
            Expanded(
              child: FilledButton.tonalIcon(
                key: const ValueKey('novel_reader_next_chapter_btn'),
                onPressed: req.onOpenNextChapter,
                icon: const Icon(Icons.chevron_right_rounded, size: 18),
                label: Text(
                  (req.nextChapterTitle ?? '').isNotEmpty
                      ? req.nextChapterTitle!
                      : '下一章',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
