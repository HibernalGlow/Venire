import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ui_module.dart';
import 'venire_host_shell.dart';

Widget _wrapStandaloneReaderSurface(
  BuildContext context,
  Widget child, {
  String? title,
}) {
  if (Scaffold.maybeOf(context) != null) {
    return child;
  }
  return Scaffold(
    appBar: AppBar(title: title == null ? null : Text(title)),
    body: child,
  );
}

/// 直接在当前页面/气泡内原地渲染 Rossi 图片/漫画阅读器组件（非跨模块跳转移交）。
/// 保持 4 层隔离：调用方（如 `module_ptilo`）只依赖 `venire_shell_ui` + `venire_contracts`，
/// 不直接 import `module_rossi` 或 `zephyr`。
class VenireImageReaderHost extends StatefulWidget {
  const VenireImageReaderHost({
    super.key,
    required this.request,
    this.colorScheme,
    this.fallback,
  });

  final OpenMediaRequest request;

  /// 可选的一次性配色覆盖：传入后会自动缓存到阅读器引擎，后续打开可省略此参数。
  final ColorScheme? colorScheme;
  final WidgetBuilder? fallback;

  static VenireEmbeddedImageReaderProvider? _resolveProviderFromShell(
    VenireShellController? shell,
  ) {
    if (shell == null) return null;
    for (final module in shell.registeredModules) {
      if (module is VenireEmbeddedImageReaderProvider) return module;
    }
    return null;
  }

  /// 将宿主或调用方当前配色同步并缓存到嵌入式图片阅读器中，后续打开无需重复传参。
  static void syncPalette(
    BuildContext context, {
    ColorScheme? colorScheme,
    ColorScheme? lightScheme,
    ColorScheme? darkScheme,
    ThemeMode? themeMode,
  }) {
    final provider = _resolveProviderFromShell(VenireShellScope.maybeOf(context));
    if (provider == null) return;
    if (colorScheme != null || lightScheme != null || darkScheme != null) {
      provider.cacheImageReaderPalette(
        colorScheme: colorScheme,
        lightScheme: lightScheme,
        darkScheme: darkScheme,
        themeMode: themeMode,
      );
      return;
    }
    final colorScope = VenireColorScope.maybeOf(context);
    if (colorScope != null) {
      provider.cacheImageReaderPalette(
        lightScheme: colorScope.colors.light,
        darkScheme: colorScope.colors.dark,
        themeMode: colorScope.themeMode,
      );
      return;
    }
    provider.cacheImageReaderPalette(colorScheme: Theme.of(context).colorScheme);
  }

  /// 后台静默预热嵌入式图片阅读器（Rossi Rust 引擎 + SQLite + BLoC + 配色缓存），
  /// 避免首次点击看图时冷启动闪现加载圈。
  static void prewarm(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = _resolveProviderFromShell(shell);
    if (shell == null || provider == null) return;
    syncPalette(context);
    final id = provider.descriptor.id;
    if (shell.statusOf(id) == ModuleStatus.dormant) {
      unawaited(shell.ensureModuleInitialized(id));
    }
  }

  @override
  State<VenireImageReaderHost> createState() => _VenireImageReaderHostState();
}

class _VenireImageReaderHostState extends State<VenireImageReaderHost> {
  Future<void>? _initFuture;
  Widget? _cachedReader;
  OpenMediaRequest? _cachedRequest;
  ColorScheme? _cachedColorScheme;
  VenireEmbeddedImageReaderProvider? _cachedProvider;

  VenireEmbeddedImageReaderProvider? _resolveProvider(
    VenireShellController shell,
  ) => VenireImageReaderHost._resolveProviderFromShell(shell);

