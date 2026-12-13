part of 'venire_settings_live_preview.dart';

typedef _EdgePair = ({VenireLivePreviewItem item, Rect target, Rect card});

extension _EdgeLeads on _VenireSettingsLivePreviewState {
  List<VenirePreviewLead> _routeEdges(
    Size size,
    Rect stage,
    Rect? Function(GlobalKey) rectOf,
  ) {
    final pairs = <_EdgePair>[
      for (final item in widget.items)
        if (_isCallout(item))
          if (rectOf(_tk(item.id)) case final target?)
            if (rectOf(_ck(item.id)) case final card?)
              (item: item, target: target, card: card),
    ]..sort((a, b) => a.card.top.compareTo(b.card.top));
    final left = <_EdgePair>[];
    final right = <_EdgePair>[];
    for (final pair in pairs) {
      final horizontal = pair.card.center.dx - size.width / 2;
      final origin = pair.target.center.dx - stage.center.dx;
      // Half-width chips must exit towards the nearest free edge.
      final useLeft = horizontal.abs() > 6
          ? horizontal < 0
          : origin.abs() > 6
          ? origin < 0
          : left.length <= right.length;
      (useLeft ? left : right).add(pair);
    }
    final leads = <VenirePreviewLead>[];
    void route(List<_EdgePair> column, bool isLeft) {
      final pitch = column.length < 2
          ? 0.0
          : ((_edgeGutter - 9) / (column.length - 1)).clamp(0.0, 5.0);
      for (final (i, pair) in column.indexed) {
        final target = pair.target;
        final card = pair.card;
        // Farther destinations run on the outside so short branches terminate
        // before the following tracks enter their own cards.
        final inset = _edgeGutter - 6 - i * pitch;
        final x = isLeft ? inset : size.width - inset;
        final fromX = isLeft ? target.left : target.right;
        final y = target.center.dy;
        final blocked = pairs.any(
          (other) =>
              other.item.id != pair.item.id &&
              other.target.top < y &&
              other.target.bottom > y &&
              (isLeft
                  ? other.target.right <= fromX
                  : other.target.left >= fromX),
        );
        leads.add(
          VenirePreviewLead(
            id: pair.item.id,
            from: Offset(
              blocked ? (isLeft ? stage.left : stage.right) : fromX,
              y,
            ),
            to: Offset(
              isLeft ? card.left : card.right,
              card.top + (card.height / 2).clamp(0, 26),
            ),
            color: _accentFor(context, pair.item),
            railX: x,
            isOrphan: false,
          ),
        );
      }
    }

    route(left, true);
    route(right, false);
    return leads;
  }

  Widget _withLeads(Widget content) {
    _scheduleMeasure();
    return Stack(
      key: _rootKey,
      children: [
        NotificationListener<SizeChangedLayoutNotification>(
          onNotification: (_) {
            _scheduleMeasure();
            return false;
          },
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: _edgeGutter),
            child: content,
          ),
        ),
        Positioned.fill(
          child: IgnorePointer(
            child: ExcludeSemantics(
              child: CustomPaint(
                key: const ValueKey('venire-preview-leads'),
                painter: VenirePreviewLeadPainter(
                  leads: _isEditingLayout ? const [] : _leads,
                  highlight: _highlight,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
