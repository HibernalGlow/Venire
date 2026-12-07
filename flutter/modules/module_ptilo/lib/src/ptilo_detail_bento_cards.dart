import 'package:flutter/material.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../i18n/strings.g.dart';
import 'ptilo_async_image.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_detail_bento_sections.dart';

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

/// CMP 基线「作者·推荐 >」+「阅读」+「更多 ⌃」操作条（46a-d / 47c / Mobile 47a-d）。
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

  @override
  Widget build(BuildContext context) {
    final l10n = context.t.ptilo;
    final scheme = Theme.of(context).colorScheme;
    final more = moreMenuItemsBuilder != null
        ? VenireMoreMenuButton(
            key: const ValueKey('ptilo_detail_more_menu'),
            tooltip: l10n.more_actions,
            itemsBuilder: moreMenuItemsBuilder!,
            size: 34,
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
    Widget action({
      required IconData icon,
      required String label,
      required VoidCallback onPressed,
    }) => FilledButton.tonalIcon(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        minimumSize: const Size(0, 34),
        padding: const EdgeInsets.symmetric(horizontal: 9),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
      icon: Icon(icon, size: 16),
      label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
    );
    Widget handle = Container(
      width: 34,
      height: 4,
      decoration: BoxDecoration(
        color: scheme.outlineVariant,
        borderRadius: BorderRadius.circular(99),
      ),
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showDragHandle)
          SizedBox(
            height: 22,
            child: onToggleExpand == null
                ? Center(child: handle)
                : Tooltip(
                    message: l10n.detail_toggle_panels,
                    child: TextButton(
                      onPressed: onToggleExpand,
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.zero,
                        minimumSize: const Size(56, 22),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: handle,
                    ),
                  ),
          ),
        Row(
          children: [
            Flexible(
              flex: 3,
              child: action(
                icon: Icons.person_rounded,
                label: l10n.detail_artist_related,
                onPressed: onOpenArtist,
              ),
            ),
            const SizedBox(width: 5),
            const Spacer(),
            Flexible(
              flex: 2,
              child: action(
                icon: Icons.menu_book_rounded,
                label: l10n.detail_read,
                onPressed: onOpenReader,
              ),
            ),
            if (more != null) ...[const SizedBox(width: 4), more],
          ],
        ),
      ],
    );
  }
}

/// Title takes its natural width (up to two lines); the author pill flows after it.
class PtiloDetailIdentityActionCard extends StatelessWidget {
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
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final bool isBookmarked, isKept, isFollowed, isWatchLater;
  final VoidCallback onOpenArtist,
      onToggleFollow,
      onDownload,
      onToggleBookmark,
      onToggleKeep,
      onOpenReader;
  final VoidCallback? onToggleWatchLater;

  @override
  Widget build(BuildContext context) {
    final l10n = context.t.ptilo;
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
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
    }) => IconButton.filledTonal(
      tooltip: label,
      isSelected: selected,
      onPressed: onPressed,
      style: IconButton.styleFrom(
        backgroundColor: selected == true
            ? scheme.tertiaryContainer
            : scheme.secondaryContainer,
        foregroundColor: selected == true
            ? scheme.onTertiaryContainer
            : scheme.onSecondaryContainer,
        minimumSize: Size.square(size),
        fixedSize: Size.square(size),
        tapTargetSize: target,
        padding: EdgeInsets.zero,
      ),
      icon: Icon(icon, size: 18),
    );
    return DetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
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
              FilledButton.tonal(
                key: const ValueKey('ptilo_detail_author_pill'),
                onPressed: onOpenArtist,
                style: FilledButton.styleFrom(
                  backgroundColor: scheme.surfaceContainer,
                  foregroundColor: scheme.primary,
                  minimumSize: const Size(0, 34),
                  tapTargetSize: target,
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
                    const Icon(Icons.chevron_right_rounded, size: 16),
                  ],
                ),
              ),
              FilledButton.tonal(
                onPressed: onToggleFollow,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(0, 32),
                  tapTargetSize: target,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                ),
                child: Text(isFollowed ? l10n.following : l10n.detail_follow),
              ),
            ],
          ),
          const SizedBox(height: 10),
          LayoutBuilder(
            builder: (context, constraints) {
              final size = constraints.maxWidth >= 320 ? 48.0 : 40.0;
              return Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  action(
                    Icons.download_rounded,
                    l10n.download_original,
                    onDownload,
                    size: size,
                  ),
                  action(
                    isBookmarked
                        ? Icons.favorite_rounded
                        : Icons.favorite_border_rounded,
                    isBookmarked ? l10n.remove_bookmark : l10n.bookmark,
                    onToggleBookmark,
                    size: size,
                    selected: isBookmarked,
                  ),
                  if (onToggleWatchLater != null)
                    action(
                      Icons.schedule_rounded,
                      l10n.watch_later,
                      onToggleWatchLater!,
                      size: size,
                      selected: isWatchLater,
                    ),
                  action(
                    isKept
                        ? Icons.bookmark_rounded
                        : Icons.bookmark_border_rounded,
                    l10n.keep,
                    onToggleKeep,
                    size: size,
                    selected: isKept,
                  ),
                  action(
                    Icons.menu_book_rounded,
                    l10n.detail_read,
                    onOpenReader,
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
