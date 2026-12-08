import 'package:flutter/material.dart';

/// 阅读器沉浸式顶栏/底栏与常驻页眉页脚信息条（对齐 Night Reader 浮层 + ADR-0024 气泡共生）。
class NovelReaderTopBar extends StatelessWidget {
  const NovelReaderTopBar({
    super.key,
    required this.visible,
    required this.title,
    required this.inkColor,
    required this.paperColor,
    required this.reserveTopTrailingSpace,
    required this.canPop,
    required this.onBack,
    required this.onSearch,
    required this.onAddBookmark,
    required this.onCopyTxt,
    required this.onCopyMarkdown,
    this.authorName,
    this.seriesTitle,
    this.bookmarked = false,
    this.kept = false,
    this.watchLater = false,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onToggleWatchLater,
    this.onOpenAuthor,
    this.onOpenSeriesToc,
    this.onOpenInBubble,
    this.onExportTxt,
    this.onOpenMergeStudio,
  });

  final bool visible;
  final String title;
  final String? authorName;
  final String? seriesTitle;
  final Color inkColor;
  final Color paperColor;
  final bool reserveTopTrailingSpace;
  final bool canPop;
  final bool bookmarked;
  final bool kept;
  final bool watchLater;
  final VoidCallback onBack;
  final VoidCallback onSearch;
  final VoidCallback onAddBookmark;
  final VoidCallback onCopyTxt;
  final VoidCallback onCopyMarkdown;
  final VoidCallback? onToggleBookmark;
  final VoidCallback? onToggleKeep;
  final VoidCallback? onToggleWatchLater;
  final VoidCallback? onOpenAuthor;
  final VoidCallback? onOpenSeriesToc;
  final VoidCallback? onOpenInBubble;
  final VoidCallback? onExportTxt;
  final VoidCallback? onOpenMergeStudio;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final topPad = MediaQuery.paddingOf(context).top;
    final surface = Color.alphaBlend(
      scheme.surfaceContainerHigh.withValues(alpha: 0.92),
      paperColor,
    );
    final subtitle = [
      if ((authorName ?? '').trim().isNotEmpty) authorName!.trim(),
      if ((seriesTitle ?? '').trim().isNotEmpty) seriesTitle!.trim(),
    ].join(' · ');

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(0, -1.2),
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeOutCubic,
      child: AnimatedOpacity(
        opacity: visible ? 1 : 0,
        duration: const Duration(milliseconds: 180),
        child: IgnorePointer(
          ignoring: !visible,
          child: Container(
            padding: EdgeInsets.fromLTRB(
              10,
              topPad + 6,
              reserveTopTrailingSpace ? 156 : 10,
              8,
            ),
            decoration: BoxDecoration(
              color: surface,
              border: Border(
                bottom: BorderSide(
                  color: scheme.outlineVariant.withValues(alpha: 0.35),
                ),
              ),
            ),
            child: Row(
              children: [
                if (!reserveTopTrailingSpace && canPop)
                  IconButton(
                    key: const ValueKey('novel_reader_back_btn'),
                    tooltip: '返回',
                    onPressed: onBack,
                    icon: const Icon(Icons.arrow_back_rounded),
                  ),
                Expanded(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: onOpenSeriesToc ?? onOpenAuthor,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 2,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            title.isNotEmpty ? title : '小说阅读器',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          if (subtitle.isNotEmpty)
                            Text(
                              subtitle,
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
                if (onToggleBookmark != null)
                  IconButton(
                    tooltip: bookmarked ? '取消收藏' : '收藏',
                    onPressed: onToggleBookmark,
                    icon: Icon(
                      bookmarked
                          ? Icons.favorite_rounded
                          : Icons.favorite_border_rounded,
                      size: 20,
                      color: bookmarked ? scheme.primary : null,
                    ),
                  ),
                if (onToggleKeep != null)
                  IconButton(
                    tooltip: kept ? '已留存 Keep' : '留存 Keep',
                    onPressed: onToggleKeep,
                    icon: Icon(
                      kept
                          ? Icons.bookmark_added_rounded
                          : Icons.bookmark_add_outlined,
                      size: 20,
                      color: kept ? scheme.tertiary : null,
                    ),
                  ),
                if (onToggleWatchLater != null)
                  IconButton(
                    tooltip: watchLater ? '移出稍后再看' : '加入稍后再看',
                    onPressed: onToggleWatchLater,
                    icon: Icon(
                      watchLater
                          ? Icons.watch_later_rounded
                          : Icons.watch_later_outlined,
                      size: 20,
                    ),
                  ),
                if (onOpenInBubble != null)
                  IconButton(
                    tooltip: '在气泡中打开',
                    onPressed: onOpenInBubble,
                    icon: const Icon(Icons.bubble_chart_outlined, size: 20),
                  ),
                IconButton(
                  key: const ValueKey('novel_reader_search_btn'),
                  tooltip: '搜索正文',
                  onPressed: onSearch,
                  icon: const Icon(Icons.search_rounded, size: 20),
                ),
                PopupMenuButton<String>(
                  key: const ValueKey('novel_reader_more_btn'),
                  tooltip: '更多与导出',
                  onSelected: (value) {
                    switch (value) {
                      case 'bookmark':
                        onAddBookmark();
                      case 'series':
                        onOpenSeriesToc?.call();
                      case 'export_txt_file':
                        onExportTxt?.call();
                      case 'merge_studio':
                        onOpenMergeStudio?.call();
                      case 'copy_txt':
                        onCopyTxt();
                      case 'copy_md':
                        onCopyMarkdown();
                      case 'open_author':
                        onOpenAuthor?.call();
                    }
                  },
                  itemBuilder: (context) => [
                    const PopupMenuItem(
                      value: 'bookmark',
                      child: ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(Icons.bookmark_add_outlined, size: 18),
                        title: Text('在此处添加书签'),
                      ),
                    ),
                    if (onOpenSeriesToc != null)
                      const PopupMenuItem(
                        value: 'series',
                        child: ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            Icons.collections_bookmark_outlined,
                            size: 18,
                          ),
                          title: Text('查看系列目录'),
                        ),
                      ),
                    if (onExportTxt != null)
                      const PopupMenuItem(
                        value: 'export_txt_file',
                        child: ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(Icons.save_alt_rounded, size: 18),
                          title: Text('导出本地 TXT 文件'),
                        ),
                      ),
                    if (onOpenMergeStudio != null)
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
                      value: 'copy_txt',
                      child: ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(Icons.copy_rounded, size: 18),
                        title: Text('复制纯文本全文 (TXT)'),
                      ),
                    ),
                    const PopupMenuItem(
                      value: 'copy_md',
                      child: ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(Icons.description_outlined, size: 18),
                        title: Text('复制 Markdown 全文'),
                      ),
                    ),
                    if (onOpenAuthor != null)
                      const PopupMenuItem(
                        value: 'open_author',
                        child: ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(Icons.person_outline_rounded, size: 18),
                          title: Text('打开作者主页'),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 沉浸式底部控制栏：快捷胶囊 + 进度条/上下章 + 目录/搜索/朗读/排版四大入口。
class NovelReaderBottomBar extends StatelessWidget {
  const NovelReaderBottomBar({
    super.key,
    required this.visible,
    required this.paperColor,
    required this.progress,
    required this.progressLabel,
    required this.isDarkPaper,
    required this.autoScrolling,
    required this.ttsActive,
    required this.imageCount,
    required this.onScrubProgress,
    required this.onOpenToc,
    required this.onOpenSearch,
    required this.onToggleTts,
    required this.onOpenTypography,
    required this.onToggleAutoScroll,
    required this.onToggleDayNight,
    required this.onAddBookmark,
    this.onPrevChapter,
    this.onNextChapter,
  });

  final bool visible;
  final Color paperColor;
  final double progress;
  final String progressLabel;
  final bool isDarkPaper;
  final bool autoScrolling;
  final bool ttsActive;
  final int imageCount;
  final ValueChanged<double> onScrubProgress;
  final VoidCallback onOpenToc;
  final VoidCallback onOpenSearch;
  final VoidCallback onToggleTts;
  final VoidCallback onOpenTypography;
  final VoidCallback onToggleAutoScroll;
  final VoidCallback onToggleDayNight;
  final VoidCallback onAddBookmark;
  final VoidCallback? onPrevChapter;
  final VoidCallback? onNextChapter;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bottomPad = MediaQuery.paddingOf(context).bottom;
    final surface = Color.alphaBlend(
      scheme.surfaceContainerHigh.withValues(alpha: 0.94),
      paperColor,
    );

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(0, 1.25),
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      child: AnimatedOpacity(
        opacity: visible ? 1 : 0,
        duration: const Duration(milliseconds: 180),
        child: IgnorePointer(
          ignoring: !visible,
          child: Padding(
            padding: EdgeInsets.fromLTRB(12, 0, 12, bottomPad + 10),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _QuickPillButton(
                      icon: autoScrolling
                          ? Icons.pause_circle_outline_rounded
                          : Icons.slow_motion_video_rounded,
                      label: autoScrolling ? '停止滚屏' : '自动滚屏',
                      active: autoScrolling,
                      surface: surface,
                      onPressed: onToggleAutoScroll,
                    ),
                    _QuickPillButton(
                      icon: Icons.bookmark_add_outlined,
                      label: '书签',
                      active: false,
                      surface: surface,
                      onPressed: onAddBookmark,
                    ),
                    _QuickPillButton(
                      icon: isDarkPaper
                          ? Icons.light_mode_rounded
                          : Icons.dark_mode_rounded,
                      label: isDarkPaper ? '日间' : '夜间',
                      active: false,
                      surface: surface,
                      onPressed: onToggleDayNight,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Material(
                  color: surface,
                  elevation: 3,
                  borderRadius: BorderRadius.circular(20),
                  clipBehavior: Clip.antiAlias,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(
                          children: [
                            TextButton(
                              onPressed: onPrevChapter,
                              child: const Text('上一章'),
                            ),
                            Expanded(
                              child: Slider(
                                value: progress.clamp(0.0, 1.0),
                                onChanged: onScrubProgress,
                              ),
                            ),
                            TextButton(
                              onPressed: onNextChapter,
                              child: const Text('下一章'),
                            ),
                          ],
                        ),
                        Padding(
                          padding: const EdgeInsets.only(bottom: 4),
                          child: Text(
                            imageCount > 0
                                ? '$progressLabel · 含 $imageCount 张插图'
                                : progressLabel,
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                        ),
                        Row(
                          children: [
                            _ActionTile(
                              key: const ValueKey('novel_reader_toc_btn'),
                              icon: Icons.format_list_bulleted_rounded,
                              label: '目录',
                              onTap: onOpenToc,
                            ),
                            _ActionTile(
                              icon: Icons.search_rounded,
                              label: '搜索',
                              onTap: onOpenSearch,
                            ),
                            _ActionTile(
                              key: const ValueKey('novel_reader_tts_btn'),
                              icon: ttsActive
                                  ? Icons.record_voice_over_rounded
                                  : Icons.record_voice_over_outlined,
                              label: '朗读',
                              active: ttsActive,
                              onTap: onToggleTts,
                            ),
                            _ActionTile(
                              key: const ValueKey('novel_reader_typography_btn'),
                              icon: Icons.tune_rounded,
                              label: '排版',
                              onTap: onOpenTypography,
                            ),
                          ],
                        ),
                      ],
                    ),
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

class _QuickPillButton extends StatelessWidget {
  const _QuickPillButton({
    required this.icon,
    required this.label,
    required this.active,
    required this.surface,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final bool active;
  final Color surface;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: active ? scheme.primaryContainer : surface,
      elevation: 2,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onPressed,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 16,
                color: active ? scheme.onPrimaryContainer : scheme.onSurface,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: active ? scheme.onPrimaryContainer : scheme.onSurface,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({
    super.key,
    required this.icon,
    required this.label,
    required this.onTap,
    this.active = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final color = active ? scheme.primary : scheme.onSurface;
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 22, color: color),
              const SizedBox(height: 3),
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: color,
                  fontWeight: active ? FontWeight.w700 : null,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 沉浸态底部/顶部常驻微弱信息条（对齐 Night Reader 页首页尾：章名 + 进度 + 阅读模式）。
class NovelReaderAmbientBar extends StatelessWidget {
  const NovelReaderAmbientBar({
    super.key,
    required this.leftText,
    required this.rightText,
    required this.inkColor,
    required this.isTop,
    required this.onTap,
  });

  final String leftText;
  final String rightText;
  final Color inkColor;
  final bool isTop;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final pad = MediaQuery.paddingOf(context);
    final infoColor = inkColor.withValues(alpha: 0.48);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          18,
          isTop ? pad.top + 6 : 4,
          18,
          isTop ? 4 : pad.bottom + 6,
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                leftText,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(
                  context,
                ).textTheme.labelSmall?.copyWith(color: infoColor),
              ),
            ),
            const SizedBox(width: 12),
            Text(
              rightText,
              style: Theme.of(
                context,
              ).textTheme.labelSmall?.copyWith(color: infoColor),
            ),
          ],
        ),
      ),
    );
  }
}
