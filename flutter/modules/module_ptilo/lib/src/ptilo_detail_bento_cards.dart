import 'package:flutter/material.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../i18n/strings.g.dart';
import 'ptilo_async_image.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_detail_bento_sections.dart';
export 'ptilo_detail_spatial_dock.dart';

/// CMP 基线 `作品详情` 顶部标题条（用于侧栏 46a-d 与圆顶 47d）。
class PtiloDetailPaneHeaderBar extends StatelessWidget {
  const PtiloDetailPaneHeaderBar({
    super.key,
    required this.title,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.sidebarPinned,
    required this.onChangeStyle,
    this.onTogglePinned,
    this.onPinToBubble,
    this.onClose,
    this.isNovel = false,
  });

  final String title;
  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final bool sidebarPinned;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback? onTogglePinned;
  final VoidCallback? onPinToBubble;
  final VoidCallback? onClose;
  final bool isNovel;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      color: scheme.surfaceContainerLow,
      child: Row(
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: isNovel
                  ? scheme.tertiaryContainer
                  : scheme.primaryContainer,
              borderRadius: BorderRadius.circular(10),
            ),
            alignment: Alignment.center,
            child: Icon(
              isNovel ? Icons.menu_book_rounded : Icons.article_rounded,
              size: 16,
              color: isNovel
                  ? scheme.onTertiaryContainer
                  : scheme.onPrimaryContainer,
            ),
          ),
          const SizedBox(width: 8),
          Text(
            title,
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(fontWeight: FontWeight.w700),
          ),
          const Spacer(),
          if (presentationStyle == PtiloDetailPresentationStyle.sidePanel &&
              onTogglePinned != null) ...[
            Material(
              color: sidebarPinned
                  ? scheme.primaryContainer
                  : scheme.tertiaryContainer,
              shape: const StadiumBorder(),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                key: const ValueKey('ptilo_detail_pin_toggle'),
                onTap: onTogglePinned,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        sidebarPinned
                            ? Icons.push_pin_rounded
                            : Icons.push_pin_outlined,
                        size: 14,
                        color: sidebarPinned
                            ? scheme.onPrimaryContainer
                            : scheme.onTertiaryContainer,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        sidebarPinned ? '已固定' : '悬浮',
                        style: Theme.of(context).textTheme.labelMedium
                            ?.copyWith(
                              color: sidebarPinned
                                  ? scheme.onPrimaryContainer
                                  : scheme.onTertiaryContainer,
                              fontWeight: FontWeight.w600,
                            ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
          ],
          if (onPinToBubble != null) ...[
            IconButton.filledTonal(
              key: const ValueKey('ptilo_detail_pop_out_bubble_btn'),
              tooltip: isNovel ? '挂入阅读气泡栏' : '转为悬浮气泡',
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 34, height: 34),
              onPressed: onPinToBubble,
              icon: const Icon(Icons.picture_in_picture_alt_rounded, size: 17),
            ),
            const SizedBox(width: 6),
          ],
          PtiloDetailStyleSwitcher(
            presentationStyle: presentationStyle,
            sidebarSide: sidebarSide,
            onChangeStyle: onChangeStyle,
          ),
          if (onClose != null &&
              presentationStyle != PtiloDetailPresentationStyle.sidePanel) ...[
            const SizedBox(width: 6),
            IconButton.filledTonal(
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 34, height: 34),
              onPressed: onClose,
              icon: const Icon(Icons.close_rounded, size: 17),
            ),
          ],
        ],
      ),
    );
  }
}

/// CMP 基线多图缩略图胶囊底座（46a / 47a / 47c / 47d）：
/// 缩略圆方卡 + 圆形 `1/3` 计数徽章 + 多页图标。
class PtiloDetailThumbnailDockPill extends StatelessWidget {
  const PtiloDetailThumbnailDockPill({
    super.key,
    required this.pageCount,
    required this.activePage,
    required this.pageUrls,
    required this.artwork,
    required this.client,
    required this.onSelectPage,
  });

  final int pageCount;
  final int activePage;
  final List<String> pageUrls;
  final PtiloArtworkItem artwork;
  final PtiloCoreClient client;
  final ValueChanged<int> onSelectPage;

