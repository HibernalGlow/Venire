import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show M3EShapeKind;

import '../expressive_settings_list.dart';
import '../expressive_shapes.dart';
import '../venire_more_menu.dart';
import 'venire_adaptive_layout.dart';
import 'venire_connected_button_group.dart';
import 'venire_page_chrome.dart';
import 'venire_top_workspace_rule_editor.dart';

import 'package:venire_design_system/icons.dart';

part 'venire_top_workspace_customization.part.dart';

/// 顶部工作区内置「自定义顶部工作区」默认动作 ID。
const String kVenireTopWorkspaceCustomizeActionId =
    '_venire_customize_workspace';

/// 顶部工作区分段 Tab 显示形态（跨 Ptilo / Prisma / Rossi 统一复用）。
enum VenireTopWorkspaceTabMode {
  expanded('展开', AppGlyphs.unfold),
  compact('仅图标', AppGlyphs.compress),
  selectedOnly('仅选中展开', AppGlyphs.checkCircle);

  const VenireTopWorkspaceTabMode(this.label, this.glyph);
  final String label;
  final Glyph glyph;

  ConnectedButtonDisplayMode get toDisplayMode => switch (this) {
    expanded => ConnectedButtonDisplayMode.expanded,
    compact => ConnectedButtonDisplayMode.iconOnly,
    selectedOnly => ConnectedButtonDisplayMode.selectedLabel,
  };

  static VenireTopWorkspaceTabMode fromWire(
    Object? raw, {
    VenireTopWorkspaceTabMode fallback = VenireTopWorkspaceTabMode.expanded,
  }) => switch (raw) {
    'expanded' => expanded,
    'compact' || 'iconOnly' => compact,
    'selectedOnly' || 'selectedLabel' => selectedOnly,
    _ => fallback,
  };
}

/// 顶部工作区单个按钮的显示位置（跨 Ptilo / Prisma / Rossi 统一复用）。
enum VenireTopWorkspaceItemPlacement {
  visible('显示', AppGlyphs.eye),
  overflow('更多', AppGlyphs.more),
  hidden('隐藏', AppGlyphs.eyeOff);

  const VenireTopWorkspaceItemPlacement(this.label, this.glyph);
  final String label;
  final Glyph glyph;

  static VenireTopWorkspaceItemPlacement fromWire(Object? raw) => switch (raw) {
    'visible' => visible,
    'overflow' => overflow,
    'hidden' => hidden,
    _ => visible,
  };
}

/// 顶部工作区单个按钮的排序与显隐规则。
@immutable
class VenireTopWorkspaceItemRule {
  const VenireTopWorkspaceItemRule({
    required this.id,
    required this.placement,
    this.shaped = false,
  });

  final String id;
  final VenireTopWorkspaceItemPlacement placement;

  /// Whether this action uses the connected-button shape treatment.
  final bool shaped;

  VenireTopWorkspaceItemRule copyWith({
    String? id,
    VenireTopWorkspaceItemPlacement? placement,
    bool? shaped,
  }) => VenireTopWorkspaceItemRule(
    id: id ?? this.id,
    placement: placement ?? this.placement,
    shaped: shaped ?? this.shaped,
  );

  Map<String, Object?> toJson() => {
    'id': id,
    'placement': placement.name,
    'shaped': shaped,
  };

  factory VenireTopWorkspaceItemRule.fromJson(Map<String, Object?> json) =>
      VenireTopWorkspaceItemRule(
        id: (json['id'] as String?) ?? '',
        placement: VenireTopWorkspaceItemPlacement.fromWire(json['placement']),
        shaped: json['shaped'] as bool? ?? false,
      );

  @override
  bool operator ==(Object other) =>
      other is VenireTopWorkspaceItemRule &&
      other.id == id &&
      other.placement == placement &&
      other.shaped == shaped;

  @override
  int get hashCode => Object.hash(id, placement, shaped);
}

