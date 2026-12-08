import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'novel_paginated_surface.dart';
import 'novel_reader_chrome.dart';
import 'novel_reader_controller.dart';
import 'novel_reader_models.dart';
import 'novel_reader_panels.dart';
import 'novel_scroll_surface.dart';
import 'novel_typography.dart';
import 'rust_novel_native.dart';

/// Venire 小说阅读器功能超集（ADR-0024 + ADR-0025）：
/// - 默认使用直接复用 Night Reader 内核的连续平滑滚动面（支持滚轮/触控板/分区点击/翻页动画）；
/// - 可无缝切换至 Rust `venire_novel_core` 左右分页与宽屏双页模式，切换及改字号均按 UTF-16 锚点保位；
/// - 完整支持退出返回、气泡共生预留区、护眼纸张主题与压暗层、Pixiv 语法与缓存插图、
///   目录/书签/批注三栏面板、Rust 正则搜索、句级 TTS、自动滚屏、护眼提醒与会话委托。
class NovelReaderView extends StatefulWidget {
  const NovelReaderView({
    super.key,
    this.request,
    String? contentText,
    required this.preferences,
  }) : assert(request != null || contentText != null),
       _contentTextOverride = contentText;

  final OpenNovelRequest? request;
  final String? _contentTextOverride;
  final NovelReaderTypographyPreferences preferences;

  String get contentText => _contentTextOverride ?? request?.contentText ?? '';

  @override
  State<NovelReaderView> createState() => _NovelReaderViewState();
}

class _NovelReaderViewState extends State<NovelReaderView> {
  final FocusNode _focusNode = FocusNode();
  final NovelScrollSurfaceController _scrollSurface =
      NovelScrollSurfaceController();
  final NovelPaginatedSurfaceController _paginatedSurface =
      NovelPaginatedSurfaceController();

  NovelReaderController? _controller;
  Map<int, String> _blockTexts = const {};
  List<NovelContentBlock> _blocks = const [];
  List<NovelOutlineEntry> _outline = const [];
  List<int> _pageStarts = const [0];
  int _imageCount = 0;

  final List<NovelMarkItem> _marks = [];
  int _currentOffset = 0;
  double _progress = 0.0;
  int _paginatedPageIndex = 0;
  int _paginatedTotalPages = 1;
  bool _controlsVisible = true;
  String? _rustError;

  bool _bookmarked = false;
  bool _kept = false;
  bool _watchLater = false;

  // TTS state
  bool _ttsActive = false;
  bool _ttsPlaying = false;
  List<NovelTtsSentence> _ttsSentences = const [];
  int _ttsIndex = 0;
  Timer? _ttsTimer;

  // Auto-scroll & eye-care
  bool _autoScrolling = false;
  Timer? _autoScrollTimer;
  Timer? _eyeCareTimer;

  @override
  void initState() {
    super.initState();
    widget.preferences.addListener(_onPrefsChanged);
    _syncRequestMeta();
    _parseBlocks();
    _openRust();
    _resetEyeCareTimer();
  }

