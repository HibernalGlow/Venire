import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../expressive_settings_list.dart';
import '../expressive_shapes.dart';
import '../venire_more_menu.dart';
import 'venire_adaptive_layout.dart';
import 'venire_connected_button_group.dart';
import 'venire_page_chrome.dart';
import 'venire_top_workspace_rule_editor.dart';

import 'package:venire_design_system/icons.dart';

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
  const VenireTopWorkspaceItemRule({required this.id, required this.placement});

  final String id;
  final VenireTopWorkspaceItemPlacement placement;

  VenireTopWorkspaceItemRule copyWith({
    String? id,
    VenireTopWorkspaceItemPlacement? placement,
  }) => VenireTopWorkspaceItemRule(
    id: id ?? this.id,
    placement: placement ?? this.placement,
  );

  Map<String, Object?> toJson() => {'id': id, 'placement': placement.name};

  factory VenireTopWorkspaceItemRule.fromJson(Map<String, Object?> json) =>
      VenireTopWorkspaceItemRule(
        id: (json['id'] as String?) ?? '',
        placement: VenireTopWorkspaceItemPlacement.fromWire(json['placement']),
      );

  @override
  bool operator ==(Object other) =>
      other is VenireTopWorkspaceItemRule &&
      other.id == id &&
      other.placement == placement;

  @override
  int get hashCode => Object.hash(id, placement);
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

/// 顶部工作区可自定义动作项描述（支持长按锚定浮层与动态虚位槽）。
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

/// 按 [VenireTopWorkspaceItemRule] 自动分流「显示 / 更多 / 隐藏」的通用连续动作按钮组。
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

    final visibleItems = <ConnectedButtonItem>[];
    final overflowItems = <VenireMoreMenuItem>[];

    for (final rule in normalized) {
      final spec = specById[rule.id];
      if (spec == null || spec.isSlotPlaceholder) continue;
      switch (rule.placement) {
        case VenireTopWorkspaceItemPlacement.visible:
          visibleItems.add(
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
            ),
          );
        case VenireTopWorkspaceItemPlacement.overflow:
          overflowItems.add(
            VenireMoreMenuItem(
              key: spec.key,
              leading: spec.icon,
              label: spec.label,
              checked: spec.selected ? true : null,
              dividerBefore:
                  rule.id == customizeActionId && overflowItems.isNotEmpty,
              onPressed: spec.enabled
                  ? (previewOnly ? () {} : spec.onPressed)
                  : null,
            ),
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
                  leading: extra.leading,
                  subtitle: extra.subtitle,
                  detail: extra.detail,
                  onPressed: extra.onPressed,
                  danger: extra.danger,
                  checked: extra.checked,
                  dividerBefore: true,
                  sectionTitle: extra.sectionTitle,
                )
              : extra,
        );
      }
    }

    if (visibleItems.isEmpty && overflowItems.isEmpty) {
      return const SizedBox.shrink();
    }

    final hasExplicitRules = rules.isNotEmpty;
    return ConnectedButtonGroup(
      size: size,
      height: height,
      spacing: spacing,
      displayMode: displayMode,
      autoOverflow: hasExplicitRules ? false : autoOverflow,
      maxVisibleItems: hasExplicitRules ? null : maxVisibleItems,
      overflowKey: overflowKey,
      overflowTooltip: overflowTooltip,
      items: visibleItems,
      overflowMenuItems: overflowItems,
    );
  }
}

/// 通用动作按钮排序与「显示 / 更多 / 隐藏」分流卡片（供自定义面板复用）。
class VenireTopWorkspaceActionRuleListCard extends StatelessWidget {
  const VenireTopWorkspaceActionRuleListCard({
    super.key,
    required this.specs,
    required this.rules,
    required this.onChangePlacement,
    required this.onMove,
  });

  final List<VenireTopWorkspaceActionSpec> specs;
  final List<VenireTopWorkspaceItemRule> rules;
  final void Function(String id, VenireTopWorkspaceItemPlacement placement)
  onChangePlacement;
  final void Function(int index, int delta) onMove;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final specById = {for (final s in specs) s.id: s};

