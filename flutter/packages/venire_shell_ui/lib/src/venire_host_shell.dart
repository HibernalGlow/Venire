import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_runtime/venire_runtime.dart';

import 'ui_module.dart';
import 'venire_host_themes.dart';
import 'venire_shell_controller.dart';
import 'venire_window_service.dart';
import 'venire_window_target.dart';

export 'venire_shell_controller.dart';

/// Venire 统一应用外壳：
/// - 接入可插拔 `VenireThemePack`（默认 MD3E + 系统配色，无法取色时回退苔青绿）；
/// - 不再渲染外层嵌套侧栏/底栏，由当前激活子模块独享完整视口，模块切换收口至子模块设置入口与 macOS 顶部菜单栏；
/// - 使用 `IndexedStack` 保活已加载的模块页面，切换入口不重载、不丢滚动位置；
/// - 未激活的模块保持 `dormant`（零 RAM），首次点击或被跨模块能力路由时按需唤醒。
class VenireApp extends StatefulWidget {
  const VenireApp({
    super.key,
    required this.title,
    required this.modules,
    this.embeddedModules = const [],
    this.preferredEntryModuleId,
    this.initialPreset = VenirePalettePreset.system,
    this.initialThemePackId = ExpressiveThemePack.packId,
    this.customSeedColor,
    this.amoledBlack = false,
    this.initialUseDynamicColor = true,
    this.initialMotionTier = VenireMotionTier.rich,
    this.initialRefreshStyle = VenireRefreshStyle.auto,
    this.initialThemeMode = ThemeMode.dark,
    this.onPresetChanged,
    this.onThemePackIdChanged,
    this.onThemeModeChanged,
    this.onAmoledBlackChanged,
    this.onUseDynamicColorChanged,
    this.onMotionTierChanged,
    this.onRefreshStyleChanged,
    this.enablePlatformMenuBar = true,
    this.androidTaskModuleId,
    this.locale,
    this.supportedLocales,
    this.localizationsDelegates,
    this.navigatorKey,
  });

  final String title;
  final List<VenireUiModule> modules;

  /// 与工作区一起注册、按需初始化，不出现在工作区导航中。
  final List<VenireUiModule> embeddedModules;
  final String? preferredEntryModuleId;
  final VenirePalettePreset initialPreset;
  final String initialThemePackId;
  final Color? customSeedColor;
  final bool amoledBlack;

  /// 系统动态取色开关（Expressive 与 Energy 共用）；关闭时回退预设/种子色。
  final bool initialUseDynamicColor;
  final ValueChanged<bool>? onUseDynamicColorChanged;
  final VenireMotionTier initialMotionTier;
  final VenireRefreshStyle initialRefreshStyle;
  final ThemeMode initialThemeMode;
  final ValueChanged<VenirePalettePreset>? onPresetChanged;
  final ValueChanged<String>? onThemePackIdChanged;
  final ValueChanged<ThemeMode>? onThemeModeChanged;
  final ValueChanged<bool>? onAmoledBlackChanged;
  final ValueChanged<VenireMotionTier>? onMotionTierChanged;
  final ValueChanged<VenireRefreshStyle>? onRefreshStyleChanged;
  final bool enablePlatformMenuBar;
  final String? androidTaskModuleId;

  /// i18n 接线（AGENTS.md §5）：分发壳传入自身翻译表的 locale 配置。
  /// 为 null 时 MaterialApp 使用 Flutter 默认委托，行为与旧版一致。
  final Locale? locale;
  final List<Locale>? supportedLocales;
  final Iterable<LocalizationsDelegate<dynamic>>? localizationsDelegates;
  final GlobalKey<NavigatorState>? navigatorKey;

  @override
  State<VenireApp> createState() => _VenireAppState();
}

