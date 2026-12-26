part of 'workspace_dynamic_island.dart';

// The visible marks are deliberately much smaller than their touch targets.
const double _segmentExtent = 44;

class _WorkspaceIslandSegments extends StatefulWidget {
  const _WorkspaceIslandSegments({
    required this.items,
    required this.activeId,
    required this.onSelect,
    required this.onManage,
    required this.onToggleWindow,
    required this.onMenu,
    required this.dragY,
    required this.closing,
  });

  final List<WorkspaceBubbleItem> items;
  final String activeId;
  final ValueChanged<String> onSelect;
  final VoidCallback onManage;
  final VoidCallback onToggleWindow;
  final void Function(WorkspaceBubbleItem, Offset) onMenu;
  final double dragY;
  final bool closing;

  @override
  State<_WorkspaceIslandSegments> createState() =>
      _WorkspaceIslandSegmentsState();
}

class _WorkspaceIslandSegmentsState extends State<_WorkspaceIslandSegments> {
  final _scroll = ScrollController();
  (int, int, double)? _lastLayout;

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _revealSelection(int index, double width, Duration duration) {
    final layout = (index, widget.items.length, width);
    if (_lastLayout == layout) return;
    final first = _lastLayout == null;
    _lastLayout = layout;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scroll.hasClients || _lastLayout != layout) return;
      final left = index * _segmentExtent;
      final offset = _scroll.offset
          .clamp(left + _segmentExtent - width, left)
          .clamp(0.0, _scroll.position.maxScrollExtent)
          .toDouble();
      if (_scroll.offset == offset) return;
      if (first || duration == Duration.zero) {
        _scroll.jumpTo(offset);
      } else {
        _scroll.animateTo(
          offset,
          duration: duration,
          curve: Curves.easeOutCubic,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionScope.of(context);
    final items = widget.items;
    return LayoutBuilder(
      builder: (context, bounds) {
        // Leave both ends of the page toolbar accessible on narrow screens.
        final width = math.max(
          _segmentExtent,
          bounds.maxWidth - 2 * _segmentExtent,
        );
        final overflow = items.length * _segmentExtent > width;
        final row = Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final item in items)
              _WorkspaceSegment(
                key: ValueKey('workspace_segment_${item.workspaceId}'),
                item: item,
                single: items.length == 1,
                selected: item.workspaceId == widget.activeId,
                closing: widget.closing && item.workspaceId == widget.activeId,
                onTap: item.workspaceId == widget.activeId
                    ? widget.onManage
                    : () {
                        HapticFeedback.selectionClick();
                        widget.onSelect(item.workspaceId);
                      },
                onToggleWindow: widget.onToggleWindow,
                onMenu: (position) => widget.onMenu(item, position),
              ),
          ],
        );
        if (overflow) {
          _revealSelection(
            items.indexWhere((item) => item.workspaceId == widget.activeId),
            width,
            motion.resolveDuration(VenireMotion.fastEffects),
          );
        } else {
          _lastLayout = null;
        }
        return Transform.translate(
          offset: Offset(
            0,
            motion.isOff ? 0 : (widget.dragY * .22).clamp(-4.0, 12.0),
          ),
          child: overflow
              ? SizedBox(
                  width: width,
                  height: _segmentExtent,
                  child: SingleChildScrollView(
                    controller: _scroll,
                    scrollDirection: Axis.horizontal,
                    child: row,
                  ),
                )
              : row,
        );
      },
    );
  }
}

class _WorkspaceSegment extends StatefulWidget {
  const _WorkspaceSegment({
    super.key,
    required this.item,
    required this.single,
    required this.selected,
    required this.closing,
    required this.onTap,
    required this.onToggleWindow,
    required this.onMenu,
  });

  final WorkspaceBubbleItem item;
  final bool single;
  final bool selected;
  final bool closing;
  final VoidCallback onTap;
  final VoidCallback onToggleWindow;
  final ValueChanged<Offset> onMenu;

  @override
  State<_WorkspaceSegment> createState() => _WorkspaceSegmentState();
}

class _WorkspaceSegmentState extends State<_WorkspaceSegment> {
  bool _focus = false;

  // Stable across restores and independent of position, title and image loading.
  // Two different tones per ID allow more identities than a single palette slot.
  static (Color, Color) _tones(ColorScheme scheme, String id) {
    var seed = 0;
    for (final unit in id.codeUnits) {
      seed = (seed * 31 + unit) & 0x7fffffff;
    }
    Color accent(int index) => VenireMessageBubbleColors.resolve(
      scheme,
      outgoing: false,
      senderHueSeed: index,
    ).accent;
    return (accent(seed), accent(seed + 1 + (seed ~/ 8) % 7));
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final motion = VenireMotionScope.of(context);
    final id = widget.item.workspaceId;
    final (start, end) = _tones(scheme, id);
    final target = widget.selected ? 1.0 : 0.0;
    final radius = BorderRadius.circular(VenireShapes.full);
    Widget mark(double value) {
      final amount = value.clamp(0.0, 1.0);
      return Container(
        key: ValueKey('workspace_mark_$id'),
        width: widget.single ? 40 : 32 + 8 * amount,
        height: widget.single ? 4 : 4 + 4 * amount,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          borderRadius: radius,
          color: widget.closing
              ? scheme.error
              : widget.single
              ? Colors.white
              : null,
          gradient: widget.single || widget.closing
              ? null
              : LinearGradient(colors: [start, end], stops: const [.36, .76]),
          boxShadow: [
            BoxShadow(
              color: scheme.shadow.withValues(alpha: .38),
              blurRadius: 3,
              spreadRadius: .5,
            ),
          ],
          border: _focus ? Border.all(color: scheme.onSurface, width: 2) : null,
        ),
        child: widget.single
            ? null
            : Container(
                width: 16 * amount,
                height: 2,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: amount),
                  borderRadius: radius,
                ),
              ),
      );
    }

    return Semantics(
      button: true,
      selected: widget.selected,
      label: widget.item.displayTitle,
      child: FocusableActionDetector(
        mouseCursor: SystemMouseCursors.click,
        onShowFocusHighlight: (value) => setState(() => _focus = value),
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) {
              widget.onTap();
              return null;
            },
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: widget.onTap,
          // An inactive segment must never wait for a double-tap timeout.
          onDoubleTap: widget.selected ? widget.onToggleWindow : null,
          onLongPressStart: (details) => widget.onMenu(details.globalPosition),
          child: SizedBox.square(
            dimension: _segmentExtent,
            child: Center(
              child: motion.isOff
                  ? mark(target)
                  : TweenAnimationBuilder<double>(
                      tween: Tween(begin: target, end: target),
                      curve: motion.enableSpringPhysics
                          ? VenireMotion.standardSpatialCurve
                          : Curves.easeOut,
                      duration: motion.resolveDuration(
                        VenireMotion.navMorphTransition,
                      ),
                      builder: (context, value, _) => mark(value),
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