/// 将已配置规则与当前可用动作列表对齐：保留用户顺序、补充新动作、剔除无效动作。
List<VenireTopWorkspaceItemRule> normalizeVenireTopWorkspaceRules({
  required List<VenireTopWorkspaceItemRule> configured,
  required List<({String id, VenireTopWorkspaceItemPlacement defaultPlacement})>
  available,
}) {
  final byId = {for (final r in configured) r.id: r};
  final validIds = {for (final a in available) a.id};
  final result = <VenireTopWorkspaceItemRule>[];
  final seen = <String>{};
  for (final rule in configured) {
    if (validIds.contains(rule.id) && seen.add(rule.id)) {
      result.add(rule);
    }
  }
  for (final item in available) {
    if (seen.add(item.id)) {
      result.add(
        byId[item.id] ??
            VenireTopWorkspaceItemRule(
              id: item.id,
              placement: item.defaultPlacement,
            ),
      );
    }
  }
  return result;
}

/// 通用可自定义顶部工作区配置模型（支持 JSON 序列化与规则对齐）。
@immutable
class VenireTopWorkspaceConfig {
  const VenireTopWorkspaceConfig({
    this.showInlineSearch = true,
    this.mergeHeaderRows = true,
    this.tabDisplayMode = VenireTopWorkspaceTabMode.expanded,
    this.actionDisplayMode = ConnectedButtonDisplayMode.iconOnly,
    this.actions = const [],
  });

  /// 是否在顶部工作区内联显示搜索框（关闭后可由页面下方或搜索按钮触发）。
  final bool showInlineSearch;

  /// 宽屏下是否将标题、分段 Tab 与动作按钮组合并到单行顶部工作区。
  final bool mergeHeaderRows;

  /// 分段 Tab 展示形态（展开 / 仅图标 / 仅选中展开）。
  final VenireTopWorkspaceTabMode tabDisplayMode;

  /// 动作按钮组显示形态（仅图标 / 仅选中展开 / 图标加文字）。
  final ConnectedButtonDisplayMode actionDisplayMode;

  /// 动作按钮排序与「显示 / 更多 / 隐藏」分配。
  final List<VenireTopWorkspaceItemRule> actions;

  static const VenireTopWorkspaceConfig defaults = VenireTopWorkspaceConfig();

  VenireTopWorkspaceConfig copyWith({
    bool? showInlineSearch,
    bool? mergeHeaderRows,
    VenireTopWorkspaceTabMode? tabDisplayMode,
    ConnectedButtonDisplayMode? actionDisplayMode,
    List<VenireTopWorkspaceItemRule>? actions,
  }) => VenireTopWorkspaceConfig(
    showInlineSearch: showInlineSearch ?? this.showInlineSearch,
    mergeHeaderRows: mergeHeaderRows ?? this.mergeHeaderRows,
    tabDisplayMode: tabDisplayMode ?? this.tabDisplayMode,
    actionDisplayMode: actionDisplayMode ?? this.actionDisplayMode,
    actions: actions ?? this.actions,
  );

  Map<String, Object?> toJson() => {
    'version': 1,
    'showInlineSearch': showInlineSearch,
    'mergeHeaderRows': mergeHeaderRows,
    'tabDisplayMode': tabDisplayMode.name,
    'actionDisplayMode': actionDisplayMode.name,
    'actions': [for (final r in actions) r.toJson()],
  };

  String toJsonString() => jsonEncode(toJson());

  factory VenireTopWorkspaceConfig.fromJson(Map<String, Object?> json) {
    final rawActions = json['actions'];
    final parsedActions = <VenireTopWorkspaceItemRule>[];
    final seen = <String>{};
    if (rawActions is List) {
      for (final item in rawActions.whereType<Map>()) {
        final rule = VenireTopWorkspaceItemRule.fromJson(
          item.cast<String, Object?>(),
        );
        if (rule.id.isNotEmpty && seen.add(rule.id)) {
          parsedActions.add(rule);
        }
      }
    }
    return VenireTopWorkspaceConfig(
      showInlineSearch: json['showInlineSearch'] as bool? ?? true,
      mergeHeaderRows: json['mergeHeaderRows'] as bool? ?? true,
      tabDisplayMode: VenireTopWorkspaceTabMode.fromWire(
        json['tabDisplayMode'],
      ),
      actionDisplayMode: ConnectedButtonDisplayMode.fromWire(
        json['actionDisplayMode'],
        fallback: ConnectedButtonDisplayMode.iconOnly,
      ),
      actions: parsedActions,
    );
  }

