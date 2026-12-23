import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:night_reader/features/reader/features/settings/reader_settings_controller.dart';
import 'package:night_reader/features/reader/features/tts/reader_tts_controller.dart';
import 'package:night_reader/features/reader/features/tts/reader_tts_phase.dart';
import 'package:night_reader/features/reader/screen/reader_page.dart'
    as night_reader;
import 'package:night_reader/features/reader/session/reader_open_target.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart'
    show CalmToast, CalmTone, VenireExpressiveThemeBridge;
import 'package:venire_translation/venire_translation.dart';

import 'night_reader_document.dart';
import 'night_reader_marks_bridge.dart';
import 'novel_reader_chrome.dart';
import 'novel_reader_controller.dart';
import 'novel_reader_models.dart';
import 'novel_reader_overlays.dart';
import 'novel_reader_panels.dart';
import 'novel_reader_progress_bar.dart';
import 'novel_reader_system_bars.dart';
import 'novel_reader_translation.dart';
import 'novel_typography.dart';
import 'rust_novel_native.dart';

part 'novel_reader_surface_host.dart';

enum _ReaderPanel { outline, marks, search, settings, more }

typedef _HostVisualPrefs = ({
  NovelReadingMode readingMode,
  NovelPaperPreset themePreset,
  Color? paper,
  Color? ink,
  double dimLevel,
  double ttsSpeed,
});

/// Venire 的阅读界面：直接嵌入 Night Reader 原版 [night_reader.ReaderPage]，
/// 仅接管 MD3E 外壳、Pixiv 插图断点与宿主操作。
class NovelReaderView extends StatefulWidget {
  const NovelReaderView({
    super.key,
    this.request,
    String? contentText,
    required this.preferences,
    this.translationBackend,
  }) : assert(request != null || contentText != null),
       _contentTextOverride = contentText;

  final OpenNovelRequest? request;
  final String? _contentTextOverride;
  final NovelReaderTypographyPreferences preferences;
  final TranslationBackend? translationBackend;

  String get contentText => _contentTextOverride ?? request?.contentText ?? '';

  @override
  State<NovelReaderView> createState() => _NovelReaderViewState();
}

