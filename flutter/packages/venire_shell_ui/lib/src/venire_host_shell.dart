import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_runtime/venire_runtime.dart';

import 'ui_module.dart';
import 'venire_host_themes.dart';
import 'venire_window_service.dart';

/// Venire 统一宿主控制句柄：供子模块设置页、路由页与 macOS 系统菜单切换工作区与外观。
class VenireShellController extends ChangeNotifier {
  VenireShellController({
    required List<VenireUiModule> modules,
    required String activeModuleId,
    required ModuleStatus Function(String moduleId) statusOf,
    required Future<void> Function(String moduleId) switchToModule,
    required ThemeMode themeMode,
    required VenirePalettePreset preset,
    required ValueChanged<ThemeMode> setThemeMode,
    required ValueChanged<VenirePalettePreset> setPreset,
    VenireWindowService? windowService,
    Future<void> Function(String moduleId)? ensureModuleInitialized,
    CapabilityDispatcher? dispatcher,
  }) : _modules = modules,
       _activeModuleId = activeModuleId,
       _statusOf = statusOf,
       _switchToModule = switchToModule,
       _themeMode = themeMode,
       _preset = preset,
       _setThemeMode = setThemeMode,
       _setPreset = setPreset,
       _windowService = windowService,
       _ensureModuleInitialized = ensureModuleInitialized,
       _dispatcher = dispatcher;

  List<VenireUiModule> _modules;
  String _activeModuleId;
  ModuleStatus Function(String moduleId) _statusOf;
  Future<void> Function(String moduleId) _switchToModule;
  ThemeMode _themeMode;
  VenirePalettePreset _preset;
  ValueChanged<ThemeMode> _setThemeMode;
  ValueChanged<VenirePalettePreset> _setPreset;
  final VenireWindowService? _windowService;
  Future<void> Function(String moduleId)? _ensureModuleInitialized;
  CapabilityDispatcher? _dispatcher;

  List<VenireUiModule> get modules => List.unmodifiable(_modules);
  String get activeModuleId => _activeModuleId;
  ThemeMode get themeMode => _themeMode;
  VenirePalettePreset get preset => _preset;
  bool get isDarkMode => _themeMode == ThemeMode.dark;
  VenireWindowService? get windowService => _windowService;
  CapabilityDispatcher? get dispatcher => _dispatcher;

  ModuleStatus statusOf(String moduleId) => _statusOf(moduleId);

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
    Future<void> Function(String moduleId)? ensureModuleInitialized,
    CapabilityDispatcher? dispatcher,
    bool forceNotify = false,
  }) {
    final changed =
        forceNotify ||
        _activeModuleId != activeModuleId ||
        _themeMode != themeMode ||
        _preset != preset ||
        _modules.length != modules.length;
    _modules = modules;
    _activeModuleId = activeModuleId;
    _statusOf = statusOf;
    _switchToModule = switchToModule;
    _themeMode = themeMode;
    _preset = preset;
    _setThemeMode = setThemeMode;
    _setPreset = setPreset;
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
    this.preferredEntryModuleId,
    this.initialPreset = VenirePalettePreset.system,
    this.customSeedColor,
    this.amoledBlack = false,
    this.initialThemeMode = ThemeMode.dark,
    this.enablePlatformMenuBar = true,
    this.androidTaskModuleId,
    this.locale,
    this.supportedLocales,
    this.localizationsDelegates,
  });

  final String title;
  final List<VenireUiModule> modules;
  final String? preferredEntryModuleId;
  final VenirePalettePreset initialPreset;
  final Color? customSeedColor;
  final bool amoledBlack;
  final ThemeMode initialThemeMode;
  final bool enablePlatformMenuBar;
  final String? androidTaskModuleId;

  /// i18n 接线（AGENTS.md §5）：分发壳传入自身翻译表的 locale 配置。
  /// 为 null 时 MaterialApp 使用 Flutter 默认委托，行为与旧版一致。
  final Locale? locale;
  final List<Locale>? supportedLocales;
  final Iterable<LocalizationsDelegate<dynamic>>? localizationsDelegates;

  @override
  State<VenireApp> createState() => _VenireAppState();
}

