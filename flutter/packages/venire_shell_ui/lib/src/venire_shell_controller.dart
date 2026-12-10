import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ui_module.dart';
import 'venire_window_service.dart';

/// Venire 统一宿主控制句柄：供子模块设置页、路由页与 macOS 系统菜单切换工作区与外观。
class VenireShellController extends ChangeNotifier {
  VenireShellController({
    required List<VenireUiModule> modules,
    List<VenireUiModule> embeddedModules = const [],
    required String activeModuleId,
    required ModuleStatus Function(String moduleId) statusOf,
    required Future<void> Function(String moduleId) switchToModule,
    required ThemeMode themeMode,
    required VenirePalettePreset preset,
    required ValueChanged<ThemeMode> setThemeMode,
    required ValueChanged<VenirePalettePreset> setPreset,
    String themePackId = ExpressiveThemePack.packId,
    ValueChanged<String>? setThemePackId,
    bool amoledBlack = false,
    ValueChanged<bool>? setAmoledBlack,
    bool useDynamicColor = true,
    ValueChanged<bool>? setUseDynamicColor,
    VenireMotionTier motionTier = VenireMotionTier.rich,
    ValueChanged<VenireMotionTier>? setMotionTier,
    VenireRefreshStyle refreshStyle = VenireRefreshStyle.auto,
    ValueChanged<VenireRefreshStyle>? setRefreshStyle,
    VenireWindowService? windowService,
    Future<void> Function(String moduleId)? ensureModuleInitialized,
    Object? Function(String moduleId)? lastErrorOf,
    CapabilityDispatcher? dispatcher,
  }) : _modules = modules,
       _embeddedModules = List.unmodifiable(embeddedModules),
       _activeModuleId = activeModuleId,
       _statusOf = statusOf,
       _lastErrorOf = lastErrorOf,
       _switchToModule = switchToModule,
       _themeMode = themeMode,
       _preset = preset,
       _themePackId = themePackId,
       _amoledBlack = amoledBlack,
       _useDynamicColor = useDynamicColor,
       _motionTier = motionTier,
       _refreshStyle = refreshStyle,
       _setThemeMode = setThemeMode,
       _setPreset = setPreset,
       _setThemePackId = setThemePackId,
       _setAmoledBlack = setAmoledBlack,
       _setUseDynamicColor = setUseDynamicColor,
       _setMotionTier = setMotionTier,
       _setRefreshStyle = setRefreshStyle,
       _windowService = windowService,
       _ensureModuleInitialized = ensureModuleInitialized,
       _dispatcher = dispatcher;

  List<VenireUiModule> _modules;
  final List<VenireUiModule> _embeddedModules;
  String _activeModuleId;
  ModuleStatus Function(String moduleId) _statusOf;
  Object? Function(String moduleId)? _lastErrorOf;
  Future<void> Function(String moduleId) _switchToModule;
  ThemeMode _themeMode;
  VenirePalettePreset _preset;
  String _themePackId;
  bool _amoledBlack;
  bool _useDynamicColor;
  VenireMotionTier _motionTier;
  VenireRefreshStyle _refreshStyle;
  ValueChanged<ThemeMode> _setThemeMode;
  ValueChanged<VenirePalettePreset> _setPreset;
  ValueChanged<String>? _setThemePackId;
  ValueChanged<bool>? _setAmoledBlack;
  ValueChanged<bool>? _setUseDynamicColor;
  ValueChanged<VenireMotionTier>? _setMotionTier;
  ValueChanged<VenireRefreshStyle>? _setRefreshStyle;
  final VenireWindowService? _windowService;
  Future<void> Function(String moduleId)? _ensureModuleInitialized;
  CapabilityDispatcher? _dispatcher;

  /// 参与顶级工作区导航的模块。
  List<VenireUiModule> get modules => List.unmodifiable(_modules);

  /// 包含不参与顶级导航的内嵌能力提供方。
  Iterable<VenireUiModule> get registeredModules =>
      _modules.followedBy(_embeddedModules);
  String get activeModuleId => _activeModuleId;
  ThemeMode get themeMode => _themeMode;
  VenirePalettePreset get preset => _preset;
  String get themePackId => _themePackId;
  bool get amoledBlack => _amoledBlack;

  /// 系统动态取色是否启用（Expressive 与 Energy 共用）。
  bool get useDynamicColor => _useDynamicColor;
  VenireMotionTier get motionTier => _motionTier;
  VenireRefreshStyle get refreshStyle => _refreshStyle;
  bool get isDarkMode => _themeMode == ThemeMode.dark;
  VenireWindowService? get windowService => _windowService;
  CapabilityDispatcher? get dispatcher => _dispatcher;

  ModuleStatus statusOf(String moduleId) => _statusOf(moduleId);

  Object? lastErrorOf(String moduleId) => _lastErrorOf?.call(moduleId);

  Future<void> switchToModule(String moduleId) => _switchToModule(moduleId);

