import 'dart:io' show Platform;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// M3E Expressive 动效曲线（Emphasized Decelerate + Spatial Spring）。
const Curve _kExpressiveSpatial = Cubic(0.22, 1.0, 0.36, 1.0);
const Curve _kExpressiveEffects = Cubic(0.05, 0.7, 0.1, 1.0);

/// M3E 交互式微变形徽章按钮（按压时圆角从 18 -> 12 平滑形变，对齐 CMP `rememberRoleMorphShape`）。
class _ExpressiveMorphBadge extends StatefulWidget {
  const _ExpressiveMorphBadge({
    super.key,
    required this.tooltip,
    required this.backgroundColor,
    required this.foregroundColor,
    required this.icon,
    required this.onTap,
    this.size = 44,
    this.iconSize = 20,
    this.restingRadius = 16,
    this.pressedRadius = 11,
    this.elevation = 8,
  });

  final String tooltip;
  final Color backgroundColor;
  final Color foregroundColor;
  final IconData icon;
  final VoidCallback onTap;
  final double size;
  final double iconSize;
  final double restingRadius;
  final double pressedRadius;
  final double elevation;

  @override
  State<_ExpressiveMorphBadge> createState() => _ExpressiveMorphBadgeState();
}

class _ExpressiveMorphBadgeState extends State<_ExpressiveMorphBadge> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final radius = _pressed ? widget.pressedRadius : widget.restingRadius;
    return Tooltip(
      message: widget.tooltip,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        curve: _kExpressiveSpatial,
        width: widget.size,
        height: widget.size,
        decoration: BoxDecoration(
          color: widget.backgroundColor,
          borderRadius: BorderRadius.circular(radius),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.16),
              blurRadius: widget.elevation * 1.4,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(radius),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: widget.onTap,
            onHighlightChanged: (v) {
              if (_pressed != v) setState(() => _pressed = v);
            },
            child: Center(
              child: Icon(
                widget.icon,
                size: widget.iconSize,
                color: widget.foregroundColor,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// CMP 原版 + Material 3 Expressive 紧凑左上角返回与标题浮岛（非通栏顶栏，零遮挡正文）。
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

  bool get _needsMacTrafficLightInset =>
      !kIsWeb && !reserveTopTrailingSpace && Platform.isMacOS;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final topPad = MediaQuery.paddingOf(context).top;
    final subtitle = [
      if ((authorName ?? '').trim().isNotEmpty) authorName!.trim(),
      if ((seriesTitle ?? '').trim().isNotEmpty) seriesTitle!.trim(),
    ].join(' · ');

    final startInset = _needsMacTrafficLightInset ? 74.0 : 16.0;
    final topInset = topPad + (_needsMacTrafficLightInset ? 10.0 : 12.0);
    final endInset = reserveTopTrailingSpace ? 156.0 : 16.0;

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(0, -0.6),
      duration: const Duration(milliseconds: 260),
      curve: _kExpressiveSpatial,
      child: AnimatedScale(
        scale: visible ? 1.0 : 0.94,
        alignment: Alignment.topLeft,
        duration: const Duration(milliseconds: 220),
        curve: _kExpressiveSpatial,
        child: AnimatedOpacity(
          opacity: visible ? 1 : 0,
          duration: const Duration(milliseconds: 180),
          curve: _kExpressiveEffects,
          child: IgnorePointer(
            ignoring: !visible,
            child: Padding(
              padding: EdgeInsets.fromLTRB(startInset, topInset, endInset, 0),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (!reserveTopTrailingSpace && canPop) ...[
                    _ExpressiveMorphBadge(
                      key: const ValueKey('novel_reader_back_btn'),
                      tooltip: '返回',
                      backgroundColor: scheme.primaryContainer,
                      foregroundColor: scheme.onPrimaryContainer,
                      icon: Icons.arrow_back_rounded,
                      onTap: onBack,
                    ),
                    const SizedBox(width: 8),
                  ],
                  Flexible(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 340),
                      child: Material(
                        color: scheme.surfaceContainerHigh.withValues(
                          alpha: 0.94,
                        ),
                        elevation: 6,
                        shadowColor: Colors.black.withValues(alpha: 0.22),
                        shape: StadiumBorder(
                          side: BorderSide(
                            color: scheme.outlineVariant.withValues(
                              alpha: 0.34,
                            ),
                          ),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: onOpenSeriesToc ?? onOpenAuthor,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 8,
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  title.isNotEmpty ? title : '小说阅读',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context).textTheme.titleSmall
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
                        ),
                      ),
                    ),
                  ),
                  if (onOpenInBubble != null) ...[
                    const SizedBox(width: 8),
                    _ExpressiveMorphBadge(
                      tooltip: '收起到气泡栏',
                      backgroundColor: scheme.tertiaryContainer,
                      foregroundColor: scheme.onTertiaryContainer,
                      icon: Icons.bubble_chart_outlined,
                      onTap: onOpenInBubble!,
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

/// 宽屏（桌面 / 平板 >= 720dp）右侧留白区悬浮 M3E 纵向工具岛 + 独立变形主 FAB
/// （1:1 对齐 CMP `ReaderFloatingSideRail`）。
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
    final hasAccountActions =
        onToggleBookmark != null ||
        onToggleKeep != null ||
        onToggleWatchLater != null;

    return AnimatedSlide(
      offset: visible ? Offset.zero : const Offset(1.3, 0),
      duration: const Duration(milliseconds: 260),
      curve: _kExpressiveSpatial,
      child: AnimatedOpacity(
        opacity: visible ? 1 : 0,
        duration: const Duration(milliseconds: 180),
        curve: _kExpressiveEffects,
        child: IgnorePointer(
          ignoring: !visible,
          child: Padding(
            padding: const EdgeInsets.only(right: 16, top: 16, bottom: 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Material(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.95),
                  elevation: 10,
                  shadowColor: Colors.black.withValues(alpha: 0.24),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(32),
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.32),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 10,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (onToggleBookmark != null) ...[
                          _RailMorphToggleIcon(
                            tooltip: bookmarked ? '取消收藏' : '收藏',
                            checked: bookmarked,
                            icon: bookmarked
                                ? Icons.favorite_rounded
                                : Icons.favorite_border_rounded,
                            checkedContainer: scheme.tertiaryContainer,
                            checkedContent: scheme.onTertiaryContainer,
                            onTap: onToggleBookmark!,
                          ),
                          const SizedBox(height: 6),
                        ],
                        if (onToggleKeep != null) ...[
                          _RailMorphToggleIcon(
                            tooltip: kept ? '已留存 Keep' : '留存 Keep',
                            checked: kept,
                            icon: kept
                                ? Icons.bookmark_added_rounded
                                : Icons.bookmark_add_outlined,
                            checkedContainer: scheme.primaryContainer,
                            checkedContent: scheme.onPrimaryContainer,
                            onTap: onToggleKeep!,
                          ),
                          const SizedBox(height: 6),
                        ],
                        if (onToggleWatchLater != null) ...[
                          _RailMorphToggleIcon(
                            tooltip: watchLater ? '移出稍后再看' : '加入稍后再看',
                            checked: watchLater,
                            icon: watchLater
                                ? Icons.watch_later_rounded
                                : Icons.watch_later_outlined,
                            checkedContainer: scheme.secondaryContainer,
                            checkedContent: scheme.onSecondaryContainer,
                            onTap: onToggleWatchLater!,
                          ),
                          const SizedBox(height: 6),
                        ],
                        if (hasAccountActions)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 4),
                            child: SizedBox(
                              width: 24,
                              child: Divider(
                                height: 1,
                                color: scheme.outlineVariant.withValues(
                                  alpha: 0.4,
                                ),
                              ),
                            ),
                          ),
                        _RailActionIcon(
                          key: const ValueKey('novel_reader_toc_btn'),
                          tooltip: '目录',
                          icon: Icons.format_list_bulleted_rounded,
                          onTap: onOpenToc,
                        ),
                        if (hasSeries && onOpenSeriesToc != null) ...[
                          const SizedBox(height: 6),
                          _RailActionIcon(
                            tooltip: '系列目录',
                            icon: Icons.collections_bookmark_outlined,
                            onTap: onOpenSeriesToc!,
                          ),
                        ],
                        const SizedBox(height: 6),
                        _RailActionIcon(
                          key: const ValueKey('novel_reader_search_btn'),
                          tooltip: '搜索正文',
                          icon: Icons.search_rounded,
                          onTap: onOpenSearch,
                        ),
                        const SizedBox(height: 6),
                        _RailActionIcon(
                          tooltip: marksCount > 0
                              ? '书签与批注 ($marksCount)'
                              : '书签与批注',
                          icon: Icons.label_outline_rounded,
                          highlighted: marksCount > 0,
                          onTap: onOpenMarks,
                        ),
                        const SizedBox(height: 6),
                        _RailMorphToggleIcon(
                          key: const ValueKey('novel_reader_tts_btn'),
                          tooltip: ttsActive ? '停止朗读' : '听书朗读',
                          checked: ttsActive,
                          icon: Icons.graphic_eq_rounded,
                          checkedContainer: scheme.tertiaryContainer,
                          checkedContent: scheme.onTertiaryContainer,
                          onTap: onToggleTts,
                        ),
                        const SizedBox(height: 6),
                        _RailActionIcon(
                          tooltip: isDarkPaper ? '切换日间主题' : '切换夜间主题',
                          icon: isDarkPaper
                              ? Icons.light_mode_rounded
                              : Icons.dark_mode_rounded,
                          onTap: onToggleDayNight,
                        ),
                        const SizedBox(height: 6),
                        _RailActionIcon(
                          key: const ValueKey('novel_reader_more_btn'),
                          tooltip: '更多操作',
                          icon: Icons.more_horiz_rounded,
                          onTap: onOpenMore,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                _ExpressiveMorphBadge(
                  key: const ValueKey('novel_reader_typography_btn'),
                  tooltip: '排版与主题',
                  backgroundColor: scheme.primary,
                  foregroundColor: scheme.onPrimary,
                  icon: Icons.palette_outlined,
                  size: 54,
                  iconSize: 24,
                  restingRadius: 18,
                  pressedRadius: 12,
                  elevation: 10,
                  onTap: onOpenTypography,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RailActionIcon extends StatelessWidget {
  const _RailActionIcon({
    super.key,
    required this.tooltip,
    required this.icon,
    required this.onTap,
    this.highlighted = false,
  });

  final String tooltip;
  final IconData icon;
  final VoidCallback onTap;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: highlighted ? scheme.secondaryContainer : Colors.transparent,
        shape: const CircleBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            width: 40,
            height: 40,
            child: Icon(
              icon,
              size: 20,
              color: highlighted
                  ? scheme.onSecondaryContainer
                  : scheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class _RailMorphToggleIcon extends StatelessWidget {
  const _RailMorphToggleIcon({
    super.key,
    required this.tooltip,
    required this.checked,
    required this.icon,
    required this.checkedContainer,
    required this.checkedContent,
    required this.onTap,
  });

  final String tooltip;
  final bool checked;
  final IconData icon;
  final Color checkedContainer;
  final Color checkedContent;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final radius = checked ? 12.0 : 20.0;
    return Tooltip(
      message: tooltip,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: _kExpressiveSpatial,
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: checked ? checkedContainer : Colors.transparent,
          borderRadius: BorderRadius.circular(radius),
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(radius),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Center(
              child: Icon(
                icon,
                size: 20,
                color: checked ? checkedContent : scheme.onSurfaceVariant,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 窄屏（手机 < 720dp）底部 M3E Floating Toolbar + 右侧独立主 FAB 组合
/// （1:1 对齐 CMP `ReaderCompactFloatingToolbar`）。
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
            color: scheme.secondaryContainer.withValues(alpha: 0.96),
            elevation: 8,
            shadowColor: Colors.black.withValues(alpha: 0.22),
            shape: const StadiumBorder(),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    key: const ValueKey('novel_reader_toc_btn'),
                    tooltip: '目录',
                    onPressed: onOpenToc,
                    color: scheme.onSecondaryContainer,
                    icon: const Icon(
                      Icons.format_list_bulleted_rounded,
                      size: 20,
                    ),
                  ),
                  IconButton(
                    key: const ValueKey('novel_reader_search_btn'),
                    tooltip: '搜索',
                    onPressed: onOpenSearch,
                    color: scheme.onSecondaryContainer,
                    icon: const Icon(Icons.search_rounded, size: 20),
                  ),
                  _RailMorphToggleIcon(
                    key: const ValueKey('novel_reader_tts_btn'),
                    tooltip: ttsActive ? '停止朗读' : '听书朗读',
                    checked: ttsActive,
                    icon: Icons.graphic_eq_rounded,
                    checkedContainer: scheme.tertiaryContainer,
                    checkedContent: scheme.onTertiaryContainer,
                    onTap: onToggleTts,
                  ),
                  if (onToggleBookmark != null)
                    IconButton(
                      tooltip: bookmarked ? '取消收藏' : '收藏',
                      onPressed: onToggleBookmark,
                      color: scheme.onSecondaryContainer,
                      icon: Icon(
                        bookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: 20,
                      ),
                    ),
                  IconButton(
                    tooltip: isDarkPaper ? '切换日间主题' : '切换夜间主题',
                    onPressed: onToggleDayNight,
                    color: scheme.onSecondaryContainer,
                    icon: Icon(
                      isDarkPaper
                          ? Icons.light_mode_rounded
                          : Icons.dark_mode_rounded,
                      size: 20,
                    ),
                  ),
                  IconButton(
                    key: const ValueKey('novel_reader_more_btn'),
                    tooltip: '更多',
                    onPressed: onOpenMore,
                    color: scheme.onSecondaryContainer,
                    icon: const Icon(Icons.more_horiz_rounded, size: 20),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 10),
          _ExpressiveMorphBadge(
            key: const ValueKey('novel_reader_typography_btn'),
            tooltip: '排版与主题',
            backgroundColor: scheme.primary,
            foregroundColor: scheme.onPrimary,
            icon: Icons.palette_outlined,
            size: 52,
            iconSize: 22,
            restingRadius: 18,
            pressedRadius: 12,
            elevation: 8,
            onTap: onOpenTypography,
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
