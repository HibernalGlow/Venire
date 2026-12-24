import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../icons.dart';
import '../context_menu/venire_context_menu.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';
import '../venire_more_menu.dart';
import 'venire_desktop_feel.dart';

/// Preferred anchor placement for [VenireAnchoredPopover] and desktop menus.
enum VenirePopoverPlacement {
  belowStart,
  belowEnd,
  aboveStart,
  aboveEnd,
  rightStart,
  leftStart,
}

/// Pure, viewport-clamped anchor layout solver with automatic edge flipping.
///
/// Guarantees the returned [Rect] stays within [viewportSize] inset by
/// [viewportMargin], flipping across the vertical or horizontal axis whenever
/// the preferred side overflows.
Rect resolveVenireAnchoredPopoverRect({
  required Rect anchor,
  required Size popoverSize,
  required Size viewportSize,
  VenirePopoverPlacement preferredPlacement = VenirePopoverPlacement.belowStart,
  double gap = 6.0,
  EdgeInsets viewportMargin = const EdgeInsets.all(8.0),
}) {
  final minLeft = viewportMargin.left;
  final minTop = viewportMargin.top;
  final maxLeft = math.max(
    minLeft,
    viewportSize.width - viewportMargin.right - popoverSize.width,
  );
  final maxTop = math.max(
    minTop,
    viewportSize.height - viewportMargin.bottom - popoverSize.height,
  );

  double left;
  double top;

  switch (preferredPlacement) {
    case VenirePopoverPlacement.belowStart:
      left = anchor.left;
      top = anchor.bottom + gap;
      if (top + popoverSize.height > viewportSize.height - viewportMargin.bottom) {
        final flippedTop = anchor.top - gap - popoverSize.height;
        if (flippedTop >= minTop) top = flippedTop;
      }
      if (left + popoverSize.width > viewportSize.width - viewportMargin.right) {
        final flippedLeft = anchor.right - popoverSize.width;
        if (flippedLeft >= minLeft) left = flippedLeft;
      }
    case VenirePopoverPlacement.belowEnd:
      left = anchor.right - popoverSize.width;
      top = anchor.bottom + gap;
      if (top + popoverSize.height > viewportSize.height - viewportMargin.bottom) {
        final flippedTop = anchor.top - gap - popoverSize.height;
        if (flippedTop >= minTop) top = flippedTop;
      }
      if (left < minLeft) {
        final flippedLeft = anchor.left;
        if (flippedLeft + popoverSize.width <=
            viewportSize.width - viewportMargin.right) {
          left = flippedLeft;
        }
      }
    case VenirePopoverPlacement.aboveStart:
      left = anchor.left;
      top = anchor.top - gap - popoverSize.height;
      if (top < minTop) {
        final flippedTop = anchor.bottom + gap;
        if (flippedTop + popoverSize.height <=
            viewportSize.height - viewportMargin.bottom) {
          top = flippedTop;
        }
      }
      if (left + popoverSize.width > viewportSize.width - viewportMargin.right) {
        final flippedLeft = anchor.right - popoverSize.width;
        if (flippedLeft >= minLeft) left = flippedLeft;
      }
    case VenirePopoverPlacement.aboveEnd:
      left = anchor.right - popoverSize.width;
      top = anchor.top - gap - popoverSize.height;
      if (top < minTop) {
        final flippedTop = anchor.bottom + gap;
        if (flippedTop + popoverSize.height <=
            viewportSize.height - viewportMargin.bottom) {
          top = flippedTop;
        }
      }
      if (left < minLeft) {
        final flippedLeft = anchor.left;
        if (flippedLeft + popoverSize.width <=
            viewportSize.width - viewportMargin.right) {
          left = flippedLeft;
        }
      }
    case VenirePopoverPlacement.rightStart:
      left = anchor.right + gap;
      top = anchor.top;
      if (left + popoverSize.width > viewportSize.width - viewportMargin.right) {
        final flippedLeft = anchor.left - gap - popoverSize.width;
        if (flippedLeft >= minLeft) left = flippedLeft;
      }
      if (top + popoverSize.height > viewportSize.height - viewportMargin.bottom) {
        final flippedTop = anchor.bottom - popoverSize.height;
        if (flippedTop >= minTop) top = flippedTop;
      }
    case VenirePopoverPlacement.leftStart:
      left = anchor.left - gap - popoverSize.width;
      top = anchor.top;
      if (left < minLeft) {
        final flippedLeft = anchor.right + gap;
        if (flippedLeft + popoverSize.width <=
            viewportSize.width - viewportMargin.right) {
          left = flippedLeft;
        }
      }
      if (top + popoverSize.height > viewportSize.height - viewportMargin.bottom) {
        final flippedTop = anchor.bottom - popoverSize.height;
        if (flippedTop >= minTop) top = flippedTop;
      }
  }

  return Rect.fromLTWH(
    left.clamp(minLeft, maxLeft),
    top.clamp(minTop, maxTop),
    popoverSize.width,
    popoverSize.height,
  );
}

