import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'fushi_novel_reader_preferences.dart';

/// 从正文解析出的目录节点（支持 Pixiv `[chapter:...]`、`[newpage]` 与常见中英文章节标题）。
class FushiNovelOutlineEntry {
  const FushiNovelOutlineEntry({
    required this.title,
    required this.paragraphIndex,
  });

  final String title;
  final int paragraphIndex;
}

/// 本地阅读书签条目。
class FushiNovelBookmarkEntry {
  const FushiNovelBookmarkEntry({
    required this.id,
    required this.label,
    required this.progress,
    required this.excerpt,
  });

  final String id;
  final String label;
  final double progress;
  final String excerpt;
}

/// 自适应 Expressive 面板容器（参考 Ptilo `ReaderExpressiveSheet`）：
/// - 宽屏（>= 720dp）：右侧悬浮大圆角侧卡，修改主题与排版时可实时预览正文；
/// - 窄屏（< 720dp）：底部圆顶抽屉。
class FushiReaderExpressiveSheet extends StatelessWidget {
  const FushiReaderExpressiveSheet({
    super.key,
    required this.title,
    required this.isWide,
    required this.onClose,
    required this.child,
  });

  final String title;
  final bool isWide;
  final VoidCallback onClose;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final cardShape = isWide
        ? RoundedRectangleBorder(borderRadius: BorderRadius.circular(28))
        : const RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          );

    return Positioned.fill(
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onClose,
        child: ColoredBox(
          color: Colors.black.withValues(alpha: isWide ? 0.22 : 0.42),
          child: Align(
            alignment: isWide ? Alignment.centerRight : Alignment.bottomCenter,
            child: GestureDetector(
              onTap: () {},
              child: SafeArea(
                top: isWide,
                left: false,
                right: isWide,
                bottom: true,
                child: Padding(
                  padding: isWide
                      ? const EdgeInsets.fromLTRB(0, 16, 16, 16)
                      : EdgeInsets.zero,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      maxWidth: isWide ? 368 : 640,
                      maxHeight: isWide
                          ? MediaQuery.sizeOf(context).height * 0.86
                          : MediaQuery.sizeOf(context).height * 0.72,
                    ),
                    child: Material(
                      key: const ValueKey('fushi_reader_expressive_sheet'),
                      color: scheme.surfaceContainerLow,
                      elevation: 10,
                      shape: cardShape,
                      clipBehavior: Clip.antiAlias,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(20, 14, 20, 18),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (!isWide)
                              Center(
                                child: Container(
                                  width: 40,
                                  height: 4,
                                  margin: const EdgeInsets.only(bottom: 12),
                                  decoration: BoxDecoration(
                                    color: scheme.onSurfaceVariant.withValues(
                                      alpha: 0.34,
                                    ),
                                    borderRadius: BorderRadius.circular(99),
                                  ),
                                ),
                              ),
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    title,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleLarge
                                        ?.copyWith(fontWeight: FontWeight.w700),
                                  ),
                                ),
                                IconButton.filledTonal(
                                  onPressed: onClose,
                                  visualDensity: VisualDensity.compact,
                                  tooltip: '关闭',
                                  icon: const Icon(
                                    Icons.close_rounded,
                                    size: 18,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Flexible(child: child),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 排版与主题设置内容（内嵌于 Expressive 面板，改动即时生效）。
class FushiNovelSettingsSheetContent extends StatelessWidget {
  const FushiNovelSettingsSheetContent({
    super.key,
    required this.preferences,
  });

  final FushiNovelReaderPreferences preferences;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '纸张主题',
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                color: scheme.onSurfaceVariant,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final theme in FushiNovelPaperTheme.values)
                  ChoiceChip(
                    key: ValueKey('fushi_theme_${theme.name}'),
                    selected: preferences.paperTheme == theme,
                    avatar: Container(
                      width: 14,
                      height: 14,
                      decoration: BoxDecoration(
                        color: theme.resolvePaper(scheme),
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: scheme.outline.withValues(alpha: 0.6),
                        ),
                      ),
                    ),
                    label: Text(theme.label),
                    onSelected: (_) => preferences.setPaperTheme(theme),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            _SliderSettingRow(
              label: '正文字号',
              valueLabel: '${preferences.fontSize.round()}sp',
              value: preferences.fontSize,
              min: 13,
              max: 28,
              divisions: 15,
              onChanged: preferences.setFontSize,
            ),
            _SliderSettingRow(
              label: '行间距',
              valueLabel: preferences.lineHeight.toStringAsFixed(2),
              value: preferences.lineHeight,
              min: 1.4,
              max: 2.4,
              divisions: 10,
              onChanged: preferences.setLineHeight,
            ),
            _SliderSettingRow(
              label: '段落间距',
              valueLabel: '${preferences.paragraphSpacing.round()}dp',
              value: preferences.paragraphSpacing,
              min: 6,
              max: 28,
              divisions: 11,
              onChanged: preferences.setParagraphSpacing,
            ),
            _SliderSettingRow(
              label: '页边距',
              valueLabel: '${preferences.horizontalPadding.round()}dp',
              value: preferences.horizontalPadding,
              min: 12,
              max: 48,
              divisions: 12,
              onChanged: preferences.setHorizontalPadding,
            ),
            const SizedBox(height: 4),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('每次静默自动恢复上次阅读进度'),
              value: preferences.autoRestoreProgress,
              onChanged: preferences.setAutoRestoreProgress,
            ),
          ],
        ),
      ),
    );
  }
}

