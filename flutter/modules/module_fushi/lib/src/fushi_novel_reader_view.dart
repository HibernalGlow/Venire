import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'fushi_novel_reader_panels.dart';
import 'fushi_novel_reader_preferences.dart';
import 'fushi_novel_reader_settings_panel.dart';

part 'fushi_novel_reader_blocks.dart';

/// 解析后的小说单页结构（支持 Pixiv `[newpage]`、`[chapter:标题]` 与内嵌插图标记）。
class FushiNovelPage {
  const FushiNovelPage({
    required this.index,
    required this.paragraphs,
    this.chapterTitle,
  });

  final int index;
  final String? chapterTitle;
  final List<String> paragraphs;
}

/// 将 Pixiv / 通用小说正文解析为分页与章节目录结构。
List<FushiNovelPage> parseFushiNovelPages(String rawText) {
  final normalized = rawText.replaceAll('\r\n', '\n').trim();
  if (normalized.isEmpty) {
    return const [FushiNovelPage(index: 0, paragraphs: ['（正文为空）'])];
  }
  final rawPages = normalized.split(
    RegExp(r'\[newpage\]', caseSensitive: false),
  );
  final chapterRe = RegExp(r'^\[chapter:(.+?)\]$', caseSensitive: false);
  final pages = <FushiNovelPage>[];

  for (var i = 0; i < rawPages.length; i++) {
    final lines = rawPages[i]
        .split('\n')
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();
    String? chapterTitle;
    final paragraphs = <String>[];
    for (final line in lines) {
      final m = chapterRe.firstMatch(line);
      if (m != null) {
        chapterTitle ??= m.group(1)?.trim();
        continue;
      }
      paragraphs.add(line);
    }
    pages.add(
      FushiNovelPage(
        index: i,
        chapterTitle: chapterTitle,
        paragraphs: paragraphs.isEmpty ? const [''] : paragraphs,
      ),
    );
  }
  return pages;
}

/// Fushi 原地嵌入式小说阅读器（深度优化 Ptilo 接入）：
/// - `[newpage]` 分页 + `[chapter:...]` 目录跳章 + `[jump:N]` 页内跳转 + `[[rb:...]]` 注音 + `[[jumpuri:...]]` 链接；
/// - `[uploadedimage:...]` / `[pixivimage:...]` 优先走 `imageFileResolver`（Rust 直连/本地缓存）与 `headers`；
/// - 护眼配色与实时排版底栏、TTS 段落朗读控制条、作品简介/标签折叠卡、系列上下章无缝切换；
/// - 外部源会话委托动作（收藏 / Keep / 稍后再看 / 作者 / 标签 / 断点回传）与 TXT/Markdown 导出及合并工坊入口。
class FushiEmbeddedNovelReaderView extends StatefulWidget {
  const FushiEmbeddedNovelReaderView({
    super.key,
    required this.request,
    required this.preferences,
  });

  final OpenNovelRequest request;
  final FushiNovelReaderPreferences preferences;

  @override
  State<FushiEmbeddedNovelReaderView> createState() =>
      _FushiEmbeddedNovelReaderViewState();
}

