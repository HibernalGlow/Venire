part of 'venire_top_workspace.dart';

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

/// 附加到「自定义顶部工作区」弹窗中的共享上下文页签（如 Rossi 的展墙自定义）。
class VenireTopWorkspaceCustomizerTab {
  const VenireTopWorkspaceCustomizerTab({
    required this.id,
    required this.label,
    required this.icon,
    required this.builder,
    this.onReset,
    this.onApply,
  });

  final String id;
  final String label;
  final Widget icon;
  final WidgetBuilder builder;
  final VoidCallback? onReset;
  final VoidCallback? onApply;
}

/// 顶部工作区自定义弹窗中的单个独立上下文描述（如某条泳道或某个页面）。
class VenireTopWorkspaceScopeContext {
  const VenireTopWorkspaceScopeContext({
    required this.id,
    required this.label,
    this.icon,
  });

  final String id;
  final String label;
  final Widget? icon;
}

/// 打开通用「自定义顶部工作区」弹窗（实时预览 + 布局形态 + 按钮排序与显示/更多/隐藏分流）。
///
/// 当传入 [extraTabs] 时，顶部展示上下文切换条，可在顶栏自定义与附加面板（例如展墙自定义）
/// 之间无缝切换，并在点击「保存应用」时统一提交。
Future<VenireTopWorkspaceConfig?> showVenireTopWorkspaceCustomizer<T>(
  BuildContext context, {
  required String title,
  required VenireTopWorkspaceConfig initialConfig,
  required List<VenireTopWorkspaceActionSpec> actionSpecs,
  List<VenireTopWorkspaceTabOption<T>>? tabs,
  T? initialSelectedTab,
  String searchHint = '搜索…',
  bool supportsInlineSearch = true,
  List<VenireTopWorkspaceCustomizerTab> extraTabs = const [],
  String? initialExtraTabId,
  String workspaceTabLabel = '顶栏工具区',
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
      extraTabs: extraTabs,
      initialExtraTabId: initialExtraTabId,
      workspaceTabLabel: workspaceTabLabel,
    ),
  );
}

/// 打开支持「虚拟全局默认 + 多上下文独立覆盖」的顶部工作区自定义弹窗（对齐 Ptilo 作用域模型）。
///
/// 用户可在虚拟「全局默认」与各个具体上下文（例如多条泳道）之间切换编辑；
/// 未单独覆盖的上下文自动继承全局默认，修改任意项自动创建独立覆盖，也可一键恢复跟随全局默认。
Future<VenireTopWorkspaceScopedConfig?>
showVenireScopedTopWorkspaceCustomizer<T>(
  BuildContext context, {
  required String title,
  required VenireTopWorkspaceScopedConfig initialScopedConfig,
  required List<VenireTopWorkspaceScopeContext> scopeContexts,
  required List<VenireTopWorkspaceActionSpec> actionSpecs,
  String? initialScopeId,
  String globalDefaultLabel = '全局默认',
  VenireTopWorkspaceConfig? resetDefaultConfig,
  List<VenireTopWorkspaceTabOption<T>>? tabs,
  T? initialSelectedTab,
  String searchHint = '搜索…',
  bool supportsInlineSearch = true,
  List<VenireTopWorkspaceCustomizerTab> extraTabs = const [],
  String? initialExtraTabId,
  String workspaceTabLabel = '顶栏工具区',
}) {
  return showModalBottomSheet<VenireTopWorkspaceScopedConfig>(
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
      initialConfig: initialScopedConfig.defaultConfig,
      initialScopedConfig: initialScopedConfig,
      scopeContexts: scopeContexts,
      initialScopeId: initialScopeId,
      globalDefaultLabel: globalDefaultLabel,
      resetDefaultConfig: resetDefaultConfig,
      actionSpecs: actionSpecs,
      tabs: tabs,
      initialSelectedTab: initialSelectedTab,
      searchHint: searchHint,
      supportsInlineSearch: supportsInlineSearch,
      extraTabs: extraTabs,
      initialExtraTabId: initialExtraTabId,
      workspaceTabLabel: workspaceTabLabel,
    ),
  );
}