class _VenireAppState extends State<VenireApp> {
  late VenirePalettePreset _preset;
  late ThemeMode _themeMode;
  late final VenireModuleRegistry _registry;
  late final VenireShellController _controller;
  VenireWindowService? _windowService;
  final Set<String> _mountedModuleIds = {};

  @override
  void initState() {
    super.initState();
    _preset = widget.initialPreset;
    _themeMode = widget.initialThemeMode;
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
      themeMode: _themeMode,
      preset: _preset,
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
      windowService: _windowService,
      ensureModuleInitialized: _ensureModuleInitialized,
      dispatcher: _registry,
    );
    unawaited(_activateAndMount(_registry.activeModuleId));
  }

  Future<void> _activateAndMount(String moduleId) async {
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
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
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
  }

  void _setThemeMode(ThemeMode mode) {
    if (_themeMode == mode) return;
    setState(() {
      _themeMode = mode;
      _syncController();
    });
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
      builder: (systemColors) {
        final themes = VenireHostThemes.resolve(
          preset: _preset,
          systemColors: systemColors,
          customSeedColor: widget.customSeedColor,
          amoledBlack: widget.amoledBlack,
        );
        return VenireColorScope(
          colors: themes.colors,
          themeMode: _themeMode,
          child: VenireShellScope(
            controller: _controller,
            child: MaterialApp(
              title: widget.title,
              debugShowCheckedModeBanner: false,
              themeMode: _themeMode,
              theme: themes.light,
              darkTheme: themes.dark,
              locale: widget.locale,
              supportedLocales:
                  widget.supportedLocales ?? const <Locale>[Locale('en', 'US')],
              localizationsDelegates: [
                const VenirePrismUiLocalizationsDelegate(),
                ...?widget.localizationsDelegates,
              ],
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
        dispatcher: _registry,
      );
      unawaited(_activateAndMount(_registry.activeModuleId));
    } else {
      _registry = widget.registry!;
      _controller = widget.shellController!;
      _mountedModuleIds = widget.mountedModuleIds ?? {};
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
              PlatformMenu(
                label: '主题色板（当前：${widget.preset.label}）',
                menus: [
                  for (final preset in VenirePalettePreset.values)
                    PlatformMenuItem(
                      label:
                          '${preset == widget.preset ? '✓ ' : '  '}${preset.label}',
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
      body: IndexedStack(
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
      return const Center(child: CircularProgressIndicator());
    }
    if (status == ModuleStatus.failed) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 40),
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
    this.enablePlatformMenuBar = false,
  });

  final String title;
  final VenireUiModule module;
  final VenireModuleRegistry registry;
  final CapabilityDispatcher dispatcher;
  final VenireShellController shellController;
  final VoidCallback onRetry;
  final bool enablePlatformMenuBar;

  @override
  Widget build(BuildContext context) {
    final id = module.descriptor.id;
    final status = registry.statusOf(id);
    final Widget content;
    if (status == ModuleStatus.initializing || status == ModuleStatus.dormant) {
      content = const Center(child: CircularProgressIndicator());
    } else if (status == ModuleStatus.failed) {
      content = Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 40),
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
        builder: (slotContext) =>
            module.buildWorkspace(slotContext, dispatcher),
      );
    }

    final body = Scaffold(body: content);
    final Widget scoped = VenireShellScope.maybeOf(context) == shellController
        ? body
        : VenireShellScope(controller: shellController, child: body);
    if (!enablePlatformMenuBar) return scoped;

    return PlatformMenuBar(
      menus: [
        PlatformMenu(
          label: title,
          menus: [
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
            for (final m in shellController.modules)
              PlatformMenuItem(
                label: m.descriptor.displayName,
                onSelected: () =>
                    shellController.switchToModule(m.descriptor.id),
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
      return const Center(child: CircularProgressIndicator());
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return const Center(child: CircularProgressIndicator());
    }
    if (status == ModuleStatus.failed) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 36),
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
