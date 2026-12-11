part of 'venire_control_dial.dart';

/// 统一浮窗版轮盘自定义器（复用 `VenireAdaptiveSheet`，移动端悬停半高可上滑铺满，桌面端右侧自适应抽屉）。
Future<void> showVenireControlDialCustomizerSheet<T>({
  required BuildContext context,
  required Listenable listenable,
  required VenireControlDialBindings<T> Function() readBindings,
  required List<T> availableActions,
  required VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder,
  required ValueChanged<VenireControlDialBindings<T>> onChanged,
  required VoidCallback onReset,
  String title = '悬浮轮盘与操控自定义',
  String subtitle = '选择是否使用悬浮轮盘，并自由增删与调整各功能按钮位置（最多 8 个扇叶）',
  String keyPrefix = 'venire_dial',
  bool showTuningControls = true,
  String useDialToggleLabel = '使用悬浮轮盘',
  String useDialToggleSubtitle = '关闭后固定为底部操作条；开启后按所选位置展示径向轮盘',
  T? defaultNewAction,
}) {
  return VenireAdaptiveSheet.show<void>(
    context: context,
    detents: const [0.68, 0.94],
    builder: (sheetContext, scrollController) => ListenableBuilder(
      listenable: listenable,
      builder: (context, _) => SingleChildScrollView(
        controller: scrollController,
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        child: VenireControlDialCustomizerCard<T>(
          title: title,
          subtitle: subtitle,
          keyPrefix: keyPrefix,
          showTuningControls: showTuningControls,
          useDialToggleLabel: useDialToggleLabel,
          useDialToggleSubtitle: useDialToggleSubtitle,
          defaultNewAction: defaultNewAction,
          bindings: readBindings(),
          availableActions: availableActions,
          actionSpecBuilder: actionSpecBuilder,
          onChanged: onChanged,
          onReset: onReset,
        ),
      ),
    ),
  );
}

/// 公共紧凑型轮盘设置入口卡：
/// - 统一供各模块设置页复用，避免在多个设置页平铺超长表单；
/// - 卡片内可直接一键开关「使用悬浮轮盘」，点击即可弹出同一套 [showVenireControlDialCustomizerSheet]。
class VenireControlDialSettingsTile<T> extends StatelessWidget {
  const VenireControlDialSettingsTile({
    super.key,
    required this.listenable,
    required this.readBindings,
    required this.availableActions,
    required this.actionSpecBuilder,
    required this.onChanged,
    required this.onReset,
    this.title = '悬浮轮盘与操控自定义',
    this.subtitle = '自定义是否启用轮盘、停靠位置与最多 8 个功能按钮位置',
    this.keyPrefix = 'venire_dial',
    this.useDialToggleLabel = '使用悬浮轮盘',
    this.useDialToggleSubtitle = '关闭后固定为底部操作条；开启后按所选位置展示径向轮盘',
    this.showTuningControls = true,
    this.defaultNewAction,
  });

  final Listenable listenable;
  final VenireControlDialBindings<T> Function() readBindings;
  final List<T> availableActions;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<VenireControlDialBindings<T>> onChanged;
  final VoidCallback onReset;
  final String title;
  final String subtitle;
  final String keyPrefix;
  final String useDialToggleLabel;
  final String useDialToggleSubtitle;
  final bool showTuningControls;
  final T? defaultNewAction;

