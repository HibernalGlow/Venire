import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart'
    show
        M3EButton,
        M3EButtonStyle,
        M3EIconButton,
        M3EIconButtonVariant,
        M3EShapeContainer,
        M3EShapeKind;
import 'package:prism_ui/fade_box.dart' as prism_fade;
import 'package:prism_ui/icons/icons.dart' as prism_icons;

import '../expressive_shapes.dart';
import '../expressive_settings_list.dart';
import '../energy/widgets/energy_decorators.dart';
import '../ui/venire_connected_button_group.dart';
import '../ui/venire_external_panel_host.dart';
import '../venire_prism_bridge.dart';
import '../venire_floating_navigation.dart';
import 'venire_dock.dart';
import 'venire_navigation_entries.dart';
import 'venire_navigation_layers.dart';

import 'package:venire_design_system/icons.dart';

part 'venire_navigation_layer_picker.dart';

/// [VenireNavigationCustomizationDialog] 的全部展示文案，支持各业务模块注入本地化翻译。
@immutable
class VenireNavigationCustomizationLabels {
  const VenireNavigationCustomizationLabels({
    required this.title,
    required this.hint,
    required this.desktopTab,
    required this.mobileTab,
    required this.mainSection,
    required this.actionsSection,
    required this.actionsHint,
    required this.available,
    required this.actionTag,
    required this.moveToActions,
    required this.moveToMain,
    required this.hide,
    required this.reset,
    required this.cancel,
    required this.save,
    required this.saveFailed,
    required this.done,
    this.shuffle = 'Shuffle',
    this.layeredIcons = 'Layered icons',
    this.editLayers = 'Background shapes',
    this.back = 'Back',
    this.front = 'Front',
    this.single = 'Single',
    this.doubleShape = 'Overlap',
    this.randomOnSelect = 'Randomize on selection',
  });

  factory VenireNavigationCustomizationLabels.defaults(BuildContext context) {
    // 公共包不内置中文（AGENTS.md §5）：宿主模块用自身 slang 表注入，
    // 未注入时回退英文。
    return const VenireNavigationCustomizationLabels(
      title: 'Customize Navigation',
      hint: 'Drag to reorder, or hide and move quick actions.',
      desktopTab: 'Desktop Sidebar',
      mobileTab: 'Mobile Dock',
      mainSection: 'Main Navigation',
      actionsSection: 'Quick Actions',
      actionsHint: 'Quick actions only; all items can be hidden.',
      available: 'Available to Add',
      actionTag: 'Action',
      moveToActions: 'Move to quick actions',
      moveToMain: 'Move to main navigation',
      hide: 'Hide',
      reset: 'Reset Defaults',
      cancel: 'Cancel',
      save: 'Save',
      saveFailed: 'Could not save navigation settings. Please try again.',
      done: 'Done',
    );
  }

  final String title;
  final String hint;
  final String desktopTab;
  final String mobileTab;
  final String mainSection;
  final String actionsSection;
  final String actionsHint;
  final String available;
  final String actionTag;
  final String moveToActions;
  final String moveToMain;
  final String hide;
  final String reset;
  final String cancel;
  final String save;
  final String saveFailed;
  final String done;
  final String shuffle;
  final String layeredIcons;
  final String editLayers;
  final String back;
  final String front;
  final String single;
  final String doubleShape;
  final String randomOnSelect;
}

Map<String, Object> _encodeNavDraft(VenireNavigationLayoutDraft draft) => {
  'main': draft.main,
  'actions': draft.actions,
  'layeredIcons': draft.layeredIcons,
};

VenireNavigationLayoutDraft? _decodeNavDraft(
  Object? raw,
  VenireNavigationLayoutDraft base,
  Set<String> allowedIds,
) {
  if (raw is! Map) return null;
  final rawMain = raw['main'];
  final rawActions = raw['actions'];
  final rawLayered = raw['layeredIcons'];
  if (rawMain is! List || rawActions is! List || rawLayered is! bool) {
    return null;
  }
  final main = <String>[];
  for (final item in rawMain) {
    if (item is! String || !allowedIds.contains(item)) return null;
    if (!main.contains(item)) main.add(item);
  }
  final actions = <String>[];
  for (final item in rawActions) {
    if (item is! String || !allowedIds.contains(item)) return null;
    if (!main.contains(item) && !actions.contains(item)) actions.add(item);
  }
  return base.copyWith(main: main, actions: actions, layeredIcons: rawLayered);
}

