import 'package:flutter/material.dart';

import 'package:venire_design_system/icons.dart';
import 'package:venire_design_system/src/ui/venire_surface.dart';

/// Shared recommendation history top toolbar extracted from Ptilo's Pixiv
/// recommendation history page so Pixiv, X, and other Venire sites share one
/// cohesive header surface.
class VenireRecommendationHistoryToolbar extends StatelessWidget {
  const VenireRecommendationHistoryToolbar({
    super.key,
    required this.title,
    required this.countLabel,
    this.actions = const [],
    this.onBack,
    this.leadingIcon,
  });

  final String title;
  final String countLabel;
  final List<Widget> actions;
  final VoidCallback? onBack;
  final Widget? leadingIcon;

  @override
  Widget build(BuildContext context) => VenireSurfaceCard(
    borderRadius: BorderRadius.circular(28),
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
    child: LayoutBuilder(
      builder: (context, constraints) {
        final inline = constraints.maxWidth >= 720;
        final controls = Wrap(spacing: 4, runSpacing: 2, children: actions);
        final identity = Row(
          children: [
            if (onBack != null) ...[
              IconButton.filledTonal(
                onPressed: onBack,
                tooltip: MaterialLocalizations.of(context).backButtonTooltip,
                icon: const GlyphIcon(AppGlyphs.arrowBack, size: 18),
              ),
              const SizedBox(width: 8),
            ] else if (leadingIcon != null) ...[
              leadingIcon!,
              const SizedBox(width: 8),
            ],
            Flexible(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Flexible(child: VenireRecommendationHistoryPill(label: countLabel)),
          ],
        );
        return inline
            ? Row(
                children: [
                  Expanded(child: identity),
                  controls,
                ],
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  identity,
                  if (actions.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    controls,
                  ],
                ],
              );
      },
    ),
  );
}

/// Shared tonal icon action button for recommendation history toolbars.
class VenireRecommendationHistoryToolButton extends StatelessWidget {
  const VenireRecommendationHistoryToolButton({
    super.key,
    this.icon,
    this.glyph,
    required this.label,
    required this.onPressed,
    this.destructive = false,
  }) : assert(icon != null || glyph != null);

  final IconData? icon;
  final Glyph? glyph;
  final String label;
  final VoidCallback? onPressed;
  final bool destructive;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return IconButton.filledTonal(
      tooltip: label,
      onPressed: onPressed,
      style: destructive
          ? IconButton.styleFrom(
              backgroundColor: scheme.errorContainer,
              foregroundColor: scheme.onErrorContainer,
            )
          : null,
      icon: glyph != null
          ? GlyphIcon(glyph!, size: 18)
          : VenireAutoGlyphIcon.fromIconData(icon!, size: 18),
    );
  }
}

/// Shared stadium pill badge for recommendation history counts and categories.
class VenireRecommendationHistoryPill extends StatelessWidget {
  const VenireRecommendationHistoryPill({
    super.key,
    required this.label,
    this.icon,
    this.glyph,
    this.background,
    this.foreground,
  });

  final String label;
  final IconData? icon;
  final Glyph? glyph;
  final Color? background;
  final Color? foreground;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final tint = foreground ?? theme.colorScheme.onSecondaryContainer;
    final Widget? avatar = glyph != null
        ? GlyphIcon(glyph!, size: 14, color: tint)
        : (icon == null
              ? null
              : VenireAutoGlyphIcon.fromIconData(icon!, size: 14, color: tint));
    return Chip(
      avatar: avatar,
      label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
      labelStyle: theme.textTheme.labelMedium?.copyWith(color: tint),
      shape: const StadiumBorder(),
      side: BorderSide.none,
      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
      visualDensity: VisualDensity.compact,
      backgroundColor: background ?? theme.colorScheme.secondaryContainer,
    );
  }
}

/// Shared batch card extracted from Pixiv recommendation history so both Pixiv
/// and X render consistent history batch timelines.
class VenireRecommendationHistoryBatchCard extends StatelessWidget {
  const VenireRecommendationHistoryBatchCard({
    super.key,
    required this.categoryLabel,
    required this.timestampLabel,
    required this.onOpen,
    this.categoryGlyph,
    this.statusLabel,
    this.statusHighlighted = false,
    this.subtitle,
    this.shortIdLabel,
    this.preview,
    this.trailingActions = const [],
    this.phone = false,
    this.borderRadius,
    this.badgeBackground,
    this.badgeForeground,
    this.side = BorderSide.none,
  });

