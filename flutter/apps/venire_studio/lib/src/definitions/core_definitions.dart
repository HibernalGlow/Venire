import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../studio_models.dart';

/// Venire Studio 首批核心组件定义注册表（覆盖全部 5 个分类）。
final List<VenirePlaygroundDefinition<dynamic>> kVenireStudioDefinitions = [
  const M3EButtonDefinition(),
  const M3ESwitchDefinition(),
  const M3ESliderDefinition(),
  const M3ESelectionControlsDefinition(),
  const M3ECardDefinition(),
  const VenireFloatingNavDefinition(),
  const M3EProgressDefinition(),
];

// ---------------------------------------------------------------------------
// 1. Do — M3EButton
// ---------------------------------------------------------------------------

@immutable
class M3EButtonConfig {
  const M3EButtonConfig({
    this.style = M3EButtonStyle.filled,
    this.shape = M3EButtonShape.round,
    this.size = M3EButtonSize.md,
    this.toggleable = false,
  });

  final M3EButtonStyle style;
  final M3EButtonShape shape;
  final M3EButtonSize size;
  final bool toggleable;

  M3EButtonConfig copyWith({
    M3EButtonStyle? style,
    M3EButtonShape? shape,
    M3EButtonSize? size,
    bool? toggleable,
  }) => M3EButtonConfig(
    style: style ?? this.style,
    shape: shape ?? this.shape,
    size: size ?? this.size,
    toggleable: toggleable ?? this.toggleable,
  );
}

final class M3EButtonDefinition
    extends VenirePlaygroundDefinition<M3EButtonConfig> {
  const M3EButtonDefinition();

  @override
  String get id => 'do.m3e_button';

  @override
  String get name => 'M3EButton';

  @override
  String get subtitle => '弹簧按压反馈、圆角形变与 5 种视觉样式按钮';

  @override
  VenireStudioCategory get category => VenireStudioCategory.doActions;

  @override
  M3EButtonConfig get initialConfig => const M3EButtonConfig();

  @override
  List<VenireControl<M3EButtonConfig>> controlsFor(M3EButtonConfig config) => [
    VenireChoiceControl<M3EButtonConfig, M3EButtonStyle>(
      id: 'style',
      label: '样式 (style)',
      options: const [
        VenireChoiceOption(value: M3EButtonStyle.filled, label: 'Filled'),
        VenireChoiceOption(value: M3EButtonStyle.tonal, label: 'Tonal'),
        VenireChoiceOption(value: M3EButtonStyle.outlined, label: 'Outlined'),
        VenireChoiceOption(value: M3EButtonStyle.elevated, label: 'Elevated'),
        VenireChoiceOption(value: M3EButtonStyle.text, label: 'Text'),
      ],
      getValue: (c) => c.style,
      setValue: (c, v) => c.copyWith(style: v),
    ),
    VenireChoiceControl<M3EButtonConfig, M3EButtonShape>(
      id: 'shape',
      label: '形状 (shape)',
      options: const [
        VenireChoiceOption(value: M3EButtonShape.round, label: 'Round'),
        VenireChoiceOption(value: M3EButtonShape.square, label: 'Square'),
      ],
      getValue: (c) => c.shape,
      setValue: (c, v) => c.copyWith(shape: v),
    ),
    VenireChoiceControl<M3EButtonConfig, M3EButtonSize>(
      id: 'size',
      label: '尺寸 (size)',
      options: const [
        VenireChoiceOption(value: M3EButtonSize.xs, label: 'XS'),
        VenireChoiceOption(value: M3EButtonSize.sm, label: 'SM'),
        VenireChoiceOption(value: M3EButtonSize.md, label: 'MD'),
        VenireChoiceOption(value: M3EButtonSize.lg, label: 'LG'),
        VenireChoiceOption(value: M3EButtonSize.xl, label: 'XL'),
      ],
      getValue: (c) => c.size,
      setValue: (c, v) => c.copyWith(size: v),
    ),
    VenireBoolControl<M3EButtonConfig>(
      id: 'toggleable',
      label: '切换选中态 (isSelected)',
      getValue: (c) => c.toggleable,
      setValue: (c, v) => c.copyWith(toggleable: v),
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3EButtonConfig config,
    ValueChanged<M3EButtonConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final selected = config.toggleable || interactionState.isSelected;
    final content = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (composition.hasLeading) ...[
          const Icon(Icons.auto_awesome_rounded, size: 18),
          const SizedBox(width: 8),
        ],
        const Text('保存更改'),
        if (composition.hasTrailing) ...[
          const SizedBox(width: 8),
          const Icon(Icons.arrow_forward_rounded, size: 16),
        ],
      ],
    );

    return M3EButton(
      style: config.style,
      shape: config.shape,
      size: config.size,
      isSelected: selected,
      onPressed: interactionState.isDisabled
          ? null
          : () => onConfigChanged(
              config.copyWith(toggleable: !config.toggleable),
            ),
      child: content,
    );
  }

  @override
  String generateCode(
    M3EButtonConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final selected = config.toggleable || interactionState.isSelected;
    final sizeName = switch (config.size) {
      M3EButtonSize.xs => 'M3EButtonSize.xs',
      M3EButtonSize.sm => 'M3EButtonSize.sm',
      M3EButtonSize.lg => 'M3EButtonSize.lg',
      M3EButtonSize.xl => 'M3EButtonSize.xl',
      _ => 'M3EButtonSize.md',
    };
    return '''M3EButton(
  style: ${config.style},
  shape: ${config.shape},
  size: $sizeName,
  isSelected: $selected,
  onPressed: ${interactionState.isDisabled ? 'null' : '() {}'},
  child: ${composition == VenireCompositionPreset.minimal ? "const Text('保存更改')" : "const Row(mainAxisSize: MainAxisSize.min, children: [Icon(Icons.auto_awesome_rounded, size: 18), SizedBox(width: 8), Text('保存更改')])"},
)''';
  }
}