  static VenireTopWorkspaceConfig tryParseJsonString(String? raw) {
    if (raw == null || raw.trim().isEmpty) return defaults;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        return VenireTopWorkspaceConfig.fromJson(
          decoded.cast<String, Object?>(),
        );
      }
    } catch (_) {}
    return defaults;
  }

  /// 将已保存规则与当前页面可用动作对齐。
  List<VenireTopWorkspaceItemRule> normalizedRules(
    List<VenireTopWorkspaceActionSpec> available,
  ) => normalizeVenireTopWorkspaceRules(
    configured: actions,
    available: [
      for (final s in available)
        (id: s.id, defaultPlacement: s.defaultPlacement),
    ],
  );

  @override
  bool operator ==(Object other) =>
      other is VenireTopWorkspaceConfig &&
      other.showInlineSearch == showInlineSearch &&
      other.mergeHeaderRows == mergeHeaderRows &&
      other.tabDisplayMode == tabDisplayMode &&
      other.actionDisplayMode == actionDisplayMode &&
      listEquals(other.actions, actions);

  @override
  int get hashCode => Object.hash(
    showInlineSearch,
    mergeHeaderRows,
    tabDisplayMode,
    actionDisplayMode,
    Object.hashAll(actions),
  );
}

/// 支持「虚拟全局默认 + 按上下文独立覆盖」的顶部工作区配置模型（对齐 Ptilo 作用域覆盖体系）。
@immutable
class VenireTopWorkspaceScopedConfig {
  const VenireTopWorkspaceScopedConfig({
    this.defaultConfig = VenireTopWorkspaceConfig.defaults,
    this.overrides = const <String, VenireTopWorkspaceConfig>{},
  });

  final VenireTopWorkspaceConfig defaultConfig;
  final Map<String, VenireTopWorkspaceConfig> overrides;

  bool hasOverride(String contextId) => overrides.containsKey(contextId);

  VenireTopWorkspaceConfig resolve(String contextId) =>
      overrides[contextId] ?? defaultConfig;

  VenireTopWorkspaceScopedConfig withDefault(VenireTopWorkspaceConfig next) =>
      VenireTopWorkspaceScopedConfig(defaultConfig: next, overrides: overrides);

  VenireTopWorkspaceScopedConfig withOverride(
    String contextId,
    VenireTopWorkspaceConfig next,
  ) => VenireTopWorkspaceScopedConfig(
    defaultConfig: defaultConfig,
    overrides: <String, VenireTopWorkspaceConfig>{
      ...overrides,
      contextId: next,
    },
  );