/// Shows an anchored desktop popover (`components.desktop_interaction_layer`)
/// with automatic edge flipping, superellipse framing, zero dark modal scrim,
/// and [VenireMotionRole.overlayPopover] motion.
Future<T?> showVenireDesktopAnchoredPopover<T>({
  required BuildContext context,
  required Rect anchorRect,
  required WidgetBuilder builder,
  VenirePopoverPlacement placement = VenirePopoverPlacement.belowStart,
  double gap = 6.0,
  EdgeInsets viewportMargin = const EdgeInsets.all(8.0),
  double? minWidth,
  double? maxWidth,
  double maxHeight = 440.0,
  bool useRootNavigator = false,
}) {
  final tokens = VenireDesktopFeelScope.tokensOf(context);
  final desktopActive = VenireDesktopFeelScope.isActive(context);
  final barrierLabel =
      MaterialLocalizations.of(context).modalBarrierDismissLabel;
  final navigator = Navigator.of(context, rootNavigator: useRootNavigator);
  final motionSpec = VenireMotionRegistry.resolve(
    context,
    VenireMotionRole.overlayPopover,
  );

  return navigator.push<T>(
    _VenireDesktopAnchoredPopoverRoute<T>(
      anchorRect: anchorRect,
      placement: placement,
      gap: gap,
      viewportMargin: viewportMargin,
      minWidth: minWidth,
      maxWidth: maxWidth,
      maxHeight: maxHeight,
      barrierLabel: barrierLabel,
      transitionDuration: motionSpec.duration,
      transitionCurve: motionSpec.curve,
      desktopActive: desktopActive,
      tokens: tokens,
      builder: builder,
    ),
  );
}

class _VenireDesktopAnchoredPopoverRoute<T> extends PopupRoute<T> {
  _VenireDesktopAnchoredPopoverRoute({
    required this.anchorRect,
    required this.placement,
    required this.gap,
    required this.viewportMargin,
    required this.minWidth,
    required this.maxWidth,
    required this.maxHeight,
    required this.barrierLabel,
    required Duration transitionDuration,
    required this.transitionCurve,
    required this.desktopActive,
    required this.tokens,
    required this.builder,
  }) : _transitionDuration = transitionDuration;

  final Rect anchorRect;
  final VenirePopoverPlacement placement;
  final double gap;
  final EdgeInsets viewportMargin;
  final double? minWidth;
  final double? maxWidth;
  final double maxHeight;
  @override
  final String barrierLabel;
  final Duration _transitionDuration;
  final Curve transitionCurve;
  final bool desktopActive;
  final VenireDesktopFeelTokens tokens;
  final WidgetBuilder builder;

  @override
  Color? get barrierColor => Colors.transparent;

  @override
  bool get barrierDismissible => true;

