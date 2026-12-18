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
  Offset _pressOrigin = Offset.zero;
  ValueChanged<VenireReactionWheelHit>? _commitDrag;

  bool get isOpen => _entry != null;
  bool get isSticky => _sticky;
  VenireReactionWheelHit? get hovered => _hovered;

  void open({
    required BuildContext context,
    required Offset anchorGlobal,
    required bool sticky,
    required List<VenireReactionSlotItem> innerItems,
    required List<VenireReactionSlotItem> outerItems,
    List<VenireReactionSlotItem> shortcutItems = const [],
    bool? useAccessibleMenu,
    required VenireReactionWheelConfig config,
    required ValueChanged<String> onToggleSlot,
    VoidCallback? onOpenMore,
    VoidCallback? onDismissed,
    String moreLabel = 'More emojis',
    String closeLabel = 'Close',
  }) {
    dismiss(notifyDismissCallback: false);

    // Freeze both mapping and callbacks for this gesture, even if a store
    // notification changes the order of suggested items before pointer-up.
    final rings = [
      List<VenireReactionSlotItem>.unmodifiable(innerItems),
      List<VenireReactionSlotItem>.unmodifiable(
        config.secondRingEnabled ? outerItems : const [],
      ),
      List<VenireReactionSlotItem>.unmodifiable(shortcutItems),
    ];
    if (useAccessibleMenu ?? MediaQuery.accessibleNavigationOf(context)) {
      _openAccessibleMenu(
        context: context,
        anchorGlobal: anchorGlobal,
        all: rings.expand((items) => items).toList(),
        useTwitterEmojiFont: config.useTwitterEmojiFont,
        onToggleSlot: onToggleSlot,
        onOpenMore: onOpenMore,
        onDismissed: onDismissed,
        moreLabel: moreLabel,
      );
      return;
    }

    final overlay = Overlay.of(context, rootOverlay: true);
    _pressOrigin = anchorGlobal;
    _sticky = sticky;
    _hovered = null;
    _lastRing = null;

    _commitDrag = (hit) {
      if (config.hapticsEnabled) HapticFeedback.lightImpact();
      onToggleSlot(rings[hit.ring][hit.index].id);
    };
    _entry = OverlayEntry(
      builder: (overlayContext) => _VenireReactionWheelOverlayView(
        controller: this,
        anchorGlobal: anchorGlobal,
        rings: rings,
        config: config,
        onToggleSlot: onToggleSlot,
        onOpenMore: onOpenMore == null
            ? null
            : () {
                dismiss();
                onOpenMore();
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
    // Fitting a corner fan can shift its hub away from the original finger.
    // A small tremor on a stationary hold should still open sticky mode.
    final nextHit = (globalPosition - _pressOrigin).distance < kTouchSlop
        ? null
        : hitTestVenireReactionWheel(
            pointerOffsetFromCenter: delta,
            layout: layout,
            deadzoneRadius: config.deadzoneRadius,
            outerThresholdRadius: layout.outerSlots.isEmpty
                ? config.outerThresholdRadius
                : layout.outerSlots.first.startRadius,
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

  void finishDrag() {
    if (_entry == null) return;
    final hit = _hovered;
    if (hit == null) {
      _sticky = true;
      notifyListeners();
      return;
    }
    final commit = _commitDrag;
    dismiss();
    commit?.call(hit);
  }

  void dismiss({bool notifyDismissCallback = true, bool notify = true}) {
    final entry = _entry;
    _entry = null;
    _sticky = false;
    _hovered = null;
    _lastRing = null;
    _layout = null;
    _commitDrag = null;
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
    required List<VenireReactionSlotItem> all,
    required bool useTwitterEmojiFont,
    required ValueChanged<String> onToggleSlot,
    VoidCallback? onOpenMore,
    VoidCallback? onDismissed,
    required String moreLabel,
  }) {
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
    required this.rings,
    required this.config,
    required this.onToggleSlot,
    required this.onOpenMore,
    required this.onDismiss,
    required this.moreLabel,
    required this.closeLabel,
  });

  final VenireReactionWheelController controller;
  final Offset anchorGlobal;
  final List<List<VenireReactionSlotItem>> rings;
  final VenireReactionWheelConfig config;
  final ValueChanged<String> onToggleSlot;
  final VoidCallback? onOpenMore;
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

  void _toggle(VenireReactionSlotItem item) {
    if (widget.config.hapticsEnabled) HapticFeedback.selectionClick();
    setState(() {
      if (!_stickyToggled.add(item.id)) _stickyToggled.remove(item.id);
    });
    widget.onToggleSlot(item.id);
  }

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final role = context.venireMotionRole(VenireMotionRole.overlayPopover);
    final scheme = Theme.of(context).colorScheme;
    final size = media.size;
    final config = widget.config;
    final layout = computeVenireReactionWheelLayout(
      anchorCenter: widget.anchorGlobal,
      viewportSize: size,
      insets: media.padding + media.viewInsets,
      innerCount: widget.rings[0].length,
      outerCount: widget.rings[1].length,
      shortcutCount: widget.rings[2].length,
      innerRadius: config.innerRadius,
      outerRadius: config.outerRadius,
      slotSize: config.slotSize,
      deadzoneRadius: config.deadzoneRadius,
    );
    widget.controller._layout = layout;
    final center = layout.origin;
    final entered = _entered || role.isInstant;
    return Material(
      color: Colors.transparent,
      child: Stack(
        children: [
          Positioned.fill(
            child: ModalBarrier(
              key: const ValueKey('venire_reaction_wheel_scrim'),
              color: scheme.scrim.withValues(alpha: 0.20),
              semanticsLabel: widget.closeLabel,
              onDismiss: widget.onDismiss,
            ),
          ),
          Positioned.fill(
            child: AnimatedOpacity(
              duration: role.duration,
              curve: role.curve,
              opacity: entered ? 1 : 0,
              child: AnimatedScale(
                duration: role.duration,
                curve: role.curve,
                scale: entered ? 1 : role.enterScale,
                alignment: Alignment(
                  center.dx * 2 / size.width - 1,
                  center.dy * 2 / size.height - 1,
                ),
                child: ListenableBuilder(
                  listenable: widget.controller,
                  builder: (context, _) {
                    final hovered = widget.controller.hovered;
                    final sticky = widget.controller.isSticky;
                    return Stack(
                      children: [
                        for (final slot in layout.slots)
                          _sector(
                            context,
                            center,
                            slot,
                            widget.rings[slot.ring][slot.index],
                            sticky: sticky,
                            hovered:
                                hovered?.ring == slot.ring &&
                                hovered?.index == slot.index,
                          ),
                        Positioned.fromRect(
                          rect: Rect.fromCircle(center: center, radius: 24),
                          child: IconButton.filledTonal(
                            key: const ValueKey(
                              'venire_reaction_wheel_more_btn',
                            ),
                            tooltip: widget.onOpenMore == null
                                ? widget.closeLabel
                                : widget.moreLabel,
                            onPressed: widget.onOpenMore ?? widget.onDismiss,
                            icon: Icon(
                              widget.onOpenMore == null
                                  ? Icons.close_rounded
                                  : Icons.more_horiz_rounded,
                            ),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sector(
    BuildContext context,
    Offset origin,
    VenireReactionWheelSlotLayout slot,
    VenireReactionSlotItem item, {
    required bool sticky,
    required bool hovered,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final selected = _isSelected(item);
    final config = widget.config;
    final path = slot.path(origin);
    final bounds = slot.bounds(path, origin);
    final shape = _ReactionSectorBorder(
      path.shift(-bounds.topLeft),
      hovered || selected ? scheme.primary : scheme.outlineVariant,
      hovered || selected ? 2 : 1,
    );
    final bg = hovered
        ? scheme.primary
        : selected
        ? scheme.primaryContainer
        : slot.ring == 2
        ? scheme.secondaryContainer
        : scheme.surfaceContainerHigh;
    final fg = hovered
        ? scheme.onPrimary
        : selected
        ? scheme.onPrimaryContainer
        : slot.ring == 2
        ? scheme.onSecondaryContainer
        : scheme.onSurface;
    final label = item.label.trim();
    final showLabel = config.showSlotLabels && label.isNotEmpty;
    final glyphSize = showLabel ? 20.0 : 24.0;
    return Positioned.fromRect(
      rect: bounds,
      child: Semantics(
        selected: selected,
        button: true,
        label: label,
        child: Material(
          shape: shape,
          clipBehavior: Clip.antiAlias,
          color: bg,
          animationDuration: Duration.zero,
          child: Tooltip(
            message: label,
            excludeFromSemantics: true,
            child: InkWell(
              onTap: sticky ? () => _toggle(item) : null,
              child: Stack(
                children: [
                  Positioned.fromRect(
                    rect: Rect.fromCenter(
                      center: slot.center - bounds.topLeft,
                      width: 44,
                      height: 44,
                    ),
                    child: ExcludeSemantics(
                      key: ValueKey(
                        'venire_reaction_slot_${slot.ring}_${item.id}',
                      ),
                      child: Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox.square(
                              dimension: glyphSize,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: IconTheme.merge(
                                  data: IconThemeData(color: fg),
                                  child:
                                      item.imageWidget ??
                                      VenireEmojiGlyph(
                                        item.glyph,
                                        size: glyphSize,
                                        height: 1,
                                        useTwitterEmojiFont:
                                            config.useTwitterEmojiFont,
                                      ),
                                ),
                              ),
                            ),
                            if (showLabel)
                              SizedBox(
                                width: 36,
                                height: 15,
                                child: Text(
                                  label,
                                  textAlign: TextAlign.center,
                                  textScaler: MediaQuery.textScalerOf(context)
                                      .clamp(maxScaleFactor: 1.1),
                                  overflow: TextOverflow.ellipsis,
                                  key: ValueKey(
                                    'venire_reaction_slot_label_${slot.ring}_${item.id}',
                                  ),
                                  style: Theme.of(context).textTheme.labelSmall
                                      ?.copyWith(
                                        color: fg,
                                        height: 1.2,
                                        fontWeight: selected
                                            ? FontWeight.w700
                                            : FontWeight.w500,
                                      ),
                                  maxLines: 1,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Material clips ink, paint and pointer hits to this same annular sector.
class _ReactionSectorBorder extends ShapeBorder {
  const _ReactionSectorBorder(this.path, this.color, this.width);

  final Path path;
  final Color color;
  final double width;

  @override
  EdgeInsetsGeometry get dimensions => EdgeInsets.zero;

  @override
  ShapeBorder scale(double t) => _ReactionSectorBorder(path, color, width * t);

  @override
  Path getOuterPath(Rect rect, {TextDirection? textDirection}) =>
      path.shift(rect.topLeft);

  @override
  Path getInnerPath(Rect rect, {TextDirection? textDirection}) =>
      getOuterPath(rect);

  @override
  void paint(Canvas canvas, Rect rect, {TextDirection? textDirection}) {
    canvas.drawPath(
      getOuterPath(rect),
      Paint()
        ..color = color
        ..strokeWidth = width
        ..style = PaintingStyle.stroke,
    );
  }
}

/// Hybrid gesture trigger wrapping any button/trigger widget to open
/// [VenireReactionWheelOverlay] on tap (sticky multi-select) or hold-drag (fast toggle).
class VenireReactionWheelTrigger extends StatefulWidget {
  const VenireReactionWheelTrigger({
    super.key,
    required this.innerItems,
    this.outerItems = const [],
    this.shortcutItems = const [],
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
  final List<VenireReactionSlotItem> shortcutItems;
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

  void _openSticky({bool accessible = false}) {
    widget.onWheelOpened?.call();
    _wheel.open(
      context: context,
      anchorGlobal: _centerGlobal(),
      sticky: true,
      useAccessibleMenu: accessible,
      innerItems: widget.innerItems,
      outerItems: widget.outerItems,
      shortcutItems: widget.shortcutItems,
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
      useAccessibleMenu: false,
      innerItems: widget.innerItems,
      outerItems: widget.outerItems,
      shortcutItems: widget.shortcutItems,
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
    return Semantics(
      onTap: () => _openSticky(accessible: true),
      child: RawGestureDetector(
        excludeFromSemantics: true,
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
                  instance.onLongPressEnd = (_) => _wheel.finishDrag();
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
                        _wheel.finishDrag();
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
      ),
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