class _FushiEmbeddedNovelReaderViewState
    extends State<FushiEmbeddedNovelReaderView> {
  static final RegExp _embeddedImgRe = RegExp(
    r'^\[(uploadedimage|pixivimage):([^\]]+)\]$',
    caseSensitive: false,
  );
  static final RegExp _jumpPageRe = RegExp(
    r'^\[jump:(\d+)\]$',
    caseSensitive: false,
  );
  static final RegExp _inlineMarkupRe = RegExp(
    r'\[\[(rb|jumpuri):([^>\]]+?)>([^\]]+?)\]\]',
    caseSensitive: false,
  );

  late List<FushiNovelPage> _pages;
  late int _currentPage;
  final ScrollController _scrollController = ScrollController();
  final FocusNode _focusNode = FocusNode();
  final Map<String, Future<String?>> _imagePathFutures = {};

  bool _bookmarked = false;
  bool _kept = false;
  bool _watchLater = false;
  bool _introExpanded = false;
  bool _ttsActive = false;
  bool _ttsPlaying = false;
  int _ttsParagraphIndex = 0;
  Timer? _ttsTimer;

  @override
  void initState() {
    super.initState();
    _syncFromRequest();
  }

  @override
  void didUpdateWidget(covariant FushiEmbeddedNovelReaderView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.request.uri != widget.request.uri ||
        oldWidget.request.contentText != widget.request.contentText) {
      _stopTts();
      _imagePathFutures.clear();
      _syncFromRequest();
    }
  }

  void _syncFromRequest() {
    _pages = parseFushiNovelPages(widget.request.contentText);
    final saved = widget.preferences.autoRestoreProgress
        ? widget.preferences.savedPageFor(widget.request.uri)
        : null;
    final target = saved ?? widget.request.initialPage;
    _currentPage = target.clamp(0, _pages.length - 1);
    final delegate = widget.request.sessionDelegate;
    _bookmarked = delegate?.initialBookmarked ?? false;
    _kept = delegate?.initialKept ?? false;
    _watchLater = delegate?.initialWatchLater ?? false;
    _notifyProgress();
  }

  void _notifyProgress() {
    widget.preferences.savePageFor(widget.request.uri, _currentPage);
    widget.request.sessionDelegate?.onProgressChanged?.call(
      _currentPage,
      _pages.length,
    );
  }

  void _goToPage(int next) {
    final clamped = next.clamp(0, _pages.length - 1);
    if (clamped == _currentPage) return;
    setState(() {
      _currentPage = clamped;
      _ttsParagraphIndex = 0;
    });
    if (_scrollController.hasClients) {
      _scrollController.jumpTo(0);
    }
    _notifyProgress();
    if (_ttsPlaying) {
      _scheduleNextTtsTick();
    }
  }

  void _toggleIntroExpanded() => setState(() => _introExpanded = !_introExpanded);

  void _openTranslatePopup(String text) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: FushiNovelTranslateCard(
            sourceText: text,
            onClose: () => Navigator.of(ctx).pop(),
          ),
        ),
      ),
    );
  }

  void _showInNovelSearchSheet() {
    final allParagraphs = <String>[];
    final pageOfParagraph = <int>[];
    for (var pIdx = 0; pIdx < _pages.length; pIdx++) {
      for (final para in _pages[pIdx].paragraphs) {
        allParagraphs.add(para);
        pageOfParagraph.add(pIdx);
      }
    }
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (sheetCtx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            0,
            16,
            MediaQuery.viewInsetsOf(sheetCtx).bottom + 20,
          ),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.sizeOf(sheetCtx).height * 0.65,
            ),
            child: FushiNovelSearchPanel(
              paragraphs: allParagraphs,
              initialQuery: '',
              onQueryChanged: (_) {},
              onJumpToParagraph: (idx) {
                Navigator.of(sheetCtx).pop();
                if (idx >= 0 && idx < pageOfParagraph.length) {
                  _goToPage(pageOfParagraph[idx]);
                }
              },
            ),
          ),
        ),
      ),
    );
  }

  void _toggleTtsBar() {
    if (_ttsActive) {
      _stopTts();
      setState(() => _ttsActive = false);
    } else {
      setState(() {
        _ttsActive = true;
        _ttsParagraphIndex = 0;
      });
      _startTtsPlayback();
    }
  }

  void _startTtsPlayback() {
    _ttsTimer?.cancel();
    setState(() => _ttsPlaying = true);
    _scheduleNextTtsTick();
  }

  void _pauseTtsPlayback() {
    _ttsTimer?.cancel();
    setState(() => _ttsPlaying = false);
  }

  void _stopTts() {
    _ttsTimer?.cancel();
    _ttsPlaying = false;
  }

  void _scheduleNextTtsTick() {
    _ttsTimer?.cancel();
    final page = _pages[_currentPage];
    final currentText = _ttsParagraphIndex < page.paragraphs.length
        ? page.paragraphs[_ttsParagraphIndex]
        : '';
    final baseMs = (currentText.length * 65).clamp(1400, 6500);
    final scaledMs = (baseMs / widget.preferences.ttsSpeed).round();
    _ttsTimer = Timer(Duration(milliseconds: scaledMs), () {
      if (!mounted || !_ttsPlaying) return;
      final activePage = _pages[_currentPage];
      if (_ttsParagraphIndex + 1 < activePage.paragraphs.length) {
        setState(() => _ttsParagraphIndex++);
        _scheduleNextTtsTick();
      } else if (_currentPage + 1 < _pages.length) {
        _goToPage(_currentPage + 1);
      } else {
        _pauseTtsPlayback();
      }
    });
  }

  Future<void> _copyExport({required bool markdown}) async {
    final req = widget.request;
    final buffer = StringBuffer();
    if (markdown) {
      buffer.writeln('# ${req.title}');
      if ((req.authorName ?? '').trim().isNotEmpty) {
        buffer.writeln('\n> 作者：${req.authorName}');
      }
      if ((req.seriesTitle ?? '').trim().isNotEmpty) {
        buffer.writeln('> 系列：${req.seriesTitle}');
      }
      buffer.writeln();
      for (final p in _pages) {
        if ((p.chapterTitle ?? '').isNotEmpty) {
          buffer.writeln('## ${p.chapterTitle}\n');
        }
        for (final para in p.paragraphs) {
          buffer.writeln('$para\n');
        }
      }
    } else {
      buffer.writeln(req.title);
      if ((req.authorName ?? '').trim().isNotEmpty) {
        buffer.writeln('作者：${req.authorName}');
      }
      buffer.writeln();
      buffer.write(req.contentText);
    }
    await Clipboard.setData(ClipboardData(text: buffer.toString()));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(markdown ? '已复制 Markdown 全文到剪贴板' : '已复制纯文本全文到剪贴板'),
      ),
    );
  }

  void _showTocDialog() {
    final req = widget.request;
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (req.onOpenSeriesToc != null)
              ListTile(
                leading: const Icon(Icons.collections_bookmark_rounded),
                title: Text(
                  (req.seriesTitle ?? '').isNotEmpty
                      ? '系列目录：${req.seriesTitle}'
                      : '查看完整系列目录',
                ),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () {
                  Navigator.of(sheetContext).pop();
                  req.onOpenSeriesToc!();
                },
              ),
            Flexible(
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: _pages.length,
                itemBuilder: (context, index) {
                  final page = _pages[index];
                  final title = (page.chapterTitle ?? '').isNotEmpty
                      ? page.chapterTitle!
                      : '第 ${index + 1} 页';
                  final preview = page.paragraphs.isNotEmpty
                      ? page.paragraphs.first
                      : '';
                  return ListTile(
                    selected: index == _currentPage,
                    leading: CircleAvatar(
                      radius: 14,
                      child: Text(
                        '${index + 1}',
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
                    title: Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    subtitle: preview.isEmpty
                        ? null
                        : Text(
                            preview,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                    onTap: () {
                      Navigator.of(sheetContext).pop();
                      _goToPage(index);
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showTypographySheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (sheetContext) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
          child: FushiEmbeddedNovelReaderSettingsPanel(
            preferences: widget.preferences,
          ),
        ),
      ),
    );
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    if (event.logicalKey == LogicalKeyboardKey.arrowRight ||
        event.logicalKey == LogicalKeyboardKey.pageDown) {
      if (_currentPage + 1 < _pages.length) {
        _goToPage(_currentPage + 1);
      } else {
        widget.request.onOpenNextChapter?.call();
      }
      return KeyEventResult.handled;
    }
    if (event.logicalKey == LogicalKeyboardKey.arrowLeft ||
        event.logicalKey == LogicalKeyboardKey.pageUp) {
      if (_currentPage > 0) {
        _goToPage(_currentPage - 1);
      } else {
        widget.request.onOpenPrevChapter?.call();
      }
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  void dispose() {
    _stopTts();
    _scrollController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final req = widget.request;
    final delegate = req.sessionDelegate;

    return Focus(
      focusNode: _focusNode,
      autofocus: true,
      onKeyEvent: _handleKeyEvent,
      child: ListenableBuilder(
        listenable: widget.preferences,
        builder: (context, _) {
          final bg =
              widget.preferences.themePreset.backgroundColor(scheme) ??
              scheme.surface;
          final fg =
              widget.preferences.themePreset.foregroundColor(scheme) ??
              scheme.onSurface;
          final activePage = _pages[_currentPage];
          final hasChapterNav =
              req.onOpenPrevChapter != null || req.onOpenNextChapter != null;

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: EdgeInsets.fromLTRB(
                  12,
                  6,
                  req.reserveTopTrailingSpace ? 156 : 12,
                  6,
                ),
                child: Row(
                  children: [
                    if (!req.reserveTopTrailingSpace &&
                        (ModalRoute.of(context)?.canPop ?? false)) ...[
                      IconButton(
                        tooltip: '返回',
                        onPressed: () => Navigator.of(context).maybePop(),
                        icon: const Icon(Icons.arrow_back_rounded),
                      ),
                      const SizedBox(width: 2),
                    ],
                    const Chip(
                      visualDensity: VisualDensity.compact,
                      avatar: Icon(Icons.auto_stories_rounded, size: 15),
                      label: Text('Fushi 小说'),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: InkWell(
                        borderRadius: BorderRadius.circular(10),
                        onTap: req.onOpenSeriesToc ?? delegate?.onOpenAuthor,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 4,
                            vertical: 2,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                req.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.titleSmall
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              if ((req.authorName ?? '').isNotEmpty ||
                                  (req.seriesTitle ?? '').isNotEmpty)
                                Text(
                                  [
                                    if ((req.authorName ?? '').isNotEmpty)
                                      req.authorName!,
                                    if ((req.seriesTitle ?? '').isNotEmpty)
                                      req.seriesTitle!,
                                  ].join(' · '),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context).textTheme.labelSmall
                                      ?.copyWith(color: scheme.onSurfaceVariant),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    if (delegate?.onToggleBookmark != null)
                      IconButton(
                        tooltip: _bookmarked ? '取消收藏' : '收藏',
                        onPressed: () async {
                          final next = await delegate!.onToggleBookmark!();
                          if (mounted) setState(() => _bookmarked = next);
                        },
                        icon: Icon(
                          _bookmarked
                              ? Icons.favorite_rounded
                              : Icons.favorite_border_rounded,
                          size: 19,
                          color: _bookmarked ? scheme.primary : null,
                        ),
                      ),
                    if (delegate?.onToggleKeep != null)
                      IconButton(
                        tooltip: _kept ? '已留存 Keep' : '留存 Keep',
                        onPressed: () async {
                          final next = await delegate!.onToggleKeep!();
                          if (mounted) setState(() => _kept = next);
                        },
                        icon: Icon(
                          _kept
                              ? Icons.bookmark_added_rounded
                              : Icons.bookmark_add_outlined,
                          size: 19,
                          color: _kept ? scheme.tertiary : null,
                        ),
                      ),
                    if (delegate?.onToggleWatchLater != null)
                      IconButton(
                        tooltip: _watchLater ? '移出稍后再看' : '加入稍后再看',
                        onPressed: () async {
                          final next = await delegate!.onToggleWatchLater!();
                          if (mounted) setState(() => _watchLater = next);
                        },
                        icon: Icon(
                          _watchLater
                              ? Icons.watch_later_rounded
                              : Icons.watch_later_outlined,
                          size: 19,
                        ),
                      ),
                    if (req.onOpenSeriesToc != null)
                      IconButton(
                        key: const ValueKey('fushi_novel_series_btn'),
                        tooltip: '系列目录',
                        onPressed: req.onOpenSeriesToc,
                        icon: const Icon(
                          Icons.collections_bookmark_outlined,
                          size: 19,
                        ),
                      ),
                    IconButton(
                      key: const ValueKey('fushi_novel_toc_btn'),
                      tooltip: '目录与分页 (${_pages.length} 页)',
                      onPressed: _showTocDialog,
                      icon: const Icon(Icons.format_list_bulleted_rounded),
                    ),
                    IconButton(
                      key: const ValueKey('fushi_novel_tts_btn'),
                      tooltip: _ttsActive ? '关闭语音朗读' : 'TTS 语音朗读',
                      onPressed: _toggleTtsBar,
                      icon: Icon(
                        _ttsActive
                            ? Icons.record_voice_over_rounded
                            : Icons.record_voice_over_outlined,
                        color: _ttsActive ? scheme.primary : null,
                      ),
                    ),
                    IconButton(
                      key: const ValueKey('fushi_novel_search_btn'),
                      tooltip: '搜索正文',
                      onPressed: _showInNovelSearchSheet,
                      icon: const Icon(Icons.search_rounded),
                    ),
                    IconButton(
                      key: const ValueKey('fushi_novel_typography_btn'),
                      tooltip: '排版与护眼主题',
                      onPressed: _showTypographySheet,
                      icon: const Icon(Icons.tune_rounded),
                    ),
                    PopupMenuButton<String>(
                      tooltip: '更多与导出',
                      onSelected: (value) {
                        if (value == 'export_txt') {
                          _copyExport(markdown: false);
                        } else if (value == 'export_md') {
                          _copyExport(markdown: true);
                        } else if (value == 'export_txt_file') {
                          req.onExportTxt?.call();
                        } else if (value == 'merge_studio') {
                          req.onOpenMergeStudio?.call();
                        } else if (value == 'open_author') {
                          delegate?.onOpenAuthor?.call();
                        }
                      },
                      itemBuilder: (context) => [
                        if (req.onExportTxt != null)
                          const PopupMenuItem(
                            value: 'export_txt_file',
                            child: ListTile(
                              dense: true,
                              contentPadding: EdgeInsets.zero,
                              leading: Icon(Icons.save_alt_rounded, size: 18),
                              title: Text('导出本地 TXT 文件'),
                            ),
                          ),
                        if (req.onOpenMergeStudio != null)
                          const PopupMenuItem(
                            value: 'merge_studio',
                            child: ListTile(
                              dense: true,
                              contentPadding: EdgeInsets.zero,
                              leading: Icon(Icons.merge_type_rounded, size: 18),
                              title: Text('打开批量合并工坊'),
                            ),
                          ),
                        const PopupMenuItem(
                          value: 'export_txt',
                          child: ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            leading: Icon(Icons.copy_rounded, size: 18),
                            title: Text('复制纯文本全文 (TXT)'),
                          ),
                        ),
                        const PopupMenuItem(
                          value: 'export_md',
                          child: ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            leading: Icon(
                              Icons.description_outlined,
                              size: 18,
                            ),
                            title: Text('复制 Markdown 格式全文'),
                          ),
                        ),
                        if (delegate?.onOpenAuthor != null)
                          const PopupMenuItem(
                            value: 'open_author',
                            child: ListTile(
                              dense: true,
                              contentPadding: EdgeInsets.zero,
                              leading: Icon(
                                Icons.person_outline_rounded,
                                size: 18,
                              ),
                              title: Text('打开作者主页'),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              if (_ttsActive)
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
                  child: Material(
                    color: scheme.secondaryContainer,
                    borderRadius: BorderRadius.circular(14),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.graphic_eq_rounded,
                            size: 18,
                            color: scheme.onSecondaryContainer,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'TTS 朗读 · 第 ${_ttsParagraphIndex + 1}/${activePage.paragraphs.length} 段',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.labelMedium
                                  ?.copyWith(
                                    color: scheme.onSecondaryContainer,
                                  ),
                            ),
                          ),
                          IconButton(
                            tooltip: '上一段',
                            onPressed: _ttsParagraphIndex > 0
                                ? () => setState(() => _ttsParagraphIndex--)
                                : null,
                            icon: const Icon(Icons.skip_previous_rounded),
                          ),
                          IconButton(
                            tooltip: _ttsPlaying ? '暂停朗读' : '继续朗读',
                            onPressed: _ttsPlaying
                                ? _pauseTtsPlayback
                                : _startTtsPlayback,
                            icon: Icon(
                              _ttsPlaying
                                  ? Icons.pause_circle_rounded
                                  : Icons.play_circle_rounded,
                            ),
                          ),
                          IconButton(
                            tooltip: '下一段',
                            onPressed:
                                _ttsParagraphIndex + 1 <
                                    activePage.paragraphs.length
                                ? () => setState(() => _ttsParagraphIndex++)
                                : null,
                            icon: const Icon(Icons.skip_next_rounded),
                          ),
                          ActionChip(
                            label: Text(
                              '${widget.preferences.ttsSpeed.toStringAsFixed(2)}x',
                            ),
                            onPressed: () {
                              const speeds = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
                              final idx = speeds.indexWhere(
                                (s) =>
                                    (s - widget.preferences.ttsSpeed).abs() <
                                    0.05,
                              );
                              final next = speeds[(idx + 1) % speeds.length];
                              widget.preferences.setTtsSpeed(next);
                            },
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              Expanded(
                child: Card(
                  margin: EdgeInsets.zero,
                  color: bg,
                  child: SingleChildScrollView(
                    controller: _scrollController,
                    padding: EdgeInsets.symmetric(
                      horizontal: widget.preferences.horizontalPadding,
                      vertical: 22,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_currentPage == 0 &&
                            ((req.description ?? '').trim().isNotEmpty ||
                                req.tags.isNotEmpty))
                          _buildIntroMetaCard(
                            context,
                            req: req,
                            delegate: delegate,
                            fg: fg,
                            scheme: scheme,
                          ),
                        if ((activePage.chapterTitle ?? '').isNotEmpty) ...[
                          Text(
                            activePage.chapterTitle!,
                            style: Theme.of(context).textTheme.titleLarge
                                ?.copyWith(
                                  color: fg,
                                  fontWeight: FontWeight.w800,
                                ),
                          ),
                          const SizedBox(height: 14),
                        ],
                        for (
                          var idx = 0;
                          idx < activePage.paragraphs.length;
                          idx++
                        )
                          _buildParagraphBlock(
                            context,
                            activePage.paragraphs[idx],
                            index: idx,
                            fg: fg,
                            scheme: scheme,
                          ),
                        if (hasChapterNav &&
                            _currentPage == _pages.length - 1) ...[
                          const SizedBox(height: 20),
                          _buildChapterNavRow(context, req, scheme),
                        ],
                        if (req.tags.isNotEmpty &&
                            delegate?.onOpenTag != null &&
                            _currentPage == _pages.length - 1) ...[
                          const SizedBox(height: 16),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (final tag in req.tags.take(12))
                                ActionChip(
                                  label: Text('#$tag'),
                                  onPressed: () => delegate!.onOpenTag!(tag),
                                ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
              if (_pages.length > 1)
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  child: Row(
                    children: [
                      IconButton(
                        tooltip: '上一页',
                        onPressed: _currentPage > 0
                            ? () => _goToPage(_currentPage - 1)
                            : null,
                        icon: const Icon(Icons.chevron_left_rounded),
                      ),
                      Expanded(
                        child: Slider(
                          value: _currentPage.toDouble(),
                          min: 0,
                          max: (_pages.length - 1).toDouble(),
                          divisions: _pages.length - 1,
                          label: '${_currentPage + 1} / ${_pages.length}',
                          onChanged: (v) => _goToPage(v.round()),
                        ),
                      ),
                      Text(
                        '${_currentPage + 1} / ${_pages.length}',
                        style: Theme.of(context).textTheme.labelMedium,
                      ),
                      IconButton(
                        tooltip: '下一页',
                        onPressed: _currentPage + 1 < _pages.length
                            ? () => _goToPage(_currentPage + 1)
                            : null,
                        icon: const Icon(Icons.chevron_right_rounded),
                      ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