  VenireTopWorkspaceScopedConfig clearOverride(String contextId) {
    if (!overrides.containsKey(contextId)) return this;
    final next = Map<String, VenireTopWorkspaceConfig>.of(overrides)
      ..remove(contextId);
    return VenireTopWorkspaceScopedConfig(
      defaultConfig: defaultConfig,
      overrides: next,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'version': 1,
    'default': defaultConfig.toJson(),
    'overrides': <String, Object?>{
      for (final entry in overrides.entries) entry.key: entry.value.toJson(),
    },
  };

  String toJsonString() => jsonEncode(toJson());

  factory VenireTopWorkspaceScopedConfig.fromJson(
    Map<String, Object?> json, {
    VenireTopWorkspaceConfig fallbackDefault =
        VenireTopWorkspaceConfig.defaults,
  }) {
    final rawDefault = json['default'];
    final defaultConfig = rawDefault is Map
        ? VenireTopWorkspaceConfig.fromJson(rawDefault.cast<String, Object?>())
        : (json.containsKey('actions') || json.containsKey('actionDisplayMode')
              ? VenireTopWorkspaceConfig.fromJson(json)
              : fallbackDefault);
    final rawOverrides = json['overrides'];
    final parsedOverrides = <String, VenireTopWorkspaceConfig>{};
    if (rawOverrides is Map) {
      for (final entry in rawOverrides.entries) {
        final key = entry.key.toString();
        final value = entry.value;
        if (key.isNotEmpty && value is Map) {
          parsedOverrides[key] = VenireTopWorkspaceConfig.fromJson(
            value.cast<String, Object?>(),
          );
        }
      }
    }
    return VenireTopWorkspaceScopedConfig(
      defaultConfig: defaultConfig,
      overrides: parsedOverrides,
    );
  }

  static VenireTopWorkspaceScopedConfig tryParseJsonString(
    String? raw, {
    VenireTopWorkspaceConfig fallbackDefault =
        VenireTopWorkspaceConfig.defaults,
  }) {
    if (raw == null || raw.trim().isEmpty) {
      return VenireTopWorkspaceScopedConfig(defaultConfig: fallbackDefault);
    }
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        return VenireTopWorkspaceScopedConfig.fromJson(
          decoded.cast<String, Object?>(),
          fallbackDefault: fallbackDefault,
        );
      }
    } catch (_) {}
    return VenireTopWorkspaceScopedConfig(defaultConfig: fallbackDefault);
  }

  @override
  bool operator ==(Object other) =>
      other is VenireTopWorkspaceScopedConfig &&
      other.defaultConfig == defaultConfig &&
      mapEquals(other.overrides, overrides);

  @override
  int get hashCode => Object.hash(
    defaultConfig,
    Object.hashAllUnordered(
      overrides.entries.map((e) => Object.hash(e.key, e.value)),
    ),
  );
}

/// 顶部工作区可自定义动作项描述（支持锚定下拉菜单、长按锚定浮层、可选 M3E 表达性形状与动态虚位槽）。
class VenireTopWorkspaceActionSpec {
  const VenireTopWorkspaceActionSpec({
    required this.id,
    required this.label,
    required this.icon,
    this.tooltip,
    this.buttonLabel,
    this.selected = false,
    this.enabled = true,
    this.onPressed,
    this.onLongPressAnchored,
    this.menuItemsBuilder,
    this.expressiveShape,
    this.contentBuilder,
    this.overflowItemBuilder,
    this.defaultPlacement = VenireTopWorkspaceItemPlacement.visible,
    this.isSlotPlaceholder = false,
    this.key,
  });

  final String id;
  final String label;
  final Widget icon;
  final String? tooltip;
  final Widget? buttonLabel;
  final bool selected;
  final bool enabled;
  final VoidCallback? onPressed;
  final void Function(Rect? Function() anchorOf)? onLongPressAnchored;

  /// 指定后点击该连接按钮直接弹出锚定菜单（并在收入「更多」时自动展开为子菜单）。
  final List<VenireMoreMenuItem> Function(BuildContext context)?
  menuItemsBuilder;

  /// 当用户为该按钮开启「带形状按钮」开关时使用的 M3E 表达性几何轮廓（未指定时按 id 确定性选取）。
  final M3EShapeKind? expressiveShape;

  /// 可在动作表面直接显示的复合内容，例如面包屑。
  ///
  /// 内容仍由宿主拥有状态与业务回调，公共动作组只负责依照用户规则显示。
  final Widget Function(BuildContext context, bool previewOnly)? contentBuilder;

  /// 项目收入「更多」时自定义的菜单入口。未提供时使用标准图标与标签项。
  final VenireMoreMenuItem Function(BuildContext context, bool previewOnly)?
  overflowItemBuilder;
  final VenireTopWorkspaceItemPlacement defaultPlacement;

  /// 标记为动态虚位（如工作区气泡槽位），仅支持显示/隐藏与排序，不进入「更多」菜单。
  final bool isSlotPlaceholder;
  final Key? key;
}

