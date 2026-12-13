import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'gesture_backend.dart';
import 'gesture_command_store.dart';
import 'gesture_models.dart';
import 'gesture_recorder_pad.dart';

/// 通用手势命令设置面板（1:1 复刻 CMP `PtiloGestureSettingsPane`，领域无关，Ptilo / Rossi 可直接复用）。
///
/// 包含 4 大分区：
/// 1. 全局总开关 + 实时预览胶囊开关 + 顶部「导入导出 / 恢复默认」操作；
/// 2. 跨平台无冲突触发方式 4 选 1 预设；
/// 3. 实时测试与自定义手势录制画板（支持测试/录制切换、名称、符号、方向敏感度、默认绑定与保存）；
/// 4. 内置 14 项 + 自定义模板绑定列表（点击弹出绑定对话框、自定义模板支持删除）。
class VenireGestureSettingsPane extends StatefulWidget {
  const VenireGestureSettingsPane({
    super.key,
    required this.store,
    this.strings,
    this.trailingTestWidget,
    this.layoutBuilder,
  });

  final VenireGestureCommandStore store;
  final VenireGestureStrings? strings;

  /// 可选附加操作区（例如 Ptilo 一键测试圆圈手势快捷按钮）。
  final Widget? trailingTestWidget;

  final Widget Function({
    required Widget general,
    required Widget activation,
    required Widget recorder,
    required Widget bindings,
    required VenireGestureStrings strings,
  })? layoutBuilder;

  @override
  State<VenireGestureSettingsPane> createState() =>
      _VenireGestureSettingsPaneState();
}

class _VenireGestureSettingsPaneState extends State<VenireGestureSettingsPane> {
  bool _recordMode = false;
  VenireGestureStroke? _recordedStroke;
  final TextEditingController _customNameCtrl = TextEditingController();
  final TextEditingController _customSymbolCtrl = TextEditingController(
    text: '✦',
  );
  bool _customOrientationSensitive = true;
  VenireGestureActionDef? _customBindAction;

  @override
  void initState() {
    super.initState();
    _customBindAction = widget.store.actions.isNotEmpty
        ? widget.store.actions.first
        : null;
  }

  @override
  void dispose() {
    _customNameCtrl.dispose();
    _customSymbolCtrl.dispose();
    super.dispose();
  }