// ---------------------------------------------------------------------------
// 2. Pick — M3ESwitch & VenireSwitchListTile
// ---------------------------------------------------------------------------

@immutable
class M3ESwitchConfig {
  const M3ESwitchConfig({this.checked = true, this.asListTile = true});

  final bool checked;
  final bool asListTile;

  M3ESwitchConfig copyWith({bool? checked, bool? asListTile}) =>
      M3ESwitchConfig(
        checked: checked ?? this.checked,
        asListTile: asListTile ?? this.asListTile,
      );
}

final class M3ESwitchDefinition
    extends VenirePlaygroundDefinition<M3ESwitchConfig> {
  const M3ESwitchDefinition();

  @override
  String get id => 'pick.m3e_switch';

  @override
  String get name => 'M3ESwitch / SwitchListTile';

  @override
  String get subtitle => 'Expressive 弹簧开关与 Venire 列表开关项';

  @override
  VenireStudioCategory get category => VenireStudioCategory.pick;

  @override
  VenirePreviewSlot get previewSlot => VenirePreviewSlot.listSurface;

  @override
  M3ESwitchConfig get initialConfig => const M3ESwitchConfig();

  @override
  List<VenireControl<M3ESwitchConfig>> controlsFor(M3ESwitchConfig config) => [
    VenireBoolControl<M3ESwitchConfig>(
      id: 'checked',
      label: '开启状态 (value)',
      getValue: (c) => c.checked,
      setValue: (c, v) => c.copyWith(checked: v),
    ),
    VenireBoolControl<M3ESwitchConfig>(
      id: 'asListTile',
      label: '以 VenireSwitchListTile 展示',
      getValue: (c) => c.asListTile,
      setValue: (c, v) => c.copyWith(asListTile: v),
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3ESwitchConfig config,
    ValueChanged<M3ESwitchConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final value = config.checked || interactionState.isSelected;
    final onChanged = interactionState.isDisabled
        ? null
        : (bool next) => onConfigChanged(config.copyWith(checked: next));
    if (!config.asListTile) {
      return M3ESwitch(
        value: value,
        onChanged: onChanged,
        semanticLabel: '免翻直连模式',
      );
    }
    return VenireSwitchListTile(
      secondary: composition.hasLeading ? const Icon(Icons.bolt_rounded) : null,
      title: const Text('免翻直连模式'),
      subtitle: composition.hasTrailing
          ? const Text('仅对 Pixiv 官方域名启用直连回退')
          : null,
      value: value,
      onChanged: onChanged,
      semanticLabel: '免翻直连模式',
    );
  }

  @override
  String generateCode(
    M3ESwitchConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final value = config.checked || interactionState.isSelected;
    if (!config.asListTile) {
      return '''M3ESwitch(
  value: $value,
  onChanged: ${interactionState.isDisabled ? 'null' : '(v) => setState(() => enabled = v)'},
  semanticLabel: '免翻直连模式',
)''';
    }
    return '''VenireSwitchListTile(
  ${composition.hasLeading ? 'secondary: const Icon(Icons.bolt_rounded),\n  ' : ''}title: const Text('免翻直连模式'),
  ${composition.hasTrailing ? "subtitle: const Text('仅对 Pixiv 官方域名启用直连回退'),\n  " : ''}value: $value,
  onChanged: ${interactionState.isDisabled ? 'null' : '(v) => setState(() => enabled = v)'},
)''';
  }
}

// ---------------------------------------------------------------------------
// 3. Pick — M3ESlider
// ---------------------------------------------------------------------------

@immutable
class M3ESliderConfig {
  const M3ESliderConfig({
    this.value = 0.6,
    this.discrete = true,
    this.size = M3ESliderSize.m,
  });

  final double value;
  final bool discrete;
  final M3ESliderSize size;

  M3ESliderConfig copyWith({
    double? value,
    bool? discrete,
    M3ESliderSize? size,
  }) => M3ESliderConfig(
    value: value ?? this.value,
    discrete: discrete ?? this.discrete,
    size: size ?? this.size,
  );
}

final class M3ESliderDefinition
    extends VenirePlaygroundDefinition<M3ESliderConfig> {
  const M3ESliderDefinition();

  @override
  String get id => 'pick.m3e_slider';

  @override
  String get name => 'M3ESlider';

  @override
  String get subtitle => '多尺寸轨道、离散刻度与 Expressive 竖条滑块手柄';

  @override
  VenireStudioCategory get category => VenireStudioCategory.pick;

  @override
  M3ESliderConfig get initialConfig => const M3ESliderConfig();

  @override
  List<VenireControl<M3ESliderConfig>> controlsFor(M3ESliderConfig config) => [
    VenireChoiceControl<M3ESliderConfig, M3ESliderSize>(
      id: 'size',
      label: '轨道尺寸 (size)',
      options: const [
        VenireChoiceOption(value: M3ESliderSize.xs, label: 'XS'),
        VenireChoiceOption(value: M3ESliderSize.s, label: 'S'),
        VenireChoiceOption(value: M3ESliderSize.m, label: 'M'),
        VenireChoiceOption(value: M3ESliderSize.l, label: 'L'),
        VenireChoiceOption(value: M3ESliderSize.xl, label: 'XL'),
      ],
      getValue: (c) => c.size,
      setValue: (c, v) => c.copyWith(size: v),
    ),
    VenireBoolControl<M3ESliderConfig>(
      id: 'discrete',
      label: '离散刻度 (divisions: 10)',
      getValue: (c) => c.discrete,
      setValue: (c, v) => c.copyWith(discrete: v),
    ),
    VenireSliderControl<M3ESliderConfig>(
      id: 'value',
      label: '当前值 (value)',
      min: 0.0,
      max: 1.0,
      divisions: 20,
      getValue: (c) => c.value,
      setValue: (c, v) => c.copyWith(value: v),
      formatValue: (v) => '${(v * 100).round()}%',
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3ESliderConfig config,
    ValueChanged<M3ESliderConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 360),
      child: Row(
        children: [
          if (composition.hasLeading) ...[
            const Icon(Icons.volume_down_rounded),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: M3ESlider(
              value: config.value,
              size: config.size,
              divisions: config.discrete ? 10 : null,
              onChanged: interactionState.isDisabled
                  ? null
                  : (v) => onConfigChanged(config.copyWith(value: v)),
            ),
          ),
          if (composition.hasTrailing) ...[
            const SizedBox(width: 8),
            Text('${(config.value * 100).round()}%'),
          ],
        ],
      ),
    );
  }

  @override
  String generateCode(
    M3ESliderConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return '''M3ESlider(
  value: ${config.value.toStringAsFixed(2)},
  size: ${config.size},
  ${config.discrete ? 'divisions: 10,\n  ' : ''}onChanged: ${interactionState.isDisabled ? 'null' : '(v) => setState(() => value = v)'},
)''';
  }
}

