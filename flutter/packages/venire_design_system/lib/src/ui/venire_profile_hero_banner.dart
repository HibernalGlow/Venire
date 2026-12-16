import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

/// Metric pill data displayed along the bottom strip of [VenireProfileHeroBanner].
@immutable
class VenireProfileMetric {
  const VenireProfileMetric({
    required this.label,
    this.highlighted = false,
  });

  final String label;
  final bool highlighted;
}

/// Shared Material 3 Expressive profile / creator hero banner extracted from
/// Ptilo's Parfait artist workspace banner so Pixiv artists, Telegram user /
/// channel / account pages, and other Venire sites share one cohesive surface.
///
/// Layout:
/// - Rounded `24dp` superellipse container with optional full-bleed [backdrop]
///   (real cover image, blurred fallback artwork, or expressive gradient) and
///   a 4-stop vertical scrim into `colorScheme.surface`;
/// - Optional top-right translucent pill button when [onTapBackdrop] is set;
/// - Bottom foreground row with circular framed [avatar], [name] + [badge],
///   [subtitle], and trailing [actions] (e.g. follow button or
///   [ConnectedButtonGroup]);
/// - Optional 2-line [bio], custom [extraStrip], and horizontal [metrics] pills.
class VenireProfileHeroBanner extends StatelessWidget {
  const VenireProfileHeroBanner({
    super.key,
    required this.name,
    required this.avatar,
    this.subtitle,
    this.badge,
    this.bio,
    this.backdrop,
    this.hasRealBackdrop = false,
    this.onTapBackdrop,
    this.viewBackdropLabel,
    this.onTapAvatar,
    this.onTapBio,
    this.actions = const [],
    this.extraStrip,
    this.metrics = const [],
    this.padding = const EdgeInsets.fromLTRB(12, 4, 12, 8),
    this.backdropTapKey,
    this.viewBackdropButtonKey,
    this.avatarTapKey,
  });

  final String name;
  final Widget avatar;
  final String? subtitle;
  final Widget? badge;
  final String? bio;
  final Widget? backdrop;
  final bool hasRealBackdrop;
  final VoidCallback? onTapBackdrop;
  final String? viewBackdropLabel;
  final VoidCallback? onTapAvatar;
  final VoidCallback? onTapBio;
  final List<Widget> actions;
  final Widget? extraStrip;
  final List<VenireProfileMetric> metrics;
  final EdgeInsetsGeometry padding;
  final Key? backdropTapKey;
  final Key? viewBackdropButtonKey;
  final Key? avatarTapKey;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final cleanSubtitle = subtitle?.trim() ?? '';
    final cleanBio = bio?.trim() ?? '';

    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 720;
        final bannerHeight = wide ? 214.0 : 176.0;

        final effectiveBackdrop =
            backdrop ??
            DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    scheme.primaryContainer.withValues(alpha: 0.55),
                    scheme.tertiaryContainer.withValues(alpha: 0.35),
                    scheme.surfaceContainerHigh,
                  ],
                ),
              ),
            );

        return Padding(
          padding: padding,
          child: ClipRSuperellipse(
            borderRadius: BorderRadius.circular(24),
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: scheme.surfaceContainerLow,
                border: Border.all(
                  color: scheme.outlineVariant.withValues(alpha: 0.35),
                ),
                borderRadius: BorderRadius.circular(24),
              ),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: GestureDetector(
                      key: backdropTapKey,
                      behavior: HitTestBehavior.opaque,
                      onTap: hasRealBackdrop ? onTapBackdrop : null,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          effectiveBackdrop,
                          DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                stops: const [0.0, 0.38, 0.72, 1.0],
                                colors: [
                                  Colors.black.withValues(
                                    alpha: hasRealBackdrop ? 0.14 : 0.08,
                                  ),
                                  scheme.surface.withValues(alpha: 0.24),
                                  scheme.surface.withValues(alpha: 0.86),
                                  scheme.surface.withValues(alpha: 0.97),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (hasRealBackdrop && onTapBackdrop != null)
                    Positioned(
                      top: 10,
                      right: 10,
                      child: Material(
                        color: Colors.black.withValues(alpha: 0.48),
                        shape: const StadiumBorder(),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          key: viewBackdropButtonKey,
                          onTap: onTapBackdrop,
                          child: Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: wide ? 11 : 9,
                              vertical: 6,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              spacing: 5,
                              children: [
                                const GlyphIcon(
                                  AppGlyphs.fullscreen,
                                  size: 14,
                                  color: Colors.white,
                                ),
                                if (viewBackdropLabel != null &&
                                    viewBackdropLabel!.isNotEmpty)
                                  Text(
                                    viewBackdropLabel!,
                                    style: theme.textTheme.labelSmall?.copyWith(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ConstrainedBox(
                    constraints: BoxConstraints(minHeight: bannerHeight),
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(
                        14,
                        hasRealBackdrop
                            ? (wide ? 96 : 74)
                            : (wide ? 54 : 40),
                        14,
                        12,
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: 8,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.center,
                            spacing: 12,
                            children: [
                              GestureDetector(
                                key: avatarTapKey,
                                onTap: onTapAvatar,
                                child: Container(
                                  padding: const EdgeInsets.all(2.5),
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: scheme.surface,
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withValues(
                                          alpha: 0.18,
                                        ),
                                        blurRadius: 8,
                                        offset: const Offset(0, 2),
                                      ),
                                    ],
                                  ),
                                  child: avatar,
                                ),
                              ),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  spacing: 2,
                                  children: [
                                    Row(
                                      spacing: 6,
                                      children: [
                                        Flexible(
                                          child: Text(
                                            name,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style:
                                                (wide
                                                        ? theme
                                                              .textTheme
                                                              .titleLarge
                                                        : theme
                                                              .textTheme
                                                              .titleMedium)
                                                    ?.copyWith(
                                                      fontWeight:
                                                          FontWeight.w800,
                                                    ),
                                          ),
                                        ),
                                        ?badge,
                                      ],
                                    ),
                                    if (cleanSubtitle.isNotEmpty)
                                      Text(
                                        cleanSubtitle,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: theme.textTheme.labelSmall
                                            ?.copyWith(
                                              color: scheme.onSurfaceVariant,
                                            ),
                                      ),
                                  ],
                                ),
                              ),
                              if (actions.isNotEmpty)
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 6,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: actions,
                                ),
                            ],
                          ),
                          if (cleanBio.isNotEmpty)
                            GestureDetector(
                              onTap: onTapBio,
                              child: Text(
                                cleanBio,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                  height: 1.35,
                                ),
                              ),
                            ),
                          ?extraStrip,
                          if (metrics.isNotEmpty)
                            SingleChildScrollView(
                              scrollDirection: Axis.horizontal,
                              primary: false,
                              child: Row(
                                spacing: 6,
                                children: [
                                  for (final m in metrics)
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 9,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: m.highlighted
                                            ? scheme.primaryContainer
                                                  .withValues(alpha: 0.9)
                                            : scheme.surfaceContainerHigh
                                                  .withValues(alpha: 0.85),
                                        borderRadius: BorderRadius.circular(
                                          999,
                                        ),
                                      ),
                                      child: Text(
                                        m.label,
                                        style: theme.textTheme.labelSmall
                                            ?.copyWith(
                                              fontWeight: FontWeight.w600,
                                              color: m.highlighted
                                                  ? scheme.onPrimaryContainer
                                                  : scheme.onSurfaceVariant,
                                            ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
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
