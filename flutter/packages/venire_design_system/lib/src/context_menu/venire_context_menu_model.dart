/// Venire 通用上下文菜单的**定义 / 偏好 / 解析器**（纯 Dart，不 import Flutter）。
///
/// 合并两份原版语义：
/// - CMP `contextmenu/`：顶部 Pin / 常规 / 底部 Pin 三段，各段独立排序；
/// - Rossi `model/context_menu/`：scope 级完整 order + 稀疏 override
///   （显隐 normal/collapsed/hidden、pin、图标条 iconOnly），坏数据回出厂。
///
/// `id` 是持久化契约：改 id 等于丢掉用户偏好。
library;

/// 图标条最多几格（顶部 / 底部各自计数）。
const int kVenireContextMenuMaxStripItems = 6;

enum VenireContextMenuVisibility {
  normal,
  collapsed,
  hidden;

  static VenireContextMenuVisibility parse(Object? raw) {
    for (final v in values) {
      if (v.name == raw) return v;
    }
    return normal;
  }
}

enum VenireContextMenuPin {
  none,
  top,
  bottom;

  static VenireContextMenuPin parse(Object? raw) {
    for (final v in values) {
      if (v.name == raw) return v;
    }
    return none;
  }
}

enum VenireContextMenuBucket { top, list, collapsed, bottom, hidden }

/// 一项允许被用户怎么改。
class VenireContextMenuCapabilities {
  const VenireContextMenuCapabilities({
    this.canPin = true,
    this.canCollapse = true,
    this.canHide = true,
    this.canIconOnly = true,
  });

  final bool canPin;
  final bool canCollapse;
  final bool canHide;
  final bool canIconOnly;

  static const structural = VenireContextMenuCapabilities(
    canPin: false,
    canCollapse: false,
    canHide: false,
    canIconOnly: false,
  );
}

/// 出厂语义：在哪个组、默认 pin、能否点、是否危险。文案与图标由视图层给。
class VenireContextMenuEntry {
  const VenireContextMenuEntry({
    required this.id,
    this.group = 0,
    this.enabled = true,
    this.danger = false,
    this.available = true,
    this.persistent = true,
    this.defaultPin = VenireContextMenuPin.none,
    this.defaultIconOnly = false,
    this.capabilities = const VenireContextMenuCapabilities(),
  }) : assert(id.length > 0);

  final String id;
  final int group;
  final bool enabled;
  final bool danger;

  /// 本次菜单是否出现；`false` 时 id 仍保留在 order 里。
  final bool available;

  /// `false` = 每次现造、不进偏好（追加在主列表之后）。
  final bool persistent;

  /// CMP `defaultPinLocation`：出厂就固定在顶部 / 底部。
  final VenireContextMenuPin defaultPin;
  final bool defaultIconOnly;
  final VenireContextMenuCapabilities capabilities;
}

class VenireContextMenuDefinition {
  const VenireContextMenuDefinition({
    required this.scope,
    required this.entries,
    this.supportsIconStrip = true,
  });

  final String scope;
  final List<VenireContextMenuEntry> entries;
  final bool supportsIconStrip;

  VenireContextMenuEntry? entryById(String id) {
    for (final e in entries) {
      if (e.id == id) return e;
    }
    return null;
  }

  Iterable<VenireContextMenuEntry> get orderableEntries =>
      entries.where((e) => e.persistent);
}

/// 单项稀疏覆盖；`pin == null` 表示沿用出厂 pin。
class VenireContextMenuOverride {
  const VenireContextMenuOverride({
    this.visibility = VenireContextMenuVisibility.normal,
    this.pin,
    this.iconOnly,
  });

  final VenireContextMenuVisibility visibility;
  final VenireContextMenuPin? pin;
  final bool? iconOnly;

  bool get isDefault =>
      visibility == VenireContextMenuVisibility.normal &&
      pin == null &&
      iconOnly == null;

