import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';
import '../venire_more_menu.dart';
import 'venire_emoji_font.dart';
import 'venire_reaction_wheel_models.dart';

export 'venire_reaction_wheel_models.dart';

/// Shared controller allowing external gesture triggers (such as [BookmarkArtistAnchor])
/// to drive [VenireReactionWheelOverlay] during a single hold-drag gesture.
class VenireReactionWheelController extends ChangeNotifier {
  OverlayEntry? _entry;
  bool _sticky = false;
  VenireReactionWheelHit? _hovered;
  int? _lastRing;
  VenireReactionWheelLayout? _layout;

  bool get isOpen => _entry != null;
  bool get isSticky => _sticky;
  VenireReactionWheelHit? get hovered => _hovered;

  void open({
    required BuildContext context,
    required Offset anchorGlobal,
    required bool sticky,
    required List<VenireReactionSlotItem> innerItems,
    required List<VenireReactionSlotItem> outerItems,
    required VenireReactionWheelConfig config,
    required ValueChanged<String> onToggleSlot,
    VoidCallback? onOpenMore,
    VoidCallback? onDismissed,
    String moreLabel = 'More emojis',
    String closeLabel = 'Close',
  }) {
    dismiss(notifyDismissCallback: false);

    if (MediaQuery.accessibleNavigationOf(context)) {
      _openAccessibleMenu(
        context: context,
        anchorGlobal: anchorGlobal,
        innerItems: innerItems,
        outerItems: outerItems,
        secondRingEnabled: config.secondRingEnabled,
        useTwitterEmojiFont: config.useTwitterEmojiFont,
        onToggleSlot: onToggleSlot,
        onOpenMore: onOpenMore,
        onDismissed: onDismissed,
        moreLabel: moreLabel,
      );
      return;
    }

    final overlay = Overlay.of(context, rootOverlay: true);
    _sticky = sticky;
    _hovered = null;
    _lastRing = null;

    _entry = OverlayEntry(
      builder: (overlayContext) => _VenireReactionWheelOverlayView(
        controller: this,
        anchorGlobal: anchorGlobal,
        innerItems: innerItems,
        outerItems: outerItems,
        config: config,
        onToggleSlot: onToggleSlot,
        onOpenMore: () {
          dismiss();
          onOpenMore?.call();
        },
        onDismiss: dismiss,
        moreLabel: moreLabel,
        closeLabel: closeLabel,
      ),
    );
    _onDismissedCallback = onDismissed;
    overlay.insert(_entry!);
    notifyListeners();
  }

  VoidCallback? _onDismissedCallback;

  void updatePointer(
    Offset globalPosition, {
    required VenireReactionWheelConfig config,
  }) {
    if (_entry == null) return;
    final layout = _layout;
    if (layout == null) return;
    final delta = globalPosition - layout.origin;
    final nextHit = hitTestVenireReactionWheel(
      pointerOffsetFromCenter: delta,
      layout: layout,
      deadzoneRadius: config.deadzoneRadius,
      outerThresholdRadius: config.outerThresholdRadius,
      secondRingEnabled: config.secondRingEnabled,
    );
    if (nextHit != _hovered) {
      if (config.hapticsEnabled) {
        if (nextHit != null && _lastRing != null && nextHit.ring != _lastRing) {
          HapticFeedback.mediumImpact();
        } else if (nextHit != null) {
          HapticFeedback.selectionClick();
        }
      }
      _lastRing = nextHit?.ring;
      _hovered = nextHit;
      notifyListeners();
    }
  }

  void finishDrag({
    required List<VenireReactionSlotItem> innerItems,
    required List<VenireReactionSlotItem> outerItems,
    required ValueChanged<String> onToggleSlot,
    required VenireReactionWheelConfig config,
  }) {
    if (_entry == null) return;
    final hit = _hovered;
    if (hit == null) {
      // Released inside center deadzone -> stay open in sticky multi-select mode.
      _sticky = true;
      notifyListeners();
      return;
    }
    final list = hit.ring == 1 ? outerItems : innerItems;
    if (hit.index >= 0 && hit.index < list.length) {
      if (config.hapticsEnabled) {
        HapticFeedback.lightImpact();
      }
      onToggleSlot(list[hit.index].id);
    }
    dismiss();
  }

