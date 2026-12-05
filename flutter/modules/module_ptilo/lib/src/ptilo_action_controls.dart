import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_async_image.dart';
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

class PtiloStandaloneActionPill extends StatelessWidget {
  const PtiloStandaloneActionPill({
    super.key,
    this.icon,
    this.vectorIcon,
    required this.label,
    required this.onTap,
    this.onLongPress,
  });

  final IconData? icon;
  final PtiloVectorIconData? vectorIcon;
  final String label;
  final VoidCallback onTap;
  final VoidCallback? onLongPress;

  @override
  Widget build(BuildContext context) => M3EButton.tonal(
    size: M3EButtonSize.xs,
    onPressed: onTap,
    onLongPress: onLongPress,
    icon: vectorIcon != null
        ? PtiloVectorIcon(vectorIcon!, size: 16)
        : (icon == null ? null : Icon(icon, size: 16)),
    label: Text(label),
  );
}

class PtiloStandaloneIconSquare extends StatelessWidget {
  const PtiloStandaloneIconSquare({
    super.key,
    required this.vectorIcon,
    required this.onTap,
    this.onLongPress,
    this.size = 36,
  });

  final PtiloVectorIconData vectorIcon;
  final VoidCallback onTap;
  final VoidCallback? onLongPress;
  final double size;

  @override
  Widget build(BuildContext context) {
    final icon = PtiloVectorIcon(vectorIcon, size: 17);
    final label = switch (vectorIcon) {
      PtiloVectorIconData.search => '搜索',
      PtiloVectorIconData.settings => '设置',
      PtiloVectorIconData.refresh => '刷新',
      PtiloVectorIconData.listView => '信息流',
      PtiloVectorIconData.gridView => '网格',
      PtiloVectorIconData.label => '标签',
      PtiloVectorIconData.leaderboard || PtiloVectorIconData.r18Badge => '排行榜',
      PtiloVectorIconData.play => '快速回顾',
      PtiloVectorIconData.backup => '云同步',
      _ => vectorIcon.name,
    };
    if (onLongPress != null) {
      // The upstream icon button does not expose a long-press action.
      return M3EButton.tonal(
        size: M3EButtonSize.xs.copyWith(height: size, width: size, hPadding: 0),
        shape: M3EButtonShape.square,
        onPressed: onTap,
        onLongPress: onLongPress,
        semanticLabel: label,
        child: icon,
      );
    }
    return M3EIconButton(
      icon: icon,
      onPressed: onTap,
      semanticLabel: label,
      variant: M3EIconButtonVariant.tonal,
      shape: M3EIconButtonShapeVariant.square,
      size: M3EIconButtonSize.xs,
      visualSize: Size.square(size),
      // Keep the compact visual size without shrinking touch targets.
      inflateHitTarget: switch (Theme.of(context).platform) {
        TargetPlatform.android || TargetPlatform.iOS => true,
        _ => false,
      },
    );
  }
}

class PtiloDiscoverSegments extends StatelessWidget {
  const PtiloDiscoverSegments({
    super.key,
    required this.selectedIndex,
    required this.onChanged,
  });

  final int selectedIndex;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => M3EButtonGroup(
    type: M3EButtonGroupType.connected,
    size: M3EButtonSize.xs,
    style: M3EButtonStyle.tonal,
    selectedIndex: selectedIndex,
    selectionRequired: true,
    onSelectedIndexChanged: (value) {
      if (value != null) onChanged(value);
    },
    actions: const [
      M3EButtonGroupAction(
        icon: PtiloVectorIcon(PtiloVectorIconData.recommend, size: 16),
        label: Text('推荐内容'),
      ),
      M3EButtonGroupAction(
        icon: PtiloVectorIcon(PtiloVectorIconData.label, size: 16),
        label: Text('热门标签'),
      ),
    ],
  );
}

class PtiloMobileRankMiniCard extends StatelessWidget {
  const PtiloMobileRankMiniCard({
    super.key,
    required this.rank,
    required this.artwork,
    required this.onTap,
    this.client,
  });

  final int rank;
  final PtiloArtworkItem artwork;
  final VoidCallback onTap;
  final PtiloCoreClient? client;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return M3ECard(
      variant: M3ECardVariant.filled,
      borderRadius: BorderRadius.circular(18),
      padding: EdgeInsets.zero,
      elevation: 0,
      width: 118,
      onPressed: onTap,
      semanticLabel: artwork.title,
      child: Stack(
        fit: StackFit.expand,
        children: [
          PtiloAsyncImage(
            url: artwork.previewUrl,
            client: client,
            fit: BoxFit.cover,
            fallbackTopColor: artwork.topColor.withValues(alpha: 0.65),
            fallbackBottomColor: artwork.bottomColor,
          ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                stops: [0.45, 1.0],
                colors: [Colors.transparent, Color(0xCC0A0D09)],
              ),
            ),
          ),
          Positioned(
            top: 8,
            left: 8,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
              decoration: BoxDecoration(
                color: scheme.primary,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '#$rank',
                style: TextStyle(
                  color: scheme.onPrimary,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
          Positioned(
            left: 8,
            right: 8,
            bottom: 8,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  artwork.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  artwork.artistName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: Colors.white70, fontSize: 9.5),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
