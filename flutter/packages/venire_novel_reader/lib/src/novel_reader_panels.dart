import 'package:flutter/material.dart';

import 'novel_reader_models.dart';
import 'novel_typography.dart';

/// 排版与超集设置面板（复用 Material 3 Expressive 控件，含模式/纸张/字距/缩进/亮度/护眼）。
class NovelTypographySettingsPanel extends StatelessWidget {
  const NovelTypographySettingsPanel({
    super.key,
    required this.preferences,
    this.compact = false,
  });

  final NovelReaderTypographyPreferences preferences;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) {
        final children = <Widget>[
          _sectionTitle(context, '翻页与版面模式'),
          const SizedBox(height: 8),
          SegmentedButton<NovelReadingMode>(
            segments: [
              for (final m in NovelReadingMode.values)
                ButtonSegment(value: m, label: Text(m.label)),
            ],
            selected: {preferences.readingMode},
            onSelectionChanged: (s) => preferences.setReadingMode(s.first),
          ),
          const SizedBox(height: 16),
          _sectionTitle(context, '护眼纸张主题'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final preset in NovelPaperPreset.values)
                ChoiceChip(
                  label: Text(preset.label),
                  selected: preferences.themePreset == preset,
                  avatar: preset.paperColor != null
                      ? CircleAvatar(
                          backgroundColor: preset.paperColor,
                          radius: 8,
                        )
                      : null,
                  onSelected: (_) => preferences.setThemePreset(preset),
                ),
            ],
          ),
          const SizedBox(height: 14),
          _sliderRow(
            context,
            label: '字号',
            value: preferences.fontSize,
            min: 12,
            max: 40,
            display: preferences.fontSize.toStringAsFixed(0),
            onChanged: preferences.setFontSize,
          ),
          _sliderRow(
            context,
            label: '行高',
            value: preferences.lineHeight,
            min: NovelReaderTypographyPreferences.minLineHeight,
            max: NovelReaderTypographyPreferences.maxLineHeight,
            display: preferences.lineHeight.toStringAsFixed(2),
            onChanged: preferences.setLineHeight,
          ),
          _sliderRow(
            context,
            label: '段距',
            value: preferences.paragraphSpacing,
            min: 0,
            max: 2.0,
            display: preferences.paragraphSpacing.toStringAsFixed(1),
            onChanged: preferences.setParagraphSpacing,
          ),
          _sliderRow(
            context,
            label: '字距',
            value: preferences.letterSpacing,
            min: -1,
            max: 4,
            display: preferences.letterSpacing.toStringAsFixed(1),
            onChanged: preferences.setLetterSpacing,
          ),
          _sliderRow(
            context,
            label: '边距',
            value: preferences.horizontalPadding,
            min: 0,
            max: 96,
            display: preferences.horizontalPadding.toStringAsFixed(0),
            onChanged: preferences.setHorizontalPadding,
          ),
          _sliderRow(
            context,
            label: '最大栏宽',
            value: preferences.maxContentWidth,
            min: 420,
            max: 1200,
            display: preferences.maxContentWidth.toStringAsFixed(0),
            onChanged: preferences.setMaxContentWidth,
          ),
          _sliderRow(
            context,
            label: '夜间压暗',
            value: preferences.dimLevel,
            min: 0,
            max: 0.65,
            display: '${(preferences.dimLevel * 100).round()}%',
            onChanged: preferences.setDimLevel,
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const SizedBox(width: 72, child: Text('段首缩进')),
              Expanded(
                child: Wrap(
                  spacing: 8,
                  children: [
                    for (final n in const [0, 2])
                      ChoiceChip(
                        label: Text(n == 0 ? '无缩进' : '空两格'),
                        selected: preferences.indentChars == n,
                        onSelected: (_) => preferences.setIndentChars(n),
                      ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              const SizedBox(width: 72, child: Text('护眼提醒')),
              Expanded(
                child: Wrap(
                  spacing: 6,
                  children: [
                    for (final mins in const [0, 20, 30, 45, 60])
                      ChoiceChip(
                        label: Text(mins == 0 ? '关闭' : '$mins分'),
                        selected: preferences.eyeCareMinutes == mins,
                        onSelected: (_) => preferences.setEyeCareMinutes(mins),
                      ),
                  ],
                ),
              ),
            ],
          ),
          SwitchListTile(
            dense: true,
            contentPadding: EdgeInsets.zero,
            title: const Text('双击段落弹出翻译'),
            value: preferences.tapToTranslateEnabled,
            onChanged: preferences.setTapToTranslateEnabled,
          ),
        ];

        return ListView(
          shrinkWrap: compact,
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
          children: children,
        );
      },
    );
  }

  Widget _sectionTitle(BuildContext context, String text) => Text(
    text,
    style: Theme.of(
      context,
    ).textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
  );

  Widget _sliderRow(
    BuildContext context, {
    required String label,
    required double value,
    required double min,
    required double max,
    required String display,
    required ValueChanged<double> onChanged,
  }) => Row(
    children: [
      SizedBox(width: 72, child: Text(label)),
      Expanded(
        child: Slider(
          value: value.clamp(min, max).toDouble(),
          min: min,
          max: max,
          label: display,
          onChanged: onChanged,
        ),
      ),
      SizedBox(width: 48, child: Text(display, textAlign: TextAlign.end)),
    ],
  );
}