/// 打开共享双平台（桌面侧栏 / 移动端 Dock）、双分段（主导航区 + 底部快捷区）自定义弹窗。
Future<void> showVenireNavigationCustomizationDialog(
  BuildContext context, {
  Key? dialogKey,
  required List<VenireNavigationEntrySpec> availableEntries,
  required VenireNavigationLayoutDraft desktop,
  VenireNavigationLayoutDraft? mobile,
  required VenireNavigationLayoutDraft defaultDesktop,
  VenireNavigationLayoutDraft? defaultMobile,
  int minMainPages = 1,
  bool showActionsSection = true,
  void Function(
    VenireNavigationLayoutDraft desktop,
    VenireNavigationLayoutDraft? mobile,
  )?
  onChanged,
  Future<bool> Function(
    VenireNavigationLayoutDraft desktop,
    VenireNavigationLayoutDraft? mobile,
  )?
  onSave,
  VenireNavigationCustomizationLabels? labels,
  Widget? footer,
}) async {
  if (footer == null && VenireExternalPanelHost.opener != null) {
    final resolvedLabels =
        labels ?? VenireNavigationCustomizationLabels.defaults(context);
    final hasLayers = availableEntries.any((e) => e.defaultLayers != null);
    final result = await VenireExternalPanelHost.open(
      context,
      component: 'nav.customize',
      title: resolvedLabels.title,
      cancel: resolvedLabels.cancel,
      payload: {
        'entries': [
          for (final entry in availableEntries)
            {'id': entry.id, 'label': entry.label, 'isAction': entry.isAction},
        ],
        'desktop': _encodeNavDraft(desktop),
        if (mobile != null) 'mobile': _encodeNavDraft(mobile),
        'defaultDesktop': _encodeNavDraft(defaultDesktop),
        if (defaultMobile != null)
          'defaultMobile': _encodeNavDraft(defaultMobile),
        'minMainPages': minMainPages,
        'showActionsSection': showActionsSection,
        'hasLayers': hasLayers,
        'hasSave': onSave != null,
        'labels': {
          'title': resolvedLabels.title,
          'hint': resolvedLabels.hint,
          'desktopTab': resolvedLabels.desktopTab,
          'mobileTab': resolvedLabels.mobileTab,
          'mainSection': resolvedLabels.mainSection,
          'actionsSection': resolvedLabels.actionsSection,
          'actionsHint': resolvedLabels.actionsHint,
          'available': resolvedLabels.available,
          'actionTag': resolvedLabels.actionTag,
          'moveToActions': resolvedLabels.moveToActions,
          'moveToMain': resolvedLabels.moveToMain,
          'hide': resolvedLabels.hide,
          'reset': resolvedLabels.reset,
          'cancel': resolvedLabels.cancel,
          'save': resolvedLabels.save,
          'done': resolvedLabels.done,
          'layeredIcons': resolvedLabels.layeredIcons,
        },
      },
    );
    if (result.handled) {
      final data = result.data;
      if (data != null) {
        final allowedIds = {for (final e in availableEntries) e.id};
        final nextDesktop = _decodeNavDraft(
          data['desktop'],
          desktop,
          allowedIds,
        );
        final nextMobile = mobile != null
            ? _decodeNavDraft(data['mobile'], mobile, allowedIds)
            : null;
        if (nextDesktop != null && (mobile == null || nextMobile != null)) {
          onChanged?.call(nextDesktop, nextMobile);
          if (onSave != null) {
            final saved = await onSave(nextDesktop, nextMobile);
            if (saved) return;
          } else {
            return;
          }
        }
      } else {
        return;
      }
    }
    if (!context.mounted) return;
  }
  return showDialog<void>(
    context: context,
    builder: (dialogContext) {
      final dialog = VenireNavigationCustomizationDialog(
        key: dialogKey,
        availableEntries: availableEntries,
        desktop: desktop,
        mobile: mobile,
        defaultDesktop: defaultDesktop,
        defaultMobile: defaultMobile,
        minMainPages: minMainPages,
        showActionsSection: showActionsSection,
        onChanged: onChanged,
        onSave: onSave,
        labels: labels,
        footer: footer,
      );
      final bridged = VenirePrismThemeBridge(child: dialog);
      if (MediaQuery.disableAnimationsOf(dialogContext)) {
        return bridged;
      }
      return VenirePrismThemeBridge(
        child: prism_fade.FadeScaleEnterBox(child: dialog),
      );
    },
  );
}

