import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'night_reader_document.dart';
import 'night_reader_surface.dart';
import 'novel_paginated_surface.dart';
import 'novel_reader_chrome.dart';
import 'novel_reader_controller.dart';
import 'novel_reader_models.dart';
import 'novel_reader_overlays.dart';
import 'novel_reader_panels.dart';
import 'novel_reader_progress_bar.dart';
import 'novel_reader_system_bars.dart';
import 'novel_typography.dart';
import 'rust_novel_native.dart';

enum _ReaderPanel { outline, marks, search, settings, more }

/// Venire 小说阅读器功能超集（ADR-0024 + ADR-0025 + CMP/MD3E 悬浮岛架构）：
/// - 滚动和单页共用 Night Reader 原版正文；工具栏、设置及宽屏双页为 Venire 扩展；
/// - 宽屏（>= 720dp）采用左上角紧凑标题浮岛 + 右侧留白区纵向 M3E 工具岛/独立主 FAB +
///   底部居中进度胶囊（含插图断点缩略图预览与长按/点击快跳）+ 右侧大圆角设置侧卡；
/// - 窄屏（< 720dp）自动回落为底部 M3E Floating Toolbar + 独立主 FAB + 圆顶底部抽屉。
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
  final _nightReader = NightReaderSurfaceController();
  late NightReaderDocument _nightDocument;
  bool _usesDualSurface = false;
  final NovelPaginatedSurfaceController _paginatedSurface =
      NovelPaginatedSurfaceController();

  NovelReaderController? _controller;
  Map<int, String> _blockTexts = const {};
  List<NovelContentBlock> _blocks = const [];
  List<NovelOutlineEntry> _outline = const [];
  List<NovelImageMarker> _imageMarkers = const [];
  List<int> _pageStarts = const [0];

  final List<NovelMarkItem> _marks = [];
  int _currentOffset = 0;
  double _progress = 0.0;
  int _paginatedPageIndex = 0;
  int _paginatedTotalPages = 1;
  bool _controlsVisible = true;
  _ReaderPanel? _activePanel;
  int _settingsInitialSection = 0;

  bool _bookmarked = false;
  bool _kept = false;
  bool _watchLater = false;

  bool _ttsActive = false;
  bool _ttsPlaying = false;
  List<NovelTtsSentence> _ttsSentences = const [];
  int _ttsIndex = 0;
  Timer? _ttsTimer;

  bool _autoScrolling = false;
  Timer? _autoScrollTimer;
  bool _autoScrollTickInFlight = false;
  Timer? _eyeCareTimer;

  @override
  void initState() {
    super.initState();
    widget.preferences.addListener(_onPrefsChanged);
    _syncRequestMeta();
    _parseBlocks();
    _resetEyeCareTimer();
    // 延后到首帧渲染后再静默初始化 Rust 核心，避免阻塞进入阅读器首帧。
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _openRust();
    });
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
      _activePanel = null;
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

  String? _resolveMarkerImageUrl(NovelContentBlock block) {
    final map = widget.request?.embeddedImageUrls;
    if (map == null || map.isEmpty) return null;
    final id = block.imageId ?? '';
    final kind = block.imageKind ?? 'uploadedimage';
    return map['$kind:$id'] ?? map[id];
  }

  void _parseBlocks() {
    final blocks = parseNovelContentBlocks(widget.contentText);
    final totalLen = math.max(1, widget.contentText.length);
    final starts = <int>[0];
    final outline = <NovelOutlineEntry>[];
    final imageMarkers = <NovelImageMarker>[];
    for (final b in blocks) {
      if (b.kind == NovelBlockKind.pageBreak) {
        starts.add(b.endOffset);
      } else if (b.kind == NovelBlockKind.chapter) {
        outline.add(NovelOutlineEntry(title: b.text, offset: b.startOffset));
      } else if (b.kind == NovelBlockKind.image) {
        imageMarkers.add(
          NovelImageMarker(
            index: imageMarkers.length,
            offset: b.startOffset,
            fraction: (b.startOffset / totalLen).clamp(0.0, 1.0),
            imageKey: b.imageId ?? b.text,
            imageUrl: _resolveMarkerImageUrl(b),
          ),
        );
      }
    }
    if (outline.isEmpty && starts.length > 1) {
      for (var i = 0; i < starts.length; i++) {
        outline.add(
          NovelOutlineEntry(title: '第 ${i + 1} 页', offset: starts[i]),
        );
      }
    }
    _blocks = blocks;
    _nightDocument = NightReaderDocument(
      source: widget.contentText,
      blocks: blocks,
      request: widget.request,
    );
    _pageStarts = starts;
    _outline = outline;
    _imageMarkers = imageMarkers;

    final initPage = widget.request?.initialPage ?? 0;
    if (initPage > 0 && initPage < starts.length) {
      _currentOffset = starts[initPage];
    }
  }

  Future<void> _openRust() async {
    final ok = await ensureVenireNovelRustInitialized();
    if (!ok) return;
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

    setState(() {
      _controller = c;
      _blockTexts = texts;
      if (rustOutline.isNotEmpty) _outline = rustOutline;
      _pageStarts = parsedStarts;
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
      ScaffoldMessenger.maybeOf(context)
          ?.showSnackBar(SnackBar(content: Text('已连续阅读 $mins 分钟，建议远眺休息片刻')));
    });
  }

  void _openPanel(_ReaderPanel panel, {int settingsSection = 0}) {
    setState(() {
      _controlsVisible = true;
      _settingsInitialSection = settingsSection;
      _activePanel = panel;
    });
  }

  void _closePanel() {
    if (_activePanel != null) setState(() => _activePanel = null);
  }

  void _notifyProgressToDelegate() {
    final onProgress = widget.request?.sessionDelegate?.onProgressChanged;
    if (onProgress == null) return;
    if (!_usesDualSurface) {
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
    if (_activePanel != null) {
      _closePanel();
      return;
    }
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
    final moved = _usesDualSurface
        ? _paginatedSurface.turnPage(forward: forward)
        : await _nightReader.turnPage(forward: forward);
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
    if (_usesDualSurface) {
      _paginatedSurface.jumpToOffset(clamped);
    } else {
      _nightReader.jumpToOffset(clamped);
    }
  }

  void _jumpToImageMarker(NovelImageMarker marker) {
    _jumpToOffset(marker.offset);
    final messenger = ScaffoldMessenger.maybeOf(context);
    messenger?.hideCurrentSnackBar();
    messenger?.showSnackBar(
      SnackBar(content: Text('已跳转到第 ${marker.index + 1} 张插图')),
    );
  }

  void _scrubProgress(double value) {
    setState(() => _progress = value);
    if (_usesDualSurface) {
      _paginatedSurface.jumpToProgress(value);
    } else {
      _nightReader.jumpToOffset((widget.contentText.length * value).round());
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
    setState(() {
      _marks.insert(
        0,
        NovelMarkItem(
          id: 'bm_${DateTime.now().microsecondsSinceEpoch}',
          offset: _currentOffset,
          quote: _quoteAt(_currentOffset),
          createdAt: DateTime.now(),
        ),
      );
    });
    ScaffoldMessenger.maybeOf(context)
        ?.showSnackBar(const SnackBar(content: Text('已添加书签')));
  }

  Future<void> _showAddHighlightDialog() async {
    final quote = _quoteAt(_currentOffset);
    final saved = await showNovelHighlightDialog(context, quote: quote);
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
    final sentences = <NovelTtsSentence>[];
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
        if ((b.kind == NovelBlockKind.text ||
                b.kind == NovelBlockKind.chapter) &&
            b.endOffset >= _currentOffset) {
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
    final baseMs = (_ttsSentences[_ttsIndex].text.length * 75).clamp(
      1300,
      6500,
    );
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
      _activePanel = null;
    });
    _autoScrollTimer?.cancel();
    _autoScrollTimer = Timer.periodic(const Duration(milliseconds: 32), (
      timer,
    ) async {
      if (!mounted || !_autoScrolling || _autoScrollTickInFlight) return;
      _autoScrollTickInFlight = true;
      try {
        final moved = await _nightReader.scrollBy(
          widget.preferences.autoScrollSpeed * 0.032,
        );
        if (!moved && mounted && _autoScrollTimer == timer) _stopAutoScroll();
      } finally {
        _autoScrollTickInFlight = false;
      }
    });
  }

  void _stopAutoScroll() {
    _autoScrollTimer?.cancel();
    if (mounted && _autoScrolling) setState(() => _autoScrolling = false);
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
              final end =
                  ((item['end']) as num?)?.toInt() ?? (start + query.length);
              return NovelSearchHit(
                start: start,
                end: end,
                snippet: src
                    .substring(
                      math.max(0, start - 16),
                      math.min(src.length, end + 28),
                    )
                    .replaceAll('\n', ' '),
              );
            }(),
      ];
    }
    return searchNovelFallback(src, query, caseSensitive: caseSensitive);
  }

  Future<void> _copyExport({required bool markdown}) async {
    final text = formatNovelExportText(
      request: widget.request,
      contentText: widget.contentText,
      blocks: _blocks,
      markdown: markdown,
    );
    await Clipboard.setData(ClipboardData(text: text));
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(
        content: Text(markdown ? '已复制 Markdown 全文到剪贴板' : '已复制纯文本全文到剪贴板'),
      ),
    );
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.escape) {
      if (_activePanel != null) {
        _closePanel();
        return KeyEventResult.handled;
      }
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
    if (_activePanel != null) return KeyEventResult.ignored;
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
      unawaited(_nightReader.scrollBy(96));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp &&
        widget.preferences.readingMode == NovelReadingMode.scroll) {
      unawaited(_nightReader.scrollBy(-96));
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  String _currentChapterTitle() {
    var title = widget.request?.title ?? '';
    for (final entry in _outline) {
      if (_currentOffset >= entry.offset) title = entry.title;
    }
    return title;
  }

  VoidCallback? _wrapAsyncToggle(
    Future<bool> Function()? fn,
    ValueChanged<bool> apply,
  ) {
    if (fn == null) return null;
    return () async {
      final next = await fn();
      if (mounted) setState(() => apply(next));
    };
  }

  Widget _buildActiveSheet(bool isWide) {
    final panel = _activePanel!;
    final req = widget.request;
    final delegate = req?.sessionDelegate;
    final (title, child) = switch (panel) {
      _ReaderPanel.outline || _ReaderPanel.marks => (
        panel == _ReaderPanel.outline ? '目录与标注' : '书签与批注',
        NovelTocMarksSheet(
          outline: _outline,
          marks: _marks,
          currentOffset: _currentOffset,
          initialTab: panel == _ReaderPanel.marks ? 1 : 0,
          seriesTitle: req?.seriesTitle,
          onOpenSeriesToc: req?.onOpenSeriesToc,
          onJumpOffset: _jumpToOffset,
          onAddBookmark: _addBookmarkAtCurrent,
          onAddHighlightNote: _showAddHighlightDialog,
          onDeleteMark: (id) =>
              setState(() => _marks.removeWhere((m) => m.id == id)),
          onClose: _closePanel,
        ),
      ),
      _ReaderPanel.search => (
        '搜索正文',
        NovelSearchSheet(
          onSearch: _runSearch,
          onJumpOffset: _jumpToOffset,
          onClose: _closePanel,
        ),
      ),
      _ReaderPanel.settings => (
        '排版与主题',
        NovelTypographySettingsPanel(
          preferences: widget.preferences,
          initialSection: _settingsInitialSection,
        ),
      ),
      _ReaderPanel.more => (
        '更多操作',
        NovelMorePanel(
          authorName: req?.authorName,
          seriesTitle: req?.seriesTitle,
          autoScrolling: _autoScrolling,
          ttsActive: _ttsActive,
          bookmarked: _bookmarked,
          kept: _kept,
          watchLater: _watchLater,
          onToggleAutoScroll: _toggleAutoScroll,
          onStopTts: () => _stopTts(hideBar: true),
          onAddBookmark: _addBookmarkAtCurrent,
          onCopyTxt: () => _copyExport(markdown: false),
          onCopyMarkdown: () => _copyExport(markdown: true),
          onClose: _closePanel,
          onOpenSeriesToc: req?.onOpenSeriesToc,
          onPrevChapter: req?.onOpenPrevChapter,
          onNextChapter: req?.onOpenNextChapter,
          onToggleBookmark: _wrapAsyncToggle(
            delegate?.onToggleBookmark,
            (v) => _bookmarked = v,
          ),
          onToggleKeep: _wrapAsyncToggle(
            delegate?.onToggleKeep,
            (v) => _kept = v,
          ),
          onToggleWatchLater: _wrapAsyncToggle(
            delegate?.onToggleWatchLater,
            (v) => _watchLater = v,
          ),
          onOpenInBubble: delegate?.onOpenInBubble,
          onExportTxt: req?.onExportTxt,
          onOpenMergeStudio: req?.onOpenMergeStudio,
          onOpenAuthor: delegate?.onOpenAuthor,
        ),
      ),
    };
    return NovelExpressiveSheet(
      title: title,
      isWide: isWide,
      onClose: _closePanel,
      child: child,
    );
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
    final isDarkPaper = prefs.isDarkFor(scheme);
    final canPop = ModalRoute.of(context)?.canPop ?? false;
    final progressPct = '${(_progress * 100).clamp(0, 100).round()}%';
    final progressPillText = prefs.readingMode == NovelReadingMode.scroll
        ? progressPct
        : '${_paginatedPageIndex + 1}/$_paginatedTotalPages';
    final onToggleBookmark = _wrapAsyncToggle(
      delegate?.onToggleBookmark,
      (v) => _bookmarked = v,
    );
    final onToggleKeep = _wrapAsyncToggle(
      delegate?.onToggleKeep,
      (v) => _kept = v,
    );
    final onToggleWatchLater = _wrapAsyncToggle(
      delegate?.onToggleWatchLater,
      (v) => _watchLater = v,
    );
    final chromeVisible = _controlsVisible && _activePanel == null;

    Widget buildSurface(bool dual) {
      if (dual) {
        return NovelPaginatedSurface(
          sourceText: widget.contentText,
          blocks: _blocks,
          controller: _controller,
          blockTexts: _blockTexts,
          preferences: prefs,
          paperColor: paper,
          inkColor: ink,
          dualPage: true,
          surfaceController: _paginatedSurface,
          request: req,
          initialOffset: _currentOffset,
          onTapZone: _handleTapZone,
          onPageChanged: (offset, pageIdx, total) {
            if (!_usesDualSurface || !mounted) return;
            setState(() {
              _currentOffset = offset;
              _paginatedPageIndex = pageIdx;
              _paginatedTotalPages = total;
              _progress = total <= 1 ? 1.0 : pageIdx / (total - 1);
            });
            _notifyProgressToDelegate();
          },
        );
      }
      final sentence = _ttsActive && _ttsIndex < _ttsSentences.length
          ? _ttsSentences[_ttsIndex]
          : null;
      return NightReaderSurface(
        key: ObjectKey(_nightDocument),
        document: _nightDocument,
        preferences: prefs,
        paper: paper,
        ink: ink,
        initialOffset: _currentOffset,
        controller: _nightReader,
        highlight: sentence == null
            ? null
            : (start: sentence.start, end: sentence.end),
        onTapZone: _handleTapZone,
        onTurnPage: (forward) => _turnPage(forward: forward),
        onProgress: (offset, pageIdx, total, progress) {
          if (_usesDualSurface || !mounted) return;
          if (_currentOffset == offset &&
              _paginatedPageIndex == pageIdx &&
              _paginatedTotalPages == total &&
              (_progress - progress).abs() <= 0.004)
            return;
          setState(() {
            _currentOffset = offset;
            _paginatedPageIndex = pageIdx;
            _paginatedTotalPages = total;
            _progress = progress;
          });
          _notifyProgressToDelegate();
        },
      );
    }

    final reader = Focus(
      focusNode: _focusNode,
      autofocus: true,
      onKeyEvent: _handleKeyEvent,
      child: KeyedSubtree(
        key: const ValueKey('novel_reader_view'),
        child: ReaderDimOverlay(
          dim: prefs.dimLevel,
          child: ColoredBox(
            color: paper,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final isWide = constraints.maxWidth >= 720;
                _usesDualSurface =
                    prefs.readingMode == NovelReadingMode.dualPage &&
                    constraints.maxWidth >= 820;
                return Stack(
                  fit: StackFit.expand,
                  children: [
                    buildSurface(_usesDualSurface),
                    if (!_controlsVisible)
                      Positioned(
                        top: 0,
                        left: 0,
                        right: (req?.reserveTopTrailingSpace ?? false)
                            ? 156
                            : 0,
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
                          leftText: _autoScrolling
                              ? '自动滚屏中 · 点击暂停'
                              : (req?.authorName ?? ''),
                          rightText: progressPct,
                          inkColor: ink,
                          isTop: false,
                          onTap: () => _autoScrolling
                              ? _stopAutoScroll()
                              : setState(() => _controlsVisible = true),
                        ),
                      ),
                    Align(
                      alignment: Alignment.topLeft,
                      child: NovelFloatingHeaderPill(
                        visible: _controlsVisible,
                        title: req?.title ?? '小说阅读器',
                        authorName: req?.authorName,
                        seriesTitle: req?.seriesTitle,
                        reserveTopTrailingSpace:
                            req?.reserveTopTrailingSpace ?? false,
                        canPop: canPop,
                        onBack: () => Navigator.of(context).maybePop(),
                        onOpenAuthor: delegate?.onOpenAuthor,
                        onOpenSeriesToc: req?.onOpenSeriesToc,
                        onOpenInBubble: delegate?.onOpenInBubble,
                      ),
                    ),
                    if (isWide)
                      Align(
                        alignment: Alignment.centerRight,
                        child: NovelFloatingSideRail(
                          visible: chromeVisible,
                          isDarkPaper: isDarkPaper,
                          bookmarked: _bookmarked,
                          kept: _kept,
                          watchLater: _watchLater,
                          marksCount: _marks.length,
                          ttsActive: _ttsActive,
                          hasSeries: (req?.seriesTitle ?? '').isNotEmpty,
                          onOpenToc: () => _openPanel(_ReaderPanel.outline),
                          onOpenSearch: () => _openPanel(_ReaderPanel.search),
                          onOpenMarks: () => _openPanel(_ReaderPanel.marks),
                          onToggleTts: _toggleTts,
                          onToggleDayNight: () => prefs.toggleDayNight(
                            isDarkPaper ? Brightness.dark : Brightness.light,
                          ),
                          onOpenTypography: () =>
                              _openPanel(_ReaderPanel.settings),
                          onOpenMore: () => _openPanel(_ReaderPanel.more),
                          onToggleBookmark: onToggleBookmark,
                          onToggleKeep: onToggleKeep,
                          onToggleWatchLater: onToggleWatchLater,
                          onOpenSeriesToc: req?.onOpenSeriesToc,
                        ),
                      ),
                    Align(
                      alignment: Alignment.bottomCenter,
                      child: SafeArea(
                        top: false,
                        child: Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (_ttsActive &&
                                  _ttsIndex < _ttsSentences.length) ...[
                                NovelTtsFloatingPill(
                                  playing: _ttsPlaying,
                                  sentenceIndex: _ttsIndex,
                                  sentenceCount: _ttsSentences.length,
                                  previewText: _ttsSentences[_ttsIndex].text,
                                  speed: prefs.ttsSpeed,
                                  onPrev: _ttsIndex > 0
                                      ? () {
                                          setState(() => _ttsIndex--);
                                          _jumpToOffset(
                                            _ttsSentences[_ttsIndex].start,
                                          );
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
                                          _jumpToOffset(
                                            _ttsSentences[_ttsIndex].start,
                                          );
                                          if (_ttsPlaying) _scheduleTtsTick();
                                        }
                                      : null,
                                  onCycleSpeed: () {
                                    const speeds = [
                                      0.75,
                                      1.0,
                                      1.25,
                                      1.5,
                                      1.75,
                                      2.0,
                                    ];
                                    final i = speeds.indexWhere(
                                      (s) => (s - prefs.ttsSpeed).abs() < 0.05,
                                    );
                                    prefs.setTtsSpeed(
                                      speeds[(i + 1) % speeds.length],
                                    );
                                  },
                                  onOpenVoiceSettings: () => _openPanel(
                                    _ReaderPanel.settings,
                                    settingsSection: 2,
                                  ),
                                  onClose: () => _stopTts(hideBar: true),
                                ),
                                const SizedBox(height: 8),
                              ],
                              AnimatedSlide(
                                offset: chromeVisible
                                    ? Offset.zero
                                    : const Offset(0, 0.8),
                                duration: const Duration(milliseconds: 260),
                                curve: const Cubic(0.22, 1.0, 0.36, 1.0),
                                child: AnimatedOpacity(
                                  opacity: chromeVisible ? 1 : 0,
                                  duration: const Duration(milliseconds: 180),
                                  child: IgnorePointer(
                                    ignoring: !chromeVisible,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        NovelFloatingScrubberCapsule(
                                          progress: _progress,
                                          progressPillText: progressPillText,
                                          paperColor: paper,
                                          imageMarkers: _imageMarkers,
                                          request: req,
                                          onScrubProgress: _scrubProgress,
                                          onJumpToMarker: _jumpToImageMarker,
                                          onPrevChapter: req?.onOpenPrevChapter,
                                          onNextChapter: req?.onOpenNextChapter,
                                        ),
                                        if (!isWide) ...[
                                          const SizedBox(height: 8),
                                          NovelCompactFloatingToolbar(
                                            isDarkPaper: isDarkPaper,
                                            bookmarked: _bookmarked,
                                            ttsActive: _ttsActive,
                                            onOpenToc: () => _openPanel(
                                              _ReaderPanel.outline,
                                            ),
                                            onOpenSearch: () =>
                                                _openPanel(_ReaderPanel.search),
                                            onToggleTts: _toggleTts,
                                            onToggleDayNight: () =>
                                                prefs.toggleDayNight(
                                                  isDarkPaper
                                                      ? Brightness.dark
                                                      : Brightness.light,
                                                ),
                                            onOpenMore: () =>
                                                _openPanel(_ReaderPanel.more),
                                            onOpenTypography: () => _openPanel(
                                              _ReaderPanel.settings,
                                            ),
                                            onToggleBookmark: onToggleBookmark,
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    if (_activePanel != null) _buildActiveSheet(isWide),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
    return NovelReaderSystemBars(
      fullScreen: !(req?.reserveTopTrailingSpace ?? false),
      hideStatusBar: !_controlsVisible,
      paper: Color.alphaBlend(
        Colors.black.withValues(alpha: prefs.dimLevel),
        paper,
      ),
      child: reader,
    );
  }
}