/// 目录 / 书签 / 标注三栏抽屉面板（ADR-0025 §3）。
class NovelTocMarksSheet extends StatelessWidget {
  const NovelTocMarksSheet({
    super.key,
    required this.outline,
    required this.marks,
    required this.currentOffset,
    required this.onJumpOffset,
    required this.onAddBookmark,
    required this.onAddHighlightNote,
    required this.onDeleteMark,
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
  final String? seriesTitle;
  final VoidCallback? onOpenSeriesToc;

  @override
  Widget build(BuildContext context) {
    final bookmarks = marks.where((m) => !m.isHighlight).toList();
    final highlights = marks.where((m) => m.isHighlight).toList();

    return DefaultTabController(
      length: 3,
      child: Column(
        children: [
          if (onOpenSeriesToc != null)
            ListTile(
              leading: const Icon(Icons.collections_bookmark_rounded),
              title: Text(
                (seriesTitle ?? '').isNotEmpty
                    ? '系列目录：$seriesTitle'
                    : '查看完整系列目录',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () {
                Navigator.of(context).pop();
                onOpenSeriesToc!();
              },
            ),
          TabBar(
            tabs: [
              Tab(text: '目录 (${outline.length})'),
              Tab(text: '书签 (${bookmarks.length})'),
              Tab(text: '标注 (${highlights.length})'),
            ],
          ),
          Expanded(
            child: TabBarView(
              children: [
                outline.isEmpty
                    ? const Center(child: Text('本文无分节目录'))
                    : ListView.builder(
                        itemCount: outline.length,
                        itemBuilder: (context, i) {
                          final entry = outline[i];
                          final nextOffset = i + 1 < outline.length
                              ? outline[i + 1].offset
                              : 1 << 30;
                          final active =
                              currentOffset >= entry.offset &&
                              currentOffset < nextOffset;
                          return ListTile(
                            selected: active,
                            leading: CircleAvatar(
                              radius: 13,
                              child: Text(
                                '${i + 1}',
                                style: const TextStyle(fontSize: 11),
                              ),
                            ),
                            title: Text(
                              entry.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            subtitle: entry.subtitle == null
                                ? null
                                : Text(
                                    entry.subtitle!,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                            onTap: () {
                              Navigator.of(context).pop();
                              onJumpOffset(entry.offset);
                            },
                          );
                        },
                      ),
                _buildMarksList(
                  context,
                  items: bookmarks,
                  emptyText: '暂无书签',
                  actionLabel: '添加当前位置书签',
                  onAction: () {
                    onAddBookmark();
                    Navigator.of(context).pop();
                  },
                ),
                _buildMarksList(
                  context,
                  items: highlights,
                  emptyText: '暂无高亮或批注',
                  actionLabel: '为当前段落添加批注',
                  onAction: () {
                    Navigator.of(context).pop();
                    onAddHighlightNote();
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMarksList(
    BuildContext context, {
    required List<NovelMarkItem> items,
    required String emptyText,
    required String actionLabel,
    required VoidCallback onAction,
  }) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
          child: SizedBox(
            width: double.infinity,
            child: FilledButton.tonalIcon(
              onPressed: onAction,
              icon: const Icon(Icons.add_rounded, size: 18),
              label: Text(actionLabel),
            ),
          ),
        ),
        Expanded(
          child: items.isEmpty
              ? Center(child: Text(emptyText))
              : ListView.builder(
                  itemCount: items.length,
                  itemBuilder: (context, i) {
                    final m = items[i];
                    return ListTile(
                      leading: Icon(
                        m.isHighlight
                            ? Icons.border_color_rounded
                            : Icons.bookmark_rounded,
                        color: m.isHighlight ? Color(m.colorValue) : null,
                      ),
                      title: Text(
                        m.quote.isNotEmpty ? m.quote : '偏移 ${m.offset}',
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: m.note.isNotEmpty
                          ? Text(
                              m.note,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            )
                          : null,
                      trailing: IconButton(
                        tooltip: '删除',
                        icon: const Icon(Icons.delete_outline_rounded, size: 18),
                        onPressed: () {
                          onDeleteMark(m.id);
                          Navigator.of(context).pop();
                        },
                      ),
                      onTap: () {
                        Navigator.of(context).pop();
                        onJumpOffset(m.offset);
                      },
                    );
                  },
                ),
        ),
      ],
    );
  }
}

/// 正文搜索面板（驱动 Rust `venire_novel_core` 正则/大小写搜索）。
class NovelSearchSheet extends StatefulWidget {
  const NovelSearchSheet({
    super.key,
    required this.onSearch,
    required this.onJumpOffset,
  });

  final Future<List<NovelSearchHit>> Function(
    String query, {
    required bool regex,
    required bool caseSensitive,
  })
  onSearch;
  final ValueChanged<int> onJumpOffset;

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
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
          child: TextField(
            key: const ValueKey('novel_reader_search'),
            controller: _textController,
            autofocus: true,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => _runSearch(),
            decoration: InputDecoration(
              hintText: '搜索正文（支持正则）',
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: IconButton(
                icon: const Icon(Icons.arrow_forward_rounded),
                onPressed: _runSearch,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            children: [
              FilterChip(
                label: const Text('正则'),
                selected: _regex,
                onSelected: (v) {
                  setState(() => _regex = v);
                  _runSearch();
                },
              ),
              const SizedBox(width: 8),
              FilterChip(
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
              else
                Text(
                  '${_hits.length} 条命中',
                  style: Theme.of(context).textTheme.labelMedium,
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: _hits.isEmpty
              ? const Center(child: Text('输入关键词搜索正文'))
              : ListView.builder(
                  itemCount: _hits.length,
                  itemBuilder: (context, i) {
                    final hit = _hits[i];
                    return ListTile(
                      dense: true,
                      leading: Text(
                        '${i + 1}',
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                      title: Text(
                        hit.snippet,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      onTap: () {
                        Navigator.of(context).pop();
                        widget.onJumpOffset(hit.start);
                      },
                    );
                  },
                ),
        ),
      ],
    );
  }
}

/// 句级 TTS 浮动控制条（驱动 Rust `speechFrom`）。
class NovelTtsFloatingBar extends StatelessWidget {
  const NovelTtsFloatingBar({
    super.key,
    required this.playing,
    required this.sentenceIndex,
    required this.sentenceCount,
    required this.previewText,
    required this.speed,
    required this.onPrev,
    required this.onPlayPause,
    required this.onNext,
    required this.onCycleSpeed,
    required this.onClose,
  });

  final bool playing;
  final int sentenceIndex;
  final int sentenceCount;
  final String previewText;
  final double speed;
  final VoidCallback? onPrev;
  final VoidCallback onPlayPause;
  final VoidCallback? onNext;
  final VoidCallback onCycleSpeed;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.secondaryContainer,
      elevation: 3,
      borderRadius: BorderRadius.circular(16),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Row(
          children: [
            Icon(
              Icons.graphic_eq_rounded,
              size: 18,
              color: scheme.onSecondaryContainer,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '朗读 · 第 ${sentenceIndex + 1}/$sentenceCount 句',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    previewText,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: scheme.onSecondaryContainer,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              tooltip: '上一句',
              onPressed: onPrev,
              icon: const Icon(Icons.skip_previous_rounded, size: 20),
            ),
            IconButton(
              tooltip: playing ? '暂停' : '继续',
              onPressed: onPlayPause,
              icon: Icon(
                playing
                    ? Icons.pause_circle_rounded
                    : Icons.play_circle_rounded,
                size: 24,
              ),
            ),
            IconButton(
              tooltip: '下一句',
              onPressed: onNext,
              icon: const Icon(Icons.skip_next_rounded, size: 20),
            ),
            ActionChip(
              visualDensity: VisualDensity.compact,
              label: Text('${speed.toStringAsFixed(2)}x'),
              onPressed: onCycleSpeed,
            ),
            IconButton(
              tooltip: '关闭朗读',
              onPressed: onClose,
              icon: const Icon(Icons.close_rounded, size: 18),
            ),
          ],
        ),
      ),
    );
  }
}