// ---------------------------------------------------------------------------
// 4. Pick — M3ECheckbox & M3ERadio
// ---------------------------------------------------------------------------

@immutable
class M3ESelectionConfig {
  const M3ESelectionConfig({
    this.checked = true,
    this.radioValue = 'auto',
  });

  final bool checked;
  final String radioValue;

  M3ESelectionConfig copyWith({bool? checked, String? radioValue}) =>
      M3ESelectionConfig(
        checked: checked ?? this.checked,
        radioValue: radioValue ?? this.radioValue,
      );
}

final class M3ESelectionControlsDefinition
    extends VenirePlaygroundDefinition<M3ESelectionConfig> {
  const M3ESelectionControlsDefinition();

  @override
  String get id => 'pick.m3e_selection';

  @override
  String get name => 'M3ECheckbox & M3ERadio';

  @override
  String get subtitle => '复选框与单选框组合（对齐网络设置与直连测试）';

  @override
  VenireStudioCategory get category => VenireStudioCategory.pick;

  @override
  VenirePreviewSlot get previewSlot => VenirePreviewSlot.listSurface;

  @override
  M3ESelectionConfig get initialConfig => const M3ESelectionConfig();

  @override
  List<VenireControl<M3ESelectionConfig>> controlsFor(
    M3ESelectionConfig config,
  ) => [
    VenireBoolControl<M3ESelectionConfig>(
      id: 'checked',
      label: '复选框已勾选',
      getValue: (c) => c.checked,
      setValue: (c, v) => c.copyWith(checked: v),
    ),
    VenireChoiceControl<M3ESelectionConfig, String>(
      id: 'radio',
      label: '单选当前项',
      options: const [
        VenireChoiceOption(value: 'auto', label: '自动选择'),
        VenireChoiceOption(value: 'ech', label: 'ECH 加密'),
        VenireChoiceOption(value: 'quic', label: 'QUIC'),
      ],
      getValue: (c) => c.radioValue,
      setValue: (c, v) => c.copyWith(radioValue: v),
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3ESelectionConfig config,
    ValueChanged<M3ESelectionConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final disabled = interactionState.isDisabled;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        M3ECheckbox(
          value: config.checked,
          label: composition == VenireCompositionPreset.minimal
              ? null
              : const Text('允许无 SNI 图片回退'),
          onChanged: disabled
              ? null
              : (v) => onConfigChanged(config.copyWith(checked: v ?? false)),
        ),
        const SizedBox(height: 12),
        for (final opt in const [
          ('auto', '自动选择'),
          ('ech', 'ECH 加密'),
          ('quic', 'QUIC'),
        ])
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              M3ERadio<String>(
                value: opt.$1,
                groupValue: config.radioValue,
                onChanged: disabled
                    ? null
                    : (v) => onConfigChanged(
                        config.copyWith(radioValue: v ?? opt.$1),
                      ),
              ),
              if (composition != VenireCompositionPreset.minimal) Text(opt.$2),
            ],
          ),
      ],
    );
  }

  @override
  String generateCode(
    M3ESelectionConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return '''M3ECheckbox(
  value: ${config.checked},
  label: const Text('允许无 SNI 图片回退'),
  onChanged: ${interactionState.isDisabled ? 'null' : '(v) => setState(() => checked = v ?? false)'},
);

M3ERadio<String>(
  value: '${config.radioValue}',
  groupValue: selectedMode,
  onChanged: ${interactionState.isDisabled ? 'null' : '(v) => setState(() => selectedMode = v!)'},
);''';
  }
}