  void _startInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    final fut = shell.ensureModuleInitialized(moduleId).whenComplete(() {
      _initFuture = null;
      if (mounted) setState(() {});
    });
    setState(() {
      _initFuture = fut;
    });
  }

  void _scheduleInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    // 用 microtask 替代 postFrameCallback：若未提前预热，消除额外 1 帧空转延迟。
    Future<void>.microtask(() {
      if (!mounted || _initFuture != null) return;
      _startInit(shell, moduleId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = shell == null ? null : _resolveProvider(shell);
    if (shell == null || provider == null) {
      return widget.fallback?.call(context) ??
          _wrapStandaloneReaderSurface(
            context,
            const Center(child: Text('当前分发壳未装配图片阅读器组件（Rossi）')),
            title: widget.request.title,
          );
    }

    final id = provider.descriptor.id;
    final status = shell.statusOf(id);
    if (status == ModuleStatus.dormant) {
      _scheduleInit(shell, id);
      return _wrapStandaloneReaderSurface(
        context,
        const Center(child: M3ELoadingIndicator()),
        title: widget.request.title,
      );
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return _wrapStandaloneReaderSurface(
        context,
        const Center(child: M3ELoadingIndicator()),
        title: widget.request.title,
      );
    }
    if (status == ModuleStatus.failed) {
      final err = shell.lastErrorOf(id);
      return widget.fallback?.call(context) ??
          _wrapStandaloneReaderSurface(
            context,
            Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('${provider.descriptor.displayName} 阅读器组件初始化失败'),
                    if (err != null) ...[
                      const SizedBox(height: 8),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 420),
                        child: SelectableText(
                          '$err',
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Theme.of(context)
                                    .colorScheme
                                    .onSurfaceVariant,
                              ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 10,
                      runSpacing: 8,
                      alignment: WrapAlignment.center,
                      children: [
                        FilledButton(
                          onPressed: () => _startInit(shell, id),
                          child: const Text('重试加载'),
                        ),
                        if (err != null)
                          OutlinedButton.icon(
                            onPressed: () {
                              unawaited(
                                Clipboard.setData(
                                  ClipboardData(
                                    text:
                                        '${provider.descriptor.displayName} 阅读器组件初始化失败\n$err',
                                  ),
                                ),
                              );
                              CalmToast.show(
                                context,
                                title: '已复制初始化报错详情',
                                tone: CalmTone.success,
                              );
                            },
                            icon: const GlyphIcon(AppGlyphs.copy, size: 16),
                            label: const Text('复制报错'),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            title: widget.request.title,
          );
    }

    if (_cachedReader == null ||
        !identical(_cachedRequest, widget.request) ||
        _cachedColorScheme != widget.colorScheme ||
        !identical(_cachedProvider, provider)) {
      _cachedReader = provider.buildImageReader(
        context,
        widget.request,
        colorScheme: widget.colorScheme,
      );
      _cachedRequest = widget.request;
      _cachedColorScheme = widget.colorScheme;
      _cachedProvider = provider;
    }

    return _cachedReader ??
        widget.fallback?.call(context) ??
        _wrapStandaloneReaderSurface(
          context,
          const Center(child: Text('无法构建图片阅读器组件')),
          title: widget.request.title,
        );
  }
}

/// 直接在当前页面/气泡内原地渲染 Fushi 小说阅读器组件（非跨模块跳转移交）。
class VenireNovelReaderHost extends StatefulWidget {
  const VenireNovelReaderHost({
    super.key,
    required this.request,
    this.fallback,
  });

  final OpenNovelRequest request;
  final WidgetBuilder? fallback;

  static VenireEmbeddedNovelReaderProvider? _resolveProviderFromShell(
    VenireShellController? shell,
  ) {
    if (shell == null) return null;
    for (final module in shell.registeredModules) {
      if (module is VenireEmbeddedNovelReaderProvider) return module;
    }
    return null;
  }

  /// 后台静默预热 Fushi 嵌入式小说阅读器模块，消除首次点开小说时的冷启动闪现。
  static void prewarm(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = _resolveProviderFromShell(shell);
    if (shell == null || provider == null) return;
    final id = provider.descriptor.id;
    if (shell.statusOf(id) == ModuleStatus.dormant) {
      unawaited(shell.ensureModuleInitialized(id));
    }
  }

  @override
  State<VenireNovelReaderHost> createState() => _VenireNovelReaderHostState();
}

class _VenireNovelReaderHostState extends State<VenireNovelReaderHost> {
  Future<void>? _initFuture;
  Widget? _cachedReader;
  OpenNovelRequest? _cachedRequest;
  VenireEmbeddedNovelReaderProvider? _cachedProvider;

  VenireEmbeddedNovelReaderProvider? _resolveProvider(
    VenireShellController shell,
  ) => VenireNovelReaderHost._resolveProviderFromShell(shell);

  void _startInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    final fut = shell.ensureModuleInitialized(moduleId).whenComplete(() {
      _initFuture = null;
      if (mounted) setState(() {});
    });
    setState(() {
      _initFuture = fut;
    });
  }

  void _scheduleInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    Future<void>.microtask(() {
      if (!mounted || _initFuture != null) return;
      _startInit(shell, moduleId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = shell == null ? null : _resolveProvider(shell);
    if (shell == null || provider == null) {
      return widget.fallback?.call(context) ??
          _wrapStandaloneReaderSurface(
            context,
            const Center(child: Text('当前分发壳未装配小说阅读器组件（Fushi）')),
            title: widget.request.title,
          );
    }

    final id = provider.descriptor.id;
    final status = shell.statusOf(id);
    if (status == ModuleStatus.dormant) {
      _scheduleInit(shell, id);
      return _wrapStandaloneReaderSurface(
        context,
        const Center(child: M3ELoadingIndicator()),
        title: widget.request.title,
      );
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return _wrapStandaloneReaderSurface(
        context,
        const Center(child: M3ELoadingIndicator()),
        title: widget.request.title,
      );
    }
    if (status == ModuleStatus.failed) {
      return widget.fallback?.call(context) ??
          _wrapStandaloneReaderSurface(
            context,
            Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('${provider.descriptor.displayName} 小说阅读器组件初始化失败'),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: () => _startInit(shell, id),
                      child: const Text('重试加载'),
                    ),
                  ],
                ),
              ),
            ),
            title: widget.request.title,
          );
    }

    if (_cachedReader == null ||
        !identical(_cachedRequest, widget.request) ||
        !identical(_cachedProvider, provider)) {
      _cachedReader = provider.buildNovelReader(context, widget.request);
      _cachedRequest = widget.request;
      _cachedProvider = provider;
    }

    return _cachedReader ??
        widget.fallback?.call(context) ??
        _wrapStandaloneReaderSurface(
          context,
          const Center(child: Text('无法构建小说阅读器组件')),
          title: widget.request.title,
        );
  }
}