class _VenireTopWorkspaceCustomizerSheet<T> extends StatefulWidget {
  const _VenireTopWorkspaceCustomizerSheet({
    required this.title,
    required this.initialConfig,
    this.initialScopedConfig,
    this.scopeContexts = const [],
    this.initialScopeId,
    this.globalDefaultLabel = '全局默认',
    this.resetDefaultConfig,
    required this.actionSpecs,
    required this.tabs,
    required this.initialSelectedTab,
    required this.searchHint,
    required this.supportsInlineSearch,
    required this.extraTabs,
    required this.initialExtraTabId,
    required this.workspaceTabLabel,
  });

  final String title;
  final VenireTopWorkspaceConfig initialConfig;
  final VenireTopWorkspaceScopedConfig? initialScopedConfig;
  final List<VenireTopWorkspaceScopeContext> scopeContexts;
  final String? initialScopeId;
  final String globalDefaultLabel;
  final VenireTopWorkspaceConfig? resetDefaultConfig;
  final List<VenireTopWorkspaceActionSpec> actionSpecs;
  final List<VenireTopWorkspaceTabOption<T>>? tabs;
  final T? initialSelectedTab;
  final String searchHint;
  final bool supportsInlineSearch;
  final List<VenireTopWorkspaceCustomizerTab> extraTabs;
  final String? initialExtraTabId;
  final String workspaceTabLabel;

  @override
  State<_VenireTopWorkspaceCustomizerSheet<T>> createState() =>
      _VenireTopWorkspaceCustomizerSheetState<T>();
}

