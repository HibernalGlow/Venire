import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_detail_bento_sections.dart';

/// 1:1 复刻 CMP 基线截图中的圆角 Bento 信息卡外框（柔和 tonal 底色 + 细描边 + 20dp 圆角）。
class PtiloDetailBentoSurface extends StatelessWidget {
  const PtiloDetailBentoSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.radius = 20,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainer,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(radius),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.22)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: padding, child: child),
    );
  }
}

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
    this.onSwitchSpherical,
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
  final VoidCallback? onSwitchSpherical;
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
            style: Theme.of(
              context,
            ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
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
          if (onSwitchSpherical != null) ...[
            PtiloDetailContentLayoutToggle(
              layout: PtiloDetailContentLayout.classic,
              onChanged: (_) => onSwitchSpherical!(),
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
                  duration: const Duration(milliseconds: 160),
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
            Icon(
              Icons.style_rounded,
              size: 16,
              color: scheme.onSurfaceVariant,
            ),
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
    this.moreMenuBuilder,
    this.moreMenuItemsBuilder,
    this.onSelectMoreAction,
    this.showDragHandle = true,
  });

  final VoidCallback onOpenArtist;
  final VoidCallback onOpenReader;
  final VoidCallback? onMore;
  final PopupMenuItemBuilder<String>? moreMenuBuilder;
  final List<VenireMoreMenuItem> Function(BuildContext context)?
  moreMenuItemsBuilder;
  final ValueChanged<String>? onSelectMoreAction;
  final bool showDragHandle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final morePillContent = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '更多',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: scheme.onSurface,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(width: 2),
          Icon(
            Icons.keyboard_arrow_up_rounded,
            size: 15,
            color: scheme.onSurfaceVariant,
          ),
        ],
      ),
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showDragHandle)
          Container(
            width: 34,
            height: 4,
            margin: const EdgeInsets.only(bottom: 8),
            decoration: BoxDecoration(
              color: scheme.outlineVariant.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(999),
            ),
          ),
        Row(
          children: [
            Material(
              color: scheme.secondaryContainer.withValues(alpha: 0.8),
              shape: const StadiumBorder(),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: onOpenArtist,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 7,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.person_rounded,
                        size: 14,
                        color: scheme.onSecondaryContainer,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        '作者·推荐',
                        style: Theme.of(context).textTheme.labelMedium
                            ?.copyWith(
                              color: scheme.onSecondaryContainer,
                              fontWeight: FontWeight.w600,
                            ),
                      ),
                      const SizedBox(width: 2),
                      Icon(
                        Icons.chevron_right_rounded,
                        size: 15,
                        color: scheme.onSecondaryContainer,
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const Spacer(),
            Material(
              color: scheme.primaryContainer,
              borderRadius: const BorderRadius.horizontal(
                left: Radius.circular(14),
                right: Radius.circular(6),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: onOpenReader,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 7,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.view_agenda_rounded,
                        size: 14,
                        color: scheme.onPrimaryContainer,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        '阅读',
                        style: Theme.of(context).textTheme.labelMedium
                            ?.copyWith(
                              color: scheme.onPrimaryContainer,
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 3),
            Material(
              color: scheme.surfaceContainerHigh,
              borderRadius: const BorderRadius.horizontal(
                left: Radius.circular(6),
                right: Radius.circular(14),
              ),
              clipBehavior: Clip.antiAlias,
              child: moreMenuItemsBuilder != null
                  ? VenireMoreMenuButton(
                      key: const ValueKey('ptilo_detail_more_menu'),
                      tooltip: '更多',
                      itemsBuilder: moreMenuItemsBuilder!,
                      child: morePillContent,
                    )
                  : moreMenuBuilder != null
                  ? PopupMenuButton<String>(
                      key: const ValueKey('ptilo_detail_more_menu'),
                      tooltip: '更多',
                      onSelected: onSelectMoreAction,
                      itemBuilder: moreMenuBuilder!,
                      child: morePillContent,
                    )
                  : InkWell(onTap: onMore, child: morePillContent),
            ),
          ],
        ),
      ],
    );
  }
}