  static const _fallbackTints = [
    Color(0xFFDDE5D2),
    Color(0xFFBFE9EE),
    Color(0xFFCDE9A3),
    Color(0xFFD8E6C5),
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final visibleCount = pageCount.clamp(1, 6);
    return Material(
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
      shape: const StadiumBorder(),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < visibleCount; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              GestureDetector(
                onTap: () => onSelectPage(i),
                child: AnimatedContainer(
                  duration: VenireMotion.fastEffects,
                  curve: VenireMotion.standardSpatialCurve,
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: _fallbackTints[i % _fallbackTints.length],
                    borderRadius: BorderRadius.circular(
                      i == activePage ? 11 : 18,
                    ),
                    border: i == activePage
                        ? Border.all(color: scheme.primary, width: 2.2)
                        : null,
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: i < pageUrls.length && pageUrls[i].isNotEmpty
                      ? PtiloAsyncImage(
                          url: pageUrls[i],
                          client: client,
                          fit: BoxFit.cover,
                          fallbackTopColor:
                              _fallbackTints[i % _fallbackTints.length],
                          fallbackBottomColor:
                              _fallbackTints[i % _fallbackTints.length],
                        )
                      : null,
                ),
              ),
            ],
            const SizedBox(width: 8),
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                shape: BoxShape.circle,
              ),
              alignment: Alignment.center,
              child: Text(
                '${activePage + 1}/$pageCount',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: scheme.onPrimaryContainer,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Icon(Icons.style_rounded, size: 16, color: scheme.onSurfaceVariant),
          ],
        ),
      ),
    );
  }
}


/// - 多图：胶囊缩略图条 + 「展图」复位按钮；
/// - 单图：40dp 封面缩略图 + 标题 + 作者 · 点击恢复原图 + 「恢复」胶囊。
class PtiloDetailThumbnailDockBar extends StatelessWidget {
  const PtiloDetailThumbnailDockBar({
    super.key,
    required this.artwork,
    required this.pageCount,
    required this.activePage,
    required this.pageUrls,
    required this.client,
    required this.onSelectPage,
    required this.onRestoreToFull,
  });