class _VenireTopWorkspaceCustomizerSheetState<T>
    extends State<_VenireTopWorkspaceCustomizerSheet<T>> {
  static const String _kWorkspaceTabId = '_venire_workspace_tab';
  static const String _kGlobalDefaultScopeId = '_venire_global_default_scope';

  late VenireTopWorkspaceConfig _draft;
  VenireTopWorkspaceScopedConfig? _scopedDraft;
  String _activeScopeId = _kGlobalDefaultScopeId;
  late final TextEditingController _previewSearchController;
  T? _previewTab;
  late String _activeTabId;

  bool get _isScoped => widget.initialScopedConfig != null;

  bool get _isEditingGlobalDefault =>
      !_isScoped || _activeScopeId == _kGlobalDefaultScopeId;

  VenireTopWorkspaceConfig get _activeConfig {
    final scoped = _scopedDraft;
    if (scoped == null) return _draft;
    if (_activeScopeId == _kGlobalDefaultScopeId) {
      return scoped.defaultConfig;
    }
    return scoped.resolve(_activeScopeId);
  }

  VenireTopWorkspaceScopeContext? get _activeScopeContext {
    if (_isEditingGlobalDefault) return null;
    for (final ctx in widget.scopeContexts) {
      if (ctx.id == _activeScopeId) return ctx;
    }
    return null;
  }

  String get _activeScopeTitle =>
      _activeScopeContext?.label ??
      (_isScoped ? widget.globalDefaultLabel : widget.title);

  void _updateActiveConfig(
    VenireTopWorkspaceConfig Function(VenireTopWorkspaceConfig current)
    transform,
  ) {
    setState(() {
      final scoped = _scopedDraft;
      if (scoped == null) {
        _draft = transform(_draft);
      } else if (_activeScopeId == _kGlobalDefaultScopeId) {
        _scopedDraft = scoped.withDefault(transform(scoped.defaultConfig));
      } else {
        final base = scoped.resolve(_activeScopeId);
        _scopedDraft = scoped.withOverride(_activeScopeId, transform(base));
      }
    });
  }

  @override
  void initState() {
    super.initState();
    _draft = widget.initialConfig;
    _scopedDraft = widget.initialScopedConfig;
    if (_isScoped) {
      final requestedScope = widget.initialScopeId;
      _activeScopeId =
          requestedScope != null &&
              widget.scopeContexts.any((c) => c.id == requestedScope)
          ? requestedScope
          : _kGlobalDefaultScopeId;
    }
    _previewSearchController = TextEditingController();
    _previewTab =
        widget.initialSelectedTab ??
        (widget.tabs != null && widget.tabs!.isNotEmpty
            ? widget.tabs!.first.value
            : null);
    final requested = widget.initialExtraTabId;
    _activeTabId =
        requested != null && widget.extraTabs.any((t) => t.id == requested)
        ? requested
        : _kWorkspaceTabId;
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
      _activeConfig.normalizedRules(_effectiveSpecs);

  void _setRules(List<VenireTopWorkspaceItemRule> next) {
    _updateActiveConfig((c) => c.copyWith(actions: next));
  }

  VenireTopWorkspaceCustomizerTab? get _activeExtraTab {
    for (final tab in widget.extraTabs) {
      if (tab.id == _activeTabId) return tab;
    }
    return null;
  }

  Widget _buildScopeSection(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final scoped = _scopedDraft!;
    final isDefault = _isEditingGlobalDefault;
    final isOverridden = !isDefault && scoped.hasOverride(_activeScopeId);
    final overrideCount = scoped.overrides.length;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
          child: Align(
            alignment: AlignmentDirectional.centerStart,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: ConnectedButtonGroup.singleSelect<String>(
                size: ConnectedButtonSize.xs,
                height: 32,
                spacing: 2,
                selected: _activeScopeId,
                options: [
                  ConnectedButtonOption<String>(
                    value: _kGlobalDefaultScopeId,
                    icon: const GlyphIcon(AppGlyphs.sliders, size: 14),
                    label: Text(widget.globalDefaultLabel),
                  ),
                  for (final ctx in widget.scopeContexts)
                    ConnectedButtonOption<String>(
                      value: ctx.id,
                      icon: ctx.icon,
                      label: Text(
                        scoped.hasOverride(ctx.id)
                            ? '${ctx.label} ·'
                            : ctx.label,
                      ),
                    ),
                ],
                onChanged: (next) => setState(() => _activeScopeId = next),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: isOverridden
                  ? scheme.primaryContainer.withValues(alpha: 0.45)
                  : scheme.surfaceContainerHigh,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                GlyphIcon(
                  isDefault
                      ? AppGlyphs.sliders
                      : (isOverridden ? AppGlyphs.dashboard : AppGlyphs.link),
                  size: 15,
                  color: isOverridden
                      ? scheme.primary
                      : scheme.onSurfaceVariant,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    isDefault
                        ? (overrideCount > 0
                              ? '虚拟${widget.globalDefaultLabel}：未单独覆盖的上下文自动继承此配置（已有 $overrideCount 个独立覆盖）'
                              : '虚拟${widget.globalDefaultLabel}：所有上下文默认继承此配置')
                        : (isOverridden
                              ? '「$_activeScopeTitle」已启用独立覆盖'
                              : '「$_activeScopeTitle」当前继承${widget.globalDefaultLabel}，修改任意项将自动独立覆盖'),
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: isOverridden
                          ? scheme.onSurface
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                if (isOverridden)
                  TextButton(
                    style: TextButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                    ),
                    onPressed: () => setState(() {
                      _scopedDraft = scoped.clearOverride(_activeScopeId);
                    }),
                    child: const Text('恢复默认'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildWorkspaceTabBody(BuildContext context, bool hasTabs) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final cfg = _activeConfig;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (_isScoped) _buildScopeSection(context),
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
                  title: _activeScopeTitle,
                  config: cfg,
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
                        value: cfg.showInlineSearch,
                        onChanged: (v) => _updateActiveConfig(
                          (c) => c.copyWith(showInlineSearch: v),
                        ),
                      ),
                    VenireSwitchListTile(
                      dense: true,
                      title: const Text('宽屏合并为单行工作区'),
                      subtitle: const Text('桌面与平板端将标题、Tab、搜索框与按钮合并排布'),
                      value: cfg.mergeHeaderRows,
                      onChanged: (v) => _updateActiveConfig(
                        (c) => c.copyWith(mergeHeaderRows: v),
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
                                selected: cfg.tabDisplayMode,
                                options: [
                                  for (final m
                                      in VenireTopWorkspaceTabMode.values)
                                    ConnectedButtonOption(
                                      value: m,
                                      icon: GlyphIcon(m.glyph, size: 14),
                                      label: Text(m.label),
                                    ),
                                ],
                                onChanged: (mode) => _updateActiveConfig(
                                  (c) => c.copyWith(tabDisplayMode: mode),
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
                              selected: cfg.actionDisplayMode,
                              options: const [
                                ConnectedButtonOption(
                                  value: ConnectedButtonDisplayMode.expanded,
                                  icon: GlyphIcon(AppGlyphs.unfold, size: 14),
                                  label: Text('图标加文字'),
                                ),
                                ConnectedButtonOption(
                                  value: ConnectedButtonDisplayMode.iconOnly,
                                  icon: GlyphIcon(AppGlyphs.compress, size: 14),
                                  label: Text('只显示图标'),
                                ),
                                ConnectedButtonOption(
                                  value:
                                      ConnectedButtonDisplayMode.selectedLabel,
                                  icon: GlyphIcon(
                                    AppGlyphs.checkCircle,
                                    size: 14,
                                  ),
                                  label: Text('仅选中展开'),
                                ),
                              ],
                              onChanged: (mode) => _updateActiveConfig(
                                (c) => c.copyWith(actionDisplayMode: mode),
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
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final hasTabs = widget.tabs != null && widget.tabs!.isNotEmpty;
    final hasExtraTabs = widget.extraTabs.isNotEmpty;
    final activeIndex = _activeTabId == _kWorkspaceTabId
        ? 0
        : widget.extraTabs.indexWhere((t) => t.id == _activeTabId) + 1;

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
                    '自定义「$_activeScopeTitle」顶部工作区',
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
          if (hasExtraTabs)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: ConnectedButtonGroup.singleSelect<String>(
                    size: ConnectedButtonSize.s,
                    height: 36,
                    spacing: 2,
                    selected: _activeTabId,
                    options: [
                      ConnectedButtonOption<String>(
                        value: _kWorkspaceTabId,
                        icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
                        label: Text(widget.workspaceTabLabel),
                      ),
                      for (final tab in widget.extraTabs)
                        ConnectedButtonOption<String>(
                          value: tab.id,
                          icon: tab.icon,
                          label: Text(tab.label),
                        ),
                    ],
                    onChanged: (next) => setState(() => _activeTabId = next),
                  ),
                ),
              ),
            ),
          Expanded(
            child: hasExtraTabs
                ? IndexedStack(
                    index: activeIndex.clamp(0, widget.extraTabs.length),
                    children: [
                      _buildWorkspaceTabBody(context, hasTabs),
                      for (final tab in widget.extraTabs)
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: tab.builder(context),
                        ),
                    ],
                  )
                : _buildWorkspaceTabBody(context, hasTabs),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Row(
              children: [
                TextButton(
                  onPressed: () {
                    final extra = _activeExtraTab;
                    if (extra != null) {
                      extra.onReset?.call();
                    } else if (_scopedDraft != null) {
                      setState(() {
                        if (_isEditingGlobalDefault) {
                          _scopedDraft = _scopedDraft!.withDefault(
                            widget.resetDefaultConfig ??
                                VenireTopWorkspaceConfig.defaults,
                          );
                        } else {
                          _scopedDraft = _scopedDraft!.clearOverride(
                            _activeScopeId,
                          );
                        }
                      });
                    } else {
                      setState(
                        () => _draft =
                            widget.resetDefaultConfig ??
                            VenireTopWorkspaceConfig.defaults,
                      );
                    }
                  },
                  child: Text(
                    _activeExtraTab != null
                        ? '恢复默认'
                        : (_isScoped
                              ? (_isEditingGlobalDefault
                                    ? '重置${widget.globalDefaultLabel}'
                                    : '恢复跟随默认')
                              : '恢复默认'),
                  ),
                ),
                const Spacer(),
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('取消'),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () {
                    for (final tab in widget.extraTabs) {
                      tab.onApply?.call();
                    }
                    Navigator.of(context).pop(_scopedDraft ?? _draft);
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