    return Material(
      color: scheme.surfaceContainer,
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          for (var i = 0; i < rules.length; i++)
            () {
              final rule = rules[i];
              final spec = specById[rule.id];
              if (spec == null) return const SizedBox.shrink();
              final isHidden =
                  rule.placement == VenireTopWorkspaceItemPlacement.hidden;
              return Column(
                children: [
                  if (i > 0)
                    Divider(
                      height: 1,
                      indent: 16,
                      endIndent: 16,
                      color: scheme.outlineVariant.withValues(alpha: 0.25),
                    ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                    child: Row(
                      children: [
                        SizedBox(
                          width: 28,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              InkWell(
                                borderRadius: BorderRadius.circular(6),
                                onTap: i > 0 ? () => onMove(i, -1) : null,
                                child: GlyphIcon(
                                  AppGlyphs.chevronUp,
                                  size: 16,
                                  color: i > 0
                                      ? scheme.onSurfaceVariant
                                      : scheme.onSurface.withValues(alpha: 0.2),
                                ),
                              ),
                              InkWell(
                                borderRadius: BorderRadius.circular(6),
                                onTap: i < rules.length - 1
                                    ? () => onMove(i, 1)
                                    : null,
                                child: GlyphIcon(
                                  AppGlyphs.chevronDown,
                                  size: 16,
                                  color: i < rules.length - 1
                                      ? scheme.onSurfaceVariant
                                      : scheme.onSurface.withValues(alpha: 0.2),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 6),
                        IconTheme.merge(
                          data: IconThemeData(
                            size: 18,
                            color: isHidden
                                ? scheme.onSurface.withValues(alpha: 0.35)
                                : scheme.onSurfaceVariant,
                          ),
                          child: spec.icon,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            spec.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                              color: isHidden
                                  ? scheme.onSurface.withValues(alpha: 0.45)
                                  : null,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ConnectedButtonGroup.singleSelect<
                          VenireTopWorkspaceItemPlacement
                        >(
                          size: ConnectedButtonSize.xs,
                          height: 30,
                          selected:
                              spec.isSlotPlaceholder &&
                                  rule.placement ==
                                      VenireTopWorkspaceItemPlacement.overflow
                              ? VenireTopWorkspaceItemPlacement.visible
                              : rule.placement,
                          options: [
                            for (final p
                                in (spec.isSlotPlaceholder
                                    ? const [
                                        VenireTopWorkspaceItemPlacement.visible,
                                        VenireTopWorkspaceItemPlacement.hidden,
                                      ]
                                    : VenireTopWorkspaceItemPlacement.values))
                              ConnectedButtonOption(
                                value: p,
                                icon: GlyphIcon(p.glyph, size: 14),
                                label: Text(p.label),
                              ),
                          ],
                          onChanged: (next) => onChangePlacement(rule.id, next),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            }(),
        ],
      ),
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

/// 打开通用「自定义顶部工作区」弹窗（实时预览 + 布局形态 + 按钮排序与显示/更多/隐藏分流）。
Future<VenireTopWorkspaceConfig?> showVenireTopWorkspaceCustomizer<T>(
  BuildContext context, {
  required String title,
  required VenireTopWorkspaceConfig initialConfig,
  required List<VenireTopWorkspaceActionSpec> actionSpecs,
  List<VenireTopWorkspaceTabOption<T>>? tabs,
  T? initialSelectedTab,
  String searchHint = '搜索…',
  bool supportsInlineSearch = true,
}) {
  return showModalBottomSheet<VenireTopWorkspaceConfig>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    backgroundColor: Theme.of(context).colorScheme.surfaceContainerLow,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (sheetContext) => _VenireTopWorkspaceCustomizerSheet<T>(
      title: title,
      initialConfig: initialConfig,
      actionSpecs: actionSpecs,
      tabs: tabs,
      initialSelectedTab: initialSelectedTab,
      searchHint: searchHint,
      supportsInlineSearch: supportsInlineSearch,
    ),
  );
}

class _VenireTopWorkspaceCustomizerSheet<T> extends StatefulWidget {
  const _VenireTopWorkspaceCustomizerSheet({
    required this.title,
    required this.initialConfig,
    required this.actionSpecs,
    required this.tabs,
    required this.initialSelectedTab,
    required this.searchHint,
    required this.supportsInlineSearch,
  });

  final String title;
  final VenireTopWorkspaceConfig initialConfig;
  final List<VenireTopWorkspaceActionSpec> actionSpecs;
  final List<VenireTopWorkspaceTabOption<T>>? tabs;
  final T? initialSelectedTab;
  final String searchHint;
  final bool supportsInlineSearch;

  @override
  State<_VenireTopWorkspaceCustomizerSheet<T>> createState() =>
      _VenireTopWorkspaceCustomizerSheetState<T>();
}

class _VenireTopWorkspaceCustomizerSheetState<T>
    extends State<_VenireTopWorkspaceCustomizerSheet<T>> {
  late VenireTopWorkspaceConfig _draft;
  late final TextEditingController _previewSearchController;
  T? _previewTab;

  @override
  void initState() {
    super.initState();
    _draft = widget.initialConfig;
    _previewSearchController = TextEditingController();
    _previewTab =
        widget.initialSelectedTab ??
        (widget.tabs != null && widget.tabs!.isNotEmpty
            ? widget.tabs!.first.value
            : null);
  }

  @override
  void dispose() {
    _previewSearchController.dispose();
    super.dispose();
  }

  List<VenireTopWorkspaceActionSpec> get _effectiveSpecs =>
      VenireTopWorkspaceBar.withCustomizeSpec(
        widget.actionSpecs,
        onOpenCustomize: () {},
      );

  List<VenireTopWorkspaceItemRule> get _normalizedRules =>
      _draft.normalizedRules(_effectiveSpecs);

  void _setRules(List<VenireTopWorkspaceItemRule> next) {
    setState(() => _draft = _draft.copyWith(actions: next));
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final hasTabs = widget.tabs != null && widget.tabs!.isNotEmpty;

    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.86,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 16, 10),
            child: Row(
              spacing: 8,
              children: [
                GlyphIcon(AppGlyphs.sliders, size: 20, color: scheme.primary),
                Expanded(
                  child: Text(
                    '自定义「${widget.title}」顶部工作区',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Container(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
                border: Border.all(
                  color: scheme.outlineVariant.withValues(alpha: 0.45),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  Row(
                    spacing: 5,
                    children: [
                      GlyphIcon(AppGlyphs.eye, size: 13, color: scheme.primary),
                      Text(
                        '实时预览（修改下方选项即时生效）',
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  VenireTopWorkspaceBar<T>(
                    title: widget.title,
                    config: _draft,
                    actionSpecs: widget.actionSpecs,
                    showBack: true,
                    previewOnly: true,
                    padding: EdgeInsets.zero,
                    tabs: widget.tabs,
                    selectedTab: _previewTab,
                    onTabChanged: (next) => setState(() => _previewTab = next),
                    inlineSearchBuilder: widget.supportsInlineSearch
                        ? (_) => VenireSearchField(
                            controller: _previewSearchController,
                            hintText: widget.searchHint,
                            compact: true,
                            onSubmit: () {},
                          )
                        : null,
                  ),
                ],
              ),
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              children: [
                Padding(
                  padding: const EdgeInsets.only(left: 4, bottom: 6),
                  child: Text(
                    '布局与形态',
                    style: theme.textTheme.labelLarge?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                Material(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(18),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      if (widget.supportsInlineSearch)
                        VenireSwitchListTile(
                          dense: true,
                          title: const Text('顶栏嵌入搜索框'),
                          subtitle: const Text('将搜索框常驻在顶部工作区，省去独立搜索行'),
                          value: _draft.showInlineSearch,
                          onChanged: (v) => setState(
                            () => _draft = _draft.copyWith(showInlineSearch: v),
                          ),
                        ),
                      VenireSwitchListTile(
                        dense: true,
                        title: const Text('宽屏合并为单行工作区'),
                        subtitle: const Text('桌面与平板端将标题、Tab、搜索框与按钮合并排布'),
                        value: _draft.mergeHeaderRows,
                        onChanged: (v) => setState(
                          () => _draft = _draft.copyWith(mergeHeaderRows: v),
                        ),
                      ),
                      if (hasTabs)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                          child: VenireAdaptiveLabeledControlRow(
                            label: Text(
                              'Tab 显示模式',
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            control:
                                ConnectedButtonGroup.singleSelect<
                                  VenireTopWorkspaceTabMode
                                >(
                                  size: ConnectedButtonSize.xs,
                                  height: 32,
                                  selected: _draft.tabDisplayMode,
                                  options: [
                                    for (final m
                                        in VenireTopWorkspaceTabMode.values)
                                      ConnectedButtonOption(
                                        value: m,
                                        icon: GlyphIcon(m.glyph, size: 14),
                                        label: Text(m.label),
                                      ),
                                  ],
                                  onChanged: (mode) => setState(
                                    () => _draft = _draft.copyWith(
                                      tabDisplayMode: mode,
                                    ),
                                  ),
                                ),
                          ),
                        ),
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                        child: VenireAdaptiveLabeledControlRow(
                          label: Text(
                            '动作按钮显示模式',
                            style: theme.textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          control:
                              ConnectedButtonGroup.singleSelect<
                                ConnectedButtonDisplayMode
                              >(
                                size: ConnectedButtonSize.xs,
                                height: 32,
                                selected: _draft.actionDisplayMode,
                                options: const [
                                  ConnectedButtonOption(
                                    value: ConnectedButtonDisplayMode.expanded,
                                    icon: GlyphIcon(AppGlyphs.unfold, size: 14),
                                    label: Text('图标加文字'),
                                  ),
                                  ConnectedButtonOption(
                                    value: ConnectedButtonDisplayMode.iconOnly,
                                    icon: GlyphIcon(
                                      AppGlyphs.compress,
                                      size: 14,
                                    ),
                                    label: Text('只显示图标'),
                                  ),
                                  ConnectedButtonOption(
                                    value: ConnectedButtonDisplayMode
                                        .selectedLabel,
                                    icon: GlyphIcon(
                                      AppGlyphs.checkCircle,
                                      size: 14,
                                    ),
                                    label: Text('仅选中展开'),
                                  ),
                                ],
                                onChanged: (mode) => setState(
                                  () => _draft = _draft.copyWith(
                                    actionDisplayMode: mode,
                                  ),
                                ),
                              ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Padding(
                  padding: const EdgeInsets.only(left: 4, bottom: 6),
                  child: Text(
                    '工作区按钮排序与显隐',
                    style: theme.textTheme.labelLarge?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                VenireTopWorkspaceActionRuleEditor(
                  specs: _effectiveSpecs,
                  rules: _normalizedRules,
                  onRulesChanged: _setRules,
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Row(
              children: [
                TextButton(
                  onPressed: () => setState(
                    () => _draft = VenireTopWorkspaceConfig.defaults,
                  ),
                  child: const Text('恢复默认'),
                ),
                const Spacer(),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('取消'),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () => Navigator.of(context).pop(_draft),
                  child: const Text('保存应用'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