/// 顶部工作区分段 Tab 选项描述。
class VenireTopWorkspaceTabOption<T> {
  const VenireTopWorkspaceTabOption({
    required this.value,
    required this.label,
    required this.iconBuilder,
    this.badgeText,
    this.tooltip,
    this.key,
  });

  final T value;
  final String label;
  final Widget Function(bool selected) iconBuilder;
  final String? badgeText;
  final String? tooltip;
  final Key? key;
}

/// 构造可自定义位置与显隐的「自定义顶部工作区」动作项。
VenireTopWorkspaceActionSpec buildVenireTopWorkspaceCustomizeActionSpec({
  String id = kVenireTopWorkspaceCustomizeActionId,
  String label = '自定义顶部工作区',
  VoidCallback? onOpenCustomize,
  VenireTopWorkspaceItemPlacement defaultPlacement =
      VenireTopWorkspaceItemPlacement.overflow,
  Key? key = const ValueKey('venire_top_workspace_customize_action'),
}) => VenireTopWorkspaceActionSpec(
  id: id,
  key: key,
  label: label,
  tooltip: label,
  icon: const GlyphIcon(AppGlyphs.sliders, size: 17),
  onPressed: onOpenCustomize,
  defaultPlacement: defaultPlacement,
);

/// 支持「展开 / 紧凑 / 仅选中展开」三种形态的通用自适应分段 Tab 组。
class VenireAdaptiveSegmentedTabs<T> extends StatelessWidget {
  const VenireAdaptiveSegmentedTabs({
    super.key,
    required this.options,
    required this.selected,
    required this.onChanged,
    this.mode = VenireTopWorkspaceTabMode.expanded,
    this.size = ConnectedButtonSize.s,
    this.height = 38,
    this.spacing = 2.0,
  });

  final List<VenireTopWorkspaceTabOption<T>> options;
  final T selected;
  final ValueChanged<T> onChanged;
  final VenireTopWorkspaceTabMode mode;
  final ConnectedButtonSize size;
  final double height;
  final double spacing;

  @override
  Widget build(BuildContext context) {
    return ConnectedButtonGroup.singleSelect<T>(
      size: size,
      height: height,
      spacing: spacing,
      displayMode: mode.toDisplayMode,
      selected: selected,
      options: [
        for (final opt in options)
          () {
            final isSelected = opt.value == selected;
            final labelText = opt.badgeText != null && opt.badgeText!.isNotEmpty
                ? '${opt.label} ${opt.badgeText}'
                : opt.label;
            return ConnectedButtonOption<T>(
              key: opt.key,
              value: opt.value,
              icon: opt.iconBuilder(isSelected),
              label: Text(labelText, maxLines: 1),
              overflowLabel: labelText,
              tooltip: opt.tooltip,
            );
          }(),
      ],
      onChanged: onChanged,
    );
  }
}