  void dismiss({
    bool notifyDismissCallback = true,
    bool notify = true,
  }) {
    final entry = _entry;
    _entry = null;
    _sticky = false;
    _hovered = null;
    _lastRing = null;
    _layout = null;
    entry?.remove();
    entry?.dispose();
    final cb = _onDismissedCallback;
    _onDismissedCallback = null;
    if (notifyDismissCallback) {
      cb?.call();
    }
    if (notify) {
      notifyListeners();
    }
  }

  @override
  void dispose() {
    dismiss(notifyDismissCallback: false, notify: false);
    super.dispose();
  }

  void _openAccessibleMenu({
    required BuildContext context,
    required Offset anchorGlobal,
    required List<VenireReactionSlotItem> innerItems,
    required List<VenireReactionSlotItem> outerItems,
    required bool secondRingEnabled,
    required bool useTwitterEmojiFont,
    required ValueChanged<String> onToggleSlot,
    VoidCallback? onOpenMore,
    VoidCallback? onDismissed,
    required String moreLabel,
  }) {
    final all = [...innerItems, if (secondRingEnabled) ...outerItems];
    unawaited(
      showVenireAnchoredMenu(
        context: context,
        anchorOf: () => anchorGlobal & const Size(1, 1),
        items: [
          for (final item in all)
            VenireMoreMenuItem(
              key: ValueKey('reaction_a11y_item_${item.id}'),
              leading:
                  item.imageWidget ??
                  VenireEmojiGlyph(
                    item.glyph,
                    size: 18,
                    useTwitterEmojiFont: useTwitterEmojiFont,
                  ),
              label: item.label,
              checked: item.selected,
              onPressed: () => onToggleSlot(item.id),
            ),
          if (onOpenMore != null)
            VenireMoreMenuItem(
              key: const ValueKey('reaction_a11y_more'),
              icon: Icons.more_horiz_rounded,
              label: moreLabel,
              dividerBefore: true,
              onPressed: onOpenMore,
            ),
        ],
      ).whenComplete(() => onDismissed?.call()),
    );
  }
}

class _VenireReactionWheelOverlayView extends StatefulWidget {
  const _VenireReactionWheelOverlayView({
    required this.controller,
    required this.anchorGlobal,
    required this.innerItems,
    required this.outerItems,
    required this.config,
    required this.onToggleSlot,
    required this.onOpenMore,
    required this.onDismiss,
    required this.moreLabel,
    required this.closeLabel,
  });

  final VenireReactionWheelController controller;
  final Offset anchorGlobal;
  final List<VenireReactionSlotItem> innerItems;
  final List<VenireReactionSlotItem> outerItems;
  final VenireReactionWheelConfig config;
  final ValueChanged<String> onToggleSlot;
  final VoidCallback onOpenMore;
  final VoidCallback onDismiss;
  final String moreLabel;
  final String closeLabel;

  @override
  State<_VenireReactionWheelOverlayView> createState() =>
      _VenireReactionWheelOverlayViewState();
}

