import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 气泡底栏单个按钮的显示位置。
enum WorkspaceBottomBarPlacement {
  /// 直接显示在连续按钮组中。
  visible,

  /// 收纳至尾部「更多 (···)」菜单中。
  overflow,

  /// 隐藏。
  hidden;

  String get label => switch (this) {
    visible => '显示',
    overflow => '更多',
    hidden => '隐藏',
  };

  static WorkspaceBottomBarPlacement fromWire(Object? raw) => switch (raw) {
    'visible' => visible,
    'overflow' => overflow,
    'hidden' => hidden,
    _ => visible,
  };
}

/// 气泡底栏可自定义动作项描述。
@immutable
class WorkspaceBottomBarAction {
  const WorkspaceBottomBarAction({
    required this.id,
    required this.label,
    required this.icon,
    this.tooltip,
    this.selected = false,
    this.enabled = true,
    this.isDestructive = false,
    this.defaultPlacement = WorkspaceBottomBarPlacement.visible,
    this.onPressed,
    this.onLongPressAnchored,
    this.key,
  });

  final String id;
  final String label;
  final Widget icon;
  final String? tooltip;
  final bool selected;
  final bool enabled;
  final bool isDestructive;
  final WorkspaceBottomBarPlacement defaultPlacement;
  final VoidCallback? onPressed;
  final void Function(Rect? Function() anchorOf)? onLongPressAnchored;
  final Key? key;
}

/// 气泡底栏单个动作的排序与显隐规则。
@immutable
class WorkspaceBottomBarRule {
  const WorkspaceBottomBarRule({required this.id, required this.placement});

  final String id;
  final WorkspaceBottomBarPlacement placement;

  WorkspaceBottomBarRule copyWith({
    String? id,
    WorkspaceBottomBarPlacement? placement,
  }) => WorkspaceBottomBarRule(
    id: id ?? this.id,
    placement: placement ?? this.placement,
  );

  Map<String, Object?> toJson() => {'id': id, 'placement': placement.name};

  factory WorkspaceBottomBarRule.fromJson(Map<String, Object?> json) =>
      WorkspaceBottomBarRule(
        id: (json['id'] as String?) ?? '',
        placement: WorkspaceBottomBarPlacement.fromWire(json['placement']),
      );

  @override
  bool operator ==(Object other) =>
      other is WorkspaceBottomBarRule &&
      other.id == id &&
      other.placement == placement;

  @override
  int get hashCode => Object.hash(id, placement);
}

/// 单个气泡底栏作用域的自定义配置。
@immutable
class WorkspaceBottomBarConfig {
  const WorkspaceBottomBarConfig({
    this.showLabels = false,
    this.rules = const [],
  });

  static const WorkspaceBottomBarConfig defaults = WorkspaceBottomBarConfig();

  /// 是否在连续按钮组中同时展示短文案（默认仅图标）。
  final bool showLabels;

  /// 动作项排序与显隐/收纳规则。
  final List<WorkspaceBottomBarRule> rules;

  WorkspaceBottomBarConfig copyWith({
    bool? showLabels,
    List<WorkspaceBottomBarRule>? rules,
  }) => WorkspaceBottomBarConfig(
    showLabels: showLabels ?? this.showLabels,
    rules: rules ?? this.rules,
  );

  List<WorkspaceBottomBarRule> normalizedRules(
    List<WorkspaceBottomBarAction> available,
  ) {
    final validIds = {for (final a in available) a.id};
    final result = <WorkspaceBottomBarRule>[];
    final seen = <String>{};
    for (final rule in rules) {
      if (validIds.contains(rule.id) && seen.add(rule.id)) {
        result.add(rule);
      }
    }
    for (final action in available) {
      if (seen.add(action.id)) {
        result.add(
          WorkspaceBottomBarRule(
            id: action.id,
            placement: action.defaultPlacement,
          ),
        );
      }
    }
    return result;
  }

  Map<String, Object?> toJson() => {
    'showLabels': showLabels,
    'rules': [for (final r in rules) r.toJson()],
  };

