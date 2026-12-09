part of 'venire_control_dial.dart';

/// 公共 M3E 轮盘自定义卡片（同时支持嵌入设置页与业务模块浮窗，内置实时预览、位置、手感参数与 5 槽位绑定）。
class VenireControlDialCustomizerCard<T> extends StatelessWidget {
  const VenireControlDialCustomizerCard({
    super.key,
    required this.bindings,
    required this.availableActions,
    required this.actionSpecBuilder,
    required this.onChanged,
    required this.onReset,
    this.title = '悬浮轮盘与操控自定义',
    this.subtitle = '自定义轮盘停靠位置、展开手感与 5 个方向手势槽位',
    this.keyPrefix = 'venire_dial',
    this.showTuningControls = true,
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

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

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
              Icon(
                Icons.track_changes_rounded,
                size: 18,
                color: scheme.primary,
              ),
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
          const SizedBox(height: 14),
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
          const SizedBox(height: 14),
          Divider(
            height: 1,
            color: scheme.outlineVariant.withValues(alpha: 0.4),
          ),
          const SizedBox(height: 12),
          Text(
            '轮盘方向与动作绑定',
            style: textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            '单击执行主动作；按住轮盘向横向 / 45° 斜向 / 向上滑动触发扇叶动作，桌面端默认自动展开为底栏。',
            style: textTheme.bodySmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          _DialSlotBindingRow<T>(
            icon: Icons.touch_app_rounded,
            label: '单击轮盘',
            value: bindings.tapAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(tapAction: a)),
          ),
          _DialSlotBindingRow<T>(
            icon: Icons.east_rounded,
            label: '平行横向（0°）',
            value: bindings.horizontalAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(horizontalAction: a)),
          ),
          _DialSlotBindingRow<T>(
            icon: Icons.north_east_rounded,
            label: '45° 斜向中间',
            value: bindings.diagonalAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(diagonalAction: a)),
          ),
          _DialSlotBindingRow<T>(
            icon: Icons.north_rounded,
            label: '轮盘向上（90°）',
            value: bindings.upAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(upAction: a)),
          ),
          _DialSlotBindingRow<T>(
            icon: Icons.extension_rounded,
            label: '扩展扇叶',
            value: bindings.extraAction,
            availableActions: availableActions,
            actionSpecBuilder: actionSpecBuilder,
            onChanged: (a) => onChanged(bindings.copyWith(extraAction: a)),
          ),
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
    required this.icon,
    required this.label,
    required this.value,
    required this.availableActions,
    required this.actionSpecBuilder,
    required this.onChanged,
  });

  final IconData icon;
  final String label;
  final T value;
  final List<T> availableActions;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final currentSpec = actionSpecBuilder(value);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(icon, size: 17, color: scheme.onSurfaceVariant),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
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
                  Icon(
                    currentSpec.icon,
                    size: 15,
                    color: currentSpec.isNone
                        ? scheme.onSurfaceVariant
                        : scheme.onSecondaryContainer,
                  ),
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
                  Icon(
                    Icons.arrow_drop_down_rounded,
                    size: 16,
                    color: scheme.onSurfaceVariant,
                  ),
                ],
              ),
            ),
          ),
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