  VenireContextMenuOverride copyWith({
    VenireContextMenuVisibility? visibility,
    VenireContextMenuPin? pin,
    bool? iconOnly,
  }) => VenireContextMenuOverride(
    visibility: visibility ?? this.visibility,
    pin: pin ?? this.pin,
    iconOnly: iconOnly ?? this.iconOnly,
  );

  factory VenireContextMenuOverride.fromJson(Map<String, Object?> json) =>
      VenireContextMenuOverride(
        visibility: VenireContextMenuVisibility.parse(json['visibility']),
        pin: json['pin'] == null
            ? null
            : VenireContextMenuPin.parse(json['pin']),
        iconOnly: json['iconOnly'] is bool ? json['iconOnly'] as bool : null,
      );

  Map<String, Object?> toJson() => {
    'visibility': visibility.name,
    if (pin != null) 'pin': pin!.name,
    if (iconOnly != null) 'iconOnly': iconOnly,
  };
}

/// 一个 scope 的用户偏好：完整 order + 稀疏 overrides。
class VenireContextMenuLayout {
  const VenireContextMenuLayout({
    this.order = const [],
    this.overrides = const {},
  });

  final List<String> order;
  final Map<String, VenireContextMenuOverride> overrides;

  bool get isPristine => order.isEmpty && overrides.isEmpty;

  factory VenireContextMenuLayout.fromJson(Object? raw) {
    if (raw is! Map) return const VenireContextMenuLayout();
    final order = <String>[];
    final rawOrder = raw['order'];
    if (rawOrder is List) {
      for (final item in rawOrder) {
        if (item is! String) continue;
        final id = item.trim();
        if (id.isNotEmpty && !order.contains(id)) order.add(id);
      }
    }
    final overrides = <String, VenireContextMenuOverride>{};
    final rawOverrides = raw['overrides'];
    if (rawOverrides is Map) {
      for (final e in rawOverrides.entries) {
        if (e.key is! String || e.value is! Map) continue;
        final o = VenireContextMenuOverride.fromJson({
          for (final f in (e.value as Map).entries)
            if (f.key is String) f.key as String: f.value,
        });
        if (!o.isDefault) overrides[(e.key as String).trim()] = o;
      }
    }
    return VenireContextMenuLayout(order: order, overrides: overrides);
  }

  Map<String, Object?> toJson() => {
    'order': order,
    'overrides': {for (final e in overrides.entries) e.key: e.value.toJson()},
  };
}

class VenireContextMenuPlannedEntry {
  const VenireContextMenuPlannedEntry(this.entry, this.pin, this.iconOnly);

  final VenireContextMenuEntry entry;
  final VenireContextMenuPin pin;
  final bool iconOnly;
}

class VenireContextMenuPlan {
  const VenireContextMenuPlan({
    this.topStrip = const [],
    this.topRows = const [],
    this.list = const [],
    this.collapsed = const [],
    this.bottomRows = const [],
    this.bottomStrip = const [],
    this.hidden = const [],
  });

  final List<VenireContextMenuPlannedEntry> topStrip;
  final List<VenireContextMenuPlannedEntry> topRows;
  final List<VenireContextMenuPlannedEntry> list;
  final List<VenireContextMenuPlannedEntry> collapsed;
  final List<VenireContextMenuPlannedEntry> bottomRows;
  final List<VenireContextMenuPlannedEntry> bottomStrip;
  final List<String> hidden;

  List<String> idsOf(VenireContextMenuBucket bucket) => switch (bucket) {
    VenireContextMenuBucket.top => [
      for (final p in [...topStrip, ...topRows]) p.entry.id,
    ],
    VenireContextMenuBucket.list => [for (final p in list) p.entry.id],
    VenireContextMenuBucket.collapsed => [
      for (final p in collapsed) p.entry.id,
    ],
    VenireContextMenuBucket.bottom => [
      // 视觉顺序：底部固定行在上、底部图标条在下，与编辑面板一致。
      for (final p in [...bottomRows, ...bottomStrip]) p.entry.id,
    ],
    VenireContextMenuBucket.hidden => hidden,
  };
}