/// 按 [VenireTopWorkspaceItemRule] 自动分流按钮与复合内容的共享动作表面。
///
/// 当没有任何动作放入「更多」且 [extraOverflowItems] 为空时，自动隐藏尾部 `···` 按钮。
class VenireCustomizableActionGroup extends StatelessWidget {
  const VenireCustomizableActionGroup({
    super.key,
    required this.specs,
    required this.rules,
    this.extraOverflowItems = const [],
    this.onOpenCustomize,
    this.customizeActionId = kVenireTopWorkspaceCustomizeActionId,
    this.customizeActionLabel = '自定义顶部工作区',
    this.showCustomizeInOverflow = true,
    this.size = ConnectedButtonSize.s,
    this.height = 38,
    this.spacing = 2.0,
    this.displayMode = ConnectedButtonDisplayMode.iconOnly,
    this.autoOverflow = true,
    this.maxVisibleItems,
    this.overflowTooltip = '更多操作',
    this.overflowKey,
    this.previewOnly = false,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final List<VenireMoreMenuItem> extraOverflowItems;
  final VoidCallback? onOpenCustomize;
  final String customizeActionId;
  final String customizeActionLabel;
  final bool showCustomizeInOverflow;
  final ConnectedButtonSize size;
  final double height;
  final double spacing;
  final ConnectedButtonDisplayMode displayMode;
  final bool autoOverflow;
  final int? maxVisibleItems;
  final String overflowTooltip;
  final Key? overflowKey;
  final bool previewOnly;

  @override
  Widget build(BuildContext context) {
    final effectiveSpecs =
        showCustomizeInOverflow &&
            (onOpenCustomize != null || previewOnly) &&
            !specs.any((s) => s.id == customizeActionId)
        ? [
            ...specs,
            buildVenireTopWorkspaceCustomizeActionSpec(
              id: customizeActionId,
              label: customizeActionLabel,
              onOpenCustomize: previewOnly ? () {} : onOpenCustomize,
            ),
          ]
        : specs;
    final specById = {for (final s in effectiveSpecs) s.id: s};
    final normalized = normalizeVenireTopWorkspaceRules(
      configured: rules,
      available: [
        for (final s in effectiveSpecs)
          (id: s.id, defaultPlacement: s.defaultPlacement),
      ],
    );

    final visibleGroups = <Widget>[];
    final pendingButtons = <ConnectedButtonItem>[];
    final overflowItems = <VenireMoreMenuItem>[];

    final hasExplicitRules = rules.isNotEmpty;
    void flushButtons({bool attachOverflow = false}) {
      if (pendingButtons.isEmpty &&
          (!attachOverflow || overflowItems.isEmpty)) {
        return;
      }
      visibleGroups.add(
        ConnectedButtonGroup(
          size: size,
          height: height,
          spacing: spacing,
          displayMode: displayMode,
          autoOverflow: hasExplicitRules ? false : autoOverflow,
          maxVisibleItems: hasExplicitRules ? null : maxVisibleItems,
          overflowKey: overflowKey,
          overflowTooltip: overflowTooltip,
          items: List<ConnectedButtonItem>.of(pendingButtons),
          overflowMenuItems: attachOverflow ? overflowItems : const [],
        ),
      );
      pendingButtons.clear();
    }

    for (final rule in normalized) {
      final spec = specById[rule.id];
      if (spec == null || spec.isSlotPlaceholder) continue;
      switch (rule.placement) {
        case VenireTopWorkspaceItemPlacement.visible:
          if (spec.contentBuilder case final builder?) {
            flushButtons();
            visibleGroups.add(builder(context, previewOnly));
          } else {
            pendingButtons.add(
              ConnectedButtonItem(
                key: spec.key,
                icon: spec.icon,
                label: spec.buttonLabel ?? Text(spec.label, maxLines: 1),
                tooltip: spec.tooltip ?? spec.label,
                overflowLabel: spec.label,
                selected: spec.selected,
                enabled: spec.enabled,
                onPressed: previewOnly ? () {} : spec.onPressed,
                onLongPressAnchored: previewOnly
                    ? null
                    : spec.onLongPressAnchored,
                menuItemsBuilder: previewOnly ? null : spec.menuItemsBuilder,
                expressiveShape: rule.shaped
                    ? (spec.expressiveShape ??
                          VenireExpressiveShapes.pickRandom(seedKey: spec.id))
                    : null,
              ),
            );
          }
        case VenireTopWorkspaceItemPlacement.overflow:
          overflowItems.add(
            spec.overflowItemBuilder?.call(context, previewOnly) ??
                (spec.menuItemsBuilder != null
                    ? VenireMoreMenuItem(
                        key: spec.key,
                        leading: spec.icon,
                        label: spec.label,
                        dividerBefore:
                            rule.id == customizeActionId &&
                            overflowItems.isNotEmpty,
                        subItems: previewOnly
                            ? const []
                            : spec.menuItemsBuilder!(context),
                      )
                    : VenireMoreMenuItem(
                        key: spec.key,
                        leading: spec.icon,
                        label: spec.label,
                        checked: spec.selected ? true : null,
                        dividerBefore:
                            rule.id == customizeActionId &&
                            overflowItems.isNotEmpty,
                        onPressed: spec.enabled
                            ? (previewOnly ? () {} : spec.onPressed)
                            : null,
                      )),
          );
        case VenireTopWorkspaceItemPlacement.hidden:
          break;
      }
    }

    if (extraOverflowItems.isNotEmpty) {
      for (var i = 0; i < extraOverflowItems.length; i++) {
        final extra = extraOverflowItems[i];
        overflowItems.add(
          i == 0 && overflowItems.isNotEmpty && !extra.dividerBefore
              ? VenireMoreMenuItem(
                  key: extra.key,
                  label: extra.label,
                  icon: extra.icon,
                  glyph: extra.glyph,
                  leading: extra.leading,
                  subtitle: extra.subtitle,
                  detail: extra.detail,
                  onPressed: extra.onPressed,
                  danger: extra.danger,
                  checked: extra.checked,
                  dividerBefore: true,
                  sectionTitle: extra.sectionTitle,
                  subItems: extra.subItems,
                )
              : extra,
        );
      }
    }

    flushButtons(attachOverflow: true);

    if (visibleGroups.isEmpty) {
      return const SizedBox.shrink();
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: spacing,
      children: visibleGroups,
    );
  }
}

/// 通用可自定义顶部工作区（对齐 Ptilo 顶部功能区设计语言，跨模块复用）：
/// - 左侧支持返回按钮 + 标题/副标题；
/// - 中部/次行支持自适应分段 Tab（[VenireAdaptiveSegmentedTabs]）与可选内联搜索框；
/// - 右侧支持按 [VenireTopWorkspaceConfig] 自由排序与分流「显示 / 更多 / 隐藏」的连续按钮组；
/// - 长按或右键顶部工作区任意空白处即可直接打开自定义面板。
class VenireTopWorkspaceBar<T> extends StatelessWidget {
  const VenireTopWorkspaceBar({
    super.key,
    required this.title,
    required this.config,
    required this.actionSpecs,
    this.subtitle,
    this.leadingIcon,
    this.showBack,
    this.onBack,
    this.backTooltip = '返回',
    this.tabs,
    this.selectedTab,
    this.onTabChanged,
    this.inlineSearchBuilder,
    this.onOpenCustomize,
    this.previewOnly = false,
    this.padding = const EdgeInsets.fromLTRB(12, 8, 12, 8),
  });

  final String title;
  final String? subtitle;
  final IconData? leadingIcon;
  final VenireTopWorkspaceConfig config;
  final List<VenireTopWorkspaceActionSpec> actionSpecs;
  final bool? showBack;
  final VoidCallback? onBack;
  final String backTooltip;
  final List<VenireTopWorkspaceTabOption<T>>? tabs;
  final T? selectedTab;
  final ValueChanged<T>? onTabChanged;
  final WidgetBuilder? inlineSearchBuilder;
  final VoidCallback? onOpenCustomize;
  final bool previewOnly;
  final EdgeInsetsGeometry padding;

  static List<VenireTopWorkspaceActionSpec> withCustomizeSpec(
    List<VenireTopWorkspaceActionSpec> specs, {
    VoidCallback? onOpenCustomize,
  }) {
    if (onOpenCustomize == null ||
        specs.any((s) => s.id == kVenireTopWorkspaceCustomizeActionId)) {
      return specs;
    }
    return [
      ...specs,
      buildVenireTopWorkspaceCustomizeActionSpec(
        onOpenCustomize: onOpenCustomize,
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final navigator = previewOnly ? null : Navigator.maybeOf(context);
    final canPop = showBack ?? (navigator?.canPop() ?? false);
    final hasTabs =
        tabs != null &&
        tabs!.isNotEmpty &&
        selectedTab != null &&
        onTabChanged != null;
    final showSearch = config.showInlineSearch && inlineSearchBuilder != null;

    Widget buildTitleBlock() => Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 8,
      children: [
        if (canPop)
          IconButton.filledTonal(
            tooltip: backTooltip,
            constraints: const BoxConstraints.tightFor(width: 38, height: 38),
            padding: EdgeInsets.zero,
            style: IconButton.styleFrom(
              backgroundColor: scheme.surfaceContainerHigh,
              foregroundColor: scheme.onSurface,
            ),
            onPressed: previewOnly
                ? () {}
                : (onBack ?? () => navigator?.maybePop()),
            icon: const GlyphIcon(AppGlyphs.arrowBack, size: 20),
          ),
        if (leadingIcon != null && !canPop)
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: scheme.secondaryContainer,
              borderRadius: BorderRadius.circular(11),
            ),
            alignment: Alignment.center,
            child: VenireAutoGlyphIcon.fromIconData(
              leadingIcon,
              size: 18,
              color: scheme.onSecondaryContainer,
            ),
          ),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              if (subtitle != null && subtitle!.trim().isNotEmpty)
                Text(
                  subtitle!,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
            ],
          ),
        ),
      ],
    );