  @override
  void didUpdateWidget(covariant NovelReaderView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!identical(oldWidget.preferences, widget.preferences)) {
      oldWidget.preferences.removeListener(_onPrefsChanged);
      widget.preferences.addListener(_onPrefsChanged);
    }
    if (oldWidget.request?.uri != widget.request?.uri ||
        oldWidget.contentText != widget.contentText) {
      _stopTts(hideBar: true);
      _stopAutoScroll();
      _controller?.dispose();
      _controller = null;
      _blockTexts = const {};
      _currentOffset = 0;
      _progress = 0.0;
      _syncRequestMeta();
      _parseBlocks();
      _openRust();
    }
  }

  void _syncRequestMeta() {
    final delegate = widget.request?.sessionDelegate;
    _bookmarked = delegate?.initialBookmarked ?? false;
    _kept = delegate?.initialKept ?? false;
    _watchLater = delegate?.initialWatchLater ?? false;
  }

  void _parseBlocks() {
    final blocks = parseNovelContentBlocks(widget.contentText);
    final starts = <int>[0];
    final outline = <NovelOutlineEntry>[];
    var images = 0;
    for (final b in blocks) {
      if (b.kind == NovelBlockKind.pageBreak) {
        starts.add(b.endOffset);
      } else if (b.kind == NovelBlockKind.chapter) {
        outline.add(NovelOutlineEntry(title: b.text, offset: b.startOffset));
      } else if (b.kind == NovelBlockKind.image) {
        images++;
      }
    }
    if (outline.isEmpty && starts.length > 1) {
      for (var i = 0; i < starts.length; i++) {
        outline.add(NovelOutlineEntry(title: '第 ${i + 1} 页', offset: starts[i]));
      }
    }
    _blocks = blocks;
    _pageStarts = starts;
    _outline = outline;
    _imageCount = images;

    final initPage = widget.request?.initialPage ?? 0;
    if (initPage > 0 && initPage < starts.length) {
      _currentOffset = starts[initPage];
    }
  }

  Future<void> _openRust() async {
    final ok = await ensureVenireNovelRustInitialized();
    if (!ok) {
      if (mounted) setState(() => _rustError = 'Rust 小说核心未加载');
      return;
    }
    final c = await NovelReaderController.open(widget.contentText);
    if (!mounted) {
      c.dispose();
      return;
    }
    final texts = await c.blockTexts();
    final info = await c.info();
    if (!mounted) {
      c.dispose();
      return;
    }
    final rustOutline = <NovelOutlineEntry>[];
    final rawOutline = info['outline'];
    if (rawOutline is List) {
      for (final item in rawOutline) {
        if (item is Map) {
          final title = '${item['title'] ?? ''}'.trim();
          final offset = (item['offset'] as num?)?.toInt() ?? 0;
          if (title.isNotEmpty) {
            rustOutline.add(NovelOutlineEntry(title: title, offset: offset));
          }
        }
      }
    }
    final rawPageStarts = info['pageStarts'];
    final parsedStarts = rawPageStarts is List && rawPageStarts.isNotEmpty
        ? [for (final v in rawPageStarts) (v as num).toInt()]
        : _pageStarts;
    final rawImages = info['imageMarkers'];
    final imgCount = rawImages is List ? rawImages.length : _imageCount;

    setState(() {
      _controller = c;
      _blockTexts = texts;
      _rustError = null;
      if (rustOutline.isNotEmpty) _outline = rustOutline;
      _pageStarts = parsedStarts;
      _imageCount = imgCount;
    });
  }

  void _onPrefsChanged() {
    _resetEyeCareTimer();
    if (mounted) setState(() {});
  }

  void _resetEyeCareTimer() {
    _eyeCareTimer?.cancel();
    final mins = widget.preferences.eyeCareMinutes;
    if (mins <= 0) return;
    _eyeCareTimer = Timer.periodic(Duration(minutes: mins), (_) {
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        SnackBar(content: Text('已连续阅读 $mins 分钟，建议远眺休息片刻')),
      );
    });
  }

  void _notifyProgressToDelegate() {
    final onProgress = widget.request?.sessionDelegate?.onProgressChanged;
    if (onProgress == null) return;
    if (widget.preferences.readingMode == NovelReadingMode.scroll) {
      var pageIdx = 0;
      for (var i = 0; i < _pageStarts.length; i++) {
        if (_currentOffset >= _pageStarts[i]) pageIdx = i;
      }
      onProgress(pageIdx, math.max(1, _pageStarts.length));
    } else {
      onProgress(_paginatedPageIndex, math.max(1, _paginatedTotalPages));
    }
  }

  void _handleTapZone(ReaderTapAction action) {
    if (_controlsVisible) {
      setState(() => _controlsVisible = false);
      return;
    }
    switch (action) {
      case ReaderTapAction.menu:
        setState(() => _controlsVisible = true);
      case ReaderTapAction.nextPage:
        _turnPage(forward: true);
      case ReaderTapAction.prevPage:
        _turnPage(forward: false);
      default:
        setState(() => _controlsVisible = !_controlsVisible);
    }
  }

  Future<void> _turnPage({required bool forward}) async {
    bool moved;
    if (widget.preferences.readingMode == NovelReadingMode.scroll) {
      moved = await _scrollSurface.turnPage(forward: forward);
    } else {
      moved = _paginatedSurface.turnPage(forward: forward);
    }
    if (!moved && mounted) {
      if (forward) {
        widget.request?.onOpenNextChapter?.call();
      } else {
        widget.request?.onOpenPrevChapter?.call();
      }
    }
  }

  void _jumpToOffset(int offset) {
    final clamped = offset.clamp(0, widget.contentText.length);
    setState(() => _currentOffset = clamped);
    if (widget.preferences.readingMode == NovelReadingMode.scroll) {
      _scrollSurface.jumpToOffset(clamped);
    } else {
      _paginatedSurface.jumpToOffset(clamped);
    }
  }

  void _jumpToPageNumber(int oneBasedPage) {
    final idx = (oneBasedPage - 1).clamp(0, _pageStarts.length - 1);
    _jumpToOffset(_pageStarts[idx]);
  }

  void _scrubProgress(double value) {
    setState(() => _progress = value);
    if (widget.preferences.readingMode == NovelReadingMode.scroll) {
      _scrollSurface.jumpToProgress(value);
    } else {
      _paginatedSurface.jumpToProgress(value);
    }
  }

  String _quoteAt(int offset) {
    final src = widget.contentText;
    if (src.isEmpty) return '';
    final start = offset.clamp(0, src.length);
    final end = (start + 48).clamp(start, src.length);
    return stripPixivInlineMarkup(src.substring(start, end))
        .replaceAll('\n', ' ')
        .trim();
  }

  void _addBookmarkAtCurrent() {
    final quote = _quoteAt(_currentOffset);
    setState(() {
      _marks.insert(
        0,
        NovelMarkItem(
          id: 'bm_${DateTime.now().microsecondsSinceEpoch}',
          offset: _currentOffset,
          quote: quote,
          createdAt: DateTime.now(),
        ),
      );
    });
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      const SnackBar(content: Text('已添加书签')),
    );
  }

  Future<void> _showAddHighlightDialog() async {
    final quote = _quoteAt(_currentOffset);
    final noteController = TextEditingController();
    final saved = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('添加高亮批注'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (quote.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Text(
                  '「$quote」',
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(ctx).textTheme.bodySmall,
                ),
              ),
            TextField(
              controller: noteController,
              autofocus: true,
              maxLines: 3,
              decoration: const InputDecoration(
                hintText: '写下批注想法（可留空）',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('取消'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(noteController.text.trim()),
            child: const Text('保存'),
          ),
        ],
      ),
    );
    noteController.dispose();
    if (saved == null || !mounted) return;
    setState(() {
      _marks.insert(
        0,
        NovelMarkItem(
          id: 'hl_${DateTime.now().microsecondsSinceEpoch}',
          offset: _currentOffset,
          quote: quote,
          note: saved,
          isHighlight: true,
          createdAt: DateTime.now(),
        ),
      );
    });
  }

  Future<void> _toggleTts() async {
    if (_ttsActive) {
      _stopTts(hideBar: true);
      return;
    }
    List<NovelTtsSentence> sentences = [];
    final c = _controller;
    if (c != null && !c.isDisposed) {
      final raw = await c.speechFrom(_currentOffset, limit: 1800);
      for (final item in raw) {
        final text = '${item['text'] ?? ''}'.trim();
        final start = (item['start'] as num?)?.toInt() ?? _currentOffset;
        final end = (item['end'] as num?)?.toInt() ?? (start + text.length);
        if (text.isNotEmpty) {
          sentences.add(NovelTtsSentence(start: start, end: end, text: text));
        }
      }
    }
    if (sentences.isEmpty) {
      for (final b in _blocks) {
        if (b.kind == NovelBlockKind.text || b.kind == NovelBlockKind.chapter) {
          if (b.endOffset >= _currentOffset) {
            sentences.add(
              NovelTtsSentence(
                start: b.startOffset,
                end: b.endOffset,
                text: stripPixivInlineMarkup(b.text),
              ),
            );
          }
        }
      }
    }
    if (!mounted || sentences.isEmpty) return;
    setState(() {
      _ttsSentences = sentences;
      _ttsIndex = 0;
      _ttsActive = true;
      _ttsPlaying = true;
    });
    _jumpToOffset(sentences.first.start);
    _scheduleTtsTick();
  }

  void _scheduleTtsTick() {
    _ttsTimer?.cancel();
    if (!_ttsPlaying || _ttsIndex >= _ttsSentences.length) return;
    final current = _ttsSentences[_ttsIndex];
    final baseMs = (current.text.length * 75).clamp(1300, 6500);
    final scaledMs = (baseMs / widget.preferences.ttsSpeed).round();
    _ttsTimer = Timer(Duration(milliseconds: scaledMs), () {
      if (!mounted || !_ttsPlaying) return;
      if (_ttsIndex + 1 < _ttsSentences.length) {
        setState(() => _ttsIndex++);
        _jumpToOffset(_ttsSentences[_ttsIndex].start);
        _scheduleTtsTick();
      } else {
        setState(() => _ttsPlaying = false);
        widget.request?.onOpenNextChapter?.call();
      }
    });
  }

  void _stopTts({bool hideBar = false}) {
    _ttsTimer?.cancel();
    if (!mounted) return;
    setState(() {
      _ttsPlaying = false;
      if (hideBar) _ttsActive = false;
    });
  }

  void _toggleAutoScroll() {
    if (_autoScrolling) {
      _stopAutoScroll();
      return;
    }
    if (widget.preferences.readingMode != NovelReadingMode.scroll) {
      widget.preferences.setReadingMode(NovelReadingMode.scroll);
    }
    setState(() {
      _autoScrolling = true;
      _controlsVisible = false;
    });
    _autoScrollTimer?.cancel();
    _autoScrollTimer = Timer.periodic(const Duration(milliseconds: 32), (_) {
      if (!mounted || !_autoScrolling) return;
      final step = widget.preferences.autoScrollSpeed * 0.032;
      final moved = _scrollSurface.scrollBy(step);
      if (!moved) _stopAutoScroll();
    });
  }

  void _stopAutoScroll() {
    _autoScrollTimer?.cancel();
    if (mounted && _autoScrolling) {
      setState(() => _autoScrolling = false);
    }
  }

  Future<List<NovelSearchHit>> _runSearch(
    String query, {
    required bool regex,
    required bool caseSensitive,
  }) async {
    final src = widget.contentText;
    final c = _controller;
    if (c != null && !c.isDisposed) {
      final res = await c.search(
        query,
        regex: regex,
        caseSensitive: caseSensitive,
      );
      final rawHits = (res['hits'] as List?) ?? const [];
      return [
        for (final item in rawHits)
          if (item is Map)
            () {
              final start =
                  ((item['start'] ?? item['offset']) as num?)?.toInt() ?? 0;
              final end = ((item['end']) as num?)?.toInt() ?? (start + query.length);
              final s = math.max(0, start - 16);
              final e = math.min(src.length, end + 28);
              return NovelSearchHit(
                start: start,
                end: end,
                snippet: src.substring(s, e).replaceAll('\n', ' '),
              );
            }(),
      ];
    }
    // Fallback plain Dart search when Rust library is unavailable in unit tests
    final hits = <NovelSearchHit>[];
    final target = caseSensitive ? src : src.toLowerCase();
    final needle = caseSensitive ? query : query.toLowerCase();
    var pos = 0;
    while (hits.length < 200) {
      final idx = target.indexOf(needle, pos);
      if (idx < 0) break;
      final s = math.max(0, idx - 16);
      final e = math.min(src.length, idx + query.length + 28);
      hits.add(
        NovelSearchHit(
          start: idx,
          end: idx + query.length,
          snippet: src.substring(s, e).replaceAll('\n', ' '),
        ),
      );
      pos = idx + math.max(1, needle.length);
    }
    return hits;
  }

  Future<void> _copyExport({required bool markdown}) async {
    final req = widget.request;
    final buf = StringBuffer();
    if (markdown) {
      buf.writeln('# ${req?.title ?? '小说'}');
      if ((req?.authorName ?? '').trim().isNotEmpty) {
        buf.writeln('\n> 作者：${req!.authorName}');
      }
      if ((req?.seriesTitle ?? '').trim().isNotEmpty) {
        buf.writeln('> 系列：${req!.seriesTitle}');
      }
      buf.writeln();
      for (final b in _blocks) {
        if (b.kind == NovelBlockKind.chapter) {
          buf.writeln('## ${b.text}\n');
        } else if (b.kind == NovelBlockKind.text) {
          buf.writeln('${stripPixivInlineMarkup(b.text)}\n');
        }
      }
    } else {
      if ((req?.title ?? '').isNotEmpty) buf.writeln(req!.title);
      buf.write(widget.contentText);
    }
    await Clipboard.setData(ClipboardData(text: buf.toString()));
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(
        content: Text(markdown ? '已复制 Markdown 全文到剪贴板' : '已复制纯文本全文到剪贴板'),
      ),
    );
  }

  void _showTocSheet() {
    final req = widget.request;
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: SizedBox(
          height: MediaQuery.sizeOf(ctx).height * 0.68,
          child: NovelTocMarksSheet(
            outline: _outline,
            marks: _marks,
            currentOffset: _currentOffset,
            seriesTitle: req?.seriesTitle,
            onOpenSeriesToc: req?.onOpenSeriesToc,
            onJumpOffset: _jumpToOffset,
            onAddBookmark: _addBookmarkAtCurrent,
            onAddHighlightNote: _showAddHighlightDialog,
            onDeleteMark: (id) =>
                setState(() => _marks.removeWhere((m) => m.id == id)),
          ),
        ),
      ),
    );
  }

  void _showSearchSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(ctx).bottom),
          child: SizedBox(
            height: MediaQuery.sizeOf(ctx).height * 0.65,
            child: NovelSearchSheet(
              onSearch: _runSearch,
              onJumpOffset: _jumpToOffset,
            ),
          ),
        ),
      ),
    );
  }

  void _showTypographySheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: SizedBox(
          height: MediaQuery.sizeOf(ctx).height * 0.68,
          child: NovelTypographySettingsPanel(preferences: widget.preferences),
        ),
      ),
    );
  }

  void _showTranslateDialog(String text) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('段落原文'),
        content: SelectableText(stripPixivInlineMarkup(text)),
        actions: [
          TextButton(
            onPressed: () async {
              await Clipboard.setData(
                ClipboardData(text: stripPixivInlineMarkup(text)),
              );
              if (ctx.mounted) Navigator.of(ctx).pop();
            },
            child: const Text('复制'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('关闭'),
          ),
        ],
      ),
    );
  }

  void _showImagePreview(String url, String keyId) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        insetPadding: const EdgeInsets.all(20),
        child: Stack(
          children: [
            InteractiveViewer(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: buildNovelEmbeddedImage(
                  ctx,
                  request: widget.request,
                  keyId: keyId,
                  url: url,
                  cacheFutures: {},
                ),
              ),
            ),
            Positioned(
              top: 8,
              right: 8,
              child: IconButton.filledTonal(
                onPressed: () => Navigator.of(ctx).pop(),
                icon: const Icon(Icons.close_rounded),
              ),
            ),
          ],
        ),
      ),
    );
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.escape) {
      if (_autoScrolling) {
        _stopAutoScroll();
        return KeyEventResult.handled;
      }
      if (_controlsVisible && (ModalRoute.of(context)?.canPop ?? false)) {
        Navigator.of(context).maybePop();
        return KeyEventResult.handled;
      }
      setState(() => _controlsVisible = true);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.pageDown ||
        key == LogicalKeyboardKey.space) {
      _turnPage(forward: true);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft ||
        key == LogicalKeyboardKey.pageUp) {
      _turnPage(forward: false);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown &&
        widget.preferences.readingMode == NovelReadingMode.scroll) {
      _scrollSurface.scrollBy(96);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp &&
        widget.preferences.readingMode == NovelReadingMode.scroll) {
      _scrollSurface.scrollBy(-96);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  String _currentChapterTitle() {
    String title = widget.request?.title ?? '';
    for (final entry in _outline) {
      if (_currentOffset >= entry.offset) title = entry.title;
    }
    return title;
  }

  @override
  void dispose() {
    widget.preferences.removeListener(_onPrefsChanged);
    _ttsTimer?.cancel();
    _autoScrollTimer?.cancel();
    _eyeCareTimer?.cancel();
    _focusNode.dispose();
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;
    final req = widget.request;
    final delegate = req?.sessionDelegate;
    final paper = prefs.resolvePaper(scheme);
    final ink = prefs.resolveInk(scheme);
    final isDarkPaper =
        ThemeData.estimateBrightnessForColor(paper) == Brightness.dark;
    final canPop = ModalRoute.of(context)?.canPop ?? false;
    final progressPct = '${(_progress * 100).clamp(0, 100).toStringAsFixed(1)}%';
    final progressLabel = prefs.readingMode == NovelReadingMode.scroll
        ? '阅读进度 $progressPct'
        : '第 ${_paginatedPageIndex + 1} / $_paginatedTotalPages 页 · $progressPct';

    Widget surface;
    if (prefs.readingMode == NovelReadingMode.scroll) {
      surface = NovelScrollSurface(
        blocks: _blocks,
        preferences: prefs,
        paperColor: paper,
        inkColor: ink,
        surfaceController: _scrollSurface,
        request: req,
        initialOffset: _currentOffset,
        ttsHighlightOffset: _ttsActive && _ttsIndex < _ttsSentences.length
            ? _ttsSentences[_ttsIndex].start
            : null,
        onTapZone: _handleTapZone,
        onJumpToPageNumber: _jumpToPageNumber,
        onTapParagraphTranslate: _showTranslateDialog,
        onImageTapPreview: _showImagePreview,
        onOffsetChanged: (offset, progress) {
          if (_currentOffset != offset || (_progress - progress).abs() > 0.004) {
            setState(() {
              _currentOffset = offset;
              _progress = progress;
            });
            _notifyProgressToDelegate();
          }
        },
      );
    } else if (_controller == null) {
      surface = Center(
        child: _rustError != null
            ? Text(_rustError!, style: TextStyle(color: ink))
            : const CircularProgressIndicator(),
      );
    } else {
      surface = NovelPaginatedSurface(
        sourceText: widget.contentText,
        controller: _controller!,
        blockTexts: _blockTexts,
        preferences: prefs,
        paperColor: paper,
        inkColor: ink,
        dualPage: prefs.readingMode == NovelReadingMode.dualPage,
        surfaceController: _paginatedSurface,
        request: req,
        initialOffset: _currentOffset,
        onTapZone: _handleTapZone,
        onPageChanged: (offset, pageIdx, total) {
          final pct = total <= 1 ? 1.0 : pageIdx / (total - 1);
          setState(() {
            _currentOffset = offset;
            _paginatedPageIndex = pageIdx;
            _paginatedTotalPages = total;
            _progress = pct;
          });
          _notifyProgressToDelegate();
        },
      );
    }

    return Focus(
      focusNode: _focusNode,
      autofocus: true,
      onKeyEvent: _handleKeyEvent,
      child: KeyedSubtree(
        key: const ValueKey('novel_reader_view'),
        child: ReaderDimOverlay(
          dim: prefs.dimLevel,
          child: ColoredBox(
            color: paper,
            child: Stack(
              fit: StackFit.expand,
              children: [
                surface,
                if (!_controlsVisible)
                  Positioned(
                    top: 0,
                    left: 0,
                    right: (req?.reserveTopTrailingSpace ?? false) ? 156 : 0,
                    child: NovelReaderAmbientBar(
                      leftText: _currentChapterTitle(),
                      rightText: prefs.readingMode.label,
                      inkColor: ink,
                      isTop: true,
                      onTap: () => setState(() => _controlsVisible = true),
                    ),
                  ),
                if (!_controlsVisible)
                  Positioned(
                    bottom: 0,
                    left: 0,
                    right: 0,
                    child: NovelReaderAmbientBar(
                      leftText: _autoScrolling ? '自动滚屏中 · 点击暂停' : (req?.authorName ?? ''),
                      rightText: progressPct,
                      inkColor: ink,
                      isTop: false,
                      onTap: () {
                        if (_autoScrolling) {
                          _stopAutoScroll();
                        } else {
                          setState(() => _controlsVisible = true);
                        }
                      },
                    ),
                  ),
                if (_ttsActive && _ttsIndex < _ttsSentences.length)
                  Positioned(
                    left: 12,
                    right: 12,
                    bottom: _controlsVisible ? 186 : 36,
                    child: NovelTtsFloatingBar(
                      playing: _ttsPlaying,
                      sentenceIndex: _ttsIndex,
                      sentenceCount: _ttsSentences.length,
                      previewText: _ttsSentences[_ttsIndex].text,
                      speed: prefs.ttsSpeed,
                      onPrev: _ttsIndex > 0
                          ? () {
                              setState(() => _ttsIndex--);
                              _jumpToOffset(_ttsSentences[_ttsIndex].start);
                              if (_ttsPlaying) _scheduleTtsTick();
                            }
                          : null,
                      onPlayPause: () {
                        if (_ttsPlaying) {
                          _stopTts();
                        } else {
                          setState(() => _ttsPlaying = true);
                          _scheduleTtsTick();
                        }
                      },
                      onNext: _ttsIndex + 1 < _ttsSentences.length
                          ? () {
                              setState(() => _ttsIndex++);
                              _jumpToOffset(_ttsSentences[_ttsIndex].start);
                              if (_ttsPlaying) _scheduleTtsTick();
                            }
                          : null,
                      onCycleSpeed: () {
                        const speeds = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
                        final i = speeds.indexWhere(
                          (s) => (s - prefs.ttsSpeed).abs() < 0.05,
                        );
                        prefs.setTtsSpeed(speeds[(i + 1) % speeds.length]);
                      },
                      onClose: () => _stopTts(hideBar: true),
                    ),
                  ),
                Positioned(
                  top: 0,
                  left: 0,
                  right: 0,
                  child: NovelReaderTopBar(
                    visible: _controlsVisible,
                    title: req?.title ?? '小说阅读器',
                    authorName: req?.authorName,
                    seriesTitle: req?.seriesTitle,
                    inkColor: ink,
                    paperColor: paper,
                    reserveTopTrailingSpace:
                        req?.reserveTopTrailingSpace ?? false,
                    canPop: canPop,
                    bookmarked: _bookmarked,
                    kept: _kept,
                    watchLater: _watchLater,
                    onBack: () => Navigator.of(context).maybePop(),
                    onSearch: _showSearchSheet,
                    onAddBookmark: _addBookmarkAtCurrent,
                    onCopyTxt: () => _copyExport(markdown: false),
                    onCopyMarkdown: () => _copyExport(markdown: true),
                    onToggleBookmark: delegate?.onToggleBookmark == null
                        ? null
                        : () async {
                            final next = await delegate!.onToggleBookmark!();
                            if (mounted) setState(() => _bookmarked = next);
                          },
                    onToggleKeep: delegate?.onToggleKeep == null
                        ? null
                        : () async {
                            final next = await delegate!.onToggleKeep!();
                            if (mounted) setState(() => _kept = next);
                          },
                    onToggleWatchLater: delegate?.onToggleWatchLater == null
                        ? null
                        : () async {
                            final next = await delegate!.onToggleWatchLater!();
                            if (mounted) setState(() => _watchLater = next);
                          },
                    onOpenAuthor: delegate?.onOpenAuthor,
                    onOpenSeriesToc: req?.onOpenSeriesToc,
                    onOpenInBubble: delegate?.onOpenInBubble,
                    onExportTxt: req?.onExportTxt,
                    onOpenMergeStudio: req?.onOpenMergeStudio,
                  ),
                ),
                Positioned(
                  bottom: 0,
                  left: 0,
                  right: 0,
                  child: NovelReaderBottomBar(
                    visible: _controlsVisible,
                    paperColor: paper,
                    progress: _progress,
                    progressLabel: progressLabel,
                    isDarkPaper: isDarkPaper,
                    autoScrolling: _autoScrolling,
                    ttsActive: _ttsActive,
                    imageCount: _imageCount,
                    onScrubProgress: _scrubProgress,
                    onOpenToc: _showTocSheet,
                    onOpenSearch: _showSearchSheet,
                    onToggleTts: _toggleTts,
                    onOpenTypography: _showTypographySheet,
                    onToggleAutoScroll: _toggleAutoScroll,
                    onToggleDayNight: () => prefs.toggleDayNight(
                      isDarkPaper ? Brightness.dark : Brightness.light,
                    ),
                    onAddBookmark: _addBookmarkAtCurrent,
                    onPrevChapter: req?.onOpenPrevChapter,
                    onNextChapter: req?.onOpenNextChapter,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