/// 直接在 Ptilo 等模块的设置页中原地渲染 Rossi 图片/漫画阅读器设置与操作绑定面板（ADR-0015 阶段 4）。
class VenireImageReaderSettingsHost extends StatefulWidget {
  const VenireImageReaderSettingsHost({
    super.key,
    this.fallback,
    this.consumerModuleId,
    this.autoInitialize = true,
  });

  final String? consumerModuleId;

  final WidgetBuilder? fallback;

  /// 为 false 时，若图片阅读器模块仍处于 `dormant` 休眠态，则仅展示按需加载入口卡，
  /// 避免在切换设置分组瞬间同步冷启完整阅读器引擎导致主线程卡顿。
  final bool autoInitialize;

  @override
  State<VenireImageReaderSettingsHost> createState() =>
      _VenireImageReaderSettingsHostState();
}

class _VenireImageReaderSettingsHostState
    extends State<VenireImageReaderSettingsHost> {
  Future<void>? _initFuture;

  VenireEmbeddedImageReaderProvider? _resolveProvider(
    VenireShellController shell,
  ) {
    for (final module in shell.registeredModules) {
      if (module is VenireEmbeddedImageReaderProvider) {
        return module;
      }
    }
    return null;
  }

  void _scheduleInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _initFuture != null) return;
      final fut = shell.ensureModuleInitialized(moduleId).whenComplete(() {
        _initFuture = null;
        if (mounted) setState(() {});
      });
      setState(() {
        _initFuture = fut;
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = shell == null ? null : _resolveProvider(shell);
    if (shell == null || provider == null) {
      return widget.fallback?.call(context) ?? const SizedBox.shrink();
    }

    final id = provider.descriptor.id;
    final status = shell.statusOf(id);
    if (status == ModuleStatus.dormant) {
      if (!widget.autoInitialize) {
        final scheme = Theme.of(context).colorScheme;
        final tt = Theme.of(context).textTheme;
        return VenireSurfaceCard(
          margin: EdgeInsets.zero,
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(10),
                ),
                alignment: Alignment.center,
                child: GlyphIcon(
                  AppGlyphs.openBook,
                  fill: 1.0,
                  size: 16,
                  color: scheme.onPrimaryContainer,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${provider.descriptor.displayName} 阅读器设置',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: tt.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '模块尚未启动，点击按需加载完整设置与键位绑定',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: tt.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.tonalIcon(
                key: const ValueKey('venire_image_reader_settings_lazy_load'),
                style: FilledButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                ),
                onPressed: () => _scheduleInit(shell, id),
                icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
                label: const Text('按需加载'),
              ),
            ],
          ),
        );
      }
      _scheduleInit(shell, id);
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 16),
        child: Center(child: M3ELoadingIndicator()),
      );
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 16),
        child: Center(child: M3ELoadingIndicator()),
      );
    }
    if (status == ModuleStatus.failed) {
      return widget.fallback?.call(context) ?? const SizedBox.shrink();
    }

    return provider.buildImageReaderSettings(
          context,
          consumerModuleId: widget.consumerModuleId,
        ) ??
        widget.fallback?.call(context) ??
        const SizedBox.shrink();
  }
}

