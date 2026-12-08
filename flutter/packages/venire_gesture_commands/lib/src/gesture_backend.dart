import 'dart:ui' show Locale;

import 'package:flutter/foundation.dart';

import 'gesture_models.dart';

/// 领域无关的手势识别与配置持久化后端契约。
///
/// - Ptilo 实现直接委托给 Rust `ptilo-gesture`（经 `PtiloCoreClient` FRB/RPC）；
/// - 后续 Rossi 或其他 Venire 应用接入时，只需实现此接口并传入各自业务动作表，
///   即可直接复用整套轨迹捕获、实时 HUD、测试/录制画板与设置面板。
abstract interface class VenireGestureBackend {
  /// 拉取全部手势模板（内置 14 项 + 用户自定义录制）。
  Future<List<VenireGestureTemplate>> listTemplates();

  /// 读取持久化的手势偏好（若首次运行尚未保存则返回 null，由 Store 使用默认配置）。
  Future<VenireGesturePreferences?> loadPreferences();

  /// 持久化完整手势偏好并同步 `engineConfig` 到 Rust 手势引擎。
  Future<void> savePreferences(VenireGesturePreferences preferences);

  /// 绘制中实时预览（快速匹配方向链/模板与当前作用域绑定）。
  Future<VenireGesturePreviewResult> preview(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
  });

  /// 抬笔后正式识别并解析当前作用域下的命令绑定。
  Future<VenireGestureDispatchResult> recognize(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
  });
}

/// 通用手势设置与 HUD 文案表（中英双语内置预设，不耦合任何模块的 slang 翻译表）。
@immutable
final class VenireGestureStrings {
  const VenireGestureStrings({
    required this.title,
    required this.importExport,
    required this.resetDefaults,
    required this.enableGlobalTitle,
    required this.enableGlobalSubtitle,
    required this.showLiveHudTitle,
    required this.showLiveHudSubtitle,
    required this.activationSectionTitle,
    required this.presetCrossPlatformTitle,
    required this.presetCrossPlatformSubtitle,
    required this.presetSecondaryMouseTitle,
    required this.presetSecondaryMouseSubtitle,
    required this.presetAltLeftTitle,
    required this.presetAltLeftSubtitle,
    required this.presetLongPressTitle,
    required this.presetLongPressSubtitle,
    required this.selectedBadge,
    required this.selectBadge,
    required this.recorderCardTitle,
    required this.testModeLabel,
    required this.recordModeLabel,
    required this.testPlaceholder,
    required this.recordPlaceholder,
    required this.customNameLabel,
    required this.customSymbolLabel,
    required this.orientationSensitiveLabel,
    required this.orientationInvariantLabel,
    required this.saveGestureLabel,
    required this.defaultCustomName,
    required this.bindingsSectionTitle,
    required this.builtInPrefix,
    required this.customPrefix,
    required this.unboundLabel,
    required this.bindButton,
    required this.rebindButton,
    required this.deleteCustomTooltip,
    required this.rebindDialogTitle,
    required this.unbindAction,
    required this.cancel,
    required this.jsonDialogTitle,
    required this.jsonDialogHint,
    required this.jsonExportStatus,
    required this.jsonImportSuccess,
    required this.jsonImportFailed,
    required this.jsonImportButton,
    required this.close,
    required this.drawingLabel,
    required this.unboundHudSubtitle,
    required this.noMatchPrefix,
  });