class _SliderSettingRow extends StatelessWidget {
  const _SliderSettingRow({
    required this.label,
    required this.valueLabel,
    required this.value,
    required this.min,
    required this.max,
    required this.divisions,
    required this.onChanged,
  });

  final String label;
  final String valueLabel;
  final double value;
  final double min;
  final double max;
  final int divisions;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(label, style: Theme.of(context).textTheme.bodyMedium),
            const Spacer(),
            Text(
              valueLabel,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                color: scheme.primary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
        Slider(
          value: value,
          min: min,
          max: max,
          divisions: divisions,
          onChanged: onChanged,
        ),
      ],
    );
  }
}

/// 目录面板。
class FushiNovelOutlinePanel extends StatelessWidget {
  const FushiNovelOutlinePanel({
    super.key,
    required this.entries,
    required this.onSelect,
  });

  final List<FushiNovelOutlineEntry> entries;
  final ValueChanged<FushiNovelOutlineEntry> onSelect;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    if (entries.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Text(
          '当前文本未检测到章节标题或分页标记。',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
            color: scheme.onSurfaceVariant,
          ),
        ),
      );
    }
    return ListView.separated(
      shrinkWrap: true,
      itemCount: entries.length,
      separatorBuilder: (_, _) => const SizedBox(height: 6),
      itemBuilder: (context, index) {
        final entry = entries[index];
        return Material(
          color: scheme.surfaceContainer,
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () => onSelect(entry),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      entry.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Icon(
                    Icons.chevron_right_rounded,
                    size: 18,
                    color: scheme.onSurfaceVariant,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

/// 正文搜索面板。
class FushiNovelSearchPanel extends StatefulWidget {
  const FushiNovelSearchPanel({
    super.key,
    required this.paragraphs,
    required this.initialQuery,
    required this.onQueryChanged,
    required this.onJumpToParagraph,
  });

  final List<String> paragraphs;
  final String initialQuery;
  final ValueChanged<String> onQueryChanged;
  final ValueChanged<int> onJumpToParagraph;

  @override
  State<FushiNovelSearchPanel> createState() => _FushiNovelSearchPanelState();
}

class _FushiNovelSearchPanelState extends State<FushiNovelSearchPanel> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialQuery);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final query = _controller.text.trim();
    final hits = <(int, String)>[];
    if (query.isNotEmpty) {
      final lower = query.toLowerCase();
      for (var i = 0; i < widget.paragraphs.length; i++) {
        final p = widget.paragraphs[i];
        if (p.toLowerCase().contains(lower)) {
          hits.add((i, p));
          if (hits.length >= 60) break;
        }
      }
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          key: const ValueKey('fushi_novel_search_field'),
          controller: _controller,
          decoration: InputDecoration(
            hintText: '搜索正文关键词',
            prefixIcon: const Icon(Icons.search_rounded, size: 20),
            suffixIcon: query.isEmpty
                ? null
                : IconButton(
                    icon: const Icon(Icons.clear_rounded, size: 18),
                    onPressed: () {
                      _controller.clear();
                      widget.onQueryChanged('');
                      setState(() {});
                    },
                  ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(28),
            ),
            isDense: true,
          ),
          onChanged: (value) {
            widget.onQueryChanged(value);
            setState(() {});
          },
        ),
        const SizedBox(height: 10),
        if (query.isNotEmpty && hits.isEmpty)
          Text(
            '没有匹配的正文段落',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          )
        else if (hits.isNotEmpty) ...[
          Text(
            '找到 ${hits.length} 处匹配',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: scheme.primary,
            ),
          ),
          const SizedBox(height: 8),
          Flexible(
            child: ListView.separated(
              shrinkWrap: true,
              itemCount: hits.length,
              separatorBuilder: (_, _) => const SizedBox(height: 6),
              itemBuilder: (context, idx) {
                final (paragraphIdx, text) = hits[idx];
                return Material(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(14),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => widget.onJumpToParagraph(paragraphIdx),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      child: Text(
                        text,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ],
    );
  }
}

/// 「更多操作」面板：集中收纳低频能力（点击触发窗口翻译、自动滚动、本地书签、标签、复制全文），
/// 让主阅读界面的悬浮工具栏保持精简不拥挤。
class FushiNovelMorePanel extends StatelessWidget {
  const FushiNovelMorePanel({
    super.key,
    required this.request,
    required this.preferences,
    required this.autoScrollEnabled,
    required this.bookmarks,
    required this.onToggleAutoScroll,
    required this.onAddBookmark,
    required this.onJumpBookmark,
    required this.onDeleteBookmark,
    required this.onOpenTranslateNow,
    required this.onClose,
  });

  final OpenNovelRequest request;
  final FushiNovelReaderPreferences preferences;
  final bool autoScrollEnabled;
  final List<FushiNovelBookmarkEntry> bookmarks;
  final VoidCallback onToggleAutoScroll;
  final VoidCallback onAddBookmark;
  final ValueChanged<FushiNovelBookmarkEntry> onJumpBookmark;
  final ValueChanged<String> onDeleteBookmark;
  final VoidCallback onOpenTranslateNow;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final delegate = request.sessionDelegate;

    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if ((request.authorName ?? '').trim().isNotEmpty ||
                (request.seriesTitle ?? '').trim().isNotEmpty) ...[
              Text(
                [
                  if ((request.authorName ?? '').trim().isNotEmpty)
                    '作者：${request.authorName!.trim()}',
                  if ((request.seriesTitle ?? '').trim().isNotEmpty)
                    '系列：${request.seriesTitle!.trim()}',
                ].join(' · '),
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 10),
            ],
            // 低频交互开关：点击触发窗口翻译（默认关闭，不占用主工具栏空间）
            Material(
              color: scheme.surfaceContainer,
              borderRadius: BorderRadius.circular(18),
              child: Column(
                children: [
                  SwitchListTile(
                    key: const ValueKey('fushi_more_tap_translate_switch'),
                    secondary: const Icon(Icons.translate_rounded, size: 20),
                    title: const Text('点击段落触发窗口翻译'),
                    subtitle: const Text('开启后轻点任意段落呼出悬浮译文窗；平时也可划词触发'),
                    value: preferences.tapToTranslateEnabled,
                    onChanged: preferences.setTapToTranslateEnabled,
                  ),
                  Divider(
                    height: 1,
                    indent: 16,
                    endIndent: 16,
                    color: scheme.outlineVariant.withValues(alpha: 0.4),
                  ),
                  SwitchListTile(
                    key: const ValueKey('fushi_more_auto_scroll_switch'),
                    secondary: const Icon(
                      Icons.slow_motion_video_rounded,
                      size: 20,
                    ),
                    title: const Text('自动滚动阅读'),
                    subtitle: const Text('以柔和匀速自动向下推进正文'),
                    value: autoScrollEnabled,
                    onChanged: (_) => onToggleAutoScroll(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                FilledButton.tonalIcon(
                  key: const ValueKey('fushi_more_open_translate_btn'),
                  onPressed: () {
                    onClose();
                    onOpenTranslateNow();
                  },
                  icon: const Icon(Icons.g_translate_rounded, size: 18),
                  label: const Text('打开窗口翻译'),
                ),
                FilledButton.tonalIcon(
                  onPressed: onAddBookmark,
                  icon: const Icon(Icons.bookmark_add_outlined, size: 18),
                  label: const Text('添加当前书签'),
                ),
                FilledButton.tonalIcon(
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: request.contentText));
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('已复制全文到剪贴板')),
                    );
                  },
                  icon: const Icon(Icons.copy_all_rounded, size: 18),
                  label: const Text('复制全文'),
                ),
                if (delegate?.onOpenAuthor != null)
                  FilledButton.tonalIcon(
                    onPressed: () {
                      onClose();
                      delegate!.onOpenAuthor!.call();
                    },
                    icon: const Icon(Icons.person_outline_rounded, size: 18),
                    label: const Text('打开作者页'),
                  ),
              ],
            ),
            if (bookmarks.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                '本地书签（${bookmarks.length}）',
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 6),
              for (final mark in bookmarks)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Material(
                    color: scheme.surfaceContainer,
                    borderRadius: BorderRadius.circular(14),
                    child: ListTile(
                      dense: true,
                      title: Text(
                        mark.excerpt,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: Text(
                        '${mark.label} · ${(mark.progress * 100).round()}%',
                      ),
                      onTap: () {
                        onJumpBookmark(mark);
                        onClose();
                      },
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline_rounded, size: 18),
                        onPressed: () => onDeleteBookmark(mark.id),
                      ),
                    ),
                  ),
                ),
            ],
            if (request.tags.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                '作品标签',
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final tag in request.tags.take(16))
                    ActionChip(
                      visualDensity: VisualDensity.compact,
                      label: Text('#$tag'),
                      onPressed: delegate?.onOpenTag == null
                          ? null
                          : () {
                              onClose();
                              delegate!.onOpenTag!(tag);
                            },
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// 轻量悬浮翻译/查词窗口（仅在用户划词或开启「点击段落触发窗口翻译」时按需出现）。
class FushiNovelTranslateCard extends StatelessWidget {
  const FushiNovelTranslateCard({
    super.key,
    required this.sourceText,
    required this.onClose,
  });

  final String sourceText;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final trimmed = sourceText.trim();
    return Material(
      key: const ValueKey('fushi_novel_translate_popup'),
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.97),
      elevation: 10,
      borderRadius: BorderRadius.circular(24),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 460),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 12, 14),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.translate_rounded,
                    size: 18,
                    color: scheme.primary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '窗口翻译',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: '复制原文',
                    visualDensity: VisualDensity.compact,
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: trimmed));
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('已复制选中片段')),
                      );
                    },
                    icon: const Icon(Icons.copy_rounded, size: 18),
                  ),
                  IconButton(
                    tooltip: '关闭窗口翻译',
                    visualDensity: VisualDensity.compact,
                    onPressed: onClose,
                    icon: const Icon(Icons.close_rounded, size: 18),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: SelectableText(
                  trimmed.isEmpty ? '请轻点段落或划选正文片段进行翻译。' : trimmed,
                  maxLines: 5,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '提示：翻译引擎已按需挂载于此窗口，平时收起不占阅读区。',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