class _NovelReaderViewState extends State<NovelReaderView>
    with TickerProviderStateMixin {
  final FocusNode _focusNode = FocusNode();
  late final AnimationController _pageSlideController;
  bool _slideActive = false;
  bool _turning = false;
  Completer<void>? _activeTurn;
  double _slideFrom = 0.0;
  double _slideTo = 0.0;
  Curve _slideCurve = Curves.linear;
  double _horizontalDragPx = 0.0;
  double _viewportWidthPx = 0.0;
  DateTime _lastWheelTurnAt = DateTime.fromMillisecondsSinceEpoch(0);

  night_reader.ReaderEmbeddedShellScope? _shellScope;
  ReaderTtsController? _boundKernelTts;
  late NightReaderDocument _nightDocument;
  NightReaderMarksBridge? _marksBridge;
  late ReaderOpenTarget _initialOpenTarget;

  NovelReaderController? _controller;
  List<NovelContentBlock> _blocks = const [];
  List<NovelOutlineEntry> _outline = const [];
  List<NovelImageMarker> _imageMarkers = const [];
  List<int> _pageStarts = const [0];

  final List<NovelMarkItem> _marks = [];
  int _currentOffset = 0;
  double _progress = 0.0;
  (int, int)? _lastHostProgress;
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
  Timer? _eyeCareTimer;
  int _lastEyeCareMinutes = 0;
  late _HostVisualPrefs _lastHostVisualPrefs;

  ReaderTtsController? get _kernelTts => _shellScope?.host.tts;

  bool get _isTtsActive {
    final kernelTts = _kernelTts;
    if (kernelTts != null) return kernelTts.phase != ReaderTtsPhase.idle;
    return _ttsActive;
  }

  _HostVisualPrefs _captureHostVisualPrefs() {
    final p = widget.preferences;
    return (
      readingMode: p.readingMode,
      themePreset: p.themePreset,
      paper: p.paper,
      ink: p.ink,
      dimLevel: p.dimLevel,
      ttsSpeed: _isTtsActive ? p.ttsSpeed : 0.0,
    );
  }

  @override
  void initState() {
    super.initState();
    _pageSlideController = AnimationController(
      vsync: this,
      duration: widget.preferences.pageTurnSpeed.duration,
    );
    _lastEyeCareMinutes = widget.preferences.eyeCareMinutes;
    _lastHostVisualPrefs = _captureHostVisualPrefs();
    widget.preferences.addListener(_onPrefsChanged);
    _syncRequestMeta();
    _parseBlocks();
    _resetEyeCareTimer();
    // Rust 核心等内核首屏排好（首次上报进度）后再开，避免与首章排版抢资源。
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
      _detachScope();
      _controller?.dispose();
      _controller = null;
      _currentOffset = 0;
      _progress = 0.0;
      _lastHostProgress = null;
      _activePanel = null;
      _syncRequestMeta();
      _parseBlocks();
      _rustRequested = false;
    }
  }

  void _mutateState(VoidCallback fn) {
    if (mounted) setState(fn);
  }

  void _detachScope() {
    _shellScope?.progress.removeListener(_onNightProgressChanged);
    _shellScope?.controlsVisible.removeListener(_onNightControlsChanged);
    _shellScope?.menuStatus.removeListener(_onNightMenuStatusChanged);
    _shellScope?.host.settings.removeListener(_onNightSettingsChanged);
    _boundKernelTts?.removeListener(_onNightTtsChanged);
    _boundKernelTts = null;
    _shellScope = null;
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
      _initialOpenTarget = ReaderOpenTarget.location(
        _nightDocument.locationOf(_currentOffset),
      );
    } else {
      _initialOpenTarget = ReaderOpenTarget.chapterStart(0);
    }
  }

  bool _rustRequested = false;

  /// 只启动一次；首屏后或首次需要搜索/朗读时调用。
  void _ensureRust() {
    if (_rustRequested) return;
    _rustRequested = true;
    unawaited(_openRust());
  }

  Future<void> _openRust() async {
    final ok = await ensureVenireNovelRustInitialized();
    if (!ok) return;
    final c = await NovelReaderController.open(widget.contentText);
    if (!mounted) {
      c.dispose();
      return;
    }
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
      if (rustOutline.isNotEmpty) _outline = rustOutline;
      _pageStarts = parsedStarts;
    });
  }

  void _onPrefsChanged() {
    final mins = widget.preferences.eyeCareMinutes;
    if (mins != _lastEyeCareMinutes) {
      _lastEyeCareMinutes = mins;
      _resetEyeCareTimer();
    }
    final slideDuration = widget.preferences.pageTurnSpeed.duration;
    if (_pageSlideController.duration != slideDuration) {
      _pageSlideController.duration = slideDuration;
    }
    final scope = _shellScope;
    if (scope != null) {
      _syncPreferencesToNightReader(scope.host.settings);
      final kernelTts = scope.host.tts;
      if (kernelTts != null && kernelTts.phase != ReaderTtsPhase.idle) {
        if ((kernelTts.rate - widget.preferences.ttsSpeed).abs() >= 0.01) {
          unawaited(kernelTts.setRate(widget.preferences.ttsSpeed));
        }
      }
    }
    final nextVisual = _captureHostVisualPrefs();
    if (nextVisual != _lastHostVisualPrefs) {
      _lastHostVisualPrefs = nextVisual;
      if (mounted) setState(() {});
    }
  }

  void _resetEyeCareTimer() {
    _eyeCareTimer?.cancel();
    final mins = widget.preferences.eyeCareMinutes;
    if (mins <= 0) return;
    _eyeCareTimer = Timer.periodic(Duration(minutes: mins), (_) {
      if (!mounted) return;
      CalmToast.show(
        context,
        title: '已连续阅读 $mins 分钟，建议远眺休息片刻',
        tone: CalmTone.info,
      );
    });
  }

  void _openPanel(_ReaderPanel panel, {int settingsSection = 0}) {
    _shellScope?.host.menu.showControls();
    setState(() {
      _settingsInitialSection = settingsSection;
      _activePanel = panel;
    });
  }

  void _closePanel() {
    if (_activePanel != null) setState(() => _activePanel = null);
  }

  void _recordBodyProgress(int offset, int page, int total, double progress) {
    if (!mounted) return;
    if (_currentOffset == offset && (_progress - progress).abs() <= 0.004) {
      return;
    }
    setState(() {
      _currentOffset = offset;
      _progress = progress;
    });
    _notifyProgressToDelegate();
  }

  void _notifyProgressToDelegate() {
    final onProgress = widget.request?.sessionDelegate?.onProgressChanged;
    if (onProgress == null) return;
    // The session stores a Pixiv logical page, never a device-dependent leaf.
    var page = 0;
    for (var i = 1; i < _pageStarts.length; i++) {
      if (_pageStarts[i] > _currentOffset) break;
      page = i;
    }
    _sendHostProgress(onProgress, page, math.max(1, _pageStarts.length));
  }

  /// 当前页面水平偏移：动画中取插值，否则跟手拖动量。
  double get _pageOffsetPx {
    if (!_slideActive) return _horizontalDragPx;
    final t = _slideCurve.transform(_pageSlideController.value);
    return _slideFrom + (_slideTo - _slideFrom) * t;
  }

  /// 不做离屏截图（Impeller 下 toImage 会丢字形图集），直接平移实时页面。
  Future<void> _animateSlide(
    double from,
    double to,
    Duration duration,
    Curve curve,
  ) async {
    if (!mounted) return;
    setState(() {
      _slideActive = true;
      _slideFrom = from;
      _slideTo = to;
      _slideCurve = curve;
      _horizontalDragPx = 0.0;
    });
    _pageSlideController.duration = duration;
    try {
      await _pageSlideController.forward(from: 0).orCancel;
    } on TickerCanceled {
      // 组件销毁时取消，忽略。
    }
  }

  void _endSlide() {
    if (!mounted) return;
    setState(() {
      _slideActive = false;
      _horizontalDragPx = 0.0;
    });
  }

  Future<void> _turnPage({required bool forward}) async {
    final scope = _shellScope;
    if (scope == null) return;
    final runtime = scope.host.runtime;
    final before = runtime?.state.visibleLocation;
    final useHorizontalSlide =
        widget.preferences.readingMode != NovelReadingMode.scroll;
    if (!useHorizontalSlide) {
      await scope.coordinator.movePage(forward: forward);
      if (!mounted) return;
      final after = runtime?.state.visibleLocation;
      if (before != null && after == before) {
        if (forward) {
          widget.request?.onOpenNextChapter?.call();
        } else {
          widget.request?.onOpenPrevChapter?.call();
        }
      }
      return;
    }

    // 动画中又来一次翻页：立刻结束当前滑动，等它收尾后再翻，不丢弃点击。
    var interrupted = false;
    while (_turning) {
      interrupted = true;
      _pageSlideController.stop();
      await _activeTurn?.future;
      if (!mounted) return;
    }
    if (interrupted) {
      // 被打断的滑动在 _endSlide 里归零偏移，但要到下一帧才重新布局；
      // 页面仍在可视区外时内核取不到可见位置，换页会失效。
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted) return;
    }
    _turning = true;
    final turnDone = Completer<void>();
    _activeTurn = turnDone;
    try {
      final duration = widget.preferences.pageTurnSpeed.duration;
      final animate = duration > Duration.zero;
      final w = _viewportWidthPx > 0 ? _viewportWidthPx : 360.0;
      final dir = forward ? 1.0 : -1.0;
      final half = duration ~/ 2;
      final startPx = _horizontalDragPx;

      // 页面必须留在可视区内再换页：完全滑出后内核取不到可见位置，换页会失效。
      // 2) 内核无动画换页
      // 上一次换页还在排版时（实时位置为 null），引擎会把新命令判为过期并丢弃：
      // 先等正文排好（最多 10 帧）再下命令。
      for (
        var i = 0;
        i < 10 && runtime != null && runtime.captureVisibleLocation() == null;
        i++
      ) {
        await WidgetsBinding.instance.endOfFrame;
        if (!mounted) return;
      }
      final beforeLive = runtime?.captureVisibleLocation() ?? before;
      await scope.coordinator.movePage(forward: forward, animate: false);
      if (!mounted) return;
      // 内核换页后 state 要到下一帧才刷新，等一帧再读实时位置判断章首/章尾。
      // 换页提交是异步的：最多等 8 帧，直到位置变化。
      var after =
          runtime?.captureVisibleLocation() ?? runtime?.state.visibleLocation;
      for (var i = 0; i < 8; i++) {
        await WidgetsBinding.instance.endOfFrame;
        if (!mounted) return;
        after =
            runtime?.captureVisibleLocation() ?? runtime?.state.visibleLocation;
        if (after != null &&
            (after.charOffset != beforeLive?.charOffset ||
                after.chapterIndex != beforeLive?.chapterIndex)) {
          break;
        }
      }
      if (beforeLive != null &&
          after != null &&
          after.charOffset == beforeLive.charOffset &&
          after.chapterIndex == beforeLive.chapterIndex) {
        // 章首/章尾：滑回原位，再切章
        if (animate) {
          await _animateSlide(startPx, 0, half, Curves.easeOutCubic);
        }
        _endSlide();
        if (forward) {
          widget.request?.onOpenNextChapter?.call();
        } else {
          widget.request?.onOpenPrevChapter?.call();
        }
        return;
      }
      // 3) 新页从另一侧滑入
      if (animate) {
        await _animateSlide(dir * w, 0, duration, Curves.easeOutCubic);
      }
      _endSlide();
    } finally {
      _turning = false;
      turnDone.complete();
    }
  }

  void _jumpToOffset(int offset) {
    final clamped = offset.clamp(0, widget.contentText.length);
    setState(() => _currentOffset = clamped);
    final runtime = _shellScope?.host.runtime;
    if (runtime != null) {
      unawaited(runtime.jumpToLocation(_nightDocument.locationOf(clamped)));
    }
  }

  void _jumpToImageMarker(NovelImageMarker marker) {
    _jumpToOffset(marker.offset);
    CalmToast.show(
      context,
      title: '已跳转到第 ${marker.index + 1} 张插图',
      tone: CalmTone.info,
    );
  }

  void _scrubProgress(double value) {
    final clamped = value.clamp(0.0, 1.0);
    setState(() => _progress = clamped);
    _jumpToOffset((widget.contentText.length * clamped).round());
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

  void _openParagraphTranslate({String? text}) {
    final target =
        (text ??
                extractNovelParagraphAroundOffset(
                  widget.contentText,
                  _currentOffset,
                ))
            .trim();
    if (target.isEmpty) {
      CalmToast.show(context, title: '当前位置没有可翻译的正文', tone: CalmTone.info);
      return;
    }
    unawaited(
      showNovelParagraphTranslateDialog(
        context,
        text: target,
        backend: widget.translationBackend,
      ),
    );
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
    CalmToast.show(
      context,
      title: '已添加书签',
      tone: CalmTone.success,
    );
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
    final kernelTts = _kernelTts;
    if (kernelTts != null) {
      _attachKernelTts(kernelTts);
      if (kernelTts.phase == ReaderTtsPhase.idle) {
        unawaited(kernelTts.setRate(widget.preferences.ttsSpeed));
      }
      unawaited(kernelTts.toggle());
      return;
    }
    if (_ttsActive) {
      _stopTts(hideBar: true);
      return;
    }
    final sentences = <NovelTtsSentence>[];
    _ensureRust();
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
    final kernelTts = _kernelTts;
    if (kernelTts != null && kernelTts.phase != ReaderTtsPhase.idle) {
      unawaited(kernelTts.stop());
    }
    _ttsTimer?.cancel();
    if (!mounted) return;
    setState(() {
      _ttsPlaying = false;
      if (hideBar) _ttsActive = false;
    });
  }

  void _toggleAutoScroll() {
    final scope = _shellScope;
    if (scope == null) return;
    _closePanel();
    scope.coordinator.toggleAutoPage();
  }

  Future<List<NovelSearchHit>> _runSearch(
    String query, {
    required bool regex,
    required bool caseSensitive,
  }) async {
    final src = widget.contentText;
    _ensureRust();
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
    CalmToast.show(
      context,
      title: markdown ? '已复制 Markdown 全文到剪贴板' : '已复制纯文本全文到剪贴板',
      tone: CalmTone.success,
    );
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final scope = _shellScope;
    if (key == LogicalKeyboardKey.escape) {
      if (_activePanel != null) {
        _closePanel();
        return KeyEventResult.handled;
      }
      if (scope?.host.autoPage?.isRunning ?? false) {
        scope!.coordinator.toggleAutoPage();
        return KeyEventResult.handled;
      }
      if ((scope?.controlsVisible.value ?? true) &&
          (ModalRoute.of(context)?.canPop ?? false)) {
        Navigator.of(context).maybePop();
        return KeyEventResult.handled;
      }
      scope?.host.menu.showControls();
      return KeyEventResult.handled;
    }
    if (_activePanel != null) return KeyEventResult.ignored;
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.pageDown ||
        key == LogicalKeyboardKey.space) {
      unawaited(_turnPage(forward: true));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft ||
        key == LogicalKeyboardKey.pageUp) {
      unawaited(_turnPage(forward: false));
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
    final autoScrolling = _shellScope?.host.autoPage?.isRunning ?? false;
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
          nightSettings: _shellScope?.host.settings,
          onOpenFullSettings: () => _shellScope?.onOpenReadingPreferences(),
          onOpenTtsPanel: _shellScope?.onOpenTtsPanel,
        ),
      ),
      _ReaderPanel.more => (
        '更多操作',
        NovelMorePanel(
          authorName: req?.authorName,
          seriesTitle: req?.seriesTitle,
          description: req?.description,
          tags: req?.tags ?? const [],
          onOpenTag: delegate?.onOpenTag,
          autoScrolling: autoScrolling,
          ttsActive: _isTtsActive,
          bookmarked: _bookmarked,
          kept: _kept,
          watchLater: _watchLater,
          onToggleAutoScroll: _toggleAutoScroll,
          onStopTts: () => _stopTts(hideBar: true),
          onAddBookmark: _addBookmarkAtCurrent,
          onTranslateParagraph: _openParagraphTranslate,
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
    return Positioned.fill(
      child: VenireExpressiveThemeBridge(
        child: NovelExpressiveSheet(
          title: title,
          isWide: isWide,
          onClose: _closePanel,
          child: child,
        ),
      ),
    );
  }

  @override
  void dispose() {
    widget.preferences.removeListener(_onPrefsChanged);
    _detachScope();
    _pageSlideController.dispose();
    _ttsTimer?.cancel();
    _eyeCareTimer?.cancel();
    _focusNode.dispose();
    _marksBridge?.dispose();
    _controller?.dispose();
    super.dispose();
  }

  void _handleHorizontalDragUpdate(DragUpdateDetails details) {
    if (_turning ||
        _activePanel != null ||
        (_shellScope?.controlsVisible.value ?? false)) {
      return;
    }
    setState(() => _horizontalDragPx += details.delta.dx);
  }

  void _handleHorizontalDragEnd(DragEndDetails details) {
    final drag = _horizontalDragPx;
    if (_activePanel != null || (_shellScope?.controlsVisible.value ?? false)) {
      if (drag != 0) setState(() => _horizontalDragPx = 0.0);
      return;
    }
    final v = details.primaryVelocity ?? 0;
    final distanceThreshold =
        (_viewportWidthPx > 0 ? _viewportWidthPx : 360.0) * 0.2;
    if (v.abs() >= 240) {
      unawaited(_turnPage(forward: v < 0));
      return;
    }
    if (drag.abs() >= distanceThreshold) {
      unawaited(_turnPage(forward: drag < 0));
      return;
    }
    if (drag != 0) {
      setState(() => _horizontalDragPx = 0.0);
    }
  }

  /// 桌面端输入：分页模式下滚轮翻页，右键切换控制栏。原版 Night-Reader 无鼠标适配。
  Widget _wrapDesktopInput(Widget child, {required bool paged}) {
    return Listener(
      onPointerSignal: paged ? _handlePointerSignal : null,
      child: GestureDetector(
        behavior: HitTestBehavior.translucent,
        onSecondaryTap: _toggleControlsFromMouse,
        child: child,
      ),
    );
  }

  void _handlePointerSignal(PointerSignalEvent event) {
    if (event is! PointerScrollEvent) return;
    if (_activePanel != null || (_shellScope?.controlsVisible.value ?? false)) {
      return;
    }
    final d = event.scrollDelta;
    final delta = d.dy.abs() >= d.dx.abs() ? d.dy : d.dx;
    if (delta.abs() < 4) return;
    GestureBinding.instance.pointerSignalResolver.register(event, (_) {
      // 触控板/滚轮一次手势会连发很多事件：节流，避免一下翻多页。
      final now = DateTime.now();
      if (now.difference(_lastWheelTurnAt) <
          const Duration(milliseconds: 220)) {
        return;
      }
      _lastWheelTurnAt = now;
      unawaited(_turnPage(forward: delta > 0));
    });
  }

  void _toggleControlsFromMouse() {
    final scope = _shellScope;
    if (scope == null) return;
    if (_activePanel != null) {
      _closePanel();
      return;
    }
    if (scope.controlsVisible.value) {
      scope.host.menu.dismissControls();
    } else {
      scope.host.menu.showControls();
    }
  }

  void _handleHorizontalDragCancel() {
    if (_horizontalDragPx != 0) {
      setState(() => _horizontalDragPx = 0.0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;
    final req = widget.request;
    final paper = prefs.resolvePaper(scheme);
    final ink = prefs.resolveInk(scheme);
    final isDarkPaper = prefs.isDarkFor(scheme);
    final controlsVisible = _shellScope?.controlsVisible.value ?? true;
    final allowHorizontalTurn = prefs.readingMode != NovelReadingMode.scroll;

    final reader = Focus(
      focusNode: _focusNode,
      autofocus: true,
      onKeyEvent: _handleKeyEvent,
      child: KeyedSubtree(
        key: const ValueKey('novel_reader_view'),
        child: ReaderDimOverlay(
          dim: prefs.dimLevel,
          child: GestureDetector(
            behavior: HitTestBehavior.translucent,
            onDoubleTap:
                prefs.tapToTranslateEnabled &&
                    !controlsVisible &&
                    _activePanel == null
                ? _openParagraphTranslate
                : null,
            onHorizontalDragUpdate: allowHorizontalTurn
                ? _handleHorizontalDragUpdate
                : null,
            onHorizontalDragEnd: allowHorizontalTurn
                ? _handleHorizontalDragEnd
                : null,
            onHorizontalDragCancel: allowHorizontalTurn
                ? _handleHorizontalDragCancel
                : null,
            child: night_reader.ReaderPage(
              key: ObjectKey(_nightDocument),
              book: _nightDocument.book,
              initialChapters: _nightDocument.chapters,
              openTarget: _initialOpenTarget,
              embedded: true,
              initialControlsVisible: true,
              embeddedContentLoader: _nightDocument.load,
              backgroundColor: paper,
              textColor: ink,
              infoColor: ink.withValues(alpha: 0.55),
              scrollPhysics: allowHorizontalTurn
                  ? const NeverScrollableScrollPhysics()
                  : null,
              onExit: () => Navigator.of(context).maybePop(),
              onToggleDayNight: () => prefs.toggleDayNight(
                isDarkPaper ? Brightness.dark : Brightness.light,
              ),
              onOpenChapters: () => _openPanel(_ReaderPanel.outline),
              onToggleTts: _toggleTts,
              onTurnPage: ({required bool forward}) =>
                  _turnPage(forward: forward),
              onNextChapter: req?.onOpenNextChapter,
              onPrevChapter: req?.onOpenPrevChapter,
              shellBuilder: _buildExpressiveShell,
            ),
          ),
        ),
      ),
    );
    return NovelReaderSystemBars(
      fullScreen:
          req?.immersiveSystemBars ?? !(req?.reserveTopTrailingSpace ?? false),
      hideStatusBar: !controlsVisible,
      paper: Color.alphaBlend(
        Colors.black.withValues(alpha: prefs.dimLevel),
        paper,
      ),
      child: _wrapDesktopInput(reader, paged: allowHorizontalTurn),
    );
  }
}
