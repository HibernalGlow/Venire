import 'package:flutter/material.dart';
import 'package:venire_shapes/venire_shapes.dart';

/// Grouping position of a consecutive sender's message bubble (Pingogram
/// `MessageBubbleShapes` — 8 shapes with no tails).
enum VenireMessageBubblePosition {
  solo,
  first,
  middle,
  last,
}

/// Harmonized tonal palette for a message bubble (Pingogram sender hues +
/// outgoing/incoming surface roles).
@immutable
class VenireMessageBubbleColors {
  const VenireMessageBubbleColors({
    required this.container,
    required this.onContainer,
    required this.secondaryContent,
    required this.blockContainer,
    required this.accent,
  });

  final Color container;
  final Color onContainer;
  final Color secondaryContent;
  final Color blockContainer;
  final Color accent;

  /// Resolves outgoing (`primaryContainer`), incoming 1:1/channel
  /// (`surfaceContainerHigh` in light, `surfaceContainerLow` in dark), or
  /// per-sender harmonized tonal hue in group chats.
  static VenireMessageBubbleColors resolve(
    ColorScheme scheme, {
    required bool outgoing,
    int? senderHueSeed,
  }) {
    if (outgoing) {
      return VenireMessageBubbleColors(
        container: scheme.primaryContainer,
        onContainer: scheme.onPrimaryContainer,
        secondaryContent: scheme.onPrimaryContainer.withValues(alpha: 0.72),
        blockContainer: scheme.surface.withValues(alpha: 0.58),
        accent: scheme.primary,
      );
    }

    final isDark = scheme.brightness == Brightness.dark;
    if (senderHueSeed == null) {
      final bg = isDark
          ? scheme.surfaceContainerLow
          : scheme.surfaceContainerHigh;
      return VenireMessageBubbleColors(
        container: bg,
        onContainer: scheme.onSurface,
        secondaryContent: scheme.onSurfaceVariant,
        blockContainer: isDark
            ? scheme.surfaceContainerHigh
            : scheme.surface.withValues(alpha: 0.65),
        accent: scheme.primary,
      );
    }

    // Harmonized per-sender pastel/deep tonal surfaces (Pingogram group chat):
    // rose-pink, warm honey-gold, soft mint, sky-blue, lavender, coral, teal, sage.
    const hues = <double>[344, 42, 152, 208, 274, 16, 184, 108];
    final hue = hues[senderHueSeed.abs() % hues.length];
    final base = HSLColor.fromAHSL(
      1.0,
      hue,
      isDark ? 0.36 : 0.80,
      isDark ? 0.24 : 0.88,
    ).toColor();
    final container = Color.alphaBlend(
      base.withValues(alpha: isDark ? 0.88 : 0.86),
      scheme.surface,
    );
    final accent = HSLColor.fromAHSL(
      1.0,
      hue,
      isDark ? 0.72 : 0.74,
      isDark ? 0.76 : 0.32,
    ).toColor();
    final block = Color.alphaBlend(
      accent.withValues(alpha: isDark ? 0.18 : 0.13),
      container,
    );
    return VenireMessageBubbleColors(
      container: container,
      onContainer: scheme.onSurface,
      secondaryContent: scheme.onSurfaceVariant,
      blockContainer: block,
      accent: accent,
    );
  }
}

/// Material 3 Expressive message bubble (Pingogram style: `extraLarge` 24-28dp
/// corners, `extraSmall` 4dp joined corners on the sender side, zero tails).
class VenireMessageBubble extends StatelessWidget {
  const VenireMessageBubble({
    super.key,
    required this.child,
    this.outgoing = false,
    this.position = VenireMessageBubblePosition.solo,
    this.colors,
    this.senderHueSeed,
    this.selected = false,
    this.highlightBorderColor,
    this.maxWidth = 520,
    this.padding = const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
    this.onTap,
    this.onLongPress,
  });

  final Widget child;
  final bool outgoing;
  final VenireMessageBubblePosition position;
  final VenireMessageBubbleColors? colors;
  final int? senderHueSeed;
  final bool selected;
  final Color? highlightBorderColor;
  final double maxWidth;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;

