import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Material 3 Expressive 紧凑左上角返回与标题浮岛：
/// - 贴齐 16dp 左安全边距（不再对带原生标题栏的 macOS 窗口误加 74dp 空白）；
/// - 左侧使用正宗 `M3EIconButton` 变形方形主容器按钮 + 弹性缩放，右侧衔接高层次标题胶囊与气泡入口。
class NovelFloatingHeaderPill extends StatelessWidget {
  const NovelFloatingHeaderPill({
    super.key,
    required this.visible,
    required this.title,
    required this.reserveTopTrailingSpace,
    required this.canPop,
    required this.onBack,
    this.authorName,
    this.seriesTitle,
    this.onOpenAuthor,
    this.onOpenSeriesToc,
    this.onOpenInBubble,
  });

  final bool visible;
  final String title;
  final String? authorName;
  final String? seriesTitle;
  final bool reserveTopTrailingSpace;
  final bool canPop;
  final VoidCallback onBack;
  final VoidCallback? onOpenAuthor;
  final VoidCallback? onOpenSeriesToc;
  final VoidCallback? onOpenInBubble;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final topPad = MediaQuery.paddingOf(context).top;
    final subtitle = [
      if ((authorName ?? '').trim().isNotEmpty) authorName!.trim(),
      if ((seriesTitle ?? '').trim().isNotEmpty) seriesTitle!.trim(),
    ].join(' · ');