class _VenireAppState extends State<VenireApp> {
  late VenirePalettePreset _preset;
  late String _themePackId;
  late ThemeMode _themeMode;
  late bool _amoledBlack;
  late bool _useDynamicColor;
  late VenireMotionTier _motionTier;
  late VenireRefreshStyle _refreshStyle;
  late final VenireModuleRegistry _registry;
  late final VenireShellController _controller;
  VenireWindowService? _windowService;
  final Set<String> _mountedModuleIds = {};

  @override
  void initState() {
    super.initState();
    _preset = widget.initialPreset;
    _themePackId = widget.initialThemePackId;
    _themeMode = widget.initialThemeMode;
    _amoledBlack = widget.amoledBlack;
    _useDynamicColor = widget.initialUseDynamicColor;
    _motionTier = widget.initialMotionTier;
    _refreshStyle = widget.initialRefreshStyle;
    final preferredEntry = widget.preferredEntryModuleId;
    _registry = VenireModuleRegistry(
      [...widget.modules, ...widget.embeddedModules],
      preferredEntryModuleId:
          widget.modules.any((module) => module.descriptor.id == preferredEntry)
          ? preferredEntry
          : widget.modules.first.descriptor.id,
    );
    if (widget.androidTaskModuleId != null) {
      _windowService = VenireWindowService.android(
        currentModuleId: widget.androidTaskModuleId!,
        fallbackSwitch: _activateAndMount,
      );
    }
    _controller = VenireShellController(
      modules: widget.modules,
      embeddedModules: widget.embeddedModules,
      activeModuleId: _registry.activeModuleId,
      statusOf: _registry.statusOf,
      switchToModule: _activateAndMount,
      themeMode: _themeMode,
      preset: _preset,
      themePackId: _themePackId,
      amoledBlack: _amoledBlack,
      useDynamicColor: _useDynamicColor,
      motionTier: _motionTier,
      refreshStyle: _refreshStyle,
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
      setThemePackId: _setThemePackId,
      setAmoledBlack: _setAmoledBlack,
      setUseDynamicColor: _setUseDynamicColor,
      setMotionTier: _setMotionTier,
      setRefreshStyle: _setRefreshStyle,
      windowService: _windowService,
      ensureModuleInitialized: _ensureModuleInitialized,
      lastErrorOf: _registry.lastErrorOf,
      dispatcher: _registry,
    );
    _mountedModuleIds.add(_registry.activeModuleId);
    unawaited(_activateInitialModule(_registry.activeModuleId));
  }