  final String title;
  final String importExport;
  final String resetDefaults;
  final String enableGlobalTitle;
  final String enableGlobalSubtitle;
  final String showLiveHudTitle;
  final String showLiveHudSubtitle;
  final String activationSectionTitle;
  final String presetCrossPlatformTitle;
  final String presetCrossPlatformSubtitle;
  final String presetSecondaryMouseTitle;
  final String presetSecondaryMouseSubtitle;
  final String presetAltLeftTitle;
  final String presetAltLeftSubtitle;
  final String presetLongPressTitle;
  final String presetLongPressSubtitle;
  final String selectedBadge;
  final String selectBadge;
  final String recorderCardTitle;
  final String testModeLabel;
  final String recordModeLabel;
  final String testPlaceholder;
  final String recordPlaceholder;
  final String customNameLabel;
  final String customSymbolLabel;
  final String orientationSensitiveLabel;
  final String orientationInvariantLabel;
  final String saveGestureLabel;
  final String defaultCustomName;
  final String bindingsSectionTitle;
  final String builtInPrefix;
  final String customPrefix;
  final String unboundLabel;
  final String bindButton;
  final String rebindButton;
  final String deleteCustomTooltip;
  final String Function(String symbol, String name) rebindDialogTitle;
  final String unbindAction;
  final String cancel;
  final String jsonDialogTitle;
  final String jsonDialogHint;
  final String jsonExportStatus;
  final String jsonImportSuccess;
  final String jsonImportFailed;
  final String jsonImportButton;
  final String close;
  final String drawingLabel;
  final String unboundHudSubtitle;
  final String noMatchPrefix;

  static VenireGestureStrings forLocale(Locale? locale) {
    final lang = locale?.languageCode.toLowerCase() ?? 'zh';
    return lang == 'en' ? en : zh;
  }

  String presetTitle(VenireGestureActivationPreset preset) => switch (preset) {
    VenireGestureActivationPreset.crossPlatformDefault =>
      presetCrossPlatformTitle,
    VenireGestureActivationPreset.secondaryMouseOnly =>
      presetSecondaryMouseTitle,
    VenireGestureActivationPreset.altLeftDrag => presetAltLeftTitle,
    VenireGestureActivationPreset.longPressDrag => presetLongPressTitle,
  };

  String presetSubtitle(VenireGestureActivationPreset preset) =>
      switch (preset) {
        VenireGestureActivationPreset.crossPlatformDefault =>
          presetCrossPlatformSubtitle,
        VenireGestureActivationPreset.secondaryMouseOnly =>
          presetSecondaryMouseSubtitle,
        VenireGestureActivationPreset.altLeftDrag => presetAltLeftSubtitle,
        VenireGestureActivationPreset.longPressDrag => presetLongPressSubtitle,
      };

  static final VenireGestureStrings zh = VenireGestureStrings(
    title: '手势命令',
    importExport: '导入导出',
    resetDefaults: '恢复默认',
    enableGlobalTitle: '启用全局手势命令',
    enableGlobalSubtitle: '在桌面端或移动端通过手绘轨迹直接触发快捷命令',
    showLiveHudTitle: '显示绘制预览胶囊',
    showLiveHudSubtitle: '绘制轨迹时顶部实时预览命中的手势符号、命令名与置信度',
    activationSectionTitle: '触发方式（无冲突设计）',
    presetCrossPlatformTitle: '智能跨平台（推荐）',
    presetCrossPlatformSubtitle: '桌面右键拖拽 / Alt+左键拖拽 · 触屏长按 220ms 后绘制',
    presetSecondaryMouseTitle: '仅鼠标右键拖拽',
    presetSecondaryMouseSubtitle: '短按仍正常弹出右键菜单，拖拽触发手势',
    presetAltLeftTitle: 'Alt / Option + 左键拖拽',
    presetAltLeftSubtitle: '适合 MacBook 触控板，无需右键拖拽',
    presetLongPressTitle: '触屏长按后绘制',
    presetLongPressSubtitle: '按住 220ms 震动反馈后直接划出手势，不干扰滚动',
    selectedBadge: '当前',
    selectBadge: '选择',
    recorderCardTitle: '手势测试与自定义录制',
    testModeLabel: '测试',
    recordModeLabel: '录制',
    testPlaceholder: '在此画 ○、>、V、←、✓ 等验证实时识别与分数',
    recordPlaceholder: '在此一笔画录制新自定义手势（松手后下方保存）',
    customNameLabel: '手势名称',
    customSymbolLabel: '符号',
    orientationSensitiveLabel: '方向敏感（区分旋转）',
    orientationInvariantLabel: '旋转无关',
    saveGestureLabel: '保存手势',
    defaultCustomName: '自定义手势',
    bindingsSectionTitle: '手势与命令绑定（点击重绑）',
    builtInPrefix: '内置模板',
    customPrefix: '自定义模板',
    unboundLabel: '未绑定',
    bindButton: '绑定',
    rebindButton: '重绑',
    deleteCustomTooltip: '删除自定义手势',
    rebindDialogTitle: (symbol, name) => '为「$symbol $name」绑定命令',
    unbindAction: '解除绑定',
    cancel: '取消',
    jsonDialogTitle: '手势配置 JSON 导入 / 导出',
    jsonDialogHint: '复制下方 JSON 可分享自定义手势模板与绑定，或粘贴已有 JSON 点击导入恢复。',
    jsonExportStatus: '已导出当前配置（也会随云同步与备份自动保存）',
    jsonImportSuccess: '导入成功，已实时生效',
    jsonImportFailed: 'JSON 格式无效，未修改当前配置',
    jsonImportButton: '导入覆盖',
    close: '关闭',
    drawingLabel: '绘制中...',
    unboundHudSubtitle: '未绑定',
    noMatchPrefix: '未命中',
  );

