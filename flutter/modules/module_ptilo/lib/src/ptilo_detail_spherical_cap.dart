import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻 CMP `SphericalCapIllustInspector`（47e 球冠空间详情页 · Desktop & Mobile）：
/// - 深邃宇宙黑底（`#090B10`）+ 顶部画师胶囊 / 「经典」切回按钮 / 页码指示；
/// - 桌面三翼：左「相关推荐」（有机 MD3E 形状卡）、中 `P1/N` 大画布、右「TAGS」紫红胶囊翼板；
/// - 手机端：顶部画师卡+页码纵列、中间左右微缩指示条+居中大画布、底部四联统计与评论翼板。
class PtiloSphericalCapInspector extends StatelessWidget {
  const PtiloSphericalCapInspector({
    super.key,
    required this.artwork,
    required this.controller,
    required this.isPhone,
    required this.activePage,
    required this.totalPages,
    required this.comments,
    required this.related,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
    required this.onSwitchToClassic,
    required this.onSelectArtwork,
    required this.onTapTag,
    required this.onOpenArtist,
    required this.onOpenReader,
    required this.onClose,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final bool isPhone;
  final int activePage;
  final int totalPages;
  final List<PtiloIllustComment> comments;
  final List<PtiloArtworkItem> related;
  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback onSwitchToClassic;
  final ValueChanged<PtiloArtworkItem> onSelectArtwork;
  final ValueChanged<String> onTapTag;
  final VoidCallback onOpenArtist;
  final VoidCallback onOpenReader;
  final VoidCallback onClose;

  static const _bgDeep = Color(0xFF090B10);
  static const _tealBar = Color(0xFF103234);
  static const _plumWing = Color(0xFF1C142B);
  static const _burgundyWing = Color(0xFF281325);
  static const _amberDock = Color(0xFF342214);
  static const _indigoDock = Color(0xFF131528);

  static const _organicTints = [
    Color(0xFFC0DC93),
    Color(0xFFC2CEAD),
    Color(0xFFAAD7D3),
    Color(0xFFBBD78C),
  ];

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      key: const ValueKey('ptilo_spherical_cap_inspector'),
      color: _bgDeep,
      child: Padding(
        padding: const EdgeInsets.all(8),
        child: isPhone ? _buildMobile(context) : _buildDesktop(context),
      ),
    );
  }