// ---------------------------------------------------------------------------
// 5. View — M3ECard
// ---------------------------------------------------------------------------

@immutable
class M3ECardConfig {
  const M3ECardConfig({
    this.variant = M3ECardVariant.filled,
    this.radius = 20.0,
  });

  final M3ECardVariant variant;
  final double radius;

  M3ECardConfig copyWith({M3ECardVariant? variant, double? radius}) =>
      M3ECardConfig(
        variant: variant ?? this.variant,
        radius: radius ?? this.radius,
      );
}

final class M3ECardDefinition
    extends VenirePlaygroundDefinition<M3ECardConfig> {
  const M3ECardDefinition();

  @override
  String get id => 'view.m3e_card';

  @override
  String get name => 'M3ECard';

  @override
  String get subtitle => '无边框色调分层容器卡片（Filled / Elevated / Outlined）';

  @override
  VenireStudioCategory get category => VenireStudioCategory.view;

  @override
  M3ECardConfig get initialConfig => const M3ECardConfig();

  @override
  List<VenireControl<M3ECardConfig>> controlsFor(M3ECardConfig config) => [
    VenireChoiceControl<M3ECardConfig, M3ECardVariant>(
      id: 'variant',
      label: '变体 (variant)',
      options: const [
        VenireChoiceOption(value: M3ECardVariant.filled, label: 'Filled'),
        VenireChoiceOption(value: M3ECardVariant.elevated, label: 'Elevated'),
        VenireChoiceOption(value: M3ECardVariant.outlined, label: 'Outlined'),
      ],
      getValue: (c) => c.variant,
      setValue: (c, v) => c.copyWith(variant: v),
    ),
    VenireSliderControl<M3ECardConfig>(
      id: 'radius',
      label: '圆角半径 (borderRadius)',
      min: 8,
      max: 32,
      divisions: 12,
      getValue: (c) => c.radius,
      setValue: (c, v) => c.copyWith(radius: v),
      formatValue: (v) => '${v.round()} dp',
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3ECardConfig config,
    ValueChanged<M3ECardConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final scheme = Theme.of(context).colorScheme;
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 340),
      child: M3ECard(
        variant: config.variant,
        borderRadius: BorderRadius.circular(config.radius),
        padding: const EdgeInsets.all(16),
        onPressed: interactionState.isDisabled ? null : () {},
        child: Row(
          children: [
            if (composition.hasLeading) ...[
              M3EShapeContainer(
                kind: M3EShapeKind.clover4Leaf,
                width: 40,
                height: 40,
                color: scheme.primaryContainer,
                child: Icon(
                  Icons.palette_rounded,
                  size: 20,
                  color: scheme.onPrimaryContainer,
                ),
              ),
              const SizedBox(width: 12),
            ],
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '抚云间 · 主题卡片',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  if (composition.hasTrailing) ...[
                    const SizedBox(height: 4),
                    Text(
                      '基于 VenireDesignTokens 与 M3ETheme 统一渲染',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            if (composition.hasTrailing)
              const Icon(Icons.chevron_right_rounded),
          ],
        ),
      ),
    );
  }

  @override
  String generateCode(
    M3ECardConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return '''M3ECard(
  variant: ${config.variant},
  borderRadius: BorderRadius.circular(${config.radius.round()}),
  padding: const EdgeInsets.all(16),
  onPressed: ${interactionState.isDisabled ? 'null' : '() {}'},
  child: const Text('抚云间 · 主题卡片'),
)''';
  }
}

// ---------------------------------------------------------------------------
// 6. Nav — VenireFloatingNavigation
// ---------------------------------------------------------------------------

@immutable
class VenireFloatingNavConfig {
  const VenireFloatingNavConfig({
    this.selectedIndex = 0,
    this.itemCount = 4,
    this.reduceMotion = false,
  });

  final int selectedIndex;
  final int itemCount;
  final bool reduceMotion;

  VenireFloatingNavConfig copyWith({
    int? selectedIndex,
    int? itemCount,
    bool? reduceMotion,
  }) => VenireFloatingNavConfig(
    selectedIndex: selectedIndex ?? this.selectedIndex,
    itemCount: itemCount ?? this.itemCount,
    reduceMotion: reduceMotion ?? this.reduceMotion,
  );
}

final class VenireFloatingNavDefinition
    extends VenirePlaygroundDefinition<VenireFloatingNavConfig> {
  const VenireFloatingNavDefinition();

  @override
  String get id => 'nav.floating_navigation';

  @override
  String get name => 'VenireFloatingNavigation';

  @override
  String get subtitle => '悬浮药丸底栏（真实置于页面底部槽位预览）';

  @override
  VenireStudioCategory get category => VenireStudioCategory.nav;

  @override
  VenirePreviewSlot get previewSlot => VenirePreviewSlot.bottomNav;

  @override
  VenireFloatingNavConfig get initialConfig => const VenireFloatingNavConfig();

  @override
  List<VenireControl<VenireFloatingNavConfig>> controlsFor(
    VenireFloatingNavConfig config,
  ) => [
    VenireChoiceControl<VenireFloatingNavConfig, int>(
      id: 'itemCount',
      label: '导航项数量',
      options: const [
        VenireChoiceOption(value: 3, label: '3 项'),
        VenireChoiceOption(value: 4, label: '4 项'),
        VenireChoiceOption(value: 5, label: '5 项'),
      ],
      getValue: (c) => c.itemCount,
      setValue: (c, v) => c.copyWith(
        itemCount: v,
        selectedIndex: c.selectedIndex.clamp(0, v - 1),
      ),
    ),
    VenireBoolControl<VenireFloatingNavConfig>(
      id: 'reduceMotion',
      label: '减少动态效果 (reduceMotion)',
      getValue: (c) => c.reduceMotion,
      setValue: (c, v) => c.copyWith(reduceMotion: v),
    ),
  ];

  static const _allDestinations = [
    VenireFloatingDestination(
      label: '推荐',
      icon: Icon(Icons.auto_awesome_outlined),
      selectedIcon: Icon(Icons.auto_awesome_rounded),
    ),
    VenireFloatingDestination(
      label: '发现',
      icon: Icon(Icons.grid_view_outlined),
      selectedIcon: Icon(Icons.grid_view_rounded),
    ),
    VenireFloatingDestination(
      label: '动态',
      icon: Icon(Icons.view_day_outlined),
      selectedIcon: Icon(Icons.view_day_rounded),
    ),
    VenireFloatingDestination(
      label: '我的',
      icon: Icon(Icons.person_outline_rounded),
      selectedIcon: Icon(Icons.person_rounded),
    ),
    VenireFloatingDestination(
      label: '设置',
      icon: Icon(Icons.settings_outlined),
      selectedIcon: Icon(Icons.settings_rounded),
    ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    VenireFloatingNavConfig config,
    ValueChanged<VenireFloatingNavConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return VenireFloatingNavigation(
      destinations: _allDestinations.take(config.itemCount).toList(),
      selectedIndex: config.selectedIndex.clamp(0, config.itemCount - 1),
      reduceMotion: config.reduceMotion,
      onDestinationSelected: (idx) {
        if (!interactionState.isDisabled) {
          onConfigChanged(config.copyWith(selectedIndex: idx));
        }
      },
    );
  }

  @override
  String generateCode(
    VenireFloatingNavConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    return '''VenireFloatingNavigation(
  selectedIndex: ${config.selectedIndex},
  reduceMotion: ${config.reduceMotion},
  onDestinationSelected: (idx) => setState(() => activeIndex = idx),
  destinations: destinations.take(${config.itemCount}).toList(),
)''';
  }
}

// ---------------------------------------------------------------------------
// 7. Feedback — M3EProgressIndicator & M3ELoadingIndicator
// ---------------------------------------------------------------------------

enum M3EProgressStyleKind {
  linear('Linear'),
  linearWavy('Linear Wavy'),
  circular('Circular'),
  loading('Loading Morph');

  const M3EProgressStyleKind(this.label);
  final String label;
}

@immutable
class M3EProgressConfig {
  const M3EProgressConfig({
    this.kind = M3EProgressStyleKind.linearWavy,
    this.indeterminate = false,
    this.value = 0.65,
    this.containedLoading = false,
  });

  final M3EProgressStyleKind kind;
  final bool indeterminate;
  final double value;
  final bool containedLoading;

  M3EProgressConfig copyWith({
    M3EProgressStyleKind? kind,
    bool? indeterminate,
    double? value,
    bool? containedLoading,
  }) => M3EProgressConfig(
    kind: kind ?? this.kind,
    indeterminate: indeterminate ?? this.indeterminate,
    value: value ?? this.value,
    containedLoading: containedLoading ?? this.containedLoading,
  );
}

final class M3EProgressDefinition
    extends VenirePlaygroundDefinition<M3EProgressConfig> {
  const M3EProgressDefinition();

  @override
  String get id => 'feedback.m3e_progress';

  @override
  String get name => 'M3EProgress / Loading';

  @override
  String get subtitle => '线性/波浪进度条、环形进度与多边形形变加载指示器';

  @override
  VenireStudioCategory get category => VenireStudioCategory.feedback;

  @override
  M3EProgressConfig get initialConfig => const M3EProgressConfig();

  @override
  List<VenireControl<M3EProgressConfig>> controlsFor(
    M3EProgressConfig config,
  ) => [
    VenireChoiceControl<M3EProgressConfig, M3EProgressStyleKind>(
      id: 'kind',
      label: '样式变体',
      options: [
        for (final k in M3EProgressStyleKind.values)
          VenireChoiceOption(value: k, label: k.label),
      ],
      getValue: (c) => c.kind,
      setValue: (c, v) => c.copyWith(kind: v),
    ),
    if (config.kind != M3EProgressStyleKind.loading) ...[
      VenireBoolControl<M3EProgressConfig>(
        id: 'indeterminate',
        label: '不定态动画 (value: null)',
        getValue: (c) => c.indeterminate,
        setValue: (c, v) => c.copyWith(indeterminate: v),
      ),
      if (!config.indeterminate)
        VenireSliderControl<M3EProgressConfig>(
          id: 'value',
          label: '进度值 (value)',
          min: 0.0,
          max: 1.0,
          divisions: 20,
          getValue: (c) => c.value,
          setValue: (c, v) => c.copyWith(value: v),
          formatValue: (v) => '${(v * 100).round()}%',
        ),
    ] else
      VenireBoolControl<M3EProgressConfig>(
        id: 'containedLoading',
        label: '容器态 (contained)',
        getValue: (c) => c.containedLoading,
        setValue: (c, v) => c.copyWith(containedLoading: v),
      ),
  ];

  @override
  Widget buildPreview(
    BuildContext context,
    M3EProgressConfig config,
    ValueChanged<M3EProgressConfig> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final effectiveValue = config.indeterminate ? null : config.value;
    return switch (config.kind) {
      M3EProgressStyleKind.linear => SizedBox(
        width: 280,
        child: M3EProgressIndicator.linear(value: effectiveValue),
      ),
      M3EProgressStyleKind.linearWavy => SizedBox(
        width: 280,
        child: M3EProgressIndicator.linearWavy(value: effectiveValue),
      ),
      M3EProgressStyleKind.circular => M3EProgressIndicator.circular(
        value: effectiveValue,
      ),
      M3EProgressStyleKind.loading => M3ELoadingIndicator(
        variant: config.containedLoading
            ? M3ELoadingIndicatorVariant.contained
            : M3ELoadingIndicatorVariant.defaultStyle,
        size: 56,
      ),
    };
  }

  @override
  String generateCode(
    M3EProgressConfig config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  ) {
    final valueArg = config.indeterminate
        ? ''
        : 'value: ${config.value.toStringAsFixed(2)}';
    return switch (config.kind) {
      M3EProgressStyleKind.linear => 'M3EProgressIndicator.linear($valueArg)',
      M3EProgressStyleKind.linearWavy =>
        'M3EProgressIndicator.linearWavy($valueArg)',
      M3EProgressStyleKind.circular =>
        'M3EProgressIndicator.circular($valueArg)',
      M3EProgressStyleKind.loading =>
        'M3ELoadingIndicator(\n  variant: ${config.containedLoading ? 'M3ELoadingIndicatorVariant.contained' : 'M3ELoadingIndicatorVariant.defaultStyle'},\n  size: 56,\n)',
    };
  }
}