  Future<void> _activateInitialModule(String moduleId) async {
    await _registry.activate(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  Future<void> _activateAndMount(String moduleId) async {
    if (!widget.modules.any((module) => module.descriptor.id == moduleId)) {
      return;
    }
    setState(() {
      _mountedModuleIds.add(moduleId);
    });
    await _registry.activate(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  Future<void> _ensureModuleInitialized(String moduleId) async {
    await _registry.ensureInitialized(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  void _syncController({bool forceNotify = false}) {
    _controller.syncState(
      modules: widget.modules,
      activeModuleId: _registry.activeModuleId,
      statusOf: _registry.statusOf,
      switchToModule: _activateAndMount,
      themeMode: _themeMode,
      preset: _preset,
      themePackId: _themePackId,
      amoledBlack: _amoledBlack,
      useDynamicColor: _useDynamicColor,
      motionTier: _motionTier,
      refreshStyle: _refreshStyle,
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
      setThemePackId: _setThemePackId,
      setAmoledBlack: _setAmoledBlack,
      setUseDynamicColor: _setUseDynamicColor,
      setMotionTier: _setMotionTier,
      setRefreshStyle: _setRefreshStyle,
      ensureModuleInitialized: _ensureModuleInitialized,
      dispatcher: _registry,
      forceNotify: forceNotify,
    );
  }

  void _setPreset(VenirePalettePreset preset) {
    if (_preset == preset) return;
    setState(() {
      _preset = preset;
      _syncController();
    });
    widget.onPresetChanged?.call(preset);
  }

  void _setThemePackId(String packId) {
    if (_themePackId == packId) return;
    var presetChanged = false;
    setState(() {
      _themePackId = packId;
      // 从 EnergyUI 切回 Expressive 时，若此前 preset 停留在 energy 哨兵值，
      // 恢复为跟随系统动态取色（关闭动态取色时回落 ptiloSage），避免 Expressive
      // 被锁死在 Energy 蓝种子色上。
      if (packId == ExpressiveThemePack.packId &&
          _preset == VenirePalettePreset.energy) {
        _preset = _useDynamicColor
            ? VenirePalettePreset.system
            : VenirePalettePreset.ptiloSage;
        presetChanged = true;
      }
      _syncController();
    });
    widget.onThemePackIdChanged?.call(packId);
    if (presetChanged) {
      widget.onPresetChanged?.call(_preset);
    }
  }

  void _setThemeMode(ThemeMode mode) {
    if (_themeMode == mode) return;
    setState(() {
      _themeMode = mode;
      _syncController();
    });
    widget.onThemeModeChanged?.call(mode);
  }

  void _setAmoledBlack(bool enabled) {
    if (_amoledBlack == enabled) return;
    setState(() {
      _amoledBlack = enabled;
      _syncController();
    });
    widget.onAmoledBlackChanged?.call(enabled);
  }

  void _setUseDynamicColor(bool enabled) {
    if (_useDynamicColor == enabled) return;
    var presetChanged = false;
    setState(() {
      _useDynamicColor = enabled;
      if (enabled && _preset == VenirePalettePreset.energy) {
        _preset = VenirePalettePreset.system;
        presetChanged = true;
      }
      _syncController();
    });
    widget.onUseDynamicColorChanged?.call(enabled);
    if (presetChanged) {
      widget.onPresetChanged?.call(_preset);
    }
  }

  void _setMotionTier(VenireMotionTier tier) {
    if (_motionTier == tier) return;
    setState(() {
      _motionTier = tier;
      _syncController();
    });
    widget.onMotionTierChanged?.call(tier);
  }

  void _setRefreshStyle(VenireRefreshStyle style) {
    if (_refreshStyle == style) return;
    setState(() {
      _refreshStyle = style;
      _syncController();
    });
    widget.onRefreshStyleChanged?.call(style);
  }

  @override
  void didUpdateWidget(VenireApp oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncController();
  }

  @override
  void dispose() {
    _windowService?.dispose();
    _controller.dispose();
    unawaited(_registry.disposeAll());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // VenireShellScope 置于 MaterialApp 之上，确保根 Navigator 推入的任何全屏路由
    // （如 Ptilo → VenireImageReaderHost）、弹窗与底部抽屉都能读取到同一个宿主控制器。
    return VenireSystemColorsBuilder(
      enabled: _useDynamicColor,
      builder: (systemColors) {
        final themes = VenireHostThemes.resolve(
          preset: _preset,
          themePackId: _themePackId,
          systemColors: systemColors,
          customSeedColor: widget.customSeedColor,
          amoledBlack: _amoledBlack,
        );
        return VenireColorScope(
          colors: themes.colors,
          themeMode: _themeMode,
          child: VenireShellScope(
            controller: _controller,
            child: MaterialApp(
              restorationScopeId: 'venire',
              navigatorKey: widget.navigatorKey,
              title: widget.title,
              debugShowCheckedModeBanner: false,
              themeMode: _themeMode,
              theme: themes.light,
              darkTheme: themes.dark,
              themeAnimationDuration:
                  (_motionTier.isOff || _motionTier.enableThemeCrossFade)
                  ? Duration.zero
                  : VenireMotion.fastEffects,
              locale: widget.locale,
              supportedLocales:
                  widget.supportedLocales ?? const <Locale>[Locale('en', 'US')],
              localizationsDelegates: [
                const VenirePrismUiLocalizationsDelegate(),
                ...?widget.localizationsDelegates,
                ...GlobalMaterialLocalizations.delegates,
                ...kVenireMaterialUiLocalizationsDelegates,
              ],
              builder: (_, child) => VenireMotionScope(
                tier: _motionTier,
                child: VenireRefreshStyleScope(
                  style: _refreshStyle,
                  child: VenireExpressiveThemeBridge(
                    child: VenireThemeCrossFade(
                      child: child ?? const SizedBox.shrink(),
                    ),
                  ),
                ),
              ),
              home: VenireHostShell(
                title: widget.title,
                modules: widget.modules,
                preferredEntryModuleId: widget.preferredEntryModuleId,
                themeMode: _themeMode,
                preset: _preset,
                onSetThemeMode: _setThemeMode,
                onSetPreset: _setPreset,
                enablePlatformMenuBar: widget.enablePlatformMenuBar,
                androidTaskModuleId: widget.androidTaskModuleId,
                registry: _registry,
                shellController: _controller,
                mountedModuleIds: _mountedModuleIds,
                onActivateModule: _activateAndMount,
              ),
            ),
          ),
        );
      },
    );
  }
}

class VenireHostShell extends StatefulWidget {
  const VenireHostShell({
    super.key,
    required this.title,
    required this.modules,
    this.preferredEntryModuleId,
    this.themeMode = ThemeMode.dark,
    this.preset = VenirePalettePreset.ptiloSage,
    this.onSetThemeMode,
    this.onSetPreset,
    this.enablePlatformMenuBar = true,
    this.androidTaskModuleId,
    this.registry,
    this.shellController,
    this.mountedModuleIds,
    this.onActivateModule,
  });

  final String title;
  final List<VenireUiModule> modules;
  final String? preferredEntryModuleId;
  final ThemeMode themeMode;
  final VenirePalettePreset preset;
  final ValueChanged<ThemeMode>? onSetThemeMode;
  final ValueChanged<VenirePalettePreset>? onSetPreset;
  final bool enablePlatformMenuBar;
  final String? androidTaskModuleId;
  final VenireModuleRegistry? registry;
  final VenireShellController? shellController;
  final Set<String>? mountedModuleIds;
  final Future<void> Function(String moduleId)? onActivateModule;

  @override
  State<VenireHostShell> createState() => _VenireHostShellState();
}

class _VenireHostShellState extends State<VenireHostShell> {
  late final bool _ownsController;
  late final VenireModuleRegistry _registry;
  late final VenireShellController _controller;
  VenireWindowService? _windowService;
  late final Set<String> _mountedModuleIds;

  @override
  void initState() {
    super.initState();
    _ownsController = widget.registry == null || widget.shellController == null;
    if (_ownsController) {
      _mountedModuleIds = {};
      _registry = VenireModuleRegistry(
        widget.modules,
        preferredEntryModuleId: widget.preferredEntryModuleId,
      );
      if (widget.androidTaskModuleId != null) {
        _windowService = VenireWindowService.android(
          currentModuleId: widget.androidTaskModuleId!,
          fallbackSwitch: _activateAndMount,
        );
      }
      _controller = VenireShellController(
        modules: widget.modules,
        activeModuleId: _registry.activeModuleId,
        statusOf: _registry.statusOf,
        switchToModule: _activateAndMount,
        themeMode: widget.themeMode,
        preset: widget.preset,
        setThemeMode: (mode) => widget.onSetThemeMode?.call(mode),
        setPreset: (preset) => widget.onSetPreset?.call(preset),
        windowService: _windowService,
        ensureModuleInitialized: _ensureModuleInitialized,
        lastErrorOf: _registry.lastErrorOf,
        dispatcher: _registry,
      );
      _mountedModuleIds.add(_registry.activeModuleId);
      unawaited(_activateInitialModule(_registry.activeModuleId));
    } else {
      _registry = widget.registry!;
      _controller = widget.shellController!;
      _mountedModuleIds = widget.mountedModuleIds ?? {};
    }
  }

  Future<void> _activateInitialModule(String moduleId) async {
    await _registry.activate(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  Future<void> _activateAndMount(String moduleId) async {
    if (!_ownsController) {
      final activate = widget.onActivateModule;
      if (activate != null) {
        await activate(moduleId);
      } else {
        await _controller.switchToModule(moduleId);
      }
      return;
    }
    setState(() {
      _mountedModuleIds.add(moduleId);
    });
    await _registry.activate(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  Future<void> _ensureModuleInitialized(String moduleId) async {
    await _registry.ensureInitialized(moduleId);
    if (mounted) {
      _syncController(forceNotify: true);
      setState(() {});
    }
  }

  void _syncController({bool forceNotify = false}) {
    if (!_ownsController) return;
    _controller.syncState(
      modules: widget.modules,
      activeModuleId: _registry.activeModuleId,
      statusOf: _registry.statusOf,
      switchToModule: _activateAndMount,
      themeMode: widget.themeMode,
      preset: widget.preset,
      setThemeMode: (mode) => widget.onSetThemeMode?.call(mode),
      setPreset: (preset) => widget.onSetPreset?.call(preset),
      ensureModuleInitialized: _ensureModuleInitialized,
      dispatcher: _registry,
      forceNotify: forceNotify,
    );
  }

  @override
  void didUpdateWidget(VenireHostShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncController();
  }

  @override
  void dispose() {
    if (_ownsController) {
      _windowService?.dispose();
      _controller.dispose();
      unawaited(_registry.disposeAll());
    }
    super.dispose();
  }

  LogicalKeyboardKey _digitKey(int index) {
    const keys = [
      LogicalKeyboardKey.digit1,
      LogicalKeyboardKey.digit2,
      LogicalKeyboardKey.digit3,
      LogicalKeyboardKey.digit4,
      LogicalKeyboardKey.digit5,
      LogicalKeyboardKey.digit6,
      LogicalKeyboardKey.digit7,
      LogicalKeyboardKey.digit8,
      LogicalKeyboardKey.digit9,
    ];
    return keys[index];
  }

  List<PlatformMenuItem> _buildMacMenus() {
    final hasMultiModules = widget.modules.length > 1;
    return [
      PlatformMenu(
        label: widget.title,
        menus: [
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.about,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.about,
            ),
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.servicesSubmenu,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.servicesSubmenu,
            ),
          PlatformMenuItemGroup(
            members: [
              if (PlatformProvidedMenuItem.hasMenu(
                PlatformProvidedMenuItemType.hide,
              ))
                const PlatformProvidedMenuItem(
                  type: PlatformProvidedMenuItemType.hide,
                ),
              if (PlatformProvidedMenuItem.hasMenu(
                PlatformProvidedMenuItemType.hideOtherApplications,
              ))
                const PlatformProvidedMenuItem(
                  type: PlatformProvidedMenuItemType.hideOtherApplications,
                ),
              if (PlatformProvidedMenuItem.hasMenu(
                PlatformProvidedMenuItemType.showAllApplications,
              ))
                const PlatformProvidedMenuItem(
                  type: PlatformProvidedMenuItemType.showAllApplications,
                ),
            ],
          ),
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.quit,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.quit,
            ),
        ],
      ),
      PlatformMenu(
        label: '工作区',
        menus: [
          PlatformMenuItemGroup(
            members: [
              for (var i = 0; i < widget.modules.length; i++)
                PlatformMenuItem(
                  label:
                      '${widget.modules[i].descriptor.id == _registry.activeModuleId ? '✓ ' : '  '}${widget.modules[i].descriptor.displayName}',
                  shortcut: i < 9
                      ? SingleActivator(_digitKey(i), meta: true)
                      : null,
                  onSelected: () =>
                      _activateAndMount(widget.modules[i].descriptor.id),
                ),
            ],
          ),
          if (hasMultiModules)
            PlatformMenuItem(
              label: '切换下一个工作区',
              shortcut: const SingleActivator(
                LogicalKeyboardKey.backquote,
                meta: true,
              ),
              onSelected: _controller.switchToNextModule,
            ),
          PlatformMenuItemGroup(
            members: [
              PlatformMenuItem(
                label: widget.themeMode == ThemeMode.dark ? '切换浅色模式' : '切换深色模式',
                shortcut: const SingleActivator(
                  LogicalKeyboardKey.keyD,
                  meta: true,
                  shift: true,
                ),
                onSelected: _controller.toggleThemeMode,
              ),
              // Energy 使用官方手选色板，不接动态色；该开关仅对 Expressive 生效。
              PlatformMenuItem(
                label:
                    '${_controller.useDynamicColor ? '✓ ' : '  '}动态取色（Expressive）',
                onSelected:
                    _controller.themePackId == ExpressiveThemePack.packId
                    ? () => _controller.setUseDynamicColor(
                        !_controller.useDynamicColor,
                      )
                    : null,
              ),
              PlatformMenu(
                label:
                    '界面风格（当前：${VenireThemeRegistry.I.resolve(_controller.themePackId).displayName}）',
                menus: [
                  for (final pack in VenireThemeRegistry.I.packs)
                    PlatformMenuItem(
                      label:
                          '${pack.id == _controller.themePackId ? '✓ ' : '  '}'
                          '${pack.displayName}',
                      onSelected: () => _controller.setThemePackId(pack.id),
                    ),
                ],
              ),
              PlatformMenu(
                label:
                    '主题色板（当前：${widget.preset.label(VenireUiStringsScope.of(context))}）',
                menus: [
                  for (final preset in VenirePalettePreset.values)
                    PlatformMenuItem(
                      label:
                          '${preset == widget.preset ? '✓ ' : '  '}'
                          '${preset.label(VenireUiStringsScope.of(context))}',
                      onSelected: () => _controller.setPreset(preset),
                    ),
                ],
              ),
            ],
          ),
        ],
      ),
      PlatformMenu(
        label: '窗口',
        menus: [
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.minimizeWindow,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.minimizeWindow,
            ),
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.zoomWindow,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.zoomWindow,
            ),
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.toggleFullScreen,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.toggleFullScreen,
            ),
          if (PlatformProvidedMenuItem.hasMenu(
            PlatformProvidedMenuItemType.arrangeWindowsInFront,
          ))
            const PlatformProvidedMenuItem(
              type: PlatformProvidedMenuItemType.arrangeWindowsInFront,
            ),
        ],
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final activeIndex = widget.modules.indexWhere(
      (m) => m.descriptor.id == _registry.activeModuleId,
    );
    final safeIndex = activeIndex < 0 ? 0 : activeIndex;

    final body = Scaffold(
      resizeToAvoidBottomInset: false,
      body: VenireRetainedTabSwitcher(
        index: safeIndex,
        children: [
          for (final module in widget.modules) _buildModuleSlot(module),
        ],
      ),
    );

    final Widget scoped = _ownsController
        ? VenireShellScope(controller: _controller, child: body)
        : body;

    final useMacMenu =
        !kIsWeb &&
        defaultTargetPlatform == TargetPlatform.macOS &&
        widget.enablePlatformMenuBar;
    if (!useMacMenu) {
      return scoped;
    }

    return PlatformMenuBar(menus: _buildMacMenus(), child: scoped);
  }

  Widget _buildModuleSlot(VenireUiModule module) {
    final id = module.descriptor.id;
    if (!_mountedModuleIds.contains(id)) {
      return const SizedBox.shrink();
    }

    final status = _registry.statusOf(id);
    if (status == ModuleStatus.initializing) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const M3ELoadingIndicator(),
            const SizedBox(height: 12),
            Text('正在初始化 ${module.descriptor.displayName}...'),
          ],
        ),
      );
    }
    if (status == ModuleStatus.failed) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const GlyphIcon(AppGlyphs.error, size: 40),
              const SizedBox(height: 12),
              Text('${module.descriptor.displayName} 模块初始化失败（已隔离）'),
              const SizedBox(height: 8),
              Text('${_registry.lastErrorOf(id)}'),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () => _activateAndMount(id),
                child: const Text('重试加载'),
              ),
            ],
          ),
        ),
      );
    }
    return Builder(
      builder: (slotContext) => module.buildWorkspace(slotContext, _registry),
    );
  }
}