  Widget _buildDesktop(BuildContext context) {
    return Column(
      children: [
        // 顶部空间条
        SizedBox(
          height: 44,
          child: Row(
            children: [
              _CosmicIconTile(
                color: _tealBar,
                icon: Icons.arrow_back_rounded,
                iconColor: const Color(0xFF8BE2D6),
                onTap: onClose,
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 7,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0E2326),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 26,
                        height: 26,
                        decoration: BoxDecoration(
                          color: const Color(0xFFA9D69B),
                          borderRadius: BorderRadius.circular(9),
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          artwork.artistName.isNotEmpty
                              ? artwork.artistName.characters.first
                              : '画',
                          style: const TextStyle(
                            color: Color(0xFF152910),
                            fontWeight: FontWeight.w800,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        artwork.artistName,
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                      const Spacer(),
                      _CosmicPill(
                        label: '经典',
                        bg: const Color(0xFF47376E),
                        fg: Colors.white,
                        onTap: onSwitchToClassic,
                      ),
                      const SizedBox(width: 6),
                      PtiloDetailStyleSwitcher(
                        presentationStyle: presentationStyle,
                        sidebarSide: sidebarSide,
                        onChangeStyle: onChangeStyle,
                      ),
                      const SizedBox(width: 6),
                      _CosmicCircleIcon(
                        icon: Icons.close_rounded,
                        bg: const Color(0xFF4B2038),
                        fg: const Color(0xFFF3B8D4),
                        onTap: onClose,
                      ),
                      const Spacer(),
                      _CosmicPill(
                        label: '主页',
                        trailingIcon: Icons.chevron_right_rounded,
                        bg: const Color(0xFF8BE2D6),
                        fg: const Color(0xFF082D2B),
                        onTap: onOpenArtist,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 1,
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: const Color(0xFF0E1D2A),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Text(
                    '${activePage + 1}/$totalPages',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              _CosmicIconTile(
                color: const Color(0xFF1E3243),
                icon: Icons.open_in_full_rounded,
                iconColor: const Color(0xFFB7D6F5),
                onTap: onOpenReader,
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        // 中部三翼空间舞台
        Expanded(
          child: Row(
            children: [
              // 左翼：相关推荐
              Expanded(
                flex: 31,
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: _plumWing,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text(
                            '相关推荐',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            '${related.length} 作品',
                            style: const TextStyle(
                              color: Colors.white60,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Expanded(
                        child: GridView.builder(
                          gridDelegate:
                              const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 2,
                                mainAxisSpacing: 12,
                                crossAxisSpacing: 12,
                                childAspectRatio: 0.85,
                              ),
                          itemCount: related.length.clamp(0, 5),
                          itemBuilder: (context, idx) {
                            final item = related[idx];
                            final tint =
                                _organicTints[idx % _organicTints.length];
                            final shapeKind = switch (idx % 4) {
                              0 => null,
                              1 => M3EShapeKind.clover4Leaf,
                              2 => M3EShapeKind.softBurst,
                              _ => M3EShapeKind.flower,
                            };
                            final imageChild = item.previewUrl.isNotEmpty
                                ? PtiloAsyncImage(
                                    url: item.previewUrl,
                                    client: controller.client,
                                    fit: BoxFit.cover,
                                    fallbackTopColor: tint,
                                    fallbackBottomColor: tint,
                                  )
                                : const SizedBox.expand();
                            return GestureDetector(
                              onTap: () => onSelectArtwork(item),
                              child: Column(
                                children: [
                                  Expanded(
                                    child: shapeKind == null
                                        ? Container(
                                            decoration: BoxDecoration(
                                              color: tint,
                                              borderRadius:
                                                  BorderRadius.circular(22),
                                            ),
                                            clipBehavior: Clip.antiAlias,
                                            child: imageChild,
                                          )
                                        : LayoutBuilder(
                                            builder: (context, box) => Center(
                                              child: M3EShapeContainer(
                                                kind: shapeKind,
                                                width: box.maxWidth,
                                                height: box.maxHeight,
                                                color: tint,
                                                child: imageChild,
                                              ),
                                            ),
                                          ),
                                  ),
                                  const SizedBox(height: 5),
                                  Text(
                                    item.title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      color: Colors.white70,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              // 中央大画布
              Expanded(
                flex: 38,
                child: _CosmicHeroCanvas(
                  artwork: artwork,
                  controller: controller,
                  pageLabel: 'P${activePage + 1}/$totalPages',
                  onTap: onOpenReader,
                ),
              ),
              const SizedBox(width: 8),
              // 右翼：TAGS
              Expanded(
                flex: 31,
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: _burgundyWing,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text(
                            'TAGS',
                            style: TextStyle(
                              color: Color(0xFFF3A7D2),
                              fontWeight: FontWeight.w800,
                              fontSize: 12,
                              letterSpacing: 0.8,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            '${artwork.tags.length} 项',
                            style: const TextStyle(
                              color: Colors.white60,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (var i = 0; i < artwork.tags.length; i++)
                            _CosmicPill(
                              label: artwork.tags[i].startsWith('#')
                                  ? artwork.tags[i]
                                  : '#${artwork.tags[i]}',
                              bg: i == 0
                                  ? const Color(0xFFF3A7D2)
                                  : const Color(0xFF47253B),
                              fg: i == 0
                                  ? const Color(0xFF361028)
                                  : const Color(0xFFF3D1E4),
                              onTap: () => onTapTag(artwork.tags[i]),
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
        const SizedBox(height: 8),
        // 底部双轨操作坞
        Container(
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: const Color(0xFF131823),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(
            children: [
              _CosmicCircleIcon(
                icon: Icons.favorite_border_rounded,
                bg: const Color(0xFF4B2038),
                fg: const Color(0xFFF3B8D4),
                onTap: () => controller.toggleBookmark(artwork),
              ),
              const SizedBox(width: 8),
              _CosmicCircleIcon(
                icon: Icons.bookmark_rounded,
                bg: const Color(0xFF8BE2D6),
                fg: const Color(0xFF082D2B),
                onTap: () => controller.toggleKeep(artwork),
              ),
              const Spacer(),
              _CosmicCircleIcon(
                icon: Icons.download_rounded,
                bg: const Color(0xFF3E3161),
                fg: const Color(0xFFD5C4FF),
                onTap: () => controller.enqueueDownload(artwork),
              ),
              const SizedBox(width: 8),
              _CosmicCircleIcon(
                icon: Icons.open_in_full_rounded,
                bg: const Color(0xFF1E3243),
                fg: const Color(0xFFB7D6F5),
                onTap: onOpenReader,
              ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        SizedBox(
          height: 46,
          child: Row(
            children: [
              _CosmicIconTile(
                color: const Color(0xFF3D2E5E),
                icon: Icons.download_rounded,
                iconColor: const Color(0xFFD5C4FF),
                onTap: () => controller.enqueueDownload(artwork),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: _amberDock,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: _CosmicPill(
                    label: '${artwork.bookmarkCount}',
                    leadingIcon: Icons.favorite_rounded,
                    bg: const Color(0xFFEBA888),
                    fg: const Color(0xFF34180B),
                    onTap: () => controller.toggleBookmark(artwork),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: _indigoDock,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: _CosmicPill(
                    label: '${comments.length}',
                    leadingIcon: Icons.chat_bubble_rounded,
                    bg: const Color(0xFF282B4B),
                    fg: Colors.white,
                    onTap: () {},
                  ),
                ),
              ),
              const SizedBox(width: 8),
              _CosmicIconTile(
                color: const Color(0xFF47253B),
                icon: Icons.more_horiz_rounded,
                iconColor: const Color(0xFFF3B8D4),
                onTap: onSwitchToClassic,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildMobile(BuildContext context) {
    return Column(
      children: [
        // 顶部画师+页码卡条
        SizedBox(
          height: 112,
          child: Row(
            children: [
              _CosmicIconTile(
                color: _tealBar,
                icon: Icons.arrow_back_rounded,
                iconColor: const Color(0xFF8BE2D6),
                onTap: onClose,
                width: 40,
                height: double.infinity,
              ),
              const SizedBox(width: 6),
              Expanded(
                flex: 5,
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0E2326),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            artwork.artistName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          ),
                          const Spacer(),
                          _CosmicPill(
                            label: '经典',
                            bg: const Color(0xFF47376E),
                            fg: Colors.white,
                            onTap: onSwitchToClassic,
                          ),
                          const SizedBox(width: 4),
                          _CosmicCircleIcon(
                            icon: Icons.close_rounded,
                            bg: const Color(0xFF4B2038),
                            fg: const Color(0xFFF3B8D4),
                            onTap: onClose,
                          ),
                        ],
                      ),
                      const Spacer(),
                      Row(
                        children: [
                          Expanded(
                            child: Container(
                              height: 36,
                              decoration: BoxDecoration(
                                color: const Color(0xFFAAD7D3),
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            width: 36,
                            height: 36,
                            decoration: BoxDecoration(
                              color: const Color(0xFFC0DC93),
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                flex: 3,
                child: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0E1D2A),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: const Color(0xFFC2CEAD),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: const Color(0xFF8BE2D6),
                            width: 1.5,
                          ),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: const Color(0xFFAAD7D3),
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              _CosmicIconTile(
                color: const Color(0xFF1E3243),
                icon: Icons.open_in_full_rounded,
                iconColor: const Color(0xFFB7D6F5),
                onTap: onOpenReader,
                width: 40,
                height: double.infinity,
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        // 中央大画布 + 左右微缩指示条
        Expanded(
          child: Row(
            children: [
              Container(
                width: 24,
                decoration: BoxDecoration(
                  color: _plumWing,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircleAvatar(radius: 5, backgroundColor: Color(0xFFC0DC93)),
                    SizedBox(height: 8),
                    CircleAvatar(radius: 5, backgroundColor: Color(0xFFAAD7D3)),
                    SizedBox(height: 8),
                    CircleAvatar(radius: 5, backgroundColor: Color(0xFFC2CEAD)),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: _CosmicHeroCanvas(
                  artwork: artwork,
                  controller: controller,
                  pageLabel: 'P${activePage + 1}/$totalPages',
                  onTap: onOpenReader,
                ),
              ),
              const SizedBox(width: 6),
              Container(
                width: 24,
                decoration: BoxDecoration(
                  color: _burgundyWing,
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Text(
                  '#\n${artwork.tags.length}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: Color(0xFFF3A7D2),
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        // 底部四联信息与评论卡
        SizedBox(
          height: 156,
          child: Row(
            children: [
              _CosmicIconTile(
                color: const Color(0xFF3D2E5E),
                icon: Icons.download_rounded,
                iconColor: const Color(0xFFD5C4FF),
                onTap: () => controller.enqueueDownload(artwork),
                width: 36,
                height: double.infinity,
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: _amberDock,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '#${artwork.id} · ${artwork.width}×${artwork.height}',
                        style: const TextStyle(
                          color: Color(0xFFEBA888),
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        artwork.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '${artwork.bookmarkCount} 收藏',
                        style: const TextStyle(
                          color: Color(0xFFEBA888),
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: _indigoDock,
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '评论 · ${comments.length}',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 6),
                      if (comments.isNotEmpty)
                        Expanded(
                          child: Text(
                            '${comments.first.userName}: ${comments.first.comment}',
                            maxLines: 4,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 11,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              _CosmicIconTile(
                color: const Color(0xFF47253B),
                icon: Icons.more_horiz_rounded,
                iconColor: const Color(0xFFF3B8D4),
                onTap: onSwitchToClassic,
                width: 36,
                height: double.infinity,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _CosmicHeroCanvas extends StatelessWidget {
  const _CosmicHeroCanvas({
    required this.artwork,
    required this.controller,
    required this.pageLabel,
    required this.onTap,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final String pageLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: const Color(0xFF0E1117),
          borderRadius: BorderRadius.circular(24),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (artwork.previewUrl.isNotEmpty)
              PtiloAsyncImage(
                url: artwork.previewUrl,
                client: controller.client,
                fit: BoxFit.contain,
                fallbackTopColor: const Color(0xFF0E1117),
                fallbackBottomColor: const Color(0xFF0E1117),
              ),
            Positioned(
              top: 12,
              left: 14,
              child: Text(
                pageLabel,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CosmicIconTile extends StatelessWidget {
  const _CosmicIconTile({
    required this.color,
    required this.icon,
    required this.iconColor,
    required this.onTap,
    this.width = 44,
    this.height = 44,
  });

  final Color color;
  final IconData icon;
  final Color iconColor;
  final VoidCallback onTap;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => Material(
    color: color,
    borderRadius: BorderRadius.circular(16),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: SizedBox(
        width: width,
        height: height,
        child: Icon(icon, size: 18, color: iconColor),
      ),
    ),
  );
}

class _CosmicCircleIcon extends StatelessWidget {
  const _CosmicCircleIcon({
    required this.icon,
    required this.bg,
    required this.fg,
    required this.onTap,
  });

  final IconData icon;
  final Color bg;
  final Color fg;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: bg,
    shape: const CircleBorder(),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: SizedBox(
        width: 26,
        height: 26,
        child: Icon(icon, size: 14, color: fg),
      ),
    ),
  );
}

class _CosmicPill extends StatelessWidget {
  const _CosmicPill({
    required this.label,
    required this.bg,
    required this.fg,
    required this.onTap,
    this.leadingIcon,
    this.trailingIcon,
  });

  final String label;
  final Color bg;
  final Color fg;
  final VoidCallback onTap;
  final IconData? leadingIcon;
  final IconData? trailingIcon;

  @override
  Widget build(BuildContext context) => Material(
    color: bg,
    shape: const StadiumBorder(),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (leadingIcon != null) ...[
              Icon(leadingIcon, size: 12, color: fg),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                color: fg,
                fontSize: 11,
                fontWeight: FontWeight.w700,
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
