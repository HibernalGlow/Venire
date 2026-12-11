import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'novel_reader_models.dart';
import 'novel_reader_panels.dart';

import 'package:venire_design_system/venire_design_system.dart';
/// 目录 / 书签 / 标注三栏抽屉面板（M3E 圆角卡片 + 分段胶囊，支持指定初始分栏）。
class NovelTocMarksSheet extends StatefulWidget {
  const NovelTocMarksSheet({
    super.key,
    required this.outline,
    required this.marks,
    required this.currentOffset,
    required this.onJumpOffset,
    required this.onAddBookmark,
    required this.onAddHighlightNote,
    required this.onDeleteMark,
    required this.onClose,
    this.initialTab = 0,
    this.seriesTitle,
    this.onOpenSeriesToc,
  });

  final List<NovelOutlineEntry> outline;
  final List<NovelMarkItem> marks;
  final int currentOffset;
  final ValueChanged<int> onJumpOffset;
  final VoidCallback onAddBookmark;
  final VoidCallback onAddHighlightNote;
  final ValueChanged<String> onDeleteMark;
  final VoidCallback onClose;
  final int initialTab;
  final String? seriesTitle;
  final VoidCallback? onOpenSeriesToc;

  @override
  State<NovelTocMarksSheet> createState() => _NovelTocMarksSheetState();
}

class _NovelTocMarksSheetState extends State<NovelTocMarksSheet> {
  late int _tab;

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab.clamp(0, 2);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bookmarks = widget.marks.where((m) => !m.isHighlight).toList();
    final highlights = widget.marks.where((m) => m.isHighlight).toList();

    return Column(
      children: [
        if (widget.onOpenSeriesToc != null) ...[
          Material(
            color: scheme.secondaryContainer.withValues(alpha: 0.55),
            borderRadius: BorderRadius.circular(16),
            clipBehavior: Clip.antiAlias,
            child: ListTile(
              dense: true,
              leading: GlyphIcon(AppGlyphs.book, fill: 1.0, color: scheme.onSecondaryContainer),
              title: Text(
                (widget.seriesTitle ?? '').isNotEmpty
                    ? '系列目录：${widget.seriesTitle}'
                    : '查看完整系列目录',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              trailing: const GlyphIcon(AppGlyphs.chevronForward),
              onTap: () {
                widget.onClose();
                widget.onOpenSeriesToc!();
              },
            ),
          ),
          const SizedBox(height: 10),
        ],
        NovelExpressiveSegmentedTabs(
          labels: [
            '目录 (${widget.outline.length})',
            '书签 (${bookmarks.length})',
            '标注 (${highlights.length})',
          ],
          glyphs: const [
            AppGlyphs.layoutList,
            AppGlyphs.bookmark,
            AppGlyphs.comment,
          ],
          selectedIndex: _tab,
          onSelect: (i) => setState(() => _tab = i),
        ),
        const SizedBox(height: 10),
        Expanded(
          child: switch (_tab) {
            0 => _buildOutlineList(context),
            1 => _buildMarksList(
              context,
              items: bookmarks,
              emptyText: '还没有本地书签',
              actionLabel: '添加当前位置书签',
              onAction: () {
                widget.onAddBookmark();
                widget.onClose();
              },
            ),
            _ => _buildMarksList(
              context,
              items: highlights,
              emptyText: '还没有高亮或批注',
              actionLabel: '为当前段落添加批注',
              onAction: () {
                widget.onClose();
                widget.onAddHighlightNote();
              },
            ),
          },
        ),
      ],
    );
  }