  final String categoryLabel;
  final Glyph? categoryGlyph;
  final String timestampLabel;
  final String? statusLabel;
  final bool statusHighlighted;
  final String? subtitle;
  final String? shortIdLabel;
  final Widget? preview;
  final List<Widget> trailingActions;
  final VoidCallback? onOpen;
  final bool phone;
  final BorderRadius? borderRadius;
  final Color? badgeBackground;
  final Color? badgeForeground;
  final BorderSide side;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final bg = badgeBackground ?? colors.primaryContainer;
    final fg = badgeForeground ?? colors.onPrimaryContainer;
    final info = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 6,
          runSpacing: 4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            VenireRecommendationHistoryPill(
              label: categoryLabel,
              glyph: categoryGlyph,
              background: bg,
              foreground: fg,
            ),
            if (statusLabel != null && statusLabel!.isNotEmpty)
              Text(
                statusLabel!,
                style: theme.textTheme.labelSmall?.copyWith(
                  color: statusHighlighted ? fg : colors.onSurfaceVariant,
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          timestampLabel,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: theme.textTheme.titleMedium?.copyWith(
            color: colors.onSurface,
            fontWeight: FontWeight.w600,
          ),
        ),
        if (subtitle != null && subtitle!.trim().isNotEmpty) ...[
          const SizedBox(height: 2),
          Text(
            subtitle!,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.bodySmall?.copyWith(
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
        if (shortIdLabel != null && shortIdLabel!.isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(
            shortIdLabel!,
            style: theme.textTheme.labelSmall?.copyWith(
              color: colors.onSurfaceVariant.withValues(alpha: 0.8),
              fontFamily: 'monospace',
            ),
          ),
        ],
        if (trailingActions.isNotEmpty) ...[
          const SizedBox(height: 6),
          Wrap(
            spacing: 4,
            runSpacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: trailingActions,
          ),
        ],
      ],
    );

    final chevron = CircleAvatar(
      radius: 17,
      backgroundColor: colors.surfaceContainerHigh,
      child: GlyphIcon(
        AppGlyphs.chevronForward,
        size: 16,
        color: colors.onSurfaceVariant,
      ),
    );

    return VenireSurfaceCard(
      onTap: onOpen,
      borderRadius: borderRadius ?? BorderRadius.circular(28),
      side: side,
      child: phone
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (preview != null) ...[
                  SizedBox(width: double.infinity, height: 92, child: preview),
                  const SizedBox(height: 12),
                ],
                info,
              ],
            )
          : Row(
              children: [
                if (preview != null) ...[
                  SizedBox(width: 220, height: 94, child: preview),
                  const SizedBox(width: 16),
                ],
                Expanded(child: info),
                const SizedBox(width: 8),
                chevron,
              ],
            ),
    );
  }
}

/// Shared 1-to-4 tile asymmetric preview collage for recommendation history cards.
class VenireRecommendationHistoryCollage extends StatelessWidget {
  const VenireRecommendationHistoryCollage({
    super.key,
    required this.tiles,
    this.overflowCount = 0,
    this.emptyGlyph = AppGlyphs.history,
  });

  final List<Widget> tiles;
  final int overflowCount;
  final Glyph emptyGlyph;

  Widget _tile(Widget child, BorderRadius radius, {bool last = false}) =>
      ClipRRect(
        borderRadius: radius,
        child: Stack(
          fit: StackFit.expand,
          children: [
            child,
            if (last && overflowCount > 0)
              ColoredBox(
                color: Colors.black54,
                child: Center(
                  child: Text(
                    '+$overflowCount',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final shown = tiles.take(4).toList(growable: false);
    if (shown.isEmpty) {
      return VenireSurfaceCard(
        variant: VenireSurfaceVariant.filled,
        padding: EdgeInsets.zero,
        child: Center(
          child: GlyphIcon(emptyGlyph, color: colors.onSurfaceVariant),
        ),
      );
    }
    const small = Radius.circular(6);
    const large = Radius.circular(18);
    return Row(
      children: [
        Expanded(
          flex: 135,
          child: _tile(
            shown.first,
            shown.length == 1
                ? const BorderRadius.all(large)
                : const BorderRadius.horizontal(left: large, right: small),
            last: shown.length == 1,
          ),
        ),
        if (shown.length > 1) ...[
          const SizedBox(width: 4),
          Expanded(
            flex: 100,
            child: Column(
              children: [
                Expanded(
                  child: _tile(
                    shown[1],
                    const BorderRadius.only(
                      topLeft: small,
                      topRight: large,
                      bottomLeft: small,
                      bottomRight: small,
                    ),
                    last: shown.length == 2,
                  ),
                ),
                if (shown.length > 2) ...[
                  const SizedBox(height: 4),
                  Expanded(
                    child: Row(
                      children: [
                        Expanded(
                          child: _tile(
                            shown[2],
                            const BorderRadius.all(small),
                            last: shown.length == 3,
                          ),
                        ),
                        if (shown.length > 3) ...[
                          const SizedBox(width: 4),
                          Expanded(
                            child: _tile(
                              shown[3],
                              const BorderRadius.only(
                                topLeft: small,
                                topRight: small,
                                bottomLeft: small,
                                bottomRight: large,
                              ),
                              last: true,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ],
    );
  }
}