/// 补全 order：丢未知 id、去重、新增项追加末尾。
List<String> materializeVenireContextMenuOrder(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout,
) {
  final valid = {for (final e in def.orderableEntries) e.id};
  final order = <String>[];
  for (final raw in layout?.order ?? const <String>[]) {
    final id = raw.trim();
    if (valid.contains(id) && !order.contains(id)) order.add(id);
  }
  for (final e in def.orderableEntries) {
    if (!order.contains(e.id)) order.add(e.id);
  }
  return order;
}

VenireContextMenuPin _pinOf(
  VenireContextMenuEntry e,
  VenireContextMenuOverride o,
) => e.capabilities.canPin
    ? (o.pin ?? e.defaultPin)
    : VenireContextMenuPin.none;

VenireContextMenuVisibility _visibilityOf(
  VenireContextMenuEntry e,
  VenireContextMenuOverride o,
) => switch (o.visibility) {
  VenireContextMenuVisibility.hidden when e.capabilities.canHide =>
    VenireContextMenuVisibility.hidden,
  VenireContextMenuVisibility.collapsed when e.capabilities.canCollapse =>
    VenireContextMenuVisibility.collapsed,
  _ => VenireContextMenuVisibility.normal,
};

/// 定义 + 偏好 → 渲染计划。优先级：hidden > pin top > pin bottom > collapsed > list。
VenireContextMenuPlan resolveVenireContextMenu(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout, {
  int maxStripItems = kVenireContextMenuMaxStripItems,
}) {
  final topStrip = <VenireContextMenuPlannedEntry>[];
  final topRows = <VenireContextMenuPlannedEntry>[];
  final list = <VenireContextMenuPlannedEntry>[];
  final collapsed = <VenireContextMenuPlannedEntry>[];
  final bottomRows = <VenireContextMenuPlannedEntry>[];
  final bottomStrip = <VenireContextMenuPlannedEntry>[];
  final hidden = <String>[];

  void place(VenireContextMenuEntry e, VenireContextMenuOverride o) {
    final vis = _visibilityOf(e, o);
    if (vis == VenireContextMenuVisibility.hidden) {
      hidden.add(e.id);
      return;
    }
    if (!e.available) return;
    final pin = _pinOf(e, o);
    final iconOnly =
        pin != VenireContextMenuPin.none &&
        def.supportsIconStrip &&
        e.capabilities.canIconOnly &&
        (o.iconOnly ?? e.defaultIconOnly);
    final planned = VenireContextMenuPlannedEntry(e, pin, iconOnly);
    switch (pin) {
      case VenireContextMenuPin.top:
        (iconOnly && topStrip.length < maxStripItems ? topStrip : topRows)
            .add(planned);
      case VenireContextMenuPin.bottom:
        (iconOnly && bottomStrip.length < maxStripItems
                ? bottomStrip
                : bottomRows)
            .add(planned);
      case VenireContextMenuPin.none:
        (vis == VenireContextMenuVisibility.collapsed ? collapsed : list).add(
          planned,
        );
    }
  }

  for (final id in materializeVenireContextMenuOrder(def, layout)) {
    final e = def.entryById(id)!;
    place(e, layout?.overrides[id] ?? const VenireContextMenuOverride());
  }
  for (final e in def.entries.where((e) => !e.persistent)) {
    if (e.available) {
      list.add(VenireContextMenuPlannedEntry(e, VenireContextMenuPin.none, false));
    }
  }
  return VenireContextMenuPlan(
    topStrip: topStrip,
    topRows: topRows,
    list: list,
    collapsed: collapsed,
    bottomRows: bottomRows,
    bottomStrip: bottomStrip,
    hidden: hidden,
  );
}