  void _openSheet(BuildContext context) {
    showVenireControlDialCustomizerSheet<T>(
      context: context,
      listenable: listenable,
      readBindings: readBindings,
      availableActions: availableActions,
      actionSpecBuilder: actionSpecBuilder,
      onChanged: onChanged,
      onReset: onReset,
      title: title,
      subtitle: subtitle,
      keyPrefix: keyPrefix,
      showTuningControls: showTuningControls,
      useDialToggleLabel: useDialToggleLabel,
      useDialToggleSubtitle: useDialToggleSubtitle,
      defaultNewAction: defaultNewAction,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return ListenableBuilder(
      listenable: listenable,
      builder: (context, _) {
        final bindings = readBindings();
        final dialEnabled = bindings.placement.isDial(isPhone: true);
        final activePetals = bindings.radialActions
            .where((a) => !actionSpecBuilder(a).isNone)
            .length;
        final tapSpec = actionSpecBuilder(bindings.tapAction);

        return VenireSurfaceCard(
          variant: VenireSurfaceVariant.tonal,
          borderRadius: BorderRadius.circular(22),
          padding: const EdgeInsets.all(14),
          pressFeedback: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: ShapeDecoration(
                      color: scheme.primaryContainer,
                      shape: RoundedSuperellipseBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: GlyphIcon(AppGlyphs.target, size: 18, color: scheme.onPrimaryContainer),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          '${bindings.placement.shortLabel} · 单击「${tapSpec.label}」· $activePetals 个扇叶',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Switch.adaptive(
                    key: ValueKey('${keyPrefix}_tile_switch'),
                    value: dialEnabled,
                    onChanged: (enabled) => onChanged(
                      bindings.copyWith(
                        placement: enabled
                            ? VenireControlDialPlacement.auto
                            : VenireControlDialPlacement.barBottomCenter,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      subtitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  FilledButton.tonalIcon(
                    key: ValueKey('${keyPrefix}_open_customizer'),
                    onPressed: () => _openSheet(context),
                    icon: const GlyphIcon(AppGlyphs.sliders, size: 16),
                    label: const Text('自定义按钮'),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

/// 公共 M3E 轮盘自定义卡片（同时支持嵌入设置页与业务模块浮窗）：
/// - 内置「启用悬浮轮盘」开关与 6 种停靠形态切换；
/// - 支持实时预览、手感参数调节，以及可动态增删排序的 1..8 个扇叶按钮位置。
class VenireControlDialCustomizerCard<T> extends StatelessWidget {
  const VenireControlDialCustomizerCard({
    super.key,
    required this.bindings,
    required this.availableActions,
    required this.actionSpecBuilder,
    required this.onChanged,
    required this.onReset,
    this.title = '悬浮轮盘与操控自定义',
    this.subtitle = '自定义是否启用轮盘、停靠位置、展开手感与最多 8 个扇叶按钮位置',
    this.keyPrefix = 'venire_dial',
    this.showTuningControls = true,
    this.useDialToggleLabel = '使用悬浮轮盘',
    this.useDialToggleSubtitle = '关闭后固定为底部操作条；开启后按所选位置展示径向轮盘',
    this.defaultNewAction,
  });

  final VenireControlDialBindings<T> bindings;
  final List<T> availableActions;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<VenireControlDialBindings<T>> onChanged;
  final VoidCallback onReset;
  final String title;
  final String subtitle;
  final String keyPrefix;
  final bool showTuningControls;
  final String useDialToggleLabel;
  final String useDialToggleSubtitle;
  final T? defaultNewAction;

  bool get _isDialEnabledOnPhone => bindings.placement.isDial(isPhone: true);

  T _pickNextAction() {
    if (defaultNewAction != null) return defaultNewAction as T;
    final used = <T>{bindings.tapAction, ...bindings.radialActions};
    for (final action in availableActions) {
      final spec = actionSpecBuilder(action);
      if (!spec.isNone && !used.contains(action)) return action;
    }
    for (final action in availableActions) {
      if (!actionSpecBuilder(action).isNone) return action;
    }
    return availableActions.first;
  }

  void _updateSlot(int index, T action) {
    final next = List<T>.of(bindings.radialActions);
    if (index < 0 || index >= next.length) return;
    next[index] = action;
    onChanged(bindings.copyWith(radialActions: next));
  }

  void _addSlot() {
    if (bindings.radialActions.length >=
        VenireControlDialBindings.maxRadialSlots) {
      return;
    }
    final next = List<T>.of(bindings.radialActions)..add(_pickNextAction());
    onChanged(bindings.copyWith(radialActions: next));
  }

  void _removeSlot(int index) {
    if (bindings.radialActions.length <=
        VenireControlDialBindings.minRadialSlots) {
      return;
    }
    final next = List<T>.of(bindings.radialActions)..removeAt(index);
    onChanged(bindings.copyWith(radialActions: next));
  }

  void _moveSlot(int index, int delta) {
    final target = index + delta;
    if (target < 0 || target >= bindings.radialActions.length) return;
    final next = List<T>.of(bindings.radialActions);
    final item = next.removeAt(index);
    next.insert(target, item);
    onChanged(bindings.copyWith(radialActions: next));
  }

  (IconData, String) _slotMeta(int index, List<double> angles) {
    final count = angles.length;
    final deg = index < angles.length ? angles[index].round() : 0;
    if (count <= 4) {
      return switch (index) {
        0 => (Icons.east_rounded, '扇叶 1 · 平行横向（0°）'),
        1 => (Icons.north_east_rounded, '扇叶 2 · 45° 斜向中间'),
        2 => (Icons.north_rounded, '扇叶 3 · 轮盘向上（90°）'),
        _ => (Icons.extension_rounded, '扇叶 ${index + 1} · 扩展位置（$deg°）'),
      };
    }
    final icon = switch (deg) {
      < 20 => Icons.east_rounded,
      < 70 => Icons.north_east_rounded,
      <= 100 => Icons.north_rounded,
      _ => Icons.north_west_rounded,
    };
    return (icon, '扇叶 ${index + 1} · $deg° 方向');
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final radialCount = bindings.radialActions.length;
    final canAddMore = radialCount < VenireControlDialBindings.maxRadialSlots;
    final canRemove = radialCount > VenireControlDialBindings.minRadialSlots;
    final angles = computeVenireDialInwardAngles(radialCount);

    return VenireSurfaceCard(
      variant: VenireSurfaceVariant.tonal,
      borderRadius: BorderRadius.circular(24),
      padding: const EdgeInsets.all(16),
      pressFeedback: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              GlyphIcon(AppGlyphs.target, size: 18, color: scheme.primary),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (subtitle.isNotEmpty)
                      Text(
                        subtitle,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
              TextButton(onPressed: onReset, child: const Text('恢复默认')),
            ],
          ),
          const SizedBox(height: 12),
          VenireControlDialPreview<T>(
            bindings: bindings,
            actionSpecBuilder: actionSpecBuilder,
          ),
          const SizedBox(height: 8),
          SwitchListTile.adaptive(
            key: ValueKey('${keyPrefix}_use_dial_switch'),
            contentPadding: EdgeInsets.zero,
            dense: true,
            title: Text(
              useDialToggleLabel,
              style: textTheme.labelLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            subtitle: Text(
              useDialToggleSubtitle,
              style: textTheme.bodySmall?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
            value: _isDialEnabledOnPhone,
            onChanged: (enabled) {
              onChanged(
                bindings.copyWith(
                  placement: enabled
                      ? VenireControlDialPlacement.auto
                      : VenireControlDialPlacement.barBottomCenter,
                ),
              );
            },
          ),
          const SizedBox(height: 6),
          Text(
            '操控形态与停靠位置',
            style: textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final p in VenireControlDialPlacement.values)
                VenireSelectablePill(
                  key: ValueKey('${keyPrefix}_placement_${p.storageKey}'),
                  selected: bindings.placement == p,
                  label: p.shortLabel,
                  minHeight: 34,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  onTap: () => onChanged(bindings.copyWith(placement: p)),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            '操作条按钮显示模式',
            style: textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          ConnectedButtonGroup.singleSelect<ConnectedButtonDisplayMode>(
            key: ValueKey('${keyPrefix}_bar_display_mode'),
            size: ConnectedButtonSize.xs,
            height: 34,
            selected: bindings.barDisplayMode,
            options: const [
              ConnectedButtonOption(
                value: ConnectedButtonDisplayMode.expanded,
                icon: GlyphIcon(AppGlyphs.unfold, size: 15),
                label: Text('图标加文字'),
              ),
              ConnectedButtonOption(
                value: ConnectedButtonDisplayMode.iconOnly,
                icon: GlyphIcon(AppGlyphs.compress, size: 15),
                label: Text('只显示图标'),
              ),
              ConnectedButtonOption(
                value: ConnectedButtonDisplayMode.selectedLabel,
                icon: GlyphIcon(AppGlyphs.checkCircle, size: 15),
                label: Text('仅选中展开'),
              ),
            ],
            onChanged: (mode) =>
                onChanged(bindings.copyWith(barDisplayMode: mode)),
          ),
          const SizedBox(height: 14),
          Divider(
            height: 1,
            color: scheme.outlineVariant.withValues(alpha: 0.4),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: Text(
                  '按钮位置与动作绑定（$radialCount/${VenireControlDialBindings.maxRadialSlots}）',
                  style: textTheme.labelLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              FilledButton.tonalIcon(
                key: ValueKey('${keyPrefix}_add_slot'),
                onPressed: canAddMore ? _addSlot : null,
                icon: const GlyphIcon(AppGlyphs.add, size: 16),
                label: const Text('添加位置'),
                style: FilledButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '单击执行中心主动作；按住向对应角度滑动即可触发扇叶动作，可自由增删与调整按钮位置。',
            style: textTheme.bodySmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          _DialSlotBindingRow<T>(
            icon: Icons.touch_app_rounded,
            label: '单击轮盘（中心）',
            value: bindings.tapAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(tapAction: a)),
          ),
          for (var i = 0; i < radialCount; i++)
            () {
              final (icon, label) = _slotMeta(i, angles);
              return _DialSlotBindingRow<T>(
                key: ValueKey('${keyPrefix}_slot_$i'),
                icon: icon,
                label: label,
                value: bindings.radialActions[i],
                availableActions: availableActions,
                actionSpecBuilder: actionSpecBuilder,
                onChanged: (a) => _updateSlot(i, a),
                onMoveUp: i > 0 ? () => _moveSlot(i, -1) : null,
                onMoveDown: i < radialCount - 1 ? () => _moveSlot(i, 1) : null,
                onRemove: canRemove ? () => _removeSlot(i) : null,
              );
            }(),
          if (showTuningControls) ...[
            const SizedBox(height: 12),
            Divider(
              height: 1,
              color: scheme.outlineVariant.withValues(alpha: 0.4),
            ),
            const SizedBox(height: 12),
            Text(
              '轮盘手感与尺寸',
              style: textTheme.labelLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            _DialSliderRow(
              label: '扇叶展开半径',
              valueLabel: '${bindings.radius.round()} dp',
              value: bindings.radius.clamp(72.0, 128.0),
              min: 72.0,
              max: 128.0,
              divisions: 14,
              onChanged: (v) => onChanged(bindings.copyWith(radius: v)),
            ),
            _DialSliderRow(
              label: '扇叶按钮尺寸',
              valueLabel: '${bindings.buttonSize.round()} dp',
              value: bindings.buttonSize.clamp(42.0, 64.0),
              min: 42.0,
              max: 64.0,
              divisions: 11,
              onChanged: (v) => onChanged(bindings.copyWith(buttonSize: v)),
            ),
            _DialSliderRow(
              label: '按住触发延迟',
              valueLabel: '${bindings.longPressDelayMs} ms',
              value: bindings.longPressDelayMs.clamp(80, 320).toDouble(),
              min: 80.0,
              max: 320.0,
              divisions: 12,
              onChanged: (v) =>
                  onChanged(bindings.copyWith(longPressDelayMs: v.round())),
            ),
            SwitchListTile.adaptive(
              contentPadding: EdgeInsets.zero,
              dense: true,
              title: const Text('触觉反馈'),
              subtitle: const Text('展开轮盘、切换扇叶或触发动作时震动提示'),
              value: bindings.hapticsEnabled,
              onChanged: (v) => onChanged(bindings.copyWith(hapticsEnabled: v)),
            ),
          ],
        ],
      ),
    );
  }
}

class _DialSlotBindingRow<T> extends StatelessWidget {
  const _DialSlotBindingRow({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
    required this.availableActions,
    required this.actionSpecBuilder,
    required this.onChanged,
    this.onMoveUp,
    this.onMoveDown,
    this.onRemove,
  });

  final IconData icon;
  final String label;
  final T value;
  final List<T> availableActions;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<T> onChanged;
  final VoidCallback? onMoveUp;
  final VoidCallback? onMoveDown;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final currentSpec = actionSpecBuilder(value);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          VenireAutoGlyphIcon.fromIconData(icon, size: 17, color: scheme.onSurfaceVariant),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          if (onMoveUp != null || onMoveDown != null) ...[
            IconButton(
              tooltip: '上移位置',
              onPressed: onMoveUp,
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              iconSize: 16,
              icon: const GlyphIcon(AppGlyphs.chevronUp),
            ),
            IconButton(
              tooltip: '下移位置',
              onPressed: onMoveDown,
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              iconSize: 16,
              icon: const GlyphIcon(AppGlyphs.chevronDown),
            ),
          ],
          Builder(
            builder: (pillContext) => VenireInteractiveSurface(
              radius: VenireShapes.full,
              pressedRadius: VenireShapes.small,
              color: currentSpec.isNone
                  ? scheme.surfaceContainerHigh
                  : scheme.secondaryContainer.withValues(alpha: 0.72),
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              onTap: () {
                Rect? anchorOf() {
                  final box = pillContext.findRenderObject() as RenderBox?;
                  if (box == null || !box.hasSize || !box.attached) return null;
                  return box.localToGlobal(Offset.zero) & box.size;
                }

                showVenireAnchoredMenu(
                  context: pillContext,
                  anchorOf: anchorOf,
                  items: [
                    for (final action in availableActions)
                      () {
                        final spec = actionSpecBuilder(action);
                        return VenireMoreMenuItem(
                          label: spec.label,
                          icon: spec.icon,
                          checked: action == value ? true : null,
                          onPressed: () => onChanged(action),
                        );
                      }(),
                  ],
                );
              },
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  VenireAutoGlyphIcon.fromIconData(currentSpec.icon, size: 15, color: currentSpec.isNone
                        ? scheme.onSurfaceVariant
                        : scheme.onSecondaryContainer),
                  const SizedBox(width: 6),
                  Text(
                    currentSpec.label,
                    style: textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: currentSpec.isNone
                          ? scheme.onSurfaceVariant
                          : scheme.onSecondaryContainer,
                    ),
                  ),
                  const SizedBox(width: 2),
                  GlyphIcon(AppGlyphs.caretDown, size: 16, color: scheme.onSurfaceVariant),
                ],
              ),
            ),
          ),
          if (onRemove != null) ...[
            const SizedBox(width: 2),
            IconButton(
              tooltip: '移除该扇叶位置',
              onPressed: onRemove,
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              iconSize: 16,
              color: scheme.onSurfaceVariant,
              icon: const GlyphIcon(AppGlyphs.close),
            ),
          ],
        ],
      ),
    );
  }
}

class _DialSliderRow extends StatelessWidget {
  const _DialSliderRow({
    required this.label,
    required this.valueLabel,
    required this.value,
    required this.min,
    required this.max,
    required this.divisions,
    required this.onChanged,
  });

  final String label;
  final String valueLabel;
  final double value;
  final double min;
  final double max;
  final int divisions;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                label,
                style: textTheme.bodySmall?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            Text(
              valueLabel,
              style: textTheme.labelSmall?.copyWith(
                color: scheme.primary,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            trackHeight: 4,
            thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
            overlayShape: const RoundSliderOverlayShape(overlayRadius: 14),
          ),
          child: Slider.adaptive(
            value: value,
            min: min,
            max: max,
            divisions: divisions,
            onChanged: onChanged,
          ),
        ),
      ],
    );
  }
}