/// 提炼自 Rossi `CustomNavigationDialog`（源自 FlClash fork）的共享导航定制组件：
/// - 支持桌面侧栏 / 移动端 Dock 双页签切换（[mobile] 为空时展示单页）；
/// - 支持主导航区 + 底部快捷区双分段 `SliverReorderableList` 拖拽、显隐与动作跨段搬运；
/// - 支持即时生效（[onChanged]）与确认保存（[onSave]）；确认保存返回 `false` 时保留草稿。
class VenireNavigationCustomizationDialog extends StatefulWidget {
  const VenireNavigationCustomizationDialog({
    super.key,
    required this.availableEntries,
    required this.desktop,
    this.mobile,
    required this.defaultDesktop,
    this.defaultMobile,
    this.minMainPages = 1,
    this.showActionsSection = true,
    this.onChanged,
    this.onSave,
    this.labels,
    this.footer,
  });

  final List<VenireNavigationEntrySpec> availableEntries;
  final VenireNavigationLayoutDraft desktop;
  final VenireNavigationLayoutDraft? mobile;
  final VenireNavigationLayoutDraft defaultDesktop;
  final VenireNavigationLayoutDraft? defaultMobile;
  final int minMainPages;
  final bool showActionsSection;
  final void Function(
    VenireNavigationLayoutDraft desktop,
    VenireNavigationLayoutDraft? mobile,
  )?
  onChanged;
  final Future<bool> Function(
    VenireNavigationLayoutDraft desktop,
    VenireNavigationLayoutDraft? mobile,
  )?
  onSave;
  final VenireNavigationCustomizationLabels? labels;
  final Widget? footer;

  @override
  State<VenireNavigationCustomizationDialog> createState() =>
      _VenireNavigationCustomizationDialogState();
}

enum _NavSection { main, actions }