  Widget _buildOutlineList(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    if (widget.outline.isEmpty) {
      return Center(
        child: Text(
          '本文无分节目录',
          style: Theme.of(context).textTheme.bodyMedium
              ?.copyWith(color: scheme.onSurfaceVariant),
        ),
      );
    }
    return ListView.separated(
      itemCount: widget.outline.length,
      separatorBuilder: (_, _) => const SizedBox(height: 6),
      itemBuilder: (context, i) {
        final entry = widget.outline[i];
        final nextOffset = i + 1 < widget.outline.length
            ? widget.outline[i + 1].offset
            : 1 << 30;
        final active =
            widget.currentOffset >= entry.offset &&
            widget.currentOffset < nextOffset;
        return Material(
          color: active ? scheme.primaryContainer : scheme.surfaceContainer,
          borderRadius: BorderRadius.circular(16),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () {
              widget.onClose();
              widget.onJumpOffset(entry.offset);
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 12,
                    backgroundColor: active
                        ? scheme.primary
                        : scheme.surfaceContainerHighest,
                    foregroundColor: active
                        ? scheme.onPrimary
                        : scheme.onSurfaceVariant,
                    child: Text(
                      '${i + 1}',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      entry.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: active
                            ? scheme.onPrimaryContainer
                            : scheme.onSurface,
                        fontWeight: active ? FontWeight.w700 : null,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildMarksList(
    BuildContext context, {
    required List<NovelMarkItem> items,
    required String emptyText,
    required String actionLabel,
    required VoidCallback onAction,
  }) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FilledButton.icon(
          style: FilledButton.styleFrom(shape: const StadiumBorder()),
          onPressed: onAction,
          icon: const GlyphIcon(AppGlyphs.add, size: 18),
          label: Text(actionLabel),
        ),
        const SizedBox(height: 10),
        Expanded(
          child: items.isEmpty
              ? Center(
                  child: Text(
                    emptyText,
                    style: Theme.of(context).textTheme.bodyMedium
                        ?.copyWith(color: scheme.onSurfaceVariant),
                  ),
                )
              : ListView.separated(
                  itemCount: items.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 8),
                  itemBuilder: (context, i) {
                    final m = items[i];
                    return Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainer,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            m.note.isNotEmpty
                                ? m.note
                                : (m.quote.isNotEmpty
                                      ? m.quote
                                      : '位置 ${m.offset}'),
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              FilledButton.tonal(
                                style: FilledButton.styleFrom(
                                  shape: const StadiumBorder(),
                                  minimumSize: const Size(0, 32),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                  ),
                                ),
                                onPressed: () {
                                  widget.onClose();
                                  widget.onJumpOffset(m.offset);
                                },
                                child: const Text('跳转'),
                              ),
                              const SizedBox(width: 8),
                              TextButton(
                                onPressed: () => widget.onDeleteMark(m.id),
                                child: Text(
                                  '删除',
                                  style: TextStyle(color: scheme.error),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

/// 正文搜索面板（CMP 原版胶囊搜索框 + Rust 正则/大小写搜索）。
class NovelSearchSheet extends StatefulWidget {
  const NovelSearchSheet({
    super.key,
    required this.onSearch,
    required this.onJumpOffset,
    required this.onClose,
  });

  final Future<List<NovelSearchHit>> Function(
    String query, {
    required bool regex,
    required bool caseSensitive,
  })
  onSearch;
  final ValueChanged<int> onJumpOffset;
  final VoidCallback onClose;

  @override
  State<NovelSearchSheet> createState() => _NovelSearchSheetState();
}

class _NovelSearchSheetState extends State<NovelSearchSheet> {
  final TextEditingController _textController = TextEditingController();
  bool _regex = false;
  bool _caseSensitive = false;
  bool _searching = false;
  List<NovelSearchHit> _hits = const [];

  Future<void> _runSearch() async {
    final q = _textController.text;
    if (q.isEmpty) {
      setState(() => _hits = const []);
      return;
    }
    setState(() => _searching = true);
    final res = await widget.onSearch(
      q,
      regex: _regex,
      caseSensitive: _caseSensitive,
    );
    if (!mounted) return;
    setState(() {
      _searching = false;
      _hits = res;
    });
  }

  @override
  void dispose() {
    _textController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      children: [
        TextField(
          key: const ValueKey('novel_reader_search'),
          controller: _textController,
          autofocus: true,
          textInputAction: TextInputAction.search,
          onSubmitted: (_) => _runSearch(),
          decoration: InputDecoration(
            hintText: '搜索正文关键词',
            prefixIcon: const GlyphIcon(AppGlyphs.search),
            suffixIcon: IconButton(
              icon: const GlyphIcon(AppGlyphs.arrowForward),
              onPressed: _runSearch,
            ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(999),
            ),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 12,
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            FilterChip(
              shape: const StadiumBorder(),
              label: const Text('正则'),
              selected: _regex,
              onSelected: (v) {
                setState(() => _regex = v);
                _runSearch();
              },
            ),
            const SizedBox(width: 8),
            FilterChip(
              shape: const StadiumBorder(),
              label: const Text('区分大小写'),
              selected: _caseSensitive,
              onSelected: (v) {
                setState(() => _caseSensitive = v);
                _runSearch();
              },
            ),
            const Spacer(),
            if (_searching)
              const SizedBox(
                width: 16,
                height: 16,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            else if (_hits.isNotEmpty)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: ShapeDecoration(
                  color: scheme.secondaryContainer,
                  shape: const StadiumBorder(),
                ),
                child: Text(
                  '${_hits.length} 处命中',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onSecondaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 10),
        Expanded(
          child: _hits.isEmpty
              ? Center(
                  child: Text(
                    '输入关键词搜索正文',
                    style: Theme.of(context).textTheme.bodyMedium
                        ?.copyWith(color: scheme.onSurfaceVariant),
                  ),
                )
              : ListView.separated(
                  itemCount: _hits.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 6),
                  itemBuilder: (context, i) {
                    final hit = _hits[i];
                    return Material(
                      color: scheme.surfaceContainer,
                      borderRadius: BorderRadius.circular(16),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: () {
                          widget.onClose();
                          widget.onJumpOffset(hit.start);
                        },
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 12,
                          ),
                          child: Text(
                            hit.snippet,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

/// CMP 原版「更多操作」面板（自动滚动 / 章节 / 收藏同步 / 导出 / 作者主页）。
class NovelMorePanel extends StatelessWidget {
  const NovelMorePanel({
    super.key,
    required this.authorName,
    required this.seriesTitle,
    required this.autoScrolling,
    required this.ttsActive,
    required this.bookmarked,
    required this.kept,
    required this.watchLater,
    required this.onToggleAutoScroll,
    required this.onStopTts,
    required this.onAddBookmark,
    required this.onCopyTxt,
    required this.onCopyMarkdown,
    required this.onClose,
    this.onOpenSeriesToc,
    this.onPrevChapter,
    this.onNextChapter,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onToggleWatchLater,
    this.onOpenInBubble,
    this.onExportTxt,
    this.onOpenMergeStudio,
    this.onOpenAuthor,
    this.description,
    this.tags = const [],
    this.onOpenTag,
  });

  final String? authorName;
  final String? seriesTitle;
  final String? description;
  final List<String> tags;
  final ValueChanged<String>? onOpenTag;
  final bool autoScrolling;
  final bool ttsActive;
  final bool bookmarked;
  final bool kept;
  final bool watchLater;
  final VoidCallback onToggleAutoScroll;
  final VoidCallback onStopTts;
  final VoidCallback onAddBookmark;
  final VoidCallback onCopyTxt;
  final VoidCallback onCopyMarkdown;
  final VoidCallback onClose;
  final VoidCallback? onOpenSeriesToc;
  final VoidCallback? onPrevChapter;
  final VoidCallback? onNextChapter;
  final VoidCallback? onToggleBookmark;
  final VoidCallback? onToggleKeep;
  final VoidCallback? onToggleWatchLater;
  final VoidCallback? onOpenInBubble;
  final VoidCallback? onExportTxt;
  final VoidCallback? onOpenMergeStudio;
  final VoidCallback? onOpenAuthor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final pillStyle = FilledButton.styleFrom(shape: const StadiumBorder());
    final outlineStyle = OutlinedButton.styleFrom(shape: const StadiumBorder());

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if ((description ?? '').trim().isNotEmpty)
            Text(description!, style: Theme.of(context).textTheme.bodySmall),
          if (tags.isNotEmpty)
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final tag in tags)
                  if (onOpenTag case final open?)
                    ActionChip(label: Text('#$tag'), onPressed: () => open(tag))
                  else
                    Chip(label: Text('#$tag')),
              ],
            ),
          if ((authorName ?? '').trim().isNotEmpty) ...[
            Text(
              '作者：${authorName!.trim()}',
              style: Theme.of(context).textTheme.labelLarge
                  ?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 10),
          ],
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonal(
                style: pillStyle,
                onPressed: () {
                  onClose();
                  onToggleAutoScroll();
                },
                child: Text(autoScrolling ? '停止自动滚动' : '自动滚动'),
              ),
              if (ttsActive)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onStopTts();
                  },
                  child: const Text('停止朗读'),
                ),
              FilledButton.tonal(
                style: pillStyle,
                onPressed: () {
                  onClose();
                  onAddBookmark();
                },
                child: const Text('在此处添加书签'),
              ),
              if (onOpenSeriesToc != null)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onOpenSeriesToc!();
                  },
                  child: Text(
                    (seriesTitle ?? '').isNotEmpty ? seriesTitle! : '系列目录',
                  ),
                ),
              if (onPrevChapter != null)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onPrevChapter!();
                  },
                  child: const Text('上一篇'),
                ),
              if (onNextChapter != null)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onNextChapter!();
                  },
                  child: const Text('下一篇'),
                ),
            ],
          ),
          if (onToggleBookmark != null ||
              onToggleKeep != null ||
              onToggleWatchLater != null ||
              onOpenInBubble != null ||
              onOpenAuthor != null) ...[
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Divider(
                color: scheme.outlineVariant.withValues(alpha: 0.30),
              ),
            ),
            Text(
              '同步与工作区',
              style: Theme.of(context).textTheme.labelLarge
                  ?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                if (onToggleBookmark != null)
                  FilledButton.tonal(
                    style: pillStyle,
                    onPressed: onToggleBookmark,
                    child: Text(bookmarked ? '取消收藏' : '收藏小说'),
                  ),
                if (onToggleKeep != null)
                  FilledButton.tonal(
                    style: pillStyle,
                    onPressed: onToggleKeep,
                    child: Text(kept ? '已留存 Keep' : '留存 Keep'),
                  ),
                if (onToggleWatchLater != null)
                  OutlinedButton(
                    style: outlineStyle,
                    onPressed: onToggleWatchLater,
                    child: Text(watchLater ? '移出稍后再看' : '加入稍后再看'),
                  ),
                if (onOpenInBubble != null)
                  OutlinedButton(
                    style: outlineStyle,
                    onPressed: () {
                      onClose();
                      onOpenInBubble!();
                    },
                    child: const Text('在气泡中打开'),
                  ),
                if (onOpenAuthor != null)
                  OutlinedButton(
                    style: outlineStyle,
                    onPressed: () {
                      onClose();
                      onOpenAuthor!();
                    },
                    child: const Text('打开作者主页'),
                  ),
              ],
            ),
          ],
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Divider(
              color: scheme.outlineVariant.withValues(alpha: 0.30),
            ),
          ),
          Text(
            '导出与复制',
            style: Theme.of(context).textTheme.labelLarge
                ?.copyWith(color: scheme.onSurfaceVariant),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (onExportTxt != null)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onExportTxt!();
                  },
                  child: const Text('导出 TXT'),
                ),
              if (onOpenMergeStudio != null)
                FilledButton.tonal(
                  style: pillStyle,
                  onPressed: () {
                    onClose();
                    onOpenMergeStudio!();
                  },
                  child: const Text('批量合并工坊'),
                ),
              OutlinedButton(
                style: outlineStyle,
                onPressed: () {
                  onClose();
                  onCopyTxt();
                },
                child: const Text('复制纯文本'),
              ),
              OutlinedButton(
                style: outlineStyle,
                onPressed: () {
                  onClose();
                  onCopyMarkdown();
                },
                child: const Text('复制 Markdown'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// CMP 原版 M3E TTS 独立浮动迷你播放器（`tertiaryContainer` 胶囊浮岛）。
class NovelTtsFloatingPill extends StatelessWidget {
  const NovelTtsFloatingPill({
    super.key,
    required this.playing,
    this.sentenceIndex,
    this.sentenceCount,
    required this.previewText,
    required this.speed,
    required this.onPrev,
    required this.onPlayPause,
    required this.onNext,
    required this.onCycleSpeed,
    required this.onOpenVoiceSettings,
    required this.onClose,
  });

  final bool playing;
  final int? sentenceIndex;
  final int? sentenceCount;
  final String previewText;
  final double speed;
  final VoidCallback? onPrev;
  final VoidCallback onPlayPause;
  final VoidCallback? onNext;
  final VoidCallback onCycleSpeed;
  final VoidCallback onOpenVoiceSettings;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final statusTitle = (sentenceIndex != null && sentenceCount != null)
        ? '朗读 · 第 ${sentenceIndex! + 1}/$sentenceCount 句'
        : (playing ? '正在朗读' : '朗读已暂停');
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 560),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Material(
          color: scheme.tertiaryContainer.withValues(alpha: 0.96),
          elevation: 8,
          shadowColor: Colors.black.withValues(alpha: 0.22),
          shape: StadiumBorder(
            side: BorderSide(color: scheme.tertiary.withValues(alpha: 0.35)),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                GlyphIcon(AppGlyphs.equalizer, size: 18, color: scheme.onTertiaryContainer),
                const SizedBox(width: 6),
                Flexible(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        statusTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onTertiaryContainer,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        previewText,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: scheme.onTertiaryContainer.withValues(
                            alpha: 0.85,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                IconButton.filledTonal(
                  tooltip: '上一句',
                  visualDensity: VisualDensity.compact,
                  onPressed: onPrev,
                  icon: const GlyphIcon(AppGlyphs.skipPrevious, size: 16),
                ),
                const SizedBox(width: 4),
                FilledButton(
                  style: FilledButton.styleFrom(
                    shape: const StadiumBorder(),
                    minimumSize: const Size(0, 34),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                  ),
                  onPressed: onPlayPause,
                  child: Text(playing ? '暂停' : '继续'),
                ),
                const SizedBox(width: 4),
                IconButton.filledTonal(
                  tooltip: '下一句',
                  visualDensity: VisualDensity.compact,
                  onPressed: onNext,
                  icon: const GlyphIcon(AppGlyphs.skipNext, size: 16),
                ),
                const SizedBox(width: 4),
                Material(
                  color: scheme.surface.withValues(alpha: 0.72),
                  shape: const StadiumBorder(),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: onCycleSpeed,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 6,
                      ),
                      child: Text(
                        '${speed.toStringAsFixed(2)}x',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: scheme.onSurface,
                        ),
                      ),
                    ),
                  ),
                ),
                IconButton(
                  tooltip: '语速与设置',
                  visualDensity: VisualDensity.compact,
                  onPressed: onOpenVoiceSettings,
                  color: scheme.onTertiaryContainer,
                  icon: const GlyphIcon(AppGlyphs.sliders, size: 18),
                ),
                IconButton(
                  tooltip: '关闭朗读',
                  visualDensity: VisualDensity.compact,
                  onPressed: onClose,
                  color: scheme.onTertiaryContainer,
                  icon: const GlyphIcon(AppGlyphs.stopCircle, fill: 1.0, size: 18),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 阅读器内弹窗工具：高亮批注、段落原文、插图预览。
Future<String?> showNovelHighlightDialog(
  BuildContext context, {
  required String quote,
}) async {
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
  return saved;
}

void showNovelTranslateDialog(BuildContext context, String text) {
  final clean = stripPixivInlineMarkup(text);
  showDialog<void>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('段落原文'),
      content: SelectableText(clean),
      actions: [
        TextButton(
          onPressed: () async {
            await Clipboard.setData(ClipboardData(text: clean));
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

void showNovelImagePreviewDialog(
  BuildContext context, {
  required OpenNovelRequest? request,
  required String url,
  required String keyId,
}) {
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
                request: request,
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
              icon: const GlyphIcon(AppGlyphs.close),
            ),
          ),
        ],
      ),
    ),
  );
}