  static final VenireGestureStrings en = VenireGestureStrings(
    title: 'Gesture Commands',
    importExport: 'Import / Export',
    resetDefaults: 'Reset Defaults',
    enableGlobalTitle: 'Enable global gesture commands',
    enableGlobalSubtitle:
        'Trigger commands directly with unistroke gestures on desktop or mobile',
    showLiveHudTitle: 'Show live preview capsule',
    showLiveHudSubtitle:
        'Preview matched gesture symbol, action name, and confidence while drawing',
    activationSectionTitle: 'Activation Mode (Conflict-Free)',
    presetCrossPlatformTitle: 'Smart Cross-Platform (Recommended)',
    presetCrossPlatformSubtitle:
        'Desktop right-drag / Alt+left-drag · Touch hold 220ms then draw',
    presetSecondaryMouseTitle: 'Right-click drag only',
    presetSecondaryMouseSubtitle:
        'Short right-clicks still open context menus; dragging triggers gestures',
    presetAltLeftTitle: 'Alt / Option + left-drag',
    presetAltLeftSubtitle:
        'Trackpad-friendly mode without requiring secondary button drag',
    presetLongPressTitle: 'Touch long-press then drag',
    presetLongPressSubtitle:
        'Hold 220ms for haptic feedback then draw without fighting scrolling',
    selectedBadge: 'Active',
    selectBadge: 'Select',
    recorderCardTitle: 'Test Pad & Custom Recording',
    testModeLabel: 'Test',
    recordModeLabel: 'Record',
    testPlaceholder: 'Draw ○, >, V, ←, ✓ here to test recognition & score',
    recordPlaceholder: 'Draw a single stroke to record a custom gesture',
    customNameLabel: 'Gesture name',
    customSymbolLabel: 'Symbol',
    orientationSensitiveLabel: 'Orientation sensitive',
    orientationInvariantLabel: 'Rotation invariant',
    saveGestureLabel: 'Save Gesture',
    defaultCustomName: 'Custom Gesture',
    bindingsSectionTitle: 'Gesture Bindings (Tap to Rebind)',
    builtInPrefix: 'Built-in',
    customPrefix: 'Custom',
    unboundLabel: 'Unbound',
    bindButton: 'Bind',
    rebindButton: 'Rebind',
    deleteCustomTooltip: 'Delete custom gesture',
    rebindDialogTitle: (symbol, name) => 'Bind command for "$symbol $name"',
    unbindAction: 'Unbind',
    cancel: 'Cancel',
    jsonDialogTitle: 'Gesture Config JSON Import / Export',
    jsonDialogHint:
        'Copy the JSON below to share custom templates and bindings, or paste JSON to import.',
    jsonExportStatus: 'Current configuration exported.',
    jsonImportSuccess: 'Imported and applied.',
    jsonImportFailed: 'Invalid JSON format. Configuration unchanged.',
    jsonImportButton: 'Import & Apply',
    close: 'Close',
    drawingLabel: 'Drawing...',
    unboundHudSubtitle: 'Unbound',
    noMatchPrefix: 'No match',
  );
}