  factory WorkspaceBottomBarConfig.fromJson(Map<String, Object?> json) {
    final rawRules = json['rules'];
    final parsed = <WorkspaceBottomBarRule>[];
    final seen = <String>{};
    if (rawRules is List) {
      for (final item in rawRules.whereType<Map>()) {
        final rule = WorkspaceBottomBarRule.fromJson(
          item.cast<String, Object?>(),
        );
        if (rule.id.isNotEmpty && seen.add(rule.id)) {
          parsed.add(rule);
        }
      }
    }
    return WorkspaceBottomBarConfig(
      showLabels: json['showLabels'] as bool? ?? false,
      rules: parsed,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is WorkspaceBottomBarConfig &&
      other.showLabels == showLabels &&
      listEquals(other.rules, rules);

  @override
  int get hashCode => Object.hash(showLabels, Object.hashAll(rules));
}

/// 气泡底栏自定义状态管理器（支持按作用域独立保存，并可选挂载宿主持久化回调）。
class WorkspaceBottomBarCustomizationController extends ChangeNotifier {
  WorkspaceBottomBarCustomizationController();

  static final WorkspaceBottomBarCustomizationController instance =
      WorkspaceBottomBarCustomizationController();

  final Map<String, WorkspaceBottomBarConfig> _byScope = {};
  ValueChanged<String>? _onPersist;

  /// 挂载宿主持久化回调（如 PtiloSettingsStore），并立即恢复已保存的 JSON。
  void attachPersistence({
    String? initialJson,
    required ValueChanged<String> onPersist,
  }) {
    _onPersist = onPersist;
    if (initialJson != null && initialJson.trim().isNotEmpty) {
      loadFromJson(initialJson, notify: true);
    }
  }

  WorkspaceBottomBarConfig configFor(String scopeId) =>
      _byScope[scopeId] ?? WorkspaceBottomBarConfig.defaults;

  void updateScope(String scopeId, WorkspaceBottomBarConfig config) {
    if (_byScope[scopeId] == config) return;
    _byScope[scopeId] = config;
    notifyListeners();
    _onPersist?.call(encodeJson());
  }

  void resetScope(String scopeId) {
    if (!_byScope.containsKey(scopeId)) return;
    _byScope.remove(scopeId);
    notifyListeners();
    _onPersist?.call(encodeJson());
  }

  String encodeJson() => jsonEncode({
    'version': 1,
    'scopes': {
      for (final entry in _byScope.entries) entry.key: entry.value.toJson(),
    },
  });

  void loadFromJson(String raw, {bool notify = false}) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map) return;
      final scopes = decoded['scopes'];
      if (scopes is! Map) return;
      _byScope.clear();
      for (final entry in scopes.entries) {
        final key = entry.key.toString();
        final value = entry.value;
        if (key.isNotEmpty && value is Map) {
          _byScope[key] = WorkspaceBottomBarConfig.fromJson(
            value.cast<String, Object?>(),
          );
        }
      }
      if (notify) notifyListeners();
    } catch (_) {}
  }
}

/// 打开气泡底栏长按自定义弹窗（无需在底栏放置额外自定义按钮）。
Future<void> showWorkspaceBottomBarCustomizer(
  BuildContext context, {
  required String scopeId,
  required String title,
  required List<WorkspaceBottomBarAction> actions,
  WorkspaceBottomBarCustomizationController? controller,
}) {
  final effectiveController =
      controller ?? WorkspaceBottomBarCustomizationController.instance;
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    backgroundColor: Theme.of(context).colorScheme.surfaceContainerLow,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (sheetCtx) => _WorkspaceBottomBarCustomizerSheet(
      scopeId: scopeId,
      title: title,
      actions: actions,
      controller: effectiveController,
    ),
  );
}

class _WorkspaceBottomBarCustomizerSheet extends StatefulWidget {
  const _WorkspaceBottomBarCustomizerSheet({
    required this.scopeId,
    required this.title,
    required this.actions,
    required this.controller,
  });

  final String scopeId;
  final String title;
  final List<WorkspaceBottomBarAction> actions;
  final WorkspaceBottomBarCustomizationController controller;

  @override
  State<_WorkspaceBottomBarCustomizerSheet> createState() =>
      _WorkspaceBottomBarCustomizerSheetState();
}