    final endInset = reserveTopTrailingSpace ? 156.0 : 16.0;

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(0, -0.65),
      duration: VenireMotion.defaultEffects,
      curve: VenireMotion.fastSpatialCurve,
      child: AnimatedScale(
        scale: visible ? 1.0 : 0.92,
        alignment: Alignment.topLeft,
        duration: VenireMotion.fastEffects,
        curve: VenireMotion.fastSpatialCurve,
        child: AnimatedOpacity(
          opacity: visible ? 1 : 0,
          duration: VenireMotion.fastEffects,
          curve: Curves.easeOutCubic,
          child: IgnorePointer(
            ignoring: !visible,
            child: Padding(
              padding: EdgeInsets.fromLTRB(16, topPad + 12, endInset, 0),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (!reserveTopTrailingSpace && canPop) ...[
                    DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(18),
                        boxShadow: [
                          BoxShadow(
                            color: scheme.shadow.withValues(alpha: 0.16),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: M3EIconButton(
                        key: const ValueKey('novel_reader_back_btn'),
                        tooltip: '返回',
                        variant: M3EIconButtonVariant.filled,
                        shape: M3EIconButtonShapeVariant.square,
                        size: M3EIconButtonSize.md,
                        icon: const Icon(Icons.arrow_back_rounded),
                        onPressed: onBack,
                      ),
                    ),
                    const SizedBox(width: 10),
                  ],
                  Flexible(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 360),
                      child: Material(
                        color: scheme.surfaceContainerHigh.withValues(
                          alpha: 0.94,
                        ),
                        elevation: 8,
                        shadowColor: scheme.shadow.withValues(alpha: 0.20),
                        shape: StadiumBorder(
                          side: BorderSide(
                            color: scheme.outlineVariant.withValues(
                              alpha: 0.36,
                            ),
                          ),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: onOpenSeriesToc ?? onOpenAuthor,
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(10, 6, 16, 6),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 32,
                                  height: 32,
                                  decoration: BoxDecoration(
                                    color: scheme.secondaryContainer,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  alignment: Alignment.center,
                                  child: Icon(
                                    Icons.menu_book_rounded,
                                    size: 16,
                                    color: scheme.onSecondaryContainer,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Flexible(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(
                                        title.isNotEmpty ? title : '小说阅读',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleSmall
                                            ?.copyWith(
                                              fontWeight: FontWeight.w700,
                                              color: scheme.onSurface,
                                            ),
                                      ),
                                      if (subtitle.isNotEmpty)
                                        Text(
                                          subtitle,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: Theme.of(context)
                                              .textTheme
                                              .labelSmall
                                              ?.copyWith(
                                                color: scheme.onSurfaceVariant,
                                              ),
                                        ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  if (onOpenInBubble != null) ...[
                    const SizedBox(width: 8),
                    M3EIconButton(
                      tooltip: '收起到气泡栏',
                      variant: M3EIconButtonVariant.tonal,
                      shape: M3EIconButtonShapeVariant.round,
                      size: M3EIconButtonSize.md,
                      icon: const Icon(Icons.bubble_chart_outlined),
                      onPressed: onOpenInBubble,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 宽屏（>= 720dp）右侧留白区悬浮 Material 3 Expressive 分组纵向工具岛 + 独立变形主 FAB：
/// - 收藏/Keep/稍后再看独立为纵向 `ConnectedButtonGroup`；
/// - 核心阅读控制（目录/搜索/批注/朗读/日夜/更多）采用 `M3EIconButton` 胶囊浮岛；
/// - 底部独立 56×56 Primary Squircle FAB 直达排版与主题。
class NovelFloatingSideRail extends StatelessWidget {
  const NovelFloatingSideRail({
    super.key,
    required this.visible,
    required this.isDarkPaper,
    required this.bookmarked,
    required this.kept,
    required this.watchLater,
    required this.marksCount,
    required this.ttsActive,
    required this.hasSeries,
    required this.onOpenToc,
    required this.onOpenSearch,
    required this.onOpenMarks,
    required this.onToggleTts,
    required this.onToggleDayNight,
    required this.onOpenTypography,
    required this.onOpenMore,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onToggleWatchLater,
    this.onOpenSeriesToc,
  });

  final bool visible;
  final bool isDarkPaper;
  final bool bookmarked;
  final bool kept;
  final bool watchLater;
  final int marksCount;
  final bool ttsActive;
  final bool hasSeries;
  final VoidCallback onOpenToc;
  final VoidCallback onOpenSearch;
  final VoidCallback onOpenMarks;
  final VoidCallback onToggleTts;
  final VoidCallback onToggleDayNight;
  final VoidCallback onOpenTypography;
  final VoidCallback onOpenMore;
  final VoidCallback? onToggleBookmark;
  final VoidCallback? onToggleKeep;
  final VoidCallback? onToggleWatchLater;
  final VoidCallback? onOpenSeriesToc;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final accountItems = <ConnectedButtonItem>[
      if (onToggleBookmark != null)
        ConnectedButtonItem(
          tooltip: bookmarked ? '取消收藏' : '收藏',
          selected: bookmarked,
          icon: Icon(
            bookmarked
                ? Icons.favorite_rounded
                : Icons.favorite_border_rounded,
          ),
          onPressed: onToggleBookmark,
        ),
      if (onToggleKeep != null)
        ConnectedButtonItem(
          tooltip: kept ? '已留存 Keep' : '留存 Keep',
          selected: kept,
          icon: Icon(
            kept ? Icons.bookmark_added_rounded : Icons.bookmark_add_outlined,
          ),
          onPressed: onToggleKeep,
        ),
      if (onToggleWatchLater != null)
        ConnectedButtonItem(
          tooltip: watchLater ? '移出稍后再看' : '加入稍后再看',
          selected: watchLater,
          icon: Icon(
            watchLater
                ? Icons.watch_later_rounded
                : Icons.watch_later_outlined,
          ),
          onPressed: onToggleWatchLater,
        ),
    ];

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(1.3, 0),
      duration: VenireMotion.defaultEffects,
      curve: VenireMotion.fastSpatialCurve,
      child: AnimatedOpacity(
        opacity: visible ? 1 : 0,
        duration: VenireMotion.fastEffects,
        curve: Curves.easeOutCubic,
        child: IgnorePointer(
          ignoring: !visible,
          child: Padding(
            padding: const EdgeInsets.only(right: 16, top: 16, bottom: 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (accountItems.isNotEmpty) ...[
                  Material(
                    color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
                    elevation: 8,
                    shadowColor: scheme.shadow.withValues(alpha: 0.22),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(28),
                      side: BorderSide(
                        color: scheme.outlineVariant.withValues(alpha: 0.30),
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(6),
                      child: SizedBox(
                        width: 44,
                        child: ConnectedButtonGroup(
                          direction: Axis.vertical,
                          size: ConnectedButtonSize.s,
                          style: ConnectedButtonStyle.tonal,
                          spacing: 3,
                          outerCornerSize: 22,
                          innerCornerSize: 8,
                          selectedCornerSize: 12,
                          items: accountItems,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                Material(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.95),
                  elevation: 10,
                  shadowColor: scheme.shadow.withValues(alpha: 0.24),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(32),
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.32),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 8,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        M3EIconButton(
                          key: const ValueKey('novel_reader_toc_btn'),
                          tooltip: '目录',
                          variant: M3EIconButtonVariant.standard,
                          size: M3EIconButtonSize.sm,
                          icon: const Icon(Icons.format_list_bulleted_rounded),
                          onPressed: onOpenToc,
                        ),
                        if (hasSeries && onOpenSeriesToc != null) ...[
                          const SizedBox(height: 4),
                          M3EIconButton(
                            tooltip: '系列目录',
                            variant: M3EIconButtonVariant.standard,
                            size: M3EIconButtonSize.sm,
                            icon: const Icon(
                              Icons.collections_bookmark_outlined,
                            ),
                            onPressed: onOpenSeriesToc,
                          ),
                        ],
                        const SizedBox(height: 4),
                        M3EIconButton(
                          key: const ValueKey('novel_reader_search_btn'),
                          tooltip: '搜索正文',
                          variant: M3EIconButtonVariant.standard,
                          size: M3EIconButtonSize.sm,
                          icon: const Icon(Icons.search_rounded),
                          onPressed: onOpenSearch,
                        ),
                        const SizedBox(height: 4),
                        M3EIconButton(
                          tooltip: marksCount > 0
                              ? '书签与批注 ($marksCount)'
                              : '书签与批注',
                          variant: marksCount > 0
                              ? M3EIconButtonVariant.tonal
                              : M3EIconButtonVariant.standard,
                          shape: marksCount > 0
                              ? M3EIconButtonShapeVariant.square
                              : M3EIconButtonShapeVariant.round,
                          size: M3EIconButtonSize.sm,
                          icon: const Icon(Icons.label_outline_rounded),
                          onPressed: onOpenMarks,
                        ),
                        const SizedBox(height: 4),
                        M3EIconButton(
                          key: const ValueKey('novel_reader_tts_btn'),
                          tooltip: ttsActive ? '停止朗读' : '听书朗读',
                          variant: ttsActive
                              ? M3EIconButtonVariant.tonal
                              : M3EIconButtonVariant.standard,
                          shape: ttsActive
                              ? M3EIconButtonShapeVariant.square
                              : M3EIconButtonShapeVariant.round,
                          isSelected: ttsActive,
                          size: M3EIconButtonSize.sm,
                          icon: const Icon(Icons.graphic_eq_rounded),
                          onPressed: onToggleTts,
                        ),
                        const SizedBox(height: 4),
                        M3EIconButton(
                          tooltip: isDarkPaper ? '切换日间主题' : '切换夜间主题',
                          variant: M3EIconButtonVariant.standard,
                          size: M3EIconButtonSize.sm,
                          icon: Icon(
                            isDarkPaper
                                ? Icons.light_mode_rounded
                                : Icons.dark_mode_rounded,
                          ),
                          onPressed: onToggleDayNight,
                        ),
                        const SizedBox(height: 4),
                        M3EIconButton(
                          key: const ValueKey('novel_reader_more_btn'),
                          tooltip: '更多操作',
                          variant: M3EIconButtonVariant.standard,
                          size: M3EIconButtonSize.sm,
                          icon: const Icon(Icons.more_horiz_rounded),
                          onPressed: onOpenMore,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [
                      BoxShadow(
                        color: scheme.primary.withValues(alpha: 0.28),
                        blurRadius: 16,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: M3EIconButton(
                    key: const ValueKey('novel_reader_typography_btn'),
                    tooltip: '排版与主题',
                    variant: M3EIconButtonVariant.filled,
                    shape: M3EIconButtonShapeVariant.square,
                    size: M3EIconButtonSize.lg,
                    icon: const Icon(Icons.palette_outlined),
                    onPressed: onOpenTypography,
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

/// 窄屏（< 720dp）底部 Material 3 Expressive Floating Toolbar（ConnectedButtonGroup）+ 独立主色 Squircle FAB。
class NovelCompactFloatingToolbar extends StatelessWidget {
  const NovelCompactFloatingToolbar({
    super.key,
    required this.isDarkPaper,
    required this.bookmarked,
    required this.ttsActive,
    required this.onOpenToc,
    required this.onOpenSearch,
    required this.onToggleTts,
    required this.onToggleDayNight,
    required this.onOpenMore,
    required this.onOpenTypography,
    this.onToggleBookmark,
  });

  final bool isDarkPaper;
  final bool bookmarked;
  final bool ttsActive;
  final VoidCallback onOpenToc;
  final VoidCallback onOpenSearch;
  final VoidCallback onToggleTts;
  final VoidCallback onToggleDayNight;
  final VoidCallback onOpenMore;
  final VoidCallback onOpenTypography;
  final VoidCallback? onToggleBookmark;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Material(
            color: scheme.surfaceContainerHigh.withValues(alpha: 0.96),
            elevation: 8,
            shadowColor: scheme.shadow.withValues(alpha: 0.22),
            shape: StadiumBorder(
              side: BorderSide(
                color: scheme.outlineVariant.withValues(alpha: 0.30),
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(6),
              child: ConnectedButtonGroup(
                size: ConnectedButtonSize.m,
                style: ConnectedButtonStyle.tonal,
                spacing: 3,
                outerCornerSize: 999,
                innerCornerSize: 8,
                selectedCornerSize: 12,
                items: [
                  ConnectedButtonItem(
                    key: const ValueKey('novel_reader_toc_btn'),
                    tooltip: '目录',
                    icon: const Icon(Icons.format_list_bulleted_rounded),
                    onPressed: onOpenToc,
                  ),
                  ConnectedButtonItem(
                    key: const ValueKey('novel_reader_search_btn'),
                    tooltip: '搜索',
                    icon: const Icon(Icons.search_rounded),
                    onPressed: onOpenSearch,
                  ),
                  ConnectedButtonItem(
                    key: const ValueKey('novel_reader_tts_btn'),
                    tooltip: ttsActive ? '停止朗读' : '听书朗读',
                    selected: ttsActive,
                    icon: const Icon(Icons.graphic_eq_rounded),
                    onPressed: onToggleTts,
                  ),
                  if (onToggleBookmark != null)
                    ConnectedButtonItem(
                      tooltip: bookmarked ? '取消收藏' : '收藏',
                      selected: bookmarked,
                      icon: Icon(
                        bookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                      ),
                      onPressed: onToggleBookmark,
                    ),
                  ConnectedButtonItem(
                    tooltip: isDarkPaper ? '切换日间主题' : '切换夜间主题',
                    icon: Icon(
                      isDarkPaper
                          ? Icons.light_mode_rounded
                          : Icons.dark_mode_rounded,
                    ),
                    onPressed: onToggleDayNight,
                  ),
                  ConnectedButtonItem(
                    key: const ValueKey('novel_reader_more_btn'),
                    tooltip: '更多',
                    icon: const Icon(Icons.more_horiz_rounded),
                    onPressed: onOpenMore,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 10),
          DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              boxShadow: [
                BoxShadow(
                  color: scheme.primary.withValues(alpha: 0.28),
                  blurRadius: 14,
                  offset: const Offset(0, 5),
                ),
              ],
            ),
            child: M3EIconButton(
              key: const ValueKey('novel_reader_typography_btn'),
              tooltip: '排版与主题',
              variant: M3EIconButtonVariant.filled,
              shape: M3EIconButtonShapeVariant.square,
              size: M3EIconButtonSize.md,
              icon: const Icon(Icons.palette_outlined),
              onPressed: onOpenTypography,
            ),
          ),
        ],
      ),
    );
  }
}

/// 沉浸态底部/顶部常驻微弱信息条（章名 + 进度 + 阅读模式）。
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
    final infoColor = inkColor.withValues(alpha: 0.50);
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