/// CMP 基线核心身份与 5 圆形操作卡（标题 + 画师 + 已关注胶囊 + 下载/收藏/留存/网页/分享 5 圆钮）。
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
    this.inlineAuthor = false,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final bool isBookmarked;
  final bool isKept;
  final bool isFollowed;
  final VoidCallback onOpenArtist;
  final VoidCallback onToggleFollow;
  final VoidCallback onDownload;
  final VoidCallback onToggleBookmark;
  final VoidCallback onToggleKeep;
  final VoidCallback onOpenReader;
  final bool inlineAuthor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final titleText = artwork.displayTitle(
      controller.translationStyle,
      controller.translationEnabled,
    );

    final authorRow = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        GestureDetector(
          onTap: onOpenArtist,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(9),
                ),
                alignment: Alignment.center,
                child: Text(
                  artwork.artistName.isNotEmpty
                      ? artwork.artistName.characters.first
                      : '画',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: scheme.onPrimaryContainer,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Text(
                artwork.artistName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: scheme.primary,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                size: 16,
                color: scheme.onSurfaceVariant,
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        Material(
          color: isFollowed
              ? scheme.tertiaryContainer
              : scheme.surfaceContainerHigh,
          shape: const StadiumBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onToggleFollow,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    isFollowed ? '已关注' : '+ 关注',
                    style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: isFollowed
                          ? scheme.onTertiaryContainer
                          : scheme.onSurface,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  if (isFollowed) ...[
                    const SizedBox(width: 3),
                    Icon(
                      Icons.check_rounded,
                      size: 13,
                      color: scheme.onTertiaryContainer,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ],
    );

    return PtiloDetailBentoSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (inlineAuthor)
            Wrap(
              spacing: 8,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(
                  titleText,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                authorRow,
              ],
            )
          else ...[
            Text(
              titleText,
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            authorRow,
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              _CircleActionBtn(
                icon: Icons.download_rounded,
                bg: scheme.primaryContainer,
                fg: scheme.onPrimaryContainer,
                tooltip: '下载原图',
                onTap: onDownload,
              ),
              const SizedBox(width: 8),
              _CircleActionBtn(
                icon: isBookmarked
                    ? Icons.favorite_rounded
                    : Icons.favorite_border_rounded,
                bg: isBookmarked
                    ? scheme.primaryContainer
                    : scheme.secondaryContainer.withValues(alpha: 0.72),
                fg: isBookmarked
                    ? scheme.onPrimaryContainer
                    : scheme.onSecondaryContainer,
                tooltip: '收藏',
                onTap: onToggleBookmark,
              ),
              const SizedBox(width: 8),
              _CircleActionBtn(
                icon: isKept
                    ? Icons.bookmark_rounded
                    : Icons.bookmark_border_rounded,
                bg: isKept
                    ? scheme.tertiaryContainer
                    : scheme.surfaceContainerHigh,
                fg: isKept
                    ? scheme.onTertiaryContainer
                    : scheme.onSurfaceVariant,
                tooltip: '本地留存 Keep',
                onTap: onToggleKeep,
              ),
              const SizedBox(width: 8),
              _CircleActionBtn(
                icon: Icons.public_rounded,
                bg: scheme.surfaceContainerHigh,
                fg: scheme.onSurfaceVariant,
                tooltip: '直达网页',
                onTap: onOpenReader,
              ),
              const SizedBox(width: 8),
              _CircleActionBtn(
                icon: Icons.open_in_new_rounded,
                bg: scheme.surfaceContainerHigh,
                fg: scheme.onSurfaceVariant,
                tooltip: '移交阅读器',
                onTap: onOpenReader,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CircleActionBtn extends StatelessWidget {
  const _CircleActionBtn({
    required this.icon,
    required this.bg,
    required this.fg,
    required this.tooltip,
    required this.onTap,
  });

  final IconData icon;
  final Color bg;
  final Color fg;
  final String tooltip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: tooltip,
    child: Material(
      color: bg,
      shape: const CircleBorder(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: 40,
          height: 40,
          child: Icon(icon, size: 19, color: fg),
        ),
      ),
    ),
  );
}

/// CMP 基线通用 Bento 区块标题头（左侧 3×14 竖色条 + 标题 + 计数徽章 + 右侧控制胶囊）。
class PtiloDetailBentoSectionHeader extends StatelessWidget {
  const PtiloDetailBentoSectionHeader({
    super.key,
    required this.title,
    this.countText,
    this.trailing = const [],
  });

  final String title;
  final String? countText;
  final List<Widget> trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          width: 4,
          height: 14,
          decoration: BoxDecoration(
            color: scheme.primary,
            borderRadius: BorderRadius.circular(99),
          ),
        ),
        const SizedBox(width: 7),
        Flexible(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(
              context,
            ).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800),
          ),
        ),
        if (countText != null) ...[
          const SizedBox(width: 6),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
            decoration: BoxDecoration(
              color: scheme.surfaceContainerHigh,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              countText!,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: scheme.onSurfaceVariant,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
        const Spacer(),
        for (var i = 0; i < trailing.length; i++) ...[
          if (i > 0) const SizedBox(width: 5),
          trailing[i],
        ],
      ],
    );
  }
}

/// CMP 基线微缩胶囊标签（多选 / 收起 / 放大 / 自动 / 全部）。
class PtiloDetailMiniPill extends StatelessWidget {
  const PtiloDetailMiniPill({
    super.key,
    required this.label,
    this.leadingIcon,
    this.trailingIcon,
    this.highlighted = false,
    this.onTap,
  });

  final String label;
  final IconData? leadingIcon;
  final IconData? trailingIcon;
  final bool highlighted;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final fg = highlighted
        ? scheme.onPrimaryContainer
        : scheme.onSurfaceVariant;
    return Material(
      color: highlighted
          ? scheme.primaryContainer
          : scheme.surfaceContainerHigh,
      shape: const StadiumBorder(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (leadingIcon != null) ...[
                Icon(leadingIcon, size: 12, color: fg),
                const SizedBox(width: 3),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: fg,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              if (trailingIcon != null) ...[
                const SizedBox(width: 2),
                Icon(trailingIcon, size: 13, color: fg),
              ],
            ],
          ),
        ),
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
    required this.onClose,
  });

  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: scheme.surfaceContainerHigh,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text(
            '作品详情',
            style: Theme.of(
              context,
            ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        const Spacer(),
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