class _WorkspaceBottomBarCustomizerSheetState
    extends State<_WorkspaceBottomBarCustomizerSheet> {
  late WorkspaceBottomBarConfig _draft;

  @override
  void initState() {
    super.initState();
    _draft = widget.controller.configFor(widget.scopeId);
  }

  List<WorkspaceBottomBarRule> get _rules =>
      _draft.normalizedRules(widget.actions);

  void _setPlacement(String id, WorkspaceBottomBarPlacement placement) {
    final next = [
      for (final r in _rules)
        if (r.id == id) r.copyWith(placement: placement) else r,
    ];
    setState(() => _draft = _draft.copyWith(rules: next));
  }

  void _move(int index, int delta) {
    final list = List<WorkspaceBottomBarRule>.of(_rules);
    final target = index + delta;
    if (target < 0 || target >= list.length) return;
    final item = list.removeAt(index);
    list.insert(target, item);
    setState(() => _draft = _draft.copyWith(rules: list));
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final rules = _rules;
    final byId = {for (final a in widget.actions) a.id: a};

    final previewVisible = <ConnectedButtonItem>[];
    final previewOverflow = <VenireMoreMenuItem>[];
    for (final rule in rules) {
      final action = byId[rule.id];
      if (action == null) continue;
      switch (rule.placement) {
        case WorkspaceBottomBarPlacement.visible:
          previewVisible.add(
            ConnectedButtonItem(
              icon: action.icon,
              label: _draft.showLabels ? Text(action.label, maxLines: 1) : null,
              tooltip: action.tooltip ?? action.label,
              selected: action.selected,
              onPressed: () {},
            ),
          );
        case WorkspaceBottomBarPlacement.overflow:
          previewOverflow.add(
            VenireMoreMenuItem(
              leading: action.icon,
              label: action.label,
              danger: action.isDestructive,
              onPressed: () {},
            ),
          );
        case WorkspaceBottomBarPlacement.hidden:
          break;
      }
    }

    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.84,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
            child: Row(
              children: [
                GlyphIcon(AppGlyphs.sliders, size: 20, color: scheme.primary),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '自定义${widget.title}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        '长按底栏随时调整按钮顺序、收纳至更多或隐藏',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          // 实时预览
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: scheme.outlineVariant.withValues(alpha: 0.45),
                ),
              ),
              child: Center(
                child: Material(
                  color: scheme.surfaceContainerLow,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(VenireShapes.full),
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.55),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 6,
                    ),
                    child: previewVisible.isEmpty && previewOverflow.isEmpty
                        ? Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            child: Text(
                              '至少保留一个按钮',
                              style: textTheme.labelMedium?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          )
                        : SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: ConnectedButtonGroup(
                              size: ConnectedButtonSize.s,
                              height: 38,
                              style: ConnectedButtonStyle.tonal,
                              spacing: 2,
                              autoOverflow: false,
                              items: previewVisible,
                              overflowMenuItems: previewOverflow,
                            ),
                          ),
                  ),
                ),
              ),
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              children: [
                Material(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(18),
                  clipBehavior: Clip.antiAlias,
                  child: VenireSwitchListTile(
                    dense: true,
                    title: const Text('显示按钮文字标签'),
                    subtitle: const Text('关闭时以紧凑图标形态呈现'),
                    value: _draft.showLabels,
                    onChanged: (v) =>
                        setState(() => _draft = _draft.copyWith(showLabels: v)),
                  ),
                ),
                const SizedBox(height: 12),
                Material(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(18),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      for (var i = 0; i < rules.length; i++)
                        () {
                          final rule = rules[i];
                          final action = byId[rule.id];
                          if (action == null) return const SizedBox.shrink();
                          return Column(
                            children: [
                              if (i > 0)
                                Divider(
                                  height: 1,
                                  indent: 16,
                                  endIndent: 16,
                                  color: scheme.outlineVariant.withValues(
                                    alpha: 0.25,
                                  ),
                                ),
                              Padding(
                                padding: const EdgeInsets.fromLTRB(
                                  12,
                                  8,
                                  12,
                                  8,
                                ),
                                child: Row(
                                  children: [
                                    SizedBox(
                                      width: 28,
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          InkWell(
                                            borderRadius: BorderRadius.circular(
                                              6,
                                            ),
                                            onTap: i > 0
                                                ? () => _move(i, -1)
                                                : null,
                                            child: GlyphIcon(
                                              AppGlyphs.chevronUp,
                                              size: 16,
                                              color: i > 0
                                                  ? scheme.onSurfaceVariant
                                                  : scheme.onSurface.withValues(
                                                      alpha: 0.2,
                                                    ),
                                            ),
                                          ),
                                          InkWell(
                                            borderRadius: BorderRadius.circular(
                                              6,
                                            ),
                                            onTap: i < rules.length - 1
                                                ? () => _move(i, 1)
                                                : null,
                                            child: GlyphIcon(
                                              AppGlyphs.chevronDown,
                                              size: 16,
                                              color: i < rules.length - 1
                                                  ? scheme.onSurfaceVariant
                                                  : scheme.onSurface.withValues(
                                                      alpha: 0.2,
                                                    ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    IconTheme.merge(
                                      data: IconThemeData(
                                        size: 18,
                                        color:
                                            rule.placement ==
                                                WorkspaceBottomBarPlacement
                                                    .hidden
                                            ? scheme.onSurface.withValues(
                                                alpha: 0.35,
                                              )
                                            : scheme.onSurfaceVariant,
                                      ),
                                      child: action.icon,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        action.label,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: textTheme.bodyMedium?.copyWith(
                                          fontWeight: FontWeight.w600,
                                          color:
                                              rule.placement ==
                                                  WorkspaceBottomBarPlacement
                                                      .hidden
                                              ? scheme.onSurface.withValues(
                                                  alpha: 0.45,
                                                )
                                              : null,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    ConnectedButtonGroup.singleSelect<
                                      WorkspaceBottomBarPlacement
                                    >(
                                      size: ConnectedButtonSize.xs,
                                      height: 30,
                                      selected: rule.placement,
                                      options: [
                                        for (final p
                                            in WorkspaceBottomBarPlacement
                                                .values)
                                          ConnectedButtonOption(
                                            value: p,
                                            label: Text(p.label),
                                          ),
                                      ],
                                      onChanged: (next) =>
                                          _setPlacement(rule.id, next),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          );
                        }(),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Row(
              children: [
                TextButton(
                  onPressed: () {
                    setState(() => _draft = WorkspaceBottomBarConfig.defaults);
                  },
                  child: const Text('恢复默认'),
                ),
                const Spacer(),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('取消'),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () {
                    widget.controller.updateScope(widget.scopeId, _draft);
                    Navigator.of(context).pop();
                  },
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