  @override
  Duration get transitionDuration => _transitionDuration;

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final surfaceColor = scheme.brightness == Brightness.dark
        ? scheme.surfaceContainerHigh
        : scheme.surfaceContainerLowest;
    final cardRadius = BorderRadius.circular(VenireShapes.large);
    final shape = RoundedSuperellipseBorder(
      borderRadius: cardRadius,
      side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.35)),
    );
    final shadowBase = scheme.brightness == Brightness.dark
        ? Colors.black
        : scheme.shadow;
    final shadows = <BoxShadow>[
      BoxShadow(
        color: shadowBase.withValues(alpha: 0.11),
        blurRadius: 28,
        offset: const Offset(0, 10),
      ),
      BoxShadow(
        color: shadowBase.withValues(alpha: 0.05),
        blurRadius: 8,
        offset: const Offset(0, 2),
      ),
    ];

    return VenireDesktopFeelScope(
      enabled: desktopActive,
      tokens: tokens,
      child: CustomSingleChildLayout(
        delegate: _VenireAnchoredPopoverLayoutDelegate(
          anchorRect: anchorRect,
          placement: placement,
          gap: gap,
          viewportMargin: viewportMargin,
          maxHeight: maxHeight,
        ),
        child: ConstrainedBox(
          constraints: BoxConstraints(
            minWidth: minWidth ?? 0.0,
            maxWidth: maxWidth ?? double.infinity,
            maxHeight: maxHeight,
          ),
          child: DecoratedBox(
            decoration: ShapeDecoration(
              color: surfaceColor,
              shape: shape,
              shadows: shadows,
            ),
            child: ClipRSuperellipse(
              borderRadius: cardRadius,
              child: Material(
                type: MaterialType.transparency,
                child: Builder(builder: builder),
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget buildTransitions(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    if (_transitionDuration == Duration.zero) return child;
    final curved = CurvedAnimation(
      parent: animation,
      curve: transitionCurve,
      reverseCurve: transitionCurve,
    );
    return FadeTransition(
      opacity: curved,
      child: ScaleTransition(
        scale: Tween<double>(begin: 0.96, end: 1.0).animate(curved),
        child: child,
      ),
    );
  }
}

class _VenireAnchoredPopoverLayoutDelegate extends SingleChildLayoutDelegate {
  _VenireAnchoredPopoverLayoutDelegate({
    required this.anchorRect,
    required this.placement,
    required this.gap,
    required this.viewportMargin,
    required this.maxHeight,
  });

  final Rect anchorRect;
  final VenirePopoverPlacement placement;
  final double gap;
  final EdgeInsets viewportMargin;
  final double maxHeight;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final maxW = math.max(
      0.0,
      constraints.maxWidth - viewportMargin.horizontal,
    );
    final maxH = math.max(
      0.0,
      math.min(maxHeight, constraints.maxHeight - viewportMargin.vertical),
    );
    return BoxConstraints(maxWidth: maxW, maxHeight: maxH);
  }

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final resolved = resolveVenireAnchoredPopoverRect(
      anchor: anchorRect,
      popoverSize: childSize,
      viewportSize: size,
      preferredPlacement: placement,
      gap: gap,
      viewportMargin: viewportMargin,
    );
    return resolved.topLeft;
  }

  @override
  bool shouldRelayout(
    covariant _VenireAnchoredPopoverLayoutDelegate oldDelegate,
  ) {
    return oldDelegate.anchorRect != anchorRect ||
        oldDelegate.placement != placement ||
        oldDelegate.gap != gap ||
        oldDelegate.viewportMargin != viewportMargin ||
        oldDelegate.maxHeight != maxHeight;
  }
}

/// Declarative anchor trigger that opens a [showVenireDesktopAnchoredPopover]
/// anchored to its own render bounds.
class VenireAnchoredPopover extends StatelessWidget {
  const VenireAnchoredPopover({
    super.key,
    required this.triggerBuilder,
    required this.popoverBuilder,
    this.placement = VenirePopoverPlacement.belowStart,
    this.gap = 6.0,
    this.viewportMargin = const EdgeInsets.all(8.0),
    this.minWidth,
    this.maxWidth,
    this.maxHeight = 440.0,
  });

  final Widget Function(BuildContext context, VoidCallback open) triggerBuilder;
  final WidgetBuilder popoverBuilder;
  final VenirePopoverPlacement placement;
  final double gap;
  final EdgeInsets viewportMargin;
  final double? minWidth;
  final double? maxWidth;
  final double maxHeight;

  Rect _resolveAnchorRect(BuildContext triggerContext) {
    final box = triggerContext.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return Rect.zero;
    final overlay =
        Navigator.of(triggerContext).overlay?.context.findRenderObject()
            as RenderBox?;
    final topLeft = box.localToGlobal(Offset.zero, ancestor: overlay);
    return topLeft & box.size;
  }

  @override
  Widget build(BuildContext context) {
    return Builder(
      builder: (triggerContext) {
        return triggerBuilder(triggerContext, () {
          showVenireDesktopAnchoredPopover<void>(
            context: triggerContext,
            anchorRect: _resolveAnchorRect(triggerContext),
            placement: placement,
            gap: gap,
            viewportMargin: viewportMargin,
            minWidth: minWidth,
            maxWidth: maxWidth,
            maxHeight: maxHeight,
            builder: popoverBuilder,
          );
        });
      },
    );
  }
}

/// Compact desktop context menu surface (`tokens.desktop_feel`):
/// - Fixed 248dp width, 32dp row height, 10dp superellipse row radius.
/// - Zero Material ripple; uses [VenireDesktopStateLayer] (0.08 hover / 0.12 press).
class VenireDesktopCompactContextMenu extends StatelessWidget {
  const VenireDesktopCompactContextMenu({
    super.key,
    required this.items,
    this.header,
    this.footer,
  });

  final List<VenireMoreMenuItem> items;
  final Widget? header;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final tokens = VenireDesktopFeelScope.tokensOf(context);
    final scheme = Theme.of(context).colorScheme;
    final rowShape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(tokens.contextMenuRowRadius),
    );

    return SizedBox(
      width: tokens.contextMenuWidth,
      child: Padding(
        padding: const EdgeInsets.all(6),
        child: SingleChildScrollView(
          physics: const ClampingScrollPhysics(),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (header != null) header!,
              for (var i = 0; i < items.length; i++) ...[
                if (items[i].dividerBefore && i > 0)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Divider(
                      height: 1,
                      thickness: 1,
                      color: scheme.outlineVariant.withValues(alpha: 0.35),
                    ),
                  ),
                if (items[i].sectionTitle != null)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(10, 6, 10, 2),
                    child: Semantics(
                      header: true,
                      child: Text(
                        items[i].sectionTitle!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ),
                _VenireDesktopCompactMenuRow(
                  item: items[i],
                  rowHeight: tokens.contextMenuRowHeight,
                  rowShape: rowShape,
                ),
              ],
              if (footer != null) footer!,
            ],
          ),
        ),
      ),
    );
  }
}

