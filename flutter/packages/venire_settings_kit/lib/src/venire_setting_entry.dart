import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_widget_board/venire_widget_board.dart';

import 'venire_settings_live_preview.dart';

/// 小组件化自动降级渲染用的离散选项描述。
@immutable
class VenireSettingChoiceOption {
  const VenireSettingChoiceOption({
    required this.value,
    required this.label,
    this.icon,
  });

  final String value;
  final String label;
  final IconData? icon;
}

/// 小组件化自动降级渲染用的选项组规格。
@immutable
class VenireSettingChoiceSpec {
  const VenireSettingChoiceSpec({
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final String value;
  final List<VenireSettingChoiceOption> options;
  final ValueChanged<String> onChanged;
}

/// 小组件化自动降级渲染用的数值滑块规格。
@immutable
class VenireSettingSliderSpec {
  const VenireSettingSliderSpec({
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.divisions,
    this.unit = '',
    this.formatValue,
  });

  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;
  final int? divisions;
  final String unit;
  final String Function(double value)? formatValue;

  String formattedValue() {
    if (formatValue != null) return formatValue!(value);
    final numText = (value - value.roundToDouble()).abs() < 1e-6
        ? '${value.round()}'
        : value.toStringAsFixed(1);
    return unit.isEmpty ? numText : '$numText$unit';
  }
}

/// 单项具体设置的单一真源描述（ADR-0029）。
///
/// 设置实时预览、引线卡片、设置搜索与钉到看板的小组件共用同一份条目定义，
/// 避免各处重复维护标签、存储键与编辑界面。
@immutable
class VenireSettingEntry {
  const VenireSettingEntry({
    required this.id,
    required this.keys,
    required this.label,
    required this.icon,
    required this.editorBuilder,
    this.subtitle,
    this.description,
    this.sectionLabel,
    this.keywords = const <String>[],
    this.widgetBuilder,
    this.supportedSpans = const <WidgetSpan>[
      WidgetSpan.compact1x1,
      WidgetSpan.wide2x1,
      WidgetSpan.medium2x2,
    ],
    this.defaultSpan = WidgetSpan.wide2x1,
    this.visible,
    this.onVisibleChanged,
    this.previewPlacement = VenireLivePreviewPlacement.auto,
    this.previewInteraction = VenireLivePreviewInteraction.editor,
    this.onCycle,
    this.accentColor,
    this.importance = 1,
    this.bentoWeight,
    this.choiceSpec,
    this.sliderSpec,
    this.onOpenInSettings,
  });

  /// 稳定条目 ID（如 `cards.title`、`cards.surface`）。
  final String id;

  /// 该条目控制的后端存储键列表，供定位、「最近更新」与「最常使用」聚合。
  final List<String> keys;

  /// 面向用户的设置名称。
  final String label;

  /// 可选副标题或当前摘要。
  final String? subtitle;

  /// 详细说明文案。
  final String? description;

  /// 所属设置分区名（用于搜索与添加小组件弹窗分组展示）。
  final String? sectionLabel;

  /// 额外搜索关键词。
  final List<String> keywords;

  /// 条目图标。
  final IconData icon;

  /// 原本的编辑界面：设置页、引线卡与小组件「原样（native）」模式共用。
  final WidgetBuilder editorBuilder;

  /// 可选专门定制的小组件化界面；为空时由 `VenireSettingWidget` 按控件形态自动降级生成。
  final Widget Function(BuildContext context, VenireWidgetScope scope)?
  widgetBuilder;

  /// 作为小组件时的合法跨度白名单。
  final List<WidgetSpan> supportedSpans;

  /// 首次固定到看板时的默认跨度。
  final WidgetSpan defaultSpan;

  /// 实时预览中的开关可见态（null 表示常驻可见、无顶部总开关）。
  final bool? visible;

  /// 实时预览开关或布尔设置切换回调。
  final ValueChanged<bool>? onVisibleChanged;

  /// 在 [VenireLivePreviewOverflow.auto] 下的放置偏好。
  final VenireLivePreviewPlacement previewPlacement;

  /// 实时预览交互语义。
  final VenireLivePreviewInteraction previewInteraction;

  /// 切换项单击回调。
  final VoidCallback? onCycle;

  /// 可选指定强调色。
  final Color? accentColor;

  /// 功能重要程度（越大越重要，越靠近中心实时舞台）。
  final int importance;

  /// 可选 Bento 面积权重覆盖（1.0=紧凑，1.6=中等，2.4=大卡）。
  final double? bentoWeight;

  /// 可选选项规格（无定制 `widgetBuilder` 时自动渲染为分段按钮）。
  final VenireSettingChoiceSpec? choiceSpec;

  /// 可选滑块规格（无定制 `widgetBuilder` 时自动渲染为紧凑滑块）。
  final VenireSettingSliderSpec? sliderSpec;

  /// 点击跳转回设置页该条目的可选回调。
  final VoidCallback? onOpenInSettings;

  /// 对应的看板小组件 ID（约定：`setting:<entryId>`）。
  String get widgetId => '$settingWidgetIdPrefix$id';

  /// 看板小组件 ID 前缀。
  static const String settingWidgetIdPrefix = 'setting:';

  /// 「最近更新」动态设置小组件 ID。
  static const String recentSettingsWidgetId = 'settings:recent';

  /// 「最常使用」动态设置小组件 ID。
  static const String frequentSettingsWidgetId = 'settings:frequent';

  /// 判断某个小组件 ID 是否为单项设置小组件。
  static bool isSettingWidgetId(String widgetId) =>
      widgetId.startsWith(settingWidgetIdPrefix) &&
      widgetId.length > settingWidgetIdPrefix.length;

  /// 从 `setting:<entryId>` 提取 `<entryId>`；不匹配时返回 null。
  static String? entryIdFromWidgetId(String widgetId) =>
      isSettingWidgetId(widgetId)
      ? widgetId.substring(settingWidgetIdPrefix.length)
      : null;

  /// 判断是否为动态设置活动小组件（最近更新 / 最常使用）。
  static bool isActivityWidgetId(String widgetId) =>
      widgetId == recentSettingsWidgetId ||
      widgetId == frequentSettingsWidgetId;

  /// 从 Rust `SettingDefinition` JSON（camelCase）构建兼容映射，保留全部 UI 构造参数由前端持有。
  factory VenireSettingEntry.fromDefinition(
    Map<String, dynamic> definition, {
    required IconData icon,
    required WidgetBuilder editorBuilder,
    String? label,
    String? subtitle,
    String? description,
    String? sectionLabel,
    List<String>? keywords,
    Widget Function(BuildContext context, VenireWidgetScope scope)?
    widgetBuilder,
    List<WidgetSpan> supportedSpans = const <WidgetSpan>[
      WidgetSpan.compact1x1,
      WidgetSpan.wide2x1,
      WidgetSpan.medium2x2,
    ],
    WidgetSpan? defaultSpan,
    bool? visible,
    ValueChanged<bool>? onVisibleChanged,
    VenireLivePreviewPlacement previewPlacement =
        VenireLivePreviewPlacement.auto,
    VenireLivePreviewInteraction previewInteraction =
        VenireLivePreviewInteraction.editor,
    VoidCallback? onCycle,
    Color? accentColor,
    int? importance,
    double? bentoWeight,
    VenireSettingChoiceSpec? choiceSpec,
    VenireSettingSliderSpec? sliderSpec,
    VoidCallback? onOpenInSettings,
  }) {
    final id = (definition['id'] as String? ?? '').trim();
    final rawKeys = definition['keys'];
    final keys = rawKeys is List
        ? rawKeys.whereType<String>().toList(growable: false)
        : const <String>[];
    final rawKeywords = definition['keywords'];
    final defKeywords = rawKeywords is List
        ? rawKeywords.whereType<String>().toList(growable: false)
        : const <String>[];
    final resolvedSpan = defaultSpan ?? _spanFromDef(definition['defaultSpan']);
    final defLabel =
        (definition['labelFallback'] as String?) ??
        (definition['labelKey'] as String?) ??
        id;
    return VenireSettingEntry(
      id: id,
      keys: keys,
      label: label ?? defLabel,
      subtitle: subtitle ?? definition['subtitleKey'] as String?,
      description: description,
      sectionLabel: sectionLabel ?? definition['sectionId'] as String?,
      keywords: keywords ?? defKeywords,
      icon: icon,
      editorBuilder: editorBuilder,
      widgetBuilder: widgetBuilder,
      supportedSpans: supportedSpans,
      defaultSpan: resolvedSpan,
      visible: visible,
      onVisibleChanged: onVisibleChanged,
      previewPlacement: previewPlacement,
      previewInteraction: previewInteraction,
      onCycle: onCycle,
      accentColor: accentColor,
      importance: importance ?? (definition['importance'] as num?)?.toInt() ?? 1,
      bentoWeight: bentoWeight,
      choiceSpec: choiceSpec,
      sliderSpec: sliderSpec,
      onOpenInSettings: onOpenInSettings,
    );
  }

  static WidgetSpan _spanFromDef(Object? raw) {
    if (raw is Map) {
      final cols = (raw['cols'] as num?)?.toInt() ?? 2;
      final rows = (raw['rows'] as num?)?.toInt() ?? 1;
      if (cols <= 1 && rows <= 1) return WidgetSpan.compact1x1;
      if (cols >= 2 && rows >= 2) return WidgetSpan.medium2x2;
    }
    return WidgetSpan.wide2x1;
  }

  /// 转换为实时预览项（[anchorId] 默认取 [id]，兼容历史短锚点名如 `title`）。
  VenireLivePreviewItem toLivePreviewItem({String? anchorId}) {
    return VenireLivePreviewItem(
      id: anchorId ?? id,
      entryId: id,
      icon: icon,
      label: label,
      visible: visible ?? true,
      onVisibleChanged: onVisibleChanged,
      editorBuilder: editorBuilder,
      placement: previewPlacement,
      interaction: previewInteraction,
      onCycle: onCycle,
      description: description,
      accentColor: accentColor,
      importance: importance,
      bentoWeight: bentoWeight,
    );
  }
}