  static BorderRadius borderRadiusFor({
    required bool outgoing,
    required VenireMessageBubblePosition position,
    double outer = VenireShapeTokens.extraLarge,
    double inner = VenireShapeTokens.extraSmall,
  }) {
    final topJoin =
        position == VenireMessageBubblePosition.middle ||
        position == VenireMessageBubblePosition.last;
    final bottomJoin =
        position == VenireMessageBubblePosition.first ||
        position == VenireMessageBubblePosition.middle;

    final startTop = !outgoing && topJoin ? inner : outer;
    final startBottom = !outgoing && bottomJoin ? inner : outer;
    final endTop = outgoing && topJoin ? inner : outer;
    final endBottom = outgoing && bottomJoin ? inner : outer;

    return BorderRadius.only(
      topLeft: Radius.circular(startTop),
      bottomLeft: Radius.circular(startBottom),
      topRight: Radius.circular(endTop),
      bottomRight: Radius.circular(endBottom),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final resolved =
        colors ??
        VenireMessageBubbleColors.resolve(
          scheme,
          outgoing: outgoing,
          senderHueSeed: senderHueSeed,
        );
    final bg = selected ? scheme.secondaryContainer : resolved.container;
    final fg = selected ? scheme.onSecondaryContainer : resolved.onContainer;
    final shape = RoundedSuperellipseBorder(
      borderRadius: borderRadiusFor(outgoing: outgoing, position: position),
      side: highlightBorderColor != null
          ? BorderSide(color: highlightBorderColor!, width: 1.6)
          : BorderSide.none,
    );

    Widget content = DefaultTextStyle.merge(
      style: TextStyle(color: fg),
      child: Padding(padding: padding, child: child),
    );

    if (onTap != null || onLongPress != null) {
      content = InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        customBorder: shape,
        child: content,
      );
    }

    return ConstrainedBox(
      constraints: BoxConstraints(maxWidth: maxWidth),
      child: Material(
        color: bg,
        shape: shape,
        clipBehavior: Clip.antiAlias,
        child: content,
      ),
    );
  }
}

/// Tonal rounded reply quote or link preview card inside a [VenireMessageBubble]
/// (Pingogram `medium` 12dp corners).
class VenireMessageQuoteBlock extends StatelessWidget {
  const VenireMessageQuoteBlock({
    super.key,
    required this.title,
    this.subtitle,
    required this.backgroundColor,
    this.titleColor,
    this.subtitleColor,
    this.icon,
    this.accentBarColor,
    this.onTap,
  });

