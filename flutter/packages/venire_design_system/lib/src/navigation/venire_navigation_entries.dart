import 'package:flutter/foundation.dart' show listEquals, mapEquals;
import 'package:flutter/widgets.dart';
import 'package:prism_ui/icons/icons.dart' as prism_icons;

import '../energy/widgets/energy_decorators.dart';
import 'venire_navigation_layers.dart';

/// 导航条目类型：页面（切换当前视图）或动作（触发回调/弹窗，不改当前选中页）。
enum VenireNavigationEntryKind { page, action }

/// 跨模块共用的导航条目元数据规格（提炼自 Rossi `navigation_entries.dart`）。
@immutable
class VenireNavigationEntrySpec {
  const VenireNavigationEntrySpec({
    required this.id,
    required this.label,
    required this.icon,
    this.selectedIcon,
    this.glyph,
    this.tooltip,
    this.group,
    this.badgeText,
    this.defaultLayers,
    this.energyFamily,
    this.kind = VenireNavigationEntryKind.page,
  });

  final String id;
  final String label;
  final Widget icon;
  final Widget? selectedIcon;
  final prism_icons.Glyph? glyph;
  final String? tooltip;
  final String? group;
  final String? badgeText;
  final VenireNavigationLayers? defaultLayers;
  final VenireEnergyAccentFamily? energyFamily;
  final VenireNavigationEntryKind kind;

  bool get isAction => kind == VenireNavigationEntryKind.action;
  bool get isPage => kind == VenireNavigationEntryKind.page;
  String get effectiveTooltip => tooltip ?? label;
}

/// 一套导航布局草稿：**主区**（页面与动作都能放）+ **底部快捷区**（只放动作，与主区互斥）。
@immutable
class VenireNavigationLayoutDraft {
  const VenireNavigationLayoutDraft({
    required this.main,
    required this.actions,
    this.layers = const {},
    this.layeredIcons = false,
  });

  final List<String> main;
  final List<String> actions;
  final Map<String, VenireNavigationLayers> layers;
  final bool layeredIcons;

