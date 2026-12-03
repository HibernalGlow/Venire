/// 面板与小组件卡片的纯 Dart 布局记账（抽离自 Rossi `workspace_board_layout.dart`）。
library;

enum WorkspacePanelSide {
  left,
  right;

  String get laneId => name;

  static WorkspacePanelSide? tryParse(String value) {
    for (final side in WorkspacePanelSide.values) {
      if (side.name == value) return side;
    }
    return null;
  }

  static WorkspacePanelSide? fromLaneId(String laneId) => tryParse(laneId);
}

class PanelLayout {
  final bool visible;
  final int order;
  final WorkspacePanelSide side;

  const PanelLayout({
    required this.visible,
    required this.order,
    required this.side,
  });

  PanelLayout copyWith({bool? visible, int? order, WorkspacePanelSide? side}) {
    return PanelLayout(
      visible: visible ?? this.visible,
      order: order ?? this.order,
      side: side ?? this.side,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is PanelLayout &&
      other.visible == visible &&
      other.order == order &&
      other.side == side;

  @override
  int get hashCode => Object.hash(visible, order, side);

  @override
  String toString() =>
      'PanelLayout(visible: $visible, order: $order, side: ${side.name})';
}

class CardLayout {
  final String panelId;
  final bool visible;
  final int order;
  final bool expanded;
  final int? widthSpan;
  final int? heightSpan;

  const CardLayout({
    required this.panelId,
    required this.visible,
    required this.order,
    this.expanded = true,
    this.widthSpan,
    this.heightSpan,
  });

  CardLayout copyWith({
    String? panelId,
    bool? visible,
    int? order,
    bool? expanded,
    int? widthSpan,
    int? heightSpan,
  }) {
    return CardLayout(
      panelId: panelId ?? this.panelId,
      visible: visible ?? this.visible,
      order: order ?? this.order,
      expanded: expanded ?? this.expanded,
      widthSpan: widthSpan ?? this.widthSpan,
      heightSpan: heightSpan ?? this.heightSpan,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is CardLayout &&
      other.panelId == panelId &&
      other.visible == visible &&
      other.order == order &&
      other.expanded == expanded &&
      other.widthSpan == widthSpan &&
      other.heightSpan == heightSpan;

  @override
  int get hashCode =>
      Object.hash(panelId, visible, order, expanded, widthSpan, heightSpan);
}

/// 面板 + 小组件卡片的完整增量覆盖记账。
class WorkspaceBoardLayout {
  final Map<String, PanelLayout> panels;
  final Map<String, CardLayout> cards;

  const WorkspaceBoardLayout({
    this.panels = const <String, PanelLayout>{},
    this.cards = const <String, CardLayout>{},
  });

  PanelLayout? panelLayout(String panelId) => panels[panelId];
  CardLayout? cardLayout(String cardId) => cards[cardId];
  bool get isEmpty => panels.isEmpty && cards.isEmpty;

  WorkspaceBoardLayout withPanel(String panelId, PanelLayout layout) {
    final updated = Map<String, PanelLayout>.from(panels);
    updated[panelId] = layout;
    return WorkspaceBoardLayout(panels: updated, cards: cards);
  }

  WorkspaceBoardLayout withCard(String cardId, CardLayout layout) {
    final updated = Map<String, CardLayout>.from(cards);
    updated[cardId] = layout;
    return WorkspaceBoardLayout(panels: panels, cards: updated);
  }

  WorkspaceBoardLayout placePanel({
    required String panelId,
    required WorkspacePanelSide side,
    required List<String> siblingIds,
    required int insertIndex,
  }) {
    final ordered = List<String>.from(siblingIds);
    final index = insertIndex.clamp(0, ordered.length);
    ordered.insert(index, panelId);

    final updated = Map<String, PanelLayout>.from(panels);
    for (var i = 0; i < ordered.length; i++) {
      final id = ordered[i];
      final current = updated[id];
      updated[id] = current == null
          ? PanelLayout(visible: true, order: i, side: side)
          : current.copyWith(order: i, side: side, visible: true);
    }
    return WorkspaceBoardLayout(panels: updated, cards: cards);
  }

  WorkspaceBoardLayout placeCard({
    required String cardId,
    required String panelId,
    required List<String> siblingCardIds,
    required int insertIndex,
    required CardLayout Function(String cardId) fallbackFor,
  }) {
    final ordered = List<String>.from(siblingCardIds);
    final index = insertIndex.clamp(0, ordered.length);
    ordered.insert(index, cardId);

    final updated = Map<String, CardLayout>.from(cards);
    for (var i = 0; i < ordered.length; i++) {
      final id = ordered[i];
      final existing = updated[id] ?? fallbackFor(id);
      updated[id] = existing.copyWith(
        order: i,
        panelId: panelId,
        visible: true,
      );
    }
    return WorkspaceBoardLayout(panels: panels, cards: updated);
  }

  WorkspaceBoardLayout? moveCard(
    String cardId,
    int direction,
    List<String> orderedCardIds,
  ) {
    final currentIndex = orderedCardIds.indexOf(cardId);
    if (currentIndex < 0) return null;
    final destinationIndex = currentIndex + direction;
    if (destinationIndex < 0 || destinationIndex >= orderedCardIds.length) {
      return null;
    }

    final next = List<String>.from(orderedCardIds);
    final moved = next[currentIndex];
    next[currentIndex] = next[destinationIndex];
    next[destinationIndex] = moved;

    final updated = Map<String, CardLayout>.from(cards);
    for (var i = 0; i < next.length; i++) {
      final id = next[i];
      final existing = updated[id];
      updated[id] =
          (existing ?? const CardLayout(panelId: '', visible: true, order: 0))
              .copyWith(order: i);
    }
    return WorkspaceBoardLayout(panels: panels, cards: updated);
  }

  WorkspaceBoardLayout setCardVisible({
    required String cardId,
    required String panelId,
    required int order,
    required bool visible,
  }) {
    return withCard(
      cardId,
      (cards[cardId] ??
              CardLayout(panelId: panelId, visible: visible, order: order))
          .copyWith(visible: visible, panelId: panelId, order: order),
    );
  }

  WorkspaceBoardLayout setCardExpanded({
    required String cardId,
    required String panelId,
    required int order,
    required bool expanded,
  }) {
    return withCard(
      cardId,
      (cards[cardId] ??
              CardLayout(panelId: panelId, visible: true, order: order))
          .copyWith(expanded: expanded),
    );
  }

  WorkspaceBoardLayout resizeCard({
    required String cardId,
    required String panelId,
    required int order,
    required int widthSpan,
    required int heightSpan,
  }) {
    return withCard(
      cardId,
      (cards[cardId] ??
              CardLayout(panelId: panelId, visible: true, order: order))
          .copyWith(widthSpan: widthSpan, heightSpan: heightSpan),
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'panels': <String, Object?>{
      for (final entry in panels.entries)
        entry.key: <String, Object?>{
          'visible': entry.value.visible,
          'order': entry.value.order,
          'side': entry.value.side.name,
        },
    },
    'cards': <String, Object?>{
      for (final entry in cards.entries)
        entry.key: <String, Object?>{
          'panelId': entry.value.panelId,
          'visible': entry.value.visible,
          'order': entry.value.order,
          'expanded': entry.value.expanded,
          if (entry.value.widthSpan != null) 'widthSpan': entry.value.widthSpan,
          if (entry.value.heightSpan != null)
            'heightSpan': entry.value.heightSpan,
        },
    },
  };

  factory WorkspaceBoardLayout.fromJson(Map<String, Object?> json) {
    final panels = <String, PanelLayout>{};
    final rawPanels = json['panels'];
    if (rawPanels is Map) {
      for (final entry in rawPanels.entries) {
        final key = entry.key;
        final value = entry.value;
        if (key is! String || value is! Map) continue;
        final visible = value['visible'];
        final order = value['order'];
        final side = WorkspacePanelSide.tryParse('${value['side']}');
        if (visible is! bool || order is! int || side == null) continue;
        panels[key] = PanelLayout(visible: visible, order: order, side: side);
      }
    }

    final cards = <String, CardLayout>{};
    final rawCards = json['cards'];
    if (rawCards is Map) {
      for (final entry in rawCards.entries) {
        final key = entry.key;
        final value = entry.value;
        if (key is! String || value is! Map) continue;
        final panelId = value['panelId'];
        final visible = value['visible'];
        final order = value['order'];
        final expanded = value['expanded'];
        final widthSpan = value['widthSpan'];
        final heightSpan = value['heightSpan'];
        if (panelId is! String || visible is! bool || order is! int) continue;
        cards[key] = CardLayout(
          panelId: panelId,
          visible: visible,
          order: order,
          expanded: expanded is bool ? expanded : true,
          widthSpan: widthSpan is int ? widthSpan : null,
          heightSpan: heightSpan is int ? heightSpan : null,
        );
      }
    }

    return WorkspaceBoardLayout(panels: panels, cards: cards);
  }
}

List<String> sortByOrder(
  Iterable<String> ids,
  int Function(String id) orderOf,
) {
  final list = List<String>.from(ids);
  list.sort((a, b) {
    final byOrder = orderOf(a).compareTo(orderOf(b));
    return byOrder != 0 ? byOrder : a.compareTo(b);
  });
  return list;
}