  final String title;
  final String? subtitle;
  final Color backgroundColor;
  final Color? titleColor;
  final Color? subtitleColor;
  final IconData? icon;
  final Color? accentBarColor;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final shape = VenireShapeTokens.all(VenireShapeTokens.medium);
    final inner = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (accentBarColor != null) ...[
            Container(
              width: 2.5,
              height: subtitle != null && subtitle!.isNotEmpty ? 32 : 16,
              margin: const EdgeInsets.only(top: 1, right: 8),
              decoration: BoxDecoration(
                color: accentBarColor,
                borderRadius: BorderRadius.circular(999),
              ),
            ),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (icon != null) ...[
                      Icon(icon, size: 14, color: titleColor ?? scheme.primary),
                      const SizedBox(width: 4),
                    ],
                    Flexible(
                      child: Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelMedium?.copyWith(
                          color: titleColor ?? scheme.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                if (subtitle != null && subtitle!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: subtitleColor ?? scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
    return Material(
      color: backgroundColor,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: onTap != null ? InkWell(onTap: onTap, child: inner) : inner,
    );
  }
}

/// Centered date or unread-count divider pill in a message list.
class VenireDateDividerPill extends StatelessWidget {
  const VenireDateDividerPill({
    super.key,
    required this.label,
    this.emphasized = false,
  });

  final String label;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final bg = emphasized ? scheme.primary : scheme.surfaceContainerHighest;
    final fg = emphasized ? scheme.onPrimary : scheme.onSurfaceVariant;
    final pill = Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: ShapeDecoration(
        color: bg,
        shape: VenireShapeTokens.pillShape,
      ),
      child: Text(
        label,
        style: textTheme.labelSmall?.copyWith(
          color: fg,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
    if (!emphasized) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: pill,
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
      child: Row(
        children: [
          Expanded(
            child: Divider(
              color: scheme.primary.withValues(alpha: 0.45),
              thickness: 1.5,
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: pill,
          ),
          Expanded(
            child: Divider(
              color: scheme.primary.withValues(alpha: 0.45),
              thickness: 1.5,
            ),
          ),
        ],
      ),
    );
  }
}

/// Floating pill message composer + detached circular primaryContainer action
/// button (Pingogram §6 Composer: 56dp tonal pill + 56dp circular button).
class VenireFloatingComposer extends StatelessWidget {
  const VenireFloatingComposer({
    super.key,
    required this.controller,
    required this.hintText,
    required this.sendTooltip,
    required this.onSend,
    this.fieldKey,
    this.enabled = true,
    this.busy = false,
    this.onChanged,
    this.leading,
    this.trailing,
    this.topBanner,
    this.emptyActionIcon,
    this.emptyActionTooltip,
    this.onEmptyAction,
    this.maxWidth = 640,
  });

  final TextEditingController controller;
  final String hintText;
  final String sendTooltip;
  final VoidCallback? onSend;
  final Key? fieldKey;
  final bool enabled;
  final bool busy;
  final ValueChanged<String>? onChanged;
  final Widget? leading;
  final Widget? trailing;
  final Widget? topBanner;
  final IconData? emptyActionIcon;
  final String? emptyActionTooltip;
  final VoidCallback? onEmptyAction;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;
    final pillColor = isDark
        ? scheme.surfaceContainerLow
        : scheme.surfaceContainerHigh;

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 4, 8, 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (topBanner != null) ...[
                topBanner!,
                const SizedBox(height: 6),
              ],
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: Material(
                      color: pillColor,
                      shape: VenireShapeTokens.all(
                        VenireShapeTokens.extraLargeIncreased,
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 54),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            if (leading != null)
                              Padding(
                                padding: const EdgeInsets.only(
                                  left: 4,
                                  bottom: 3,
                                ),
                                child: leading!,
                              ),
                            Expanded(
                              child: TextField(
                                key: fieldKey,
                                controller: controller,
                                enabled: enabled,
                                enableIMEPersonalizedLearning: false,
                                minLines: 1,
                                maxLines: 4,
                                onChanged: onChanged,
                                decoration: InputDecoration(
                                  hintText: hintText,
                                  border: InputBorder.none,
                                  enabledBorder: InputBorder.none,
                                  focusedBorder: InputBorder.none,
                                  disabledBorder: InputBorder.none,
                                  isDense: true,
                                  contentPadding: EdgeInsets.fromLTRB(
                                    leading == null ? 18 : 4,
                                    16,
                                    trailing == null ? 16 : 4,
                                    16,
                                  ),
                                ),
                              ),
                            ),
                            if (trailing != null)
                              Padding(
                                padding: const EdgeInsets.only(
                                  right: 4,
                                  bottom: 3,
                                ),
                                child: trailing!,
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ValueListenableBuilder<TextEditingValue>(
                    valueListenable: controller,
                    builder: (context, value, _) {
                      final hasText = value.text.trim().isNotEmpty;
                      final canSend =
                          enabled && !busy && onSend != null && hasText;
                      final showEmptyAction =
                          !hasText && emptyActionIcon != null && !busy;
                      return SizedBox(
                        width: 54,
                        height: 54,
                        child: IconButton.filledTonal(
                          tooltip: showEmptyAction
                              ? (emptyActionTooltip ?? sendTooltip)
                              : sendTooltip,
                          onPressed: showEmptyAction
                              ? (enabled ? onEmptyAction : null)
                              : (canSend ? onSend : null),
                          style: IconButton.styleFrom(
                            backgroundColor: scheme.primaryContainer,
                            foregroundColor: scheme.onPrimaryContainer,
                            disabledBackgroundColor:
                                scheme.surfaceContainerHighest,
                            disabledForegroundColor: scheme.onSurfaceVariant
                                .withValues(alpha: 0.38),
                            shape: const CircleBorder(),
                          ),
                          icon: busy
                              ? SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.2,
                                    color: scheme.onPrimaryContainer,
                                  ),
                                )
                              : Icon(
                                  showEmptyAction
                                      ? emptyActionIcon
                                      : Icons.send_rounded,
                                  size: 22,
                                ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