/// 桌面多窗口模式下承载单个独立模块窗口的内容容器。
class VenireWindowPane extends StatelessWidget {
  const VenireWindowPane({
    super.key,
    required this.title,
    required this.module,
    required this.registry,
    required this.dispatcher,
    required this.shellController,
    required this.onRetry,
    required this.windowTarget,
    this.enablePlatformMenuBar = false,
  });

  final String title;
  final VenireUiModule module;
  final VenireModuleRegistry registry;
  final CapabilityDispatcher dispatcher;
  final VenireShellController shellController;
  final VoidCallback onRetry;
  final VenireWindowTarget windowTarget;
  final bool enablePlatformMenuBar;

  @override
  Widget build(BuildContext context) {
    final id = module.descriptor.id;
    final status = registry.statusOf(id);
    final Widget content;
    if (status == ModuleStatus.initializing || status == ModuleStatus.dormant) {
      content = const Center(child: M3ELoadingIndicator());
    } else if (status == ModuleStatus.failed) {
      content = Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const GlyphIcon(AppGlyphs.error, size: 40),
              const SizedBox(height: 12),
              Text('${module.descriptor.displayName} 模块初始化失败（已隔离）'),
              const SizedBox(height: 8),
              Text('${registry.lastErrorOf(id)}'),
              const SizedBox(height: 16),
              FilledButton(onPressed: onRetry, child: const Text('重试加载')),
            ],
          ),
        ),
      );
    } else {
      content = Builder(
        builder: (slotContext) {
          final windowedModule = module;
          if (windowTarget.instanceId != null &&
              windowedModule is VenireWindowedUiModule) {
            return windowedModule.buildWindowWorkspace(
              slotContext,
              dispatcher,
              windowTarget,
            );
          }
          return module.buildWorkspace(slotContext, dispatcher);
        },
      );
    }

    final body = Scaffold(resizeToAvoidBottomInset: false, body: content);
    final Widget scoped = VenireShellScope.maybeOf(context) == shellController
        ? body
        : VenireShellScope(controller: shellController, child: body);
    if (!enablePlatformMenuBar) return scoped;

    LogicalKeyboardKey digitKey(int index) {
      const keys = [
        LogicalKeyboardKey.digit1,
        LogicalKeyboardKey.digit2,
        LogicalKeyboardKey.digit3,
        LogicalKeyboardKey.digit4,
        LogicalKeyboardKey.digit5,
        LogicalKeyboardKey.digit6,
        LogicalKeyboardKey.digit7,
        LogicalKeyboardKey.digit8,
        LogicalKeyboardKey.digit9,
      ];
      return keys[index];
    }

    final windowService = shellController.windowService;
    return PlatformMenuBar(
      menus: [
        PlatformMenu(
          label: title,
          menus: [
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.about,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.about,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.hide,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.hide,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.quit,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.quit,
              ),
          ],
        ),
        PlatformMenu(
          label: '工作区',
          menus: [
            PlatformMenuItemGroup(
              members: [
                for (var i = 0; i < shellController.modules.length; i++)
                  PlatformMenuItem(
                    label:
                        '${windowService?.isWindowOpen(shellController.modules[i].descriptor.id) == true ? '✓ ' : '  '}'
                        '${shellController.modules[i].descriptor.displayName}'
                        '${windowService?.isWindowOpen(shellController.modules[i].descriptor.id) == true ? '' : '（新窗口）'}',
                    shortcut: i < 9
                        ? SingleActivator(digitKey(i), meta: true)
                        : null,
                    onSelected: () => shellController.switchToModule(
                      shellController.modules[i].descriptor.id,
                    ),
                  ),
              ],
            ),
            if (shellController.modules.length > 1)
              PlatformMenuItem(
                label: '切换 / 打开下一个工作区窗口',
                shortcut: const SingleActivator(
                  LogicalKeyboardKey.backquote,
                  meta: true,
                ),
                onSelected: shellController.switchToNextModule,
              ),
          ],
        ),
        PlatformMenu(
          label: '窗口',
          menus: [
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.minimizeWindow,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.minimizeWindow,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.zoomWindow,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.zoomWindow,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.toggleFullScreen,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.toggleFullScreen,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.arrangeWindowsInFront,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.arrangeWindowsInFront,
              ),
          ],
        ),
      ],
      child: scoped,
    );
  }
}