  Future<void> _showRebindDialog(
    BuildContext context,
    VenireGestureTemplate target,
    VenireGestureStrings strings,
  ) async {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    await showVenireFloatingDialog<void>(
      context: context,
      child: Builder(
        builder: (ctx) => VenireDialogShell(
          key: const ValueKey('venire_gesture_rebind_dialog'),
          title: strings.rebindDialogTitle(target.symbol, target.displayName),
          icon: Icons.gesture_rounded,
          maxWidth: 440,
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: Text(strings.cancel),
            ),
          ],
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final action in widget.store.actions)
                TextButton(
                  key: ValueKey('gesture_rebind_action_${action.actionId}'),
                  onPressed: () async {
                    await widget.store.rebindGesture(target.id, action);
                    if (ctx.mounted) Navigator.of(ctx).pop();
                  },
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          action.label,
                          style: tt.labelLarge?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (action.description.isNotEmpty)
                          Text(
                            action.description,
                            style: tt.labelSmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              const SizedBox(height: 4),
              TextButton(
                key: const ValueKey('gesture_rebind_unbind_btn'),
                onPressed: () async {
                  await widget.store.rebindGesture(target.id, null);
                  if (ctx.mounted) Navigator.of(ctx).pop();
                },
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    strings.unbindAction,
                    style: TextStyle(color: scheme.error),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _showJsonIoDialog(
    BuildContext context,
    VenireGestureStrings strings,
  ) async {
    final ctrl = TextEditingController(text: widget.store.exportJson());
    String? status = strings.jsonExportStatus;
    try {
      await showVenireFloatingDialog<void>(
        context: context,
        child: StatefulBuilder(
          builder: (ctx, setDialogState) {
            final scheme = Theme.of(ctx).colorScheme;
            final tt = Theme.of(ctx).textTheme;
            return VenireDialogShell(
              key: const ValueKey('venire_gesture_json_dialog'),
              title: strings.jsonDialogTitle,
              icon: Icons.data_object_rounded,
              maxWidth: 520,
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  child: Text(strings.close),
                ),
                FilledButton(
                  key: const ValueKey('venire_gesture_json_import_btn'),
                  onPressed: () async {
                    final ok = await widget.store.importJson(ctrl.text);
                    setDialogState(() {
                      status = ok
                          ? strings.jsonImportSuccess
                          : strings.jsonImportFailed;
                    });
                  },
                  child: Text(strings.jsonImportButton),
                ),
              ],
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    strings.jsonDialogHint,
                    style: tt.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    key: const ValueKey('venire_gesture_json_field'),
                    controller: ctrl,
                    minLines: 6,
                    maxLines: 10,
                    decoration: venireInputDecoration(context),
                  ),
                  if (status != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      status!,
                      style: tt.labelSmall?.copyWith(color: scheme.primary),
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      );
    } finally {
      ctrl.dispose();
    }
  }

  BorderRadius _segmentedRadius(int index, int count) {
    if (count <= 1) return BorderRadius.circular(20);
    if (index == 0) {
      return const BorderRadius.vertical(
        top: Radius.circular(20),
        bottom: Radius.circular(6),
      );
    }
    if (index == count - 1) {
      return const BorderRadius.vertical(
        top: Radius.circular(6),
        bottom: Radius.circular(20),
      );
    }
    return BorderRadius.circular(6);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final strings =
        widget.strings ??
        VenireGestureStrings.forLocale(Localizations.maybeLocaleOf(context));

    return ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) {
        final prefs = widget.store.preferences;
        final templates = widget.store.allTemplates;
        final presets = VenireGestureActivationPreset.values;

        Widget section(List<Widget> children) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: children,
        );
        final general = section([
            // 顶部快捷操作条：导入导出 + 恢复默认
            Wrap(
              alignment: WrapAlignment.end,
              spacing: 4,
              children: [
                TextButton(
                  key: const ValueKey('venire_gesture_import_export_btn'),
                  onPressed: () => _showJsonIoDialog(context, strings),
                  child: Text(strings.importExport),
                ),
                TextButton(
                  key: const ValueKey('venire_gesture_reset_defaults_btn'),
                  onPressed: () => widget.store.resetDefaults(),
                  child: Text(strings.resetDefaults),
                ),
              ],
            ),
            const SizedBox(height: 4),

            // 1. 总开关与实时提示胶囊
            _SegmentedTile(
              borderRadius: _segmentedRadius(0, 2),
              onTap: () => widget.store.setEnabled(!prefs.enabled),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          strings.enableGlobalTitle,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          strings.enableGlobalSubtitle,
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  VenireSwitch(
                    key: const ValueKey('venire_gesture_enabled_switch'),
                    value: prefs.enabled,
                    semanticLabel: strings.enableGlobalTitle,
                    onChanged: (v) => widget.store.setEnabled(v),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 2),
            _SegmentedTile(
              borderRadius: _segmentedRadius(1, 2),
              onTap: () => widget.store.setShowLiveHud(!prefs.showLiveHud),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          strings.showLiveHudTitle,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          strings.showLiveHudSubtitle,
                          style: tt.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  VenireSwitch(
                    key: const ValueKey('venire_gesture_hud_switch'),
                    value: prefs.showLiveHud,
                    semanticLabel: strings.showLiveHudTitle,
                    onChanged: (v) => widget.store.setShowLiveHud(v),
                  ),
                ],
              ),
            ),
        ]);
        final activation = section([
            // 2. 跨平台触发方式（无冲突设计）
            Padding(
              padding: const EdgeInsets.only(left: 6, bottom: 6),
              child: Text(
                strings.activationSectionTitle,
                style: tt.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: scheme.primary,
                ),
              ),
            ),
            for (var i = 0; i < presets.length; i++) ...[
              if (i > 0) const SizedBox(height: 2),
              _SegmentedTile(
                key: ValueKey('venire_gesture_preset_${presets[i].name}'),
                borderRadius: _segmentedRadius(i, presets.length),
                onTap: () => widget.store.setActivationPreset(presets[i]),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            strings.presetTitle(presets[i]),
                            style: tt.titleSmall?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            strings.presetSubtitle(presets[i]),
                            style: tt.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: prefs.activationPreset == presets[i]
                            ? scheme.primary
                            : scheme.surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        prefs.activationPreset == presets[i]
                            ? strings.selectedBadge
                            : strings.selectBadge,
                        style: tt.labelSmall?.copyWith(
                          color: prefs.activationPreset == presets[i]
                              ? scheme.onPrimary
                              : scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
        ]);
        final recorder = M3ECard(
              variant: M3ECardVariant.filled,
              color: scheme.surfaceContainerHigh,
              borderRadius: BorderRadius.circular(24),
              elevation: 0,
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(
                        strings.recorderCardTitle,
                        style: tt.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      FilterChip(
                        key: const ValueKey('venire_gesture_mode_test'),
                        selected: !_recordMode,
                        onSelected: (_) => setState(() => _recordMode = false),
                        label: Text(strings.testModeLabel),
                      ),
                      FilterChip(
                        key: const ValueKey('venire_gesture_mode_record'),
                        selected: _recordMode,
                        onSelected: (_) => setState(() => _recordMode = true),
                        label: Text(strings.recordModeLabel),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  VenireGestureRecorderPad(
                    store: widget.store,
                    height: 210,
                    strings: strings,
                    placeholderText: _recordMode
                        ? strings.recordPlaceholder
                        : strings.testPlaceholder,
                    onStrokeCaptured: (stroke, _) {
                      if (_recordMode && stroke.length >= 5) {
                        setState(() => _recordedStroke = stroke);
                      }
                    },
                  ),
                  if (_recordMode) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: TextField(
                            key: const ValueKey('venire_gesture_custom_name'),
                            controller: _customNameCtrl,
                            decoration: venireInputDecoration(
                              context,
                              labelText: strings.customNameLabel,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            key: const ValueKey('venire_gesture_custom_symbol'),
                            controller: _customSymbolCtrl,
                            maxLength: 3,
                            decoration: venireInputDecoration(
                              context,
                              labelText: strings.customSymbolLabel,
                              counterText: '',
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        FilterChip(
                          key: const ValueKey(
                            'venire_gesture_orientation_chip',
                          ),
                          selected: _customOrientationSensitive,
                          onSelected: (_) => setState(
                            () => _customOrientationSensitive =
                                !_customOrientationSensitive,
                          ),
                          label: Text(
                            _customOrientationSensitive
                                ? strings.orientationSensitiveLabel
                                : strings.orientationInvariantLabel,
                          ),
                        ),
                        FilledButton(
                          key: const ValueKey('venire_gesture_save_custom_btn'),
                          onPressed: _recordedStroke == null
                              ? null
                              : () async {
                                  final stroke = _recordedStroke;
                                  if (stroke == null) return;
                                  await widget.store.saveCustomTemplate(
                                    name: _customNameCtrl.text,
                                    symbol: _customSymbolCtrl.text,
                                    stroke: stroke,
                                    orientationSensitive:
                                        _customOrientationSensitive,
                                    bindAction: _customBindAction,
                                    defaultName: strings.defaultCustomName,
                                  );
                                  if (!mounted) return;
                                  setState(() {
                                    _recordedStroke = null;
                                    _customNameCtrl.clear();
                                    _recordMode = false;
                                  });
                                },
                          child: Text(strings.saveGestureLabel),
                        ),
                      ],
                    ),
                  ],
                  if (widget.trailingTestWidget != null) ...[
                    const SizedBox(height: 10),
                    widget.trailingTestWidget!,
                  ],
                ],
              ),
        );
        final bindings = section([
            // 4. 手势 → 命令绑定列表
            Padding(
              padding: const EdgeInsets.only(left: 6, bottom: 6),
              child: Text(
                strings.bindingsSectionTitle,
                style: tt.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: scheme.primary,
                ),
              ),
            ),
            for (var i = 0; i < templates.length; i++) ...[
              if (i > 0) const SizedBox(height: 2),
              Builder(
                builder: (context) {
                  final tpl = templates[i];
                  final binding = widget.store.bindingFor(tpl.id);
                  final actionLabel = binding == null
                      ? strings.unboundLabel
                      : (widget.store.actionById(binding.actionId)?.label ??
                            (binding.label.isNotEmpty
                                ? binding.label
                                : binding.actionId));
                  return _SegmentedTile(
                    key: ValueKey('venire_gesture_binding_tile_${tpl.id}'),
                    borderRadius: _segmentedRadius(i, templates.length),
                    onTap: () => _showRebindDialog(context, tpl, strings),
                    child: Row(
                      children: [
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            color: scheme.primaryContainer,
                            shape: BoxShape.circle,
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            tpl.symbol.isEmpty ? '•' : tpl.symbol,
                            style: tt.titleSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: scheme.onPrimaryContainer,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                tpl.displayName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: tt.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              Text(
                                '${tpl.isBuiltIn ? strings.builtInPrefix : strings.customPrefix} · $actionLabel',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: tt.bodySmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton.tonal(
                          onPressed: () =>
                              _showRebindDialog(context, tpl, strings),
                          child: Text(
                            binding == null
                                ? strings.bindButton
                                : strings.rebindButton,
                          ),
                        ),
                        if (!tpl.isBuiltIn) ...[
                          const SizedBox(width: 4),
                          IconButton.filledTonal(
                            key: ValueKey('venire_gesture_delete_${tpl.id}'),
                            tooltip: strings.deleteCustomTooltip,
                            onPressed: () =>
                                widget.store.deleteCustomTemplate(tpl.id),
                            icon: const GlyphIcon(AppGlyphs.close, size: 16),
                          ),
                        ],
                      ],
                    ),
                  );
                },
              ),
            ],
        ]);
        return widget.layoutBuilder?.call(
          general: general,
          activation: activation,
          recorder: recorder,
          bindings: bindings,
          strings: strings,
        ) ?? Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 16,
          children: [general, activation, recorder, bindings],
        );
      },
    );
  }
}

class _SegmentedTile extends StatelessWidget {
  const _SegmentedTile({
    super.key,
    required this.borderRadius,
    required this.child,
    this.onTap,
  });

  final BorderRadius borderRadius;
  final Widget child;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerLow,
      borderRadius: borderRadius,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          child: child,
        ),
      ),
    );
  }
}