  final PtiloArtworkItem artwork;
  final int pageCount;
  final int activePage;
  final List<String> pageUrls;
  final PtiloCoreClient client;
  final ValueChanged<int> onSelectPage;
  final VoidCallback onRestoreToFull;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final theme = Theme.of(context);
    if (pageCount > 1) {
      return Row(
        key: const ValueKey('ptilo_detail_top_thumbnail_dock'),
        children: [
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: PtiloDetailThumbnailDockPill(
                pageCount: pageCount,
                activePage: activePage,
                pageUrls: pageUrls,
                artwork: artwork,
                client: client,
                onSelectPage: onSelectPage,
              ),
            ),
          ),
          const SizedBox(width: 8),
          FilledButton.tonal(
            onPressed: onRestoreToFull,
            style: FilledButton.styleFrom(
              backgroundColor: scheme.primaryContainer,
              foregroundColor: scheme.onPrimaryContainer,
              minimumSize: const Size(0, 40),
              shape: const StadiumBorder(),
              padding: const EdgeInsets.symmetric(horizontal: 14),
            ),
            child: const Text('展图'),
          ),
        ],
      );
    }
    final thumbUrl = pageUrls.isNotEmpty && pageUrls.first.isNotEmpty
        ? pageUrls.first
        : artwork.previewUrl;
    final title = artwork.title.trim().isEmpty
        ? context.t.ptilo.detail_untitled
        : artwork.title.trim();
    final author = artwork.artistName.trim().isEmpty
        ? context.t.ptilo.artist_homepage
        : artwork.artistName.trim();
    return Material(
      key: const ValueKey('ptilo_detail_top_thumbnail_dock'),
      color: scheme.surfaceContainer,
      shape: StadiumBorder(
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.24)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onRestoreToFull,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: SizedBox(
                  width: 40,
                  height: 40,
                  child: thumbUrl.isNotEmpty
                      ? PtiloAsyncImage(
                          url: thumbUrl,
                          client: client,
                          fit: BoxFit.cover,
                          fallbackTopColor: scheme.surfaceContainerHigh,
                          fallbackBottomColor: scheme.surfaceContainer,
                        )
                      : ColoredBox(color: scheme.surfaceContainerHigh),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      '$author · 点击恢复原图',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '恢复',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: scheme.onPrimaryContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 1:1 复刻 CMP `SpatialGestureActionDock`：
/// - 顶部居中可变形拖动手柄（36dp ↔ 44dp，展开态主色高亮）；
/// - 左侧独立色调胶囊：「作者·推荐 ›」↔「‹ 收起侧栏」（M3E 圆角形变 + 箭头旋转）；
/// - 右侧相连双段胶囊（M3E Connected Capsule Pair）：「阅读」+「更多 ⌃ / 收起 ⌄」。
class PtiloDetailQuickStripRow extends StatelessWidget {
  const PtiloDetailQuickStripRow({
    super.key,
    required this.onOpenArtist,
    required this.onOpenReader,
    this.onMore,
    this.onToggleExpand,
    this.moreMenuBuilder,
    this.moreMenuItemsBuilder,
    this.onSelectMoreAction,
    this.showDragHandle = true,
    this.isSideDrawerOpen = false,
    this.isExpanded = false,
  });

  final VoidCallback onOpenArtist;
  final VoidCallback onOpenReader;
  final VoidCallback? onMore;
  final VoidCallback? onToggleExpand;
  final PopupMenuItemBuilder<String>? moreMenuBuilder;
  final List<VenireMoreMenuItem> Function(BuildContext context)?
  moreMenuItemsBuilder;
  final ValueChanged<String>? onSelectMoreAction;
  final bool showDragHandle;
  final bool isSideDrawerOpen;
  final bool isExpanded;

  @override
  Widget build(BuildContext context) {
    final l10n = context.t.ptilo;
    final scheme = Theme.of(context).colorScheme;
    final textStyle = Theme.of(context).textTheme.labelMedium?.copyWith(
      fontWeight: FontWeight.w700,
    );
    final more = moreMenuItemsBuilder != null
        ? VenireMoreMenuButton(
            key: const ValueKey('ptilo_detail_more_menu'),
            tooltip: l10n.more_actions,
            itemsBuilder: moreMenuItemsBuilder!,
            size: 32,
          )
        : moreMenuBuilder != null
        ? PopupMenuButton<String>(
            key: const ValueKey('ptilo_detail_more_menu'),
            tooltip: l10n.more_actions,
            onSelected: onSelectMoreAction,
            itemBuilder: moreMenuBuilder!,
          )
        : onMore != null
        ? IconButton.filledTonal(
            onPressed: onMore,
            tooltip: l10n.more_actions,
            icon: const Icon(Icons.more_horiz),
          )
        : null;

    final authorBg = isSideDrawerOpen
        ? scheme.primaryContainer
        : scheme.secondaryContainer;
    final authorFg = isSideDrawerOpen
        ? scheme.onPrimaryContainer
        : scheme.onSecondaryContainer;

    final expandBg = isExpanded
        ? scheme.tertiaryContainer
        : scheme.surfaceContainerHigh;
    final expandFg = isExpanded
        ? scheme.onTertiaryContainer
        : scheme.onSurfaceVariant;

    Widget handle = AnimatedContainer(
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.standardSpatialCurve,
      width: isExpanded ? 44 : 36,
      height: 4,
      decoration: BoxDecoration(
        color: isExpanded
            ? scheme.primary.withValues(alpha: 0.72)
            : scheme.outlineVariant.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(99),
      ),
    );

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showDragHandle)
          SizedBox(
            height: 20,
            child: onToggleExpand == null
                ? Center(child: handle)
                : Tooltip(
                    message: l10n.detail_toggle_panels,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(99),
                      onTap: onToggleExpand,
                      child: Center(child: handle),
                    ),
                  ),
          ),
        Padding(
          padding: const EdgeInsets.only(bottom: 4),
          child: Row(
            children: [
              // 左侧独立色调胶囊：「作者·推荐 ›」↔「‹ 收起侧栏」
              Flexible(
                child: AnimatedContainer(
                  duration: VenireMotion.fastEffects,
                  curve: VenireMotion.standardSpatialCurve,
                  decoration: BoxDecoration(
                    color: authorBg,
                    borderRadius: BorderRadius.circular(
                      isSideDrawerOpen ? 12 : 18,
                    ),
                    border: Border.all(
                      color: authorFg.withValues(alpha: 0.10),
                    ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: onOpenArtist,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(10, 6, 8, 6),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (isSideDrawerOpen)
                            Icon(
                              Icons.chevron_left_rounded,
                              size: 15,
                              color: authorFg,
                            )
                          else
                            Icon(
                              Icons.person_rounded,
                              size: 14,
                              color: authorFg,
                            ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              isSideDrawerOpen
                                  ? '收起侧栏'
                                  : l10n.detail_artist_related,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textStyle?.copyWith(color: authorFg),
                            ),
                          ),
                          const SizedBox(width: 2),
                          if (!isSideDrawerOpen)
                            Icon(
                              Icons.chevron_right_rounded,
                              size: 15,
                              color: authorFg.withValues(alpha: 0.85),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              const Spacer(),
              // 右侧 M3E 相连双段胶囊：「阅读」+「更多 ⌃ / 收起 ⌄」
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Material(
                    color: scheme.primaryContainer,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.only(
                        topLeft: const Radius.circular(18),
                        bottomLeft: const Radius.circular(18),
                        topRight: Radius.circular(
                          onToggleExpand != null ? 6 : 18,
                        ),
                        bottomRight: Radius.circular(
                          onToggleExpand != null ? 6 : 18,
                        ),
                      ),
                      side: BorderSide(
                        color: scheme.onPrimaryContainer.withValues(
                          alpha: 0.08,
                        ),
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: onOpenReader,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(11, 6, 10, 6),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.menu_book_rounded,
                              size: 14,
                              color: scheme.onPrimaryContainer,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              l10n.detail_read,
                              maxLines: 1,
                              style: textStyle?.copyWith(
                                color: scheme.onPrimaryContainer,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  if (onToggleExpand != null) ...[
                    const SizedBox(width: 2),
                    Material(
                      key: const ValueKey('ptilo_detail_expand_toggle_segment'),
                      color: expandBg,
                      shape: RoundedRectangleBorder(
                        borderRadius: const BorderRadius.only(
                          topLeft: Radius.circular(6),
                          bottomLeft: Radius.circular(6),
                          topRight: Radius.circular(18),
                          bottomRight: Radius.circular(18),
                        ),
                        side: BorderSide(
                          color: expandFg.withValues(alpha: 0.08),
                        ),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: onToggleExpand,
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(10, 6, 8, 6),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                isExpanded ? l10n.collapse : '更多',
                                maxLines: 1,
                                style: textStyle?.copyWith(color: expandFg),
                              ),
                              const SizedBox(width: 2),
                              AnimatedRotation(
                                turns: isExpanded ? 0.5 : 0.0,
                                duration: VenireMotion.fastEffects,
                                curve: VenireMotion.standardSpatialCurve,
                                child: Icon(
                                  Icons.keyboard_arrow_up_rounded,
                                  size: 15,
                                  color: expandFg.withValues(alpha: 0.85),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
              if (more != null) ...[const SizedBox(width: 4), more],
            ],
          ),
        ),
      ],
    );
  }
}

/// 1:1 复刻 CMP `SpatialActionAndHeroBlock`：
/// - 标题优先占自然宽度（最多 2 行），短标题时作者胶囊同行紧凑排布，长标题时作者自动让位换行；
/// - 作者胶囊悬停时背景 tonal 加深且右箭头平滑右移 3dp；
/// - 关注按钮与收藏按钮均采用 M3E 形状形变（圆角方形 ↔ 全圆胶囊）与自适应尺寸（48 / 44 / 40dp）；
/// - 收藏时播放心形弹性缩放动效。
class PtiloDetailIdentityActionCard extends StatefulWidget {
  const PtiloDetailIdentityActionCard({
    super.key,
    required this.artwork,
    required this.controller,
    required this.isBookmarked,
    required this.isKept,
    required this.isFollowed,
    required this.onOpenArtist,
    required this.onToggleFollow,
    required this.onDownload,
    required this.onToggleBookmark,
    required this.onToggleKeep,
    required this.onOpenReader,
    this.isWatchLater = false,
    this.onToggleWatchLater,
    this.showCompactHeader = true,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final bool isBookmarked, isKept, isFollowed, isWatchLater;
  final bool showCompactHeader;
  final VoidCallback onOpenArtist,
      onToggleFollow,
      onDownload,
      onToggleBookmark,
      onToggleKeep,
      onOpenReader;
  final VoidCallback? onToggleWatchLater;

  @override
  State<PtiloDetailIdentityActionCard> createState() =>
      _PtiloDetailIdentityActionCardState();
}

class _PtiloDetailIdentityActionCardState
    extends State<PtiloDetailIdentityActionCard>
    with SingleTickerProviderStateMixin {
  bool _authorHovered = false;
  late final AnimationController _heartBounce;
  late final Animation<double> _heartScale;

  @override
  void initState() {
    super.initState();
    _heartBounce = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 260),
    );
    _heartScale = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 0.80), weight: 20),
      TweenSequenceItem(tween: Tween(begin: 0.80, end: 1.24), weight: 40),
      TweenSequenceItem(tween: Tween(begin: 1.24, end: 1.0), weight: 40),
    ]).animate(CurvedAnimation(parent: _heartBounce, curve: Curves.easeOut));
  }

  @override
  void didUpdateWidget(covariant PtiloDetailIdentityActionCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isBookmarked && !oldWidget.isBookmarked) {
      _heartBounce.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _heartBounce.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.t.ptilo;
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final artwork = widget.artwork;
    final controller = widget.controller;
    final title = artwork.displayTitle(
      controller.translationStyle,
      controller.translationEnabled,
    );
    final author = artwork.artistName.trim();
    const target = MaterialTapTargetSize.shrinkWrap;

    Widget action(
      IconData icon,
      String label,
      VoidCallback onPressed, {
      bool? selected,
      required double size,
      bool morphCircleWhenSelected = false,
      Widget? customIcon,
    }) {
      final isSelected = selected == true;
      final radius = morphCircleWhenSelected
          ? (isSelected ? size / 2 : 14.0)
          : 14.0;
      return AnimatedContainer(
        duration: VenireMotion.fastEffects,
        curve: VenireMotion.standardSpatialCurve,
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: isSelected
              ? scheme.tertiaryContainer
              : scheme.secondaryContainer,
          borderRadius: BorderRadius.circular(radius),
        ),
        clipBehavior: Clip.antiAlias,
        child: Tooltip(
          message: label,
          child: InkWell(
            onTap: onPressed,
            child: Center(
              child:
                  customIcon ??
                  Icon(
                    icon,
                    size: size >= 46 ? 20 : 18,
                    color: isSelected
                        ? scheme.onTertiaryContainer
                        : scheme.onSecondaryContainer,
                  ),
            ),
          ),
        ),
      );
    }

    return DetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (widget.showCompactHeader) ...[
            SelectionArea(
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    title.trim().isEmpty ? l10n.detail_untitled : title,
                    key: const ValueKey('ptilo_detail_artwork_title'),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  MouseRegion(
                    onEnter: (_) => setState(() => _authorHovered = true),
                    onExit: (_) => setState(() => _authorHovered = false),
                    child: FilledButton.tonal(
                      key: const ValueKey('ptilo_detail_author_pill'),
                      onPressed: widget.onOpenArtist,
                      style: FilledButton.styleFrom(
                        backgroundColor: _authorHovered
                            ? scheme.surfaceContainerHighest
                            : scheme.surfaceContainer,
                        foregroundColor: scheme.primary,
                        minimumSize: const Size(0, 34),
                        tapTargetSize: target,
                        shape: const StadiumBorder(),
                        padding: const EdgeInsets.fromLTRB(5, 4, 8, 4),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          PtiloAvatarImage(
                            url: artwork.authorAvatarUrl,
                            name: author,
                            client: controller.client,
                            size: 26,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              author.isEmpty ? l10n.artist_homepage : author,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          AnimatedPadding(
                            duration: VenireMotion.fastEffects,
                            curve: VenireMotion.standardSpatialCurve,
                            padding: EdgeInsets.only(
                              left: _authorHovered ? 3 : 0,
                            ),
                            child: Icon(
                              Icons.chevron_right_rounded,
                              size: 16,
                              color: _authorHovered
                                  ? scheme.primary
                                  : scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  FilledButton.tonal(
                    onPressed: widget.onToggleFollow,
                    style: FilledButton.styleFrom(
                      backgroundColor: widget.isFollowed
                          ? scheme.tertiaryContainer
                          : scheme.primaryContainer,
                      foregroundColor: widget.isFollowed
                          ? scheme.onTertiaryContainer
                          : scheme.onPrimaryContainer,
                      shape: widget.isFollowed
                          ? const StadiumBorder()
                          : RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                      minimumSize: const Size(0, 32),
                      tapTargetSize: target,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                    child: Text(
                      widget.isFollowed
                          ? '${l10n.following} ✓'
                          : '+ ${l10n.detail_follow}',
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
          ],
          LayoutBuilder(
            builder: (context, constraints) {
              // 按可用宽度连续分级缩放收藏/操作按钮（>=320 → 48, 260..320 → 44, <260 → 40）
              final size = constraints.maxWidth >= 320
                  ? 48.0
                  : constraints.maxWidth >= 260
                  ? 44.0
                  : 40.0;
              return Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  action(
                    Icons.download_rounded,
                    l10n.download_original,
                    widget.onDownload,
                    size: size,
                  ),
                  action(
                    widget.isBookmarked
                        ? Icons.favorite_rounded
                        : Icons.favorite_border_rounded,
                    widget.isBookmarked ? l10n.remove_bookmark : l10n.bookmark,
                    () {
                      if (!widget.isBookmarked) {
                        _heartBounce.forward(from: 0);
                      }
                      widget.onToggleBookmark();
                    },
                    size: size,
                    selected: widget.isBookmarked,
                    morphCircleWhenSelected: true,
                    customIcon: ScaleTransition(
                      scale: _heartScale,
                      child: Icon(
                        widget.isBookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: size >= 46 ? 20 : 18,
                        color: widget.isBookmarked
                            ? scheme.onTertiaryContainer
                            : scheme.onSecondaryContainer,
                      ),
                    ),
                  ),
                  if (widget.onToggleWatchLater != null)
                    action(
                      Icons.schedule_rounded,
                      l10n.watch_later,
                      widget.onToggleWatchLater!,
                      size: size,
                      selected: widget.isWatchLater,
                      morphCircleWhenSelected: true,
                    ),
                  action(
                    widget.isKept
                        ? Icons.bookmark_rounded
                        : Icons.bookmark_border_rounded,
                    l10n.keep,
                    widget.onToggleKeep,
                    size: size,
                    selected: widget.isKept,
                    morphCircleWhenSelected: true,
                  ),
                  action(
                    Icons.menu_book_rounded,
                    l10n.detail_read,
                    widget.onOpenReader,
                    size: size,
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

/// 居中悬浮详情页（47a / 47b）右侧顶栏迷你标题条。
class PtiloDetailFloatingTopMiniHeader extends StatelessWidget {
  const PtiloDetailFloatingTopMiniHeader({
    super.key,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
    this.onPinToBubble,
    required this.onClose,
  });

  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback? onPinToBubble;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Flexible(
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: scheme.surfaceContainerHigh,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              context.t.ptilo.detail_title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ),
        const Spacer(),
        if (onPinToBubble != null) ...[
          IconButton.filledTonal(
            key: const ValueKey('ptilo_detail_pop_out_bubble_btn'),
            tooltip: '转为悬浮气泡',
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 34, height: 34),
            onPressed: onPinToBubble,
            icon: const Icon(Icons.picture_in_picture_alt_rounded, size: 17),
          ),
          const SizedBox(width: 6),
        ],
        PtiloDetailStyleSwitcher(
          presentationStyle: presentationStyle,
          sidebarSide: sidebarSide,
          onChangeStyle: onChangeStyle,
        ),
        const SizedBox(width: 6),
        IconButton.filledTonal(
          visualDensity: VisualDensity.compact,
          constraints: const BoxConstraints.tightFor(width: 34, height: 34),
          onPressed: onClose,
          icon: const Icon(Icons.arrow_forward_rounded, size: 17),
        ),
      ],
    );
  }
}