/// 在宿主工作区面板（例如 Rossi 泳道）中按需初始化并挂载目标模块。
class VenireEmbeddedModuleHost extends StatefulWidget {
  const VenireEmbeddedModuleHost({super.key, required this.moduleId});

  final String moduleId;

  @override
  State<VenireEmbeddedModuleHost> createState() =>
      _VenireEmbeddedModuleHostState();
}

class _VenireEmbeddedModuleHostState extends State<VenireEmbeddedModuleHost> {
  Future<void>? _initFuture;
  Object? _lastInitError;

  VenireUiModule? _resolveModule(VenireShellController shell) {
    for (final module in shell.modules) {
      if (module.descriptor.id == widget.moduleId) {
        return module;
      }
    }
    return null;
  }

  void _ensureInitScheduled(VenireShellController shell) {
    final status = shell.statusOf(widget.moduleId);
    if (status != ModuleStatus.dormant || _initFuture != null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _runInit(shell);
    });
  }

  void _runInit(VenireShellController shell) {
    if (_initFuture != null) return;
    _lastInitError = null;
    final future = shell
        .ensureModuleInitialized(widget.moduleId)
        .catchError((Object err) {
          _lastInitError = err;
        })
        .whenComplete(() {
          _initFuture = null;
          if (mounted) {
            setState(() {});
          }
        });
    setState(() {
      _initFuture = future;
    });
  }

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    if (shell == null) {
      return const Center(child: Text('未找到 VenireShellScope'));
    }
    final module = _resolveModule(shell);
    if (module == null) {
      return Center(child: Text('未注册模块：${widget.moduleId}'));
    }

    final status = shell.statusOf(widget.moduleId);
    if (status == ModuleStatus.dormant) {
      _ensureInitScheduled(shell);
      return const Center(child: M3ELoadingIndicator());
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return const Center(child: M3ELoadingIndicator());
    }
    if (status == ModuleStatus.failed) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const GlyphIcon(AppGlyphs.error, size: 36),
              const SizedBox(height: 12),
              Text('${module.descriptor.displayName} 模块初始化失败'),
              if (_lastInitError != null) ...[
                const SizedBox(height: 8),
                Text('$_lastInitError'),
              ],
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () => _runInit(shell),
                child: const Text('重试加载'),
              ),
            ],
          ),
        ),
      );
    }

    final dispatcher = shell.dispatcher ?? const _NoopCapabilityDispatcher();
    if (module is VenireEmbeddedPanelModule) {
      return module.buildEmbeddedPanel(context, dispatcher);
    }
    return module.buildWorkspace(context, dispatcher);
  }
}

class _NoopCapabilityDispatcher implements CapabilityDispatcher {
  const _NoopCapabilityDispatcher();

  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    return const CapabilityResult.unhandled('嵌入式面板尚未连接能力路由器');
  }
}