  VenireNavigationLayoutDraft copyWith({
    List<String>? main,
    List<String>? actions,
    Map<String, VenireNavigationLayers>? layers,
    bool? layeredIcons,
  }) => VenireNavigationLayoutDraft(
    main: main ?? this.main,
    actions: actions ?? this.actions,
    layers: layers ?? this.layers,
    layeredIcons: layeredIcons ?? this.layeredIcons,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireNavigationLayoutDraft &&
          listEquals(main, other.main) &&
          listEquals(actions, other.actions) &&
          layeredIcons == other.layeredIcons &&
          mapEquals(layers, other.layers);

  @override
  int get hashCode => Object.hash(
    layeredIcons,
    Object.hashAll(main),
    Object.hashAll(actions),
    Object.hashAllUnordered(
      layers.entries.map((e) => Object.hash(e.key, e.value)),
    ),
  );
}

/// 导航形态分支：桌面/平板左侧栏 或 移动端底栏 Dock。
enum VenireNavigationLayout { sidebar, mobile }

const double kDefaultNarrowNavigationWidth = 600.0;
const double kMinNarrowNavigationWidth = 320.0;
const double kMaxNarrowNavigationWidth = 1600.0;

double clampNarrowNavigationWidth(double width) =>
    width.clamp(kMinNarrowNavigationWidth, kMaxNarrowNavigationWidth);

/// 判定当前视口应走侧栏还是移动端底栏（提炼自 Rossi `navigation_layout.dart`）。
VenireNavigationLayout resolveVenireNavigationLayout({
  required bool sidebarCapable,
  required double width,
  required bool autoSwitchOnNarrow,
  required double narrowWidth,
}) {
  if (!sidebarCapable) return VenireNavigationLayout.mobile;
  if (!autoSwitchOnNarrow) return VenireNavigationLayout.sidebar;
  return width < clampNarrowNavigationWidth(narrowWidth)
      ? VenireNavigationLayout.mobile
      : VenireNavigationLayout.sidebar;
}

/// 解析**主区**条目列表（4 条容错规则，对齐 FlClash & Rossi）：
/// 1. 丢弃未知或不在 [allowed] 内的 id；
/// 2. 去重（保留第一次出现的位置）；
/// 3. 过滤后为空则退回 [fallback]；
/// 4. 过滤后全为动作（无任何页面可作为当前视图）也退回 [fallback]。
List<String> resolveVenireMainEntryIds({
  required List<String> stored,
  required List<VenireNavigationEntrySpec> allowed,
  required List<String> fallback,
}) {
  final byId = {for (final spec in allowed) spec.id: spec};
  final parsed = <String>[];
  final seen = <String>{};
  for (final id in stored) {
    final spec = byId[id];
    if (spec == null || !seen.add(id)) continue;
    parsed.add(id);
  }
  if (parsed.isEmpty || parsed.every((id) => byId[id]!.isAction)) {
    final resolvedFallback = <String>[];
    final fallbackSeen = <String>{};
    for (final id in fallback) {
      if (byId.containsKey(id) && fallbackSeen.add(id)) {
        resolvedFallback.add(id);
      }
    }
    if (resolvedFallback.isNotEmpty) return resolvedFallback;
    return [for (final spec in allowed) spec.id];
  }
  return parsed;
}

/// 解析**底部快捷区**条目列表：
/// - `stored == null`：从未自定义，使用 [fallback]（过滤 [allowed] 且仅保留动作）；
/// - `stored == []`：用户主动隐藏全部，返回 `[]`（不退回默认）；
/// - 仅接收 `isAction` 且在 [allowed] 内的条目，自动去重。
List<String> resolveVenireActionEntryIds({
  required List<String>? stored,
  required List<VenireNavigationEntrySpec> allowed,
  required List<String> fallback,
}) {
  final byId = {for (final spec in allowed) spec.id: spec};
  final source = stored ?? fallback;
  final parsed = <String>[];
  final seen = <String>{};
  for (final id in source) {
    final spec = byId[id];
    if (spec == null || !spec.isAction || !seen.add(id)) continue;
    parsed.add(id);
  }
  return parsed;
}

/// 保证主区与底部快捷区互斥：同一条目同时出现时以主区为准。
VenireNavigationLayoutDraft dedupeVenireNavigationDraft({
  required List<String> main,
  required List<String> actions,
}) {
  final mainSet = main.toSet();
  return VenireNavigationLayoutDraft(
    main: List<String>.unmodifiable(main),
    actions: List<String>.unmodifiable([
      for (final id in actions)
        if (!mainSet.contains(id)) id,
    ]),
  );
}

/// 判断主区中某个条目是否允许被移除（页面数量不得低于 [minPages]，动作无下限）。
bool canRemoveVenireMainEntry({
  required List<String> current,
  required String id,
  required Map<String, VenireNavigationEntrySpec> entriesById,
  int minPages = 1,
}) {
  if (!current.contains(id)) return false;
  final spec = entriesById[id];
  if (spec != null && spec.isPage) {
    final pageCount = current
        .where((item) => entriesById[item]?.isPage ?? true)
        .length;
    if (pageCount <= minPages) return false;
  }
  return true;
}

/// 主区增删条目。若受 [minPages] 下限限制无法移除，返回 `null`。
List<String>? toggleVenireMainEntry({
  required List<String> current,
  required String id,
  required Map<String, VenireNavigationEntrySpec> entriesById,
  int minPages = 1,
}) {
  if (!current.contains(id)) return [...current, id];
  if (!canRemoveVenireMainEntry(
    current: current,
    id: id,
    entriesById: entriesById,
    minPages: minPages,
  )) {
    return null;
  }
  return [
    for (final item in current)
      if (item != id) item,
  ];
}

/// 底部快捷区增删条目（无数量下限，允许全部隐藏）。
List<String> toggleVenireActionEntry(List<String> current, String id) =>
    current.contains(id)
    ? [
        for (final item in current)
          if (item != id) item,
      ]
    : [...current, id];

/// 拖动重排条目（兼容 `SliverReorderableList.onReorderItem` 已校正的 [newIndex]）。
List<String> reorderVenireEntries(
  List<String> current,
  int oldIndex,
  int newIndex,
) {
  if (oldIndex < 0 || oldIndex >= current.length) return current;
  final clamped = newIndex.clamp(0, current.length - 1);
  if (oldIndex == clamped) return current;
  final next = List<String>.from(current);
  final item = next.removeAt(oldIndex);
  next.insert(clamped, item);
  return next;
}

/// 在主区与底部快捷区之间移动一条动作条目。
VenireNavigationLayoutDraft moveVenireActionBetweenSections({
  required VenireNavigationLayoutDraft draft,
  required String id,
  required bool fromMain,
}) {
  if (fromMain) {
    return draft.copyWith(
      main: [
        for (final item in draft.main)
          if (item != id) item,
      ],
      actions: draft.actions.contains(id)
          ? draft.actions
          : [...draft.actions, id],
    );
  }
  return draft.copyWith(
    main: draft.main.contains(id) ? draft.main : [...draft.main, id],
    actions: [
      for (final item in draft.actions)
        if (item != id) item,
    ],
  );
}