    final tabWidget = hasTabs
        ? VenireAdaptiveSegmentedTabs<T>(
            options: tabs!,
            selected: selectedTab as T,
            onChanged: onTabChanged!,
            mode: config.tabDisplayMode,
          )
        : null;

    final actionGroup = VenireCustomizableActionGroup(
      specs: actionSpecs,
      rules: config.actions,
      displayMode: config.actionDisplayMode,
      onOpenCustomize: onOpenCustomize,
      autoOverflow: false,
      previewOnly: previewOnly,
    );

    Widget content = !showSearch
        ? VenireAdaptiveMergeBar(
            leading: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 220),
              child: buildTitleBlock(),
            ),
            primary: tabWidget != null
                ? SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: tabWidget,
                  )
                : null,
            secondary: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: actionGroup,
            ),
            mergeRows: config.mergeHeaderRows,
            spacing: 10,
            runSpacing: 8,
          )
        : LayoutBuilder(
            builder: (context, constraints) {
              final isWide = constraints.maxWidth >= 760;
              final canMergeSingleRow = config.mergeHeaderRows && isWide;

              if (canMergeSingleRow) {
                return Row(
                  spacing: 10,
                  children: [
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 220),
                      child: buildTitleBlock(),
                    ),
                    if (tabWidget != null)
                      Flexible(
                        flex: 0,
                        child: ConstrainedBox(
                          constraints: BoxConstraints(
                            maxWidth: constraints.maxWidth * 0.42,
                          ),
                          child: tabWidget,
                        ),
                      ),
                    Expanded(
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 420),
                          child: inlineSearchBuilder!(context),
                        ),
                      ),
                    ),
                    Flexible(
                      flex: 0,
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: constraints.maxWidth * 0.42,
                        ),
                        child: actionGroup,
                      ),
                    ),
                  ],
                );
              }

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  Row(
                    spacing: 8,
                    children: [
                      Expanded(child: buildTitleBlock()),
                      Flexible(
                        flex: 0,
                        child: ConstrainedBox(
                          constraints: BoxConstraints(
                            maxWidth: constraints.maxWidth * 0.62,
                          ),
                          child: actionGroup,
                        ),
                      ),
                    ],
                  ),
                  if (tabWidget != null && constraints.maxWidth >= 520)
                    Row(
                      spacing: 8,
                      children: [
                        Flexible(
                          flex: 0,
                          child: ConstrainedBox(
                            constraints: BoxConstraints(
                              maxWidth: constraints.maxWidth * 0.52,
                            ),
                            child: tabWidget,
                          ),
                        ),
                        Expanded(child: inlineSearchBuilder!(context)),
                      ],
                    )
                  else ...[
                    if (tabWidget != null)
                      Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: tabWidget,
                      ),
                    inlineSearchBuilder!(context),
                  ],
                ],
              );
            },
          );

    if (!previewOnly && onOpenCustomize != null) {
      content = GestureDetector(
        behavior: HitTestBehavior.translucent,
        onLongPress: onOpenCustomize,
        onSecondaryTap: onOpenCustomize,
        child: content,
      );
    }

    return SafeArea(
      bottom: false,
      child: Padding(padding: padding, child: content),
    );
  }
}