VenireContextMenuLayout _withOverride(
  VenireContextMenuLayout? layout,
  String id,
  VenireContextMenuOverride o,
) {
  final base = layout ?? const VenireContextMenuLayout();
  final next = Map.of(base.overrides);
  o.isDefault ? next.remove(id) : next[id] = o;
  return VenireContextMenuLayout(order: base.order, overrides: next);
}

VenireContextMenuLayout setVenireContextMenuPin(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout,
  String id,
  VenireContextMenuPin pin,
) {
  final e = def.entryById(id);
  if (e == null || !e.persistent || !e.capabilities.canPin) {
    return layout ?? const VenireContextMenuLayout();
  }
  final cur = layout?.overrides[id] ?? const VenireContextMenuOverride();
  return _withOverride(
    layout,
    id,
    VenireContextMenuOverride(
      visibility: cur.visibility,
      pin: pin == e.defaultPin ? null : pin,
      iconOnly: pin == VenireContextMenuPin.none ? null : cur.iconOnly,
    ),
  );
}

VenireContextMenuLayout setVenireContextMenuVisibility(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout,
  String id,
  VenireContextMenuVisibility visibility,
) {
  final e = def.entryById(id);
  if (e == null || !e.persistent) {
    return layout ?? const VenireContextMenuLayout();
  }
  final cur = layout?.overrides[id] ?? const VenireContextMenuOverride();
  return _withOverride(
    layout,
    id,
    VenireContextMenuOverride(
      visibility: visibility,
      pin: cur.pin,
      iconOnly: cur.iconOnly,
    ),
  );
}

VenireContextMenuLayout setVenireContextMenuIconOnly(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout,
  String id,
  bool iconOnly,
) {
  final e = def.entryById(id);
  if (e == null || !e.persistent) {
    return layout ?? const VenireContextMenuLayout();
  }
  final cur = layout?.overrides[id] ?? const VenireContextMenuOverride();
  if (_pinOf(e, cur) == VenireContextMenuPin.none) {
    return layout ?? const VenireContextMenuLayout();
  }
  return _withOverride(
    layout,
    id,
    VenireContextMenuOverride(
      visibility: cur.visibility,
      pin: cur.pin,
      iconOnly: iconOnly == e.defaultIconOnly ? null : iconOnly,
    ),
  );
}

/// 区段内重排，结果写回整条 order：[顶部, 列表, 更多, 底部, 隐藏]。
VenireContextMenuLayout reorderVenireContextMenuBucket(
  VenireContextMenuDefinition def,
  VenireContextMenuLayout? layout,
  VenireContextMenuBucket bucket,
  int oldIndex,
  int newIndex,
) {
  final base = VenireContextMenuLayout(
    order: materializeVenireContextMenuOrder(def, layout),
    overrides: layout?.overrides ?? const {},
  );
  if (bucket == VenireContextMenuBucket.hidden) return base;
  final plan = resolveVenireContextMenu(def, base, maxStripItems: 1 << 20);
  final members = plan.idsOf(bucket).toList();
  if (oldIndex < 0 || oldIndex >= members.length) return base;
  final target = newIndex.clamp(0, members.length - 1);
  if (target == oldIndex) return base;
  members.insert(target, members.removeAt(oldIndex));
  List<String> ids(VenireContextMenuBucket b) =>
      b == bucket ? members : plan.idsOf(b);
  final placed = <String>[
    ...ids(VenireContextMenuBucket.top),
    ...ids(VenireContextMenuBucket.list),
    ...ids(VenireContextMenuBucket.collapsed),
    ...ids(VenireContextMenuBucket.bottom),
  ];
  final rest = [
    for (final id in base.order)
      if (!placed.contains(id)) id,
  ];
  return VenireContextMenuLayout(
    order: [...placed, ...rest],
    overrides: base.overrides,
  );
}
