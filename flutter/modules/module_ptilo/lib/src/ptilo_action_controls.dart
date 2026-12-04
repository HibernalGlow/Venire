import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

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
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (vectorIcon != null)
                PtiloVectorIcon(vectorIcon!, size: 16, color: scheme.onSurface)
              else if (icon != null)
                Icon(icon, size: 16, color: scheme.onSurface),
              const SizedBox(width: 6),
              Text(
                label,
                style: Theme.of(
                  context,
                ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }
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
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(11),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        child: SizedBox(
          width: size,
          height: size,
          child: Center(
            child: PtiloVectorIcon(
              vectorIcon,
              size: 17,
              color: scheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class PtiloConnectedSegmentTab extends StatelessWidget {
  const PtiloConnectedSegmentTab({
    super.key,
    required this.label,
    required this.vectorIcon,
    required this.selected,
    required this.isLeft,
    required this.onTap,
  });

  final String label;
  final PtiloVectorIconData vectorIcon;
  final bool selected;
  final bool isLeft;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final radius = BorderRadius.horizontal(
      left: Radius.circular(isLeft ? 20 : 6),
      right: Radius.circular(isLeft ? 6 : 20),
    );
    return Material(
      color: selected ? scheme.primaryContainer : scheme.surfaceContainerHigh,
      borderRadius: radius,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              PtiloVectorIcon(
                vectorIcon,
                size: 16,
                color: selected
                    ? scheme.onPrimaryContainer
                    : scheme.onSurfaceVariant,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: selected
                      ? scheme.onPrimaryContainer
                      : scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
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
    return Material(
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: 118,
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
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 2.5,
                  ),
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
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 9.5,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