class _VenireNavigationCustomizationDialogState
    extends State<VenireNavigationCustomizationDialog> {
  late VenireNavigationLayoutDraft _desktop = widget.desktop;
  late VenireNavigationLayoutDraft? _mobile = widget.mobile;
  late final Map<String, VenireNavigationEntrySpec> _entriesById = {
    for (final spec in widget.availableEntries) spec.id: spec,
  };
  bool _saving = false;
  bool _saveFailed = false;

  bool get _hasActionEntries =>
      widget.showActionsSection &&
      widget.availableEntries.any((entry) => entry.isAction);

  VenireNavigationLayoutDraft _draftOf(bool isDesktop) =>
      isDesktop ? _desktop : _mobile!;

  void _apply(bool isDesktop, VenireNavigationLayoutDraft next) {
    setState(() {
      if (isDesktop) {
        _desktop = next;
      } else {
        _mobile = next;
      }
    });
    widget.onChanged?.call(_desktop, _mobile);
  }

  void _add(bool isDesktop, _NavSection section, String id) {
    final draft = _draftOf(isDesktop);
    _apply(
      isDesktop,
      section == _NavSection.main
          ? draft.copyWith(main: [...draft.main, id])
          : draft.copyWith(actions: [...draft.actions, id]),
    );
  }

  void _remove(bool isDesktop, _NavSection section, String id) {
    final draft = _draftOf(isDesktop);
    if (section == _NavSection.main) {
      final next = toggleVenireMainEntry(
        current: draft.main,
        id: id,
        entriesById: _entriesById,
        minPages: widget.minMainPages,
      );
      if (next == null) return;
      _apply(isDesktop, draft.copyWith(main: next));
      return;
    }
    _apply(
      isDesktop,
      draft.copyWith(actions: toggleVenireActionEntry(draft.actions, id)),
    );
  }

  void _reorder(
    bool isDesktop,
    _NavSection section,
    int oldIndex,
    int newIndex,
  ) {
    final draft = _draftOf(isDesktop);
    final items = section == _NavSection.main ? draft.main : draft.actions;
    final next = reorderVenireEntries(items, oldIndex, newIndex);
    _apply(
      isDesktop,
      section == _NavSection.main
          ? draft.copyWith(main: next)
          : draft.copyWith(actions: next),
    );
  }

  void _move(bool isDesktop, _NavSection from, String id) {
    final draft = _draftOf(isDesktop);
    _apply(
      isDesktop,
      moveVenireActionBetweenSections(
        draft: draft,
        id: id,
        fromMain: from == _NavSection.main,
      ),
    );
  }

  Future<void> _editLayers(
    VenireNavigationEntrySpec entry,
    VenireNavigationCustomizationLabels labels,
  ) async {
    final result = await showDialog<VenireNavigationLayers>(
      context: context,
      builder: (_) => _NavigationLayerPicker(
        entry: entry,
        initial: _desktop.layers[entry.id] ?? entry.defaultLayers!,
        layeredIcons: _desktop.layeredIcons,
        labels: labels,
      ),
    );
    if (!mounted || result == null || _saving) return;
    final next = Map.of(_desktop.layers);
    if (result == entry.defaultLayers) {
      next.remove(entry.id);
    } else {
      next[entry.id] = result;
    }
    setState(() {
      _desktop = _desktop.copyWith(layers: next);
      _mobile = _mobile?.copyWith(layers: next);
    });
    widget.onChanged?.call(_desktop, _mobile);
  }

  void _reset() {
    setState(() {
      _desktop = widget.defaultDesktop;
      _mobile = widget.mobile != null
          ? (widget.defaultMobile ?? widget.defaultDesktop)
          : null;
    });
    widget.onChanged?.call(_desktop, _mobile);
  }

  Future<void> _handleSave() async {
    final onSave = widget.onSave;
    if (onSave == null) {
      Navigator.of(context).pop();
      return;
    }
    setState(() {
      _saving = true;
      _saveFailed = false;
    });
    try {
      final saved = await onSave(_desktop, _mobile);
      if (!mounted) return;
      if (saved) {
        if (ModalRoute.of(context)?.isCurrent == true) {
          Navigator.of(context).pop();
        }
      } else {
        setState(() => _saveFailed = true);
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final labels =
        widget.labels ?? VenireNavigationCustomizationLabels.defaults(context);
    final scheme = Theme.of(context).colorScheme;
    final size = MediaQuery.sizeOf(context);
    final width = math.min(440.0, math.max(240.0, size.width - 64));
    final height = math.min(500.0, math.max(260.0, size.height - 200));

    final Widget body;
    if (_mobile != null) {
      body = DefaultTabController(
        length: 2,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text(
                labels.hint,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ),
            TabBar(
              tabs: [
                Tab(text: labels.desktopTab),
                Tab(text: labels.mobileTab),
              ],
            ),
            Expanded(
              child: TabBarView(
                children: [
                  _buildLayoutTab(
                    scope: 'desktop',
                    isDesktop: true,
                    labels: labels,
                  ),
                  _buildLayoutTab(
                    scope: 'mobile',
                    isDesktop: false,
                    labels: labels,
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    } else {
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
              labels.hint,
              style: Theme.of(context).textTheme.bodySmall
                  ?.copyWith(color: scheme.onSurfaceVariant),
            ),
          ),
          Expanded(
            child: _buildLayoutTab(
              scope: 'desktop',
              isDesktop: true,
              labels: labels,
            ),
          ),
        ],
      );
    }

    final hasLayers = widget.availableEntries.any(
      (entry) => entry.defaultLayers != null,
    );
    return AlertDialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      backgroundColor: scheme.surfaceContainerHigh,
      shape: VenireShapes.allShape(VenireShapes.extraLargeIncreased),
      title: Text(labels.title),
      content: SizedBox(
        width: width,
        height: height,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (hasLayers)
              VenireSwitchListTile(
                key: const ValueKey('navigation/layeredIcons'),
                title: Text(labels.layeredIcons),
                contentPadding: EdgeInsets.zero,
                dense: true,
                value: _desktop.layeredIcons,
                onChanged: _saving
                    ? null
                    : (value) {
                        setState(() {
                          _desktop = _desktop.copyWith(layeredIcons: value);
                          _mobile = _mobile?.copyWith(layeredIcons: value);
                        });
                        widget.onChanged?.call(_desktop, _mobile);
                      },
              ),
            Expanded(
              child: IgnorePointer(ignoring: _saving, child: body),
            ),
            if (widget.footer != null) widget.footer!,
            if (_saveFailed)
              Semantics(
                liveRegion: true,
                child: Text(
                  labels.saveFailed,
                  style: TextStyle(color: scheme.error),
                ),
              ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : _reset,
          child: Text(labels.reset),
        ),
        if (widget.onSave != null) ...[
          TextButton(
            onPressed: _saving ? null : () => Navigator.of(context).pop(),
            child: Text(labels.cancel),
          ),
          FilledButton(
            onPressed: _saving ? null : _handleSave,
            child: Text(labels.save),
          ),
        ] else
          FilledButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(labels.done),
          ),
      ],
    );
  }

  Widget _buildLayoutTab({
    required String scope,
    required bool isDesktop,
    required VenireNavigationCustomizationLabels labels,
  }) {
    return _LayoutTab(
      scope: scope,
      draft: _draftOf(isDesktop),
      availableEntries: widget.availableEntries,
      entriesById: _entriesById,
      minMainPages: widget.minMainPages,
      showActionsSection: _hasActionEntries,
      labels: labels,
      onAdd: (section, id) => _add(isDesktop, section, id),
      onRemove: (section, id) => _remove(isDesktop, section, id),
      onReorder: (section, oldIndex, newIndex) =>
          _reorder(isDesktop, section, oldIndex, newIndex),
      onMove: (section, id) => _move(isDesktop, section, id),
      onEditLayers: (entry) => _editLayers(entry, labels),
    );
  }
}

class _LayoutTab extends StatelessWidget {
  const _LayoutTab({
    required this.scope,
    required this.draft,
    required this.availableEntries,
    required this.entriesById,
    required this.minMainPages,
    required this.showActionsSection,
    required this.labels,
    required this.onAdd,
    required this.onRemove,
    required this.onReorder,
    required this.onMove,
    required this.onEditLayers,
  });

  final String scope;
  final VenireNavigationLayoutDraft draft;
  final List<VenireNavigationEntrySpec> availableEntries;
  final Map<String, VenireNavigationEntrySpec> entriesById;
  final int minMainPages;
  final bool showActionsSection;
  final VenireNavigationCustomizationLabels labels;
  final void Function(_NavSection section, String id) onAdd;
  final void Function(_NavSection section, String id) onRemove;
  final void Function(_NavSection section, int oldIndex, int newIndex)
  onReorder;
  final void Function(_NavSection section, String id) onMove;
  final ValueChanged<VenireNavigationEntrySpec> onEditLayers;

  _NavSection _defaultSectionFor(VenireNavigationEntrySpec spec) =>
      spec.isAction && showActionsSection
      ? _NavSection.actions
      : _NavSection.main;

  @override
  Widget build(BuildContext context) {
    final placed = {...draft.main, ...draft.actions};
    final pool = [
      for (final spec in availableEntries)
        if (!placed.contains(spec.id)) spec,
    ];
    final scheme = Theme.of(context).colorScheme;

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(child: _sectionHeader(context, labels.mainSection)),
        _section(_NavSection.main, draft.main),
        if (showActionsSection) ...[
          SliverToBoxAdapter(
            child: _sectionHeader(
              context,
              labels.actionsSection,
              note: labels.actionsHint,
            ),
          ),
          _section(_NavSection.actions, draft.actions),
        ],
        if (pool.isNotEmpty)
          SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Divider(height: 24),
                Text(
                  labels.available,
                  style: Theme.of(context).textTheme.labelMedium
                      ?.copyWith(color: scheme.outline),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    for (final spec in pool)
                      ActionChip(
                        key: ValueKey('$scope/available/${spec.id}'),
                        avatar: _entryLeadingIcon(context, spec, size: 16),
                        label: Text(spec.label),
                        onPressed: () =>
                            onAdd(_defaultSectionFor(spec), spec.id),
                      ),
                  ],
                ),
              ],
            ),
          ),
        const SliverToBoxAdapter(child: SizedBox(height: 8)),
      ],
    );
  }

  Widget _sectionHeader(BuildContext context, String title, {String? note}) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 12, bottom: 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: theme.textTheme.labelLarge?.copyWith(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w700,
            ),
          ),
          if (note != null)
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Text(
                note,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _section(_NavSection section, List<String> ids) {
    return SliverReorderableList(
      itemCount: ids.length,
      onReorderItem: (oldIndex, newIndex) =>
          onReorder(section, oldIndex, newIndex),
      proxyDecorator: _dragProxyDecorator,
      itemBuilder: (context, index) => _row(
        context: context,
        section: section,
        id: ids[index],
        index: index,
      ),
    );
  }

  static Widget _dragProxyDecorator(
    Widget child,
    int index,
    Animation<double> animation,
  ) {
    return AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (context, child) {
        final scheme = Theme.of(context).colorScheme;
        final t = Curves.easeInOut.transform(animation.value);
        return Material(
          elevation: t * 6,
          shadowColor: scheme.shadow,
          color: scheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(10),
          child: child,
        );
      },
    );
  }

  Widget _row({
    required BuildContext context,
    required _NavSection section,
    required String id,
    required int index,
  }) {
    final spec = entriesById[id];
    final scheme = Theme.of(context).colorScheme;
    final inMain = section == _NavSection.main;
    final isAction = spec?.isAction ?? false;

    final canRemove = inMain
        ? canRemoveVenireMainEntry(
            current: draft.main,
            id: id,
            entriesById: entriesById,
            minPages: minMainPages,
          )
        : true;

    return Padding(
      key: ValueKey('$scope/${section.name}/$id'),
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Material(
        color: scheme.surfaceContainerHighest,
        shape: VenireShapes.allShape(10),
        child: ListTile(
          dense: true,
          leading: spec == null
              ? const GlyphIcon(AppGlyphs.ring, size: 20)
              : spec.defaultLayers == null
              ? _entryLeadingIcon(context, spec, size: 20)
              : M3EIconButton(
                  key: ValueKey('$scope/layers/$id'),
                  variant: M3EIconButtonVariant.standard,
                  tooltip: '${spec.label} · ${labels.editLayers}',
                  onPressed: () => onEditLayers(spec),
                  icon: _entryMark(
                    spec,
                    draft.layers[id] ?? spec.defaultLayers!,
                    23,
                    draft.layeredIcons,
                  ),
                ),
          title: Text(
            spec?.label ?? id,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isAction) _ActionTag(label: labels.actionTag, scheme: scheme),
              if (isAction && showActionsSection)
                IconButton(
                  tooltip: inMain ? labels.moveToActions : labels.moveToMain,
                  onPressed: () => onMove(section, id),
                  visualDensity: VisualDensity.compact,
                  icon: VenireAutoGlyphIcon.fromIconData(
                    inMain
                        ? Icons.arrow_downward_rounded
                        : Icons.arrow_upward_rounded,
                    size: 18,
                  ),
                ),
              IconButton(
                tooltip: labels.hide,
                onPressed: canRemove ? () => onRemove(section, id) : null,
                visualDensity: VisualDensity.compact,
                icon: const GlyphIcon(AppGlyphs.close, size: 18),
              ),
              ReorderableDragStartListener(
                index: index,
                child: const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8),
                  child: GlyphIcon(AppGlyphs.dragHandle, size: 18),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _entryLeadingIcon(
    BuildContext context,
    VenireNavigationEntrySpec spec, {
    required double size,
  }) {
    if (spec.glyph != null) {
      return prism_icons.GlyphIcon(spec.glyph!, size: size);
    }
    return IconTheme.merge(
      data: IconThemeData(
        size: size,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
      child: spec.icon,
    );
  }
}

class _ActionTag extends StatelessWidget {
  const _ActionTag({required this.label, required this.scheme});

  final String label;
  final ColorScheme scheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsetsDirectional.only(end: 4),
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: scheme.secondaryContainer,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: scheme.onSecondaryContainer),
      ),
    );
  }
}