class _VenireDesktopCompactMenuRow extends StatelessWidget {
  const _VenireDesktopCompactMenuRow({
    required this.item,
    required this.rowHeight,
    required this.rowShape,
  });

  final VenireMoreMenuItem item;
  final double rowHeight;
  final ShapeBorder rowShape;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final enabled = item.onPressed != null;
    final baseColor = item.danger ? scheme.error : scheme.onSurface;
    final fg = enabled ? baseColor : baseColor.withValues(alpha: 0.38);
    final secondary = enabled
        ? scheme.onSurfaceVariant
        : scheme.onSurfaceVariant.withValues(alpha: 0.38);
    final labelStyle = Theme.of(context).textTheme.bodySmall?.copyWith(
      fontSize: 13,
      fontWeight: FontWeight.w500,
      color: fg,
    );

    return VenireDesktopStateLayer(
      key: item.key,
      enabled: enabled,
      shape: rowShape,
      tintColor: item.danger ? scheme.error : scheme.onSurface,
      onTap: enabled
          ? () {
              HapticFeedback.selectionClick();
              Navigator.of(context).pop();
              item.onPressed?.call();
            }
          : null,
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: rowHeight),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          child: Row(
            children: [
              if (item.leading != null) ...[
                IconTheme.merge(
                  data: IconThemeData(size: 16, color: fg),
                  child: item.leading!,
                ),
                const SizedBox(width: 10),
              ] else if (item.glyph != null) ...[
                GlyphIcon(item.glyph!, size: 16, color: fg),
                const SizedBox(width: 10),
              ] else if (item.icon != null) ...[
                VenireAutoGlyphIcon.fromIconData(
                  item.icon,
                  size: 16,
                  color: fg,
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Text(
                  item.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: labelStyle,
                ),
              ),
              if (item.detail != null) ...[
                const SizedBox(width: 8),
                Text(
                  item.detail!,
                  maxLines: 1,
                  style: labelStyle?.copyWith(color: secondary),
                ),
              ],
              if (item.checked == true) ...[
                const SizedBox(width: 8),
                GlyphIcon(AppGlyphs.check, size: 14, color: scheme.primary),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Shows a compact desktop context menu (`248dp` width, `32dp` row height,
/// `10dp` superellipse rows) anchored at [anchorRect] with edge auto-flip.
Future<void> showVenireDesktopCompactContextMenu({
  required BuildContext context,
  required Rect anchorRect,
  required List<VenireMoreMenuItem> items,
  VenirePopoverPlacement placement = VenirePopoverPlacement.belowStart,
  Widget? header,
  Widget? footer,
}) {
  final tokens = VenireDesktopFeelScope.tokensOf(context);
  return showVenireDesktopAnchoredPopover<void>(
    context: context,
    anchorRect: anchorRect,
    placement: placement,
    minWidth: tokens.contextMenuWidth,
    maxWidth: tokens.contextMenuWidth,
    builder: (_) => VenireDesktopCompactContextMenu(
      items: items,
      header: header,
      footer: footer,
    ),
  );
}

/// Adapter that renders an existing [VenireContextMenuDefinition] using the
/// compact desktop context menu surface.
Future<void> showVenireDesktopCompactContextMenuFromDefinition({
  required BuildContext context,
  required Rect anchorRect,
  required VenireContextMenuDefinition definition,
  required VenireContextMenuViewOf viewOf,
  VenireContextMenuLayout? layout,
  VenirePopoverPlacement placement = VenirePopoverPlacement.belowStart,
  String moreLabel = 'More',
}) {
  final plan = resolveVenireContextMenu(definition, layout);
  final items = buildVenireContextMenuItems(
    plan,
    viewOf,
    moreLabel: moreLabel,
    onMore: plan.collapsed.isEmpty
        ? null
        : () {
            showVenireDesktopCompactContextMenu(
              context: context,
              anchorRect: anchorRect,
              placement: placement,
              items: buildVenireContextMenuItems(
                VenireContextMenuPlan(list: plan.collapsed),
                viewOf,
              ),
            );
          },
  );
  return showVenireDesktopCompactContextMenu(
    context: context,
    anchorRect: anchorRect,
    placement: placement,
    items: items,
  );
}

/// Enforces `tokens.desktop_feel.bottomSheetDisallowed`:
/// - On desktop feel, routes directly to [showVenireDesktopAnchoredPopover].
/// - On touch/mobile, falls back to [mobileSheetBuilder] or [showModalBottomSheet].
Future<T?> showVenireAdaptivePanel<T>({
  required BuildContext context,
  required Rect anchorRect,
  required WidgetBuilder builder,
  VenirePopoverPlacement desktopPlacement = VenirePopoverPlacement.belowStart,
  double? desktopMinWidth,
  double? desktopMaxWidth,
  Future<T?> Function(BuildContext context, WidgetBuilder builder)?
  mobileSheetBuilder,
}) {
  if (VenireDesktopFeelScope.isBottomSheetDisallowed(context)) {
    return showVenireDesktopAnchoredPopover<T>(
      context: context,
      anchorRect: anchorRect,
      placement: desktopPlacement,
      minWidth: desktopMinWidth,
      maxWidth: desktopMaxWidth,
      builder: builder,
    );
  }
  if (mobileSheetBuilder != null) {
    return mobileSheetBuilder(context, builder);
  }
  return showModalBottomSheet<T>(context: context, builder: builder);
}