  /// 确保指定模块已完成初始化（不切换顶级主模块，供泳道嵌入宿主按需唤醒）。
  Future<void> ensureModuleInitialized(String moduleId) =>
      _ensureModuleInitialized?.call(moduleId) ?? _switchToModule(moduleId);

  Future<void> switchToNextModule() async {
    if (_modules.length <= 1) return;
    final idx = _modules.indexWhere((m) => m.descriptor.id == _activeModuleId);
    final nextIdx = idx < 0 ? 0 : (idx + 1) % _modules.length;
    await _switchToModule(_modules[nextIdx].descriptor.id);
  }

  void setThemeMode(ThemeMode mode) => _setThemeMode(mode);

  void toggleThemeMode() => _setThemeMode(
    _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark,
  );

  void setPreset(VenirePalettePreset preset) => _setPreset(preset);

  void setThemePackId(String packId) => _setThemePackId?.call(packId);

  void setAmoledBlack(bool enabled) => _setAmoledBlack?.call(enabled);

  void setUseDynamicColor(bool enabled) =>
      _setUseDynamicColor?.call(enabled);

  void setMotionTier(VenireMotionTier tier) => _setMotionTier?.call(tier);

  void setRefreshStyle(VenireRefreshStyle style) =>
      _setRefreshStyle?.call(style);

  void cyclePreset() {
    final values = VenirePalettePreset.values;
    _setPreset(values[(_preset.index + 1) % values.length]);
  }

  void syncState({
    required List<VenireUiModule> modules,
    required String activeModuleId,
    required ModuleStatus Function(String moduleId) statusOf,
    required Future<void> Function(String moduleId) switchToModule,
    required ThemeMode themeMode,
    required VenirePalettePreset preset,
    required ValueChanged<ThemeMode> setThemeMode,
    required ValueChanged<VenirePalettePreset> setPreset,
    String? themePackId,
    ValueChanged<String>? setThemePackId,
    bool? amoledBlack,
    ValueChanged<bool>? setAmoledBlack,
    bool? useDynamicColor,
    ValueChanged<bool>? setUseDynamicColor,
    VenireMotionTier? motionTier,
    ValueChanged<VenireMotionTier>? setMotionTier,
    VenireRefreshStyle? refreshStyle,
    ValueChanged<VenireRefreshStyle>? setRefreshStyle,
    Future<void> Function(String moduleId)? ensureModuleInitialized,
    Object? Function(String moduleId)? lastErrorOf,
    CapabilityDispatcher? dispatcher,
    bool forceNotify = false,
  }) {
    final nextThemePackId = themePackId ?? _themePackId;
    final nextAmoled = amoledBlack ?? _amoledBlack;
    final nextDynamic = useDynamicColor ?? _useDynamicColor;
    final nextMotionTier = motionTier ?? _motionTier;
    final nextRefreshStyle = refreshStyle ?? _refreshStyle;
    final changed =
        forceNotify ||
        _activeModuleId != activeModuleId ||
        _themeMode != themeMode ||
        _preset != preset ||
        _themePackId != nextThemePackId ||
        _amoledBlack != nextAmoled ||
        _useDynamicColor != nextDynamic ||
        _motionTier != nextMotionTier ||
        _refreshStyle != nextRefreshStyle ||
        _modules.length != modules.length;
    _modules = modules;
    _activeModuleId = activeModuleId;
    _statusOf = statusOf;
    if (lastErrorOf != null) {
      _lastErrorOf = lastErrorOf;
    }
    _switchToModule = switchToModule;
    _themeMode = themeMode;
    _preset = preset;
    _themePackId = nextThemePackId;
    _amoledBlack = nextAmoled;
    _useDynamicColor = nextDynamic;
    _motionTier = nextMotionTier;
    _refreshStyle = nextRefreshStyle;
    _setThemeMode = setThemeMode;
    _setPreset = setPreset;
    if (setThemePackId != null) {
      _setThemePackId = setThemePackId;
    }
    if (setAmoledBlack != null) {
      _setAmoledBlack = setAmoledBlack;
    }
    if (setUseDynamicColor != null) {
      _setUseDynamicColor = setUseDynamicColor;
    }
    if (setMotionTier != null) {
      _setMotionTier = setMotionTier;
    }
    if (setRefreshStyle != null) {
      _setRefreshStyle = setRefreshStyle;
    }
    if (ensureModuleInitialized != null) {
      _ensureModuleInitialized = ensureModuleInitialized;
    }
    if (dispatcher != null) {
      _dispatcher = dispatcher;
    }
    if (changed) {
      notifyListeners();
    }
  }
}

/// 通过 InheritedNotifier 向任意深度的子模块设置/路由页暴露 [VenireShellController]。
class VenireShellScope extends InheritedNotifier<VenireShellController> {
  const VenireShellScope({
    super.key,
    required VenireShellController controller,
    required super.child,
  }) : super(notifier: controller);

  static VenireShellController? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireShellScope>()?.notifier;

  static VenireShellController of(BuildContext context) {
    final controller = maybeOf(context);
    assert(controller != null, 'VenireShellScope not found in widget tree.');
    return controller!;
  }
}