class _VenireReactionWheelOverlayViewState
    extends State<_VenireReactionWheelOverlayView> {
  final Set<String> _stickyToggled = {};
  bool _entered = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) setState(() => _entered = true);
    });
  }

  bool _isSelected(VenireReactionSlotItem item) =>
      _stickyToggled.contains(item.id) ? !item.selected : item.selected;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final role = context.venireMotionRole(VenireMotionRole.overlayPopover);
    final duration = role.duration;
    final curve = role.curve;

    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final size = MediaQuery.sizeOf(context);
        final outerCount = widget.config.secondRingEnabled
            ? widget.outerItems.length
            : 0;
        final layout = computeVenireReactionWheelLayout(
          anchorCenter: widget.anchorGlobal,
          viewportSize: size,
          innerCount: widget.innerItems.length,
          outerCount: outerCount,
          innerRadius: widget.config.innerRadius,
          outerRadius: widget.config.outerRadius,
          slotSize: widget.config.slotSize,
        );
        widget.controller._layout = layout;
        final hovered = widget.controller.hovered;
        final sticky = widget.controller.isSticky;

        return Material(
          color: Colors.transparent,
          child: Stack(
            children: [
              Positioned.fill(
                child: GestureDetector(
                  key: const ValueKey('venire_reaction_wheel_scrim'),
                  behavior: HitTestBehavior.translucent,
                  onTap: widget.onDismiss,
                  child: const SizedBox.expand(),
                ),
              ),
              if (widget.config.secondRingEnabled && outerCount > 0)
                Positioned.fromRect(
                  rect: Rect.fromCircle(
                    center: layout.origin,
                    radius: widget.config.outerRadius,
                  ),
                  child: IgnorePointer(
                    child: AnimatedOpacity(
                      duration: duration,
                      curve: curve,
                      opacity: _entered ? 1.0 : 0.0,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: scheme.outlineVariant.withValues(alpha: 0.35),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              Positioned.fromRect(
                rect: Rect.fromCircle(
                  center: layout.origin,
                  radius: widget.config.innerRadius,
                ),
                child: IgnorePointer(
                  child: AnimatedOpacity(
                    duration: duration,
                    curve: curve,
                    opacity: _entered ? 1.0 : 0.0,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: scheme.surfaceContainerLowest.withValues(
                          alpha: 0.22,
                        ),
                        border: Border.all(
                          color: scheme.outlineVariant.withValues(alpha: 0.45),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              for (var i = 0; i < layout.innerSlots.length; i++)
                ..._buildSlotWidgets(
                  context: context,
                  slotLayout: layout.innerSlots[i],
                  item: widget.innerItems[i],
                  isHovered: hovered?.ring == 0 && hovered?.index == i,
                  sticky: sticky,
                  duration: duration,
                  curve: curve,
                ),
              for (var i = 0; i < layout.outerSlots.length; i++)
                ..._buildSlotWidgets(
                  context: context,
                  slotLayout: layout.outerSlots[i],
                  item: widget.outerItems[i],
                  isHovered: hovered?.ring == 1 && hovered?.index == i,
                  sticky: sticky,
                  duration: duration,
                  curve: curve,
                ),
              Positioned(
                left: layout.origin.dx - 22,
                top: layout.origin.dy - 22,
                width: 44,
                height: 44,
                child: Tooltip(
                  message: widget.moreLabel,
                  child: Material(
                    key: const ValueKey('venire_reaction_wheel_more_btn'),
                    color: scheme.surfaceContainerHigh,
                    elevation: 4,
                    shape: RoundedSuperellipseBorder(
                      borderRadius: BorderRadius.circular(VenireShapes.full),
                      side: BorderSide(color: scheme.outlineVariant),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: widget.onOpenMore,
                      child: Icon(
                        Icons.more_horiz_rounded,
                        size: 20,
                        color: scheme.onSurface,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  List<Widget> _buildSlotWidgets({
    required BuildContext context,
    required VenireReactionWheelSlotLayout slotLayout,
    required VenireReactionSlotItem item,
    required bool isHovered,
    required bool sticky,
    required Duration duration,
    required Curve curve,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final slotSize = widget.config.slotSize;
    final selected = _isSelected(item);
    final scale = !_entered ? 0.85 : (isHovered ? 1.16 : 1.0);
    final bg = isHovered
        ? scheme.primaryContainer
        : (selected ? scheme.secondaryContainer : scheme.surfaceContainerHigh);
    final borderColor = isHovered
        ? scheme.primary
        : (selected
              ? scheme.secondary.withValues(alpha: 0.7)
              : scheme.outlineVariant.withValues(alpha: 0.7));
    final labelFg = isHovered
        ? scheme.onPrimaryContainer
        : (selected ? scheme.onSecondaryContainer : scheme.onSurface);

    final pos = _entered ? slotLayout.center : widget.anchorGlobal;
    final labelText = item.label.trim();
    const double labelBoxWidth = 76.0;

    return [
      AnimatedPositioned(
        duration: duration,
        curve: curve,
        left: pos.dx - slotSize / 2,
        top: pos.dy - slotSize / 2,
        width: slotSize,
        height: slotSize,
        child: AnimatedScale(
          duration: duration,
          curve: curve,
          scale: scale,
          child: Tooltip(
            message: item.label,
            child: Material(
              key: ValueKey('venire_reaction_slot_${slotLayout.ring}_${item.id}'),
              color: bg,
              elevation: isHovered ? 6 : 3,
              shape: RoundedSuperellipseBorder(
                borderRadius: BorderRadius.circular(VenireShapes.full),
                side: BorderSide(
                  color: borderColor,
                  width: isHovered ? 1.8 : 1.0,
                ),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: sticky
                    ? () {
                        if (widget.config.hapticsEnabled) {
                          HapticFeedback.selectionClick();
                        }
                        setState(() {
                          if (!_stickyToggled.add(item.id)) {
                            _stickyToggled.remove(item.id);
                          }
                        });
                        widget.onToggleSlot(item.id);
                      }
                    : null,
                child: Center(
                  child:
                      item.imageWidget ??
                      VenireEmojiGlyph(
                        item.glyph,
                        size: slotSize * 0.45,
                        height: 1.0,
                        useTwitterEmojiFont: widget.config.useTwitterEmojiFont,
                      ),
                ),
              ),
            ),
          ),
        ),
      ),
      if (widget.config.showSlotLabels && labelText.isNotEmpty)
        AnimatedPositioned(
          duration: duration,
          curve: curve,
          left: pos.dx - labelBoxWidth / 2,
          top: pos.dy + slotSize / 2 + 2,
          width: labelBoxWidth,
          child: IgnorePointer(
            child: AnimatedOpacity(
              duration: duration,
              curve: curve,
              opacity: _entered ? 1.0 : 0.0,
              child: Center(
                child: DecoratedBox(
                  key: ValueKey(
                    'venire_reaction_slot_label_${slotLayout.ring}_${item.id}',
                  ),
                  decoration: ShapeDecoration(
                    color: bg.withValues(alpha: 0.94),
                    shape: RoundedSuperellipseBorder(
                      borderRadius: BorderRadius.circular(VenireShapes.full),
                      side: BorderSide(
                        color: borderColor.withValues(alpha: 0.7),
                        width: 0.8,
                      ),
                    ),
                    shadows: [
                      BoxShadow(
                        color: scheme.shadow.withValues(alpha: 0.12),
                        blurRadius: 4,
                        offset: const Offset(0, 1),
                      ),
                    ],
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 1.5,
                    ),
                    child: Text(
                      labelText,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: textTheme.labelSmall?.copyWith(
                        fontSize: 10,
                        height: 1.15,
                        fontWeight: isHovered || selected
                            ? FontWeight.w700
                            : FontWeight.w600,
                        color: labelFg,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
    ];
  }
}

/// Hybrid gesture trigger wrapping any button/trigger widget to open
/// [VenireReactionWheelOverlay] on tap (sticky multi-select) or hold-drag (fast toggle).
class VenireReactionWheelTrigger extends StatefulWidget {
  const VenireReactionWheelTrigger({
    super.key,
    required this.innerItems,
    this.outerItems = const [],
    this.config = VenireReactionWheelConfig.defaults,
    required this.onToggleSlot,
    this.controller,
    this.onOpenMore,
    this.onWheelOpened,
    this.onWheelClosed,
    this.allowImmediatePan = false,
    this.moreLabel = 'More emojis',
    this.closeLabel = 'Close',
    required this.child,
  });

  final List<VenireReactionSlotItem> innerItems;
  final List<VenireReactionSlotItem> outerItems;
  final VenireReactionWheelConfig config;
  final ValueChanged<String> onToggleSlot;
  final VenireReactionWheelController? controller;
  final VoidCallback? onOpenMore;
  final VoidCallback? onWheelOpened;
  final VoidCallback? onWheelClosed;
  final bool allowImmediatePan;
  final String moreLabel;
  final String closeLabel;
  final Widget child;

  @override
  State<VenireReactionWheelTrigger> createState() =>
      _VenireReactionWheelTriggerState();
}

class _VenireReactionWheelTriggerState
    extends State<VenireReactionWheelTrigger> {
  VenireReactionWheelController? _ownedWheel;
  Offset? _panStartGlobal;

  VenireReactionWheelController get _wheel =>
      widget.controller ?? (_ownedWheel ??= VenireReactionWheelController());

  @override
  void dispose() {
    _ownedWheel?.dispose();
    super.dispose();
  }

  Offset _centerGlobal() {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return Offset.zero;
    return box.localToGlobal(box.size.center(Offset.zero));
  }

  void _openSticky() {
    widget.onWheelOpened?.call();
    _wheel.open(
      context: context,
      anchorGlobal: _centerGlobal(),
      sticky: true,
      innerItems: widget.innerItems,
      outerItems: widget.outerItems,
      config: widget.config,
      onToggleSlot: widget.onToggleSlot,
      onOpenMore: widget.onOpenMore,
      onDismissed: widget.onWheelClosed,
      moreLabel: widget.moreLabel,
      closeLabel: widget.closeLabel,
    );
  }

  void _startHoldDrag(Offset globalPos) {
    widget.onWheelOpened?.call();
    _wheel.open(
      context: context,
      anchorGlobal: globalPos,
      sticky: false,
      innerItems: widget.innerItems,
      outerItems: widget.outerItems,
      config: widget.config,
      onToggleSlot: widget.onToggleSlot,
      onOpenMore: widget.onOpenMore,
      onDismissed: widget.onWheelClosed,
      moreLabel: widget.moreLabel,
      closeLabel: widget.closeLabel,
    );
  }

  @override
  Widget build(BuildContext context) {
    final delay = Duration(milliseconds: widget.config.longPressDelayMs);
    return RawGestureDetector(
      behavior: HitTestBehavior.translucent,
      gestures: {
        TapGestureRecognizer:
            GestureRecognizerFactoryWithHandlers<TapGestureRecognizer>(
              () => TapGestureRecognizer(),
              (instance) {
                instance.onTap = _openSticky;
              },
            ),
        LongPressGestureRecognizer:
            GestureRecognizerFactoryWithHandlers<LongPressGestureRecognizer>(
              () => LongPressGestureRecognizer(duration: delay),
              (instance) {
                instance.onLongPressStart = (d) =>
                    _startHoldDrag(d.globalPosition);
                instance.onLongPressMoveUpdate = (d) => _wheel.updatePointer(
                  d.globalPosition,
                  config: widget.config,
                );
                instance.onLongPressEnd = (_) => _wheel.finishDrag(
                  innerItems: widget.innerItems,
                  outerItems: widget.outerItems,
                  onToggleSlot: widget.onToggleSlot,
                  config: widget.config,
                );
                instance.onLongPressCancel = () => _wheel.dismiss();
              },
            ),
        if (widget.allowImmediatePan)
          PanGestureRecognizer:
              GestureRecognizerFactoryWithHandlers<PanGestureRecognizer>(
                () => PanGestureRecognizer(),
                (instance) {
                  instance.onStart = (d) {
                    _panStartGlobal = d.globalPosition;
                  };
                  instance.onUpdate = (d) {
                    final start = _panStartGlobal;
                    if (start == null) return;
                    if (!_wheel.isOpen &&
                        (d.globalPosition - start).distance >= 10.0) {
                      _startHoldDrag(start);
                    }
                    if (_wheel.isOpen) {
                      _wheel.updatePointer(
                        d.globalPosition,
                        config: widget.config,
                      );
                    }
                  };
                  instance.onEnd = (_) {
                    _panStartGlobal = null;
                    if (_wheel.isOpen) {
                      _wheel.finishDrag(
                        innerItems: widget.innerItems,
                        outerItems: widget.outerItems,
                        onToggleSlot: widget.onToggleSlot,
                        config: widget.config,
                      );
                    }
                  };
                  instance.onCancel = () {
                    _panStartGlobal = null;
                    if (_wheel.isOpen) _wheel.dismiss();
                  };
                },
              ),
      },
      child: widget.child,
    );
  }
}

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
