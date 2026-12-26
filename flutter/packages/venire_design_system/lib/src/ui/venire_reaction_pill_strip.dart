import 'dart:math' as math;

// VenireTheme and its hosts still use Flutter SDK ThemeData.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../expressive_shapes.dart';
import 'venire_emoji_font.dart';
import 'venire_reaction_wheel_models.dart';

/// Compact top-right pill strip showing up to [maxVisible] reaction pills + `+N`,
/// or a plain Keep badge when [showPlainKeepWhenEmpty] is true, and zero height when empty.
class VenireReactionPillStrip extends StatelessWidget {
  const VenireReactionPillStrip({
    super.key,
    required this.items,
    this.showPlainKeepWhenEmpty = false,
    this.plainKeepBadge,
    this.maxVisible = 3,
    this.useTwitterEmojiFont = true,
    this.onTapItem,
    this.onTapOverflow,
    this.onTapPlainKeep,
  });

  final List<VenireReactionSlotItem> items;
  final bool showPlainKeepWhenEmpty;
  final Widget? plainKeepBadge;
  final int maxVisible;
  final bool useTwitterEmojiFont;
  final ValueChanged<String>? onTapItem;
  final VoidCallback? onTapOverflow;
  final VoidCallback? onTapPlainKeep;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      if (!showPlainKeepWhenEmpty || plainKeepBadge == null) {
        return const SizedBox.shrink();
      }
      if (onTapPlainKeep == null) return plainKeepBadge!;
      return GestureDetector(onTap: onTapPlainKeep, child: plainKeepBadge);
    }

    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return LayoutBuilder(
      builder: (context, constraints) {
        final available = constraints.hasBoundedWidth
            ? constraints.maxWidth
            : 200.0;
        if (available < 68.0) {
          final first = items.first;
          final extra = items.length - 1;
          return FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerRight,
            child: Tooltip(
              message: first.label,
              child: Material(
                key: extra > 0
                    ? const ValueKey('venire_reaction_pill_overflow')
                    : ValueKey('venire_reaction_pill_${first.id}'),
                color: scheme.secondaryContainer.withValues(alpha: 0.92),
                shape: VenireShapes.pillShape,
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: extra > 0
                      ? onTapOverflow
                      : (onTapItem == null ? null : () => onTapItem!(first.id)),
                  child: SizedBox(
                    height: 22,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 6),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          first.imageWidget ??
                              VenireEmojiGlyph(
                                first.glyph,
                                size: 12,
                                height: 1,
                                useTwitterEmojiFont: useTwitterEmojiFont,
                              ),
                          if (extra > 0) ...[
                            const SizedBox(width: 3),
                            Text(
                              '+$extra',
                              style: textTheme.labelSmall?.copyWith(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                color: scheme.onSecondaryContainer,
                                height: 1,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        }
        final cap = available < 118.0 ? math.min(2, maxVisible) : maxVisible;
        final visible = items.take(cap).toList(growable: false);
        final overflow = items.length - visible.length;

        return FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerRight,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < visible.length; i++) ...[
                if (i > 0) const SizedBox(width: 3),
                Tooltip(
                  message: visible[i].label,
                  child: Material(
                    key: ValueKey('venire_reaction_pill_${visible[i].id}'),
                    color: scheme.secondaryContainer.withValues(alpha: 0.92),
                    shape: VenireShapes.pillShape,
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: onTapItem == null
                          ? null
                          : () => onTapItem!(visible[i].id),
                      child: SizedBox(
                        height: 22,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          child: Center(
                            child:
                                visible[i].imageWidget ??
                                VenireEmojiGlyph(
                                  visible[i].glyph,
                                  size: 12,
                                  height: 1,
                                  useTwitterEmojiFont: useTwitterEmojiFont,
                                ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
              if (overflow > 0) ...[
                const SizedBox(width: 3),
                Material(
                  key: const ValueKey('venire_reaction_pill_overflow'),
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
                  shape: VenireShapes.pillShape,
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: onTapOverflow,
                    child: SizedBox(
                      height: 22,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        child: Center(
                          child: Text(
                            '+$overflow',
                            style: textTheme.labelSmall?.copyWith(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: scheme.onSurface,
                              height: 1,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}