/// 直接在 Ptilo 等模块的设置页中原地渲染 Fushi 小说阅读器排版与阅读偏好设置面板（ADR-0015 阶段 4）。
class VenireNovelReaderSettingsHost extends StatefulWidget {
  const VenireNovelReaderSettingsHost({super.key, this.fallback});

  final WidgetBuilder? fallback;

  @override
  State<VenireNovelReaderSettingsHost> createState() =>
      _VenireNovelReaderSettingsHostState();
}

class _VenireNovelReaderSettingsHostState
    extends State<VenireNovelReaderSettingsHost> {
  Future<void>? _initFuture;

  VenireEmbeddedNovelReaderProvider? _resolveProvider(
    VenireShellController shell,
  ) {
    for (final module in shell.registeredModules) {
      if (module is VenireEmbeddedNovelReaderProvider) {
        return module;
      }
    }
    return null;
  }

  void _scheduleInit(VenireShellController shell, String moduleId) {
    if (_initFuture != null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _initFuture != null) return;
      final fut = shell.ensureModuleInitialized(moduleId).whenComplete(() {
        _initFuture = null;
        if (mounted) setState(() {});
      });
      setState(() {
      _initFuture = fut;
    });
    });
  }

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final provider = shell == null ? null : _resolveProvider(shell);
    if (shell == null || provider == null) {
      return widget.fallback?.call(context) ?? const SizedBox.shrink();
    }

    final id = provider.descriptor.id;
    final status = shell.statusOf(id);
    if (status == ModuleStatus.dormant) {
      _scheduleInit(shell, id);
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 16),
        child: Center(child: M3ELoadingIndicator()),
      );
    }
    if (status == ModuleStatus.initializing || _initFuture != null) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 16),
        child: Center(child: M3ELoadingIndicator()),
      );
    }
    if (status == ModuleStatus.failed) {
      return widget.fallback?.call(context) ?? const SizedBox.shrink();
    }

    return provider.buildNovelReaderSettings(context) ??
        widget.fallback?.call(context) ??
        const SizedBox.shrink();
  }
}
