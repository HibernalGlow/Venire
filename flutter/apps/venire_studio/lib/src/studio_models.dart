import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 与 Material 3 Expressive 官方目录对齐的 5 大组件分类。
enum VenireStudioCategory {
  doActions('Do', '动作与按钮', Icons.touch_app_rounded),
  pick('Pick', '选择与滑块', Icons.tune_rounded),
  view('View', '容器与卡片', Icons.dashboard_rounded),
  nav('Nav', '导航与栏位', Icons.explore_rounded),
  feedback('Feedback', '进度与反馈', Icons.hourglass_top_rounded);

  const VenireStudioCategory(this.shortName, this.label, this.icon);

  final String shortName;
  final String label;
  final IconData icon;
}

/// 真实使用场景槽位（避免所有组件都孤立放在白屏中央）。
enum VenirePreviewSlot {
  center,
  topBar,
  bottomNav,
  listSurface,
  fabCorner,
}

/// State Inspector：检查组件的交互态。
enum VenireInteractionState {
  normal('默认'),
  hovered('Hover'),
  pressed('Pressed'),
  focused('Focused'),
  selected('Selected'),
  disabled('Disabled');

  const VenireInteractionState(this.label);

  final String label;

  bool get isDisabled => this == VenireInteractionState.disabled;
  bool get isSelected => this == VenireInteractionState.selected;
}

/// Composition Inspector：替换组件 Leading / Trailing / Content 槽位组合。
enum VenireCompositionPreset {
  minimal('极简'),
  withLeading('含前置图标'),
  withTrailing('含尾随/说明'),
  full('完整组合');

  const VenireCompositionPreset(this.label);

  final String label;

  bool get hasLeading =>
      this == VenireCompositionPreset.withLeading ||
      this == VenireCompositionPreset.full;

  bool get hasTrailing =>
      this == VenireCompositionPreset.withTrailing ||
      this == VenireCompositionPreset.full;
}

/// Theme Inspector：全局主题 Token 与视口断点状态。
@immutable
class VenireStudioThemeState {
  const VenireStudioThemeState({
    this.preset = VenirePalettePreset.ptiloSage,
    this.brightness = Brightness.light,
    this.amoledBlack = false,
    this.textScale = 1.0,
    this.viewportWidth,
  });

  final VenirePalettePreset preset;
  final Brightness brightness;
  final bool amoledBlack;
  final double textScale;
  final double? viewportWidth;

  VenireStudioThemeState copyWith({
    VenirePalettePreset? preset,
    Brightness? brightness,
    bool? amoledBlack,
    double? textScale,
    double? viewportWidth,
    bool clearViewportWidth = false,
  }) {
    return VenireStudioThemeState(
      preset: preset ?? this.preset,
      brightness: brightness ?? this.brightness,
      amoledBlack: amoledBlack ?? this.amoledBlack,
      textScale: textScale ?? this.textScale,
      viewportWidth:
          clearViewportWidth ? null : (viewportWidth ?? this.viewportWidth),
    );
  }
}

/// 强类型 Control Schema（无运行时反射，Agent 与 UI 共用）。
sealed class VenireControl<T> {
  const VenireControl({
    required this.id,
    required this.label,
    this.description,
  });

  final String id;
  final String label;
  final String? description;
}

final class VenireBoolControl<T> extends VenireControl<T> {
  const VenireBoolControl({
    required super.id,
    required super.label,
    super.description,
    required this.getValue,
    required this.setValue,
  });

  final bool Function(T config) getValue;
  final T Function(T config, bool value) setValue;
}

final class VenireChoiceOption<V> {
  const VenireChoiceOption({required this.value, required this.label});

  final V value;
  final String label;
}

final class VenireChoiceControl<T, V> extends VenireControl<T> {
  const VenireChoiceControl({
    required super.id,
    required super.label,
    super.description,
    required this.options,
    required this.getValue,
    required this.setValue,
  });

  final List<VenireChoiceOption<V>> options;
  final V Function(T config) getValue;
  final T Function(T config, V value) setValue;
}

final class VenireSliderControl<T> extends VenireControl<T> {
  const VenireSliderControl({
    required super.id,
    required super.label,
    super.description,
    required this.min,
    required this.max,
    this.divisions,
    required this.getValue,
    required this.setValue,
    this.formatValue,
  });

  final double min;
  final double max;
  final int? divisions;
  final double Function(T config) getValue;
  final T Function(T config, double value) setValue;
  final String Function(double value)? formatValue;
}

/// 每个组件独立的 Playground Definition，与组件本身完全解耦。
abstract class VenirePlaygroundDefinition<T> {
  const VenirePlaygroundDefinition();

  String get id;
  String get name;
  String get subtitle;
  VenireStudioCategory get category;
  VenirePreviewSlot get previewSlot => VenirePreviewSlot.center;

  T get initialConfig;

  /// 根据当前变体动态返回适用控制项，避免无关参数污染面板。
  List<VenireControl<T>> controlsFor(T config);

  Widget buildPreview(
    BuildContext context,
    T config,
    ValueChanged<T> onConfigChanged,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  );

  String generateCode(
    T config,
    VenireInteractionState interactionState,
    VenireCompositionPreset composition,
  );
}
