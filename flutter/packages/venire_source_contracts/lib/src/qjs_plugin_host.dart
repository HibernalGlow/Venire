import 'dart:typed_data';

import 'source_models.dart';

/// QuickJS bundle 安装结果（与 Rossi `QjsBundleInstallResult` 字段对齐）。
final class VenireQjsBundleInstallResult {
  const VenireQjsBundleInstallResult({
    required this.usedBytecode,
    this.bytecodeError,
  });

  final bool usedBytecode;
  final String? bytecodeError;
}

/// 宿主代理网络拉取结果（复用 Rossi 全局代理 / DoH / ECH / TLS 策略）。
final class VenireQjsRemoteFetchResponse {
  const VenireQjsRemoteFetchResponse({
    required this.status,
    required this.url,
    required this.body,
    this.headers = const <String, String>{},
  });

  final int status;
  final String url;
  final Uint8List body;
  final Map<String, String> headers;

  bool get ok => status >= 200 && status < 300;

  String? header(String name) {
    final target = name.toLowerCase();
    for (final entry in headers.entries) {
      if (entry.key.toLowerCase() == target) return entry.value;
    }
    return null;
  }
}

/// 跨模块共享的 QuickJS 插件宿主契约（方案 A）：
/// - 在 Venire 聚合壳中由 `module_rossi` 绑定 Rossi 唯一的 `rquickjs` 运行时
///   （共享全局 HTTP/SOCKS5 代理、DoH、ECH、TLS 开关、字节码缓存与调试快照）；
/// - 在独立版 Ptilo 或测试环境中，可由独立 QJS 宿主实现绑定，或未绑定时自动回退原生内核。
abstract interface class VenireQjsPluginHost {
  String get hostName;

  bool get isAvailable;

  /// 确保指定 `runtimeName` 已加载对应的 CommonJS bundle（幂等，已加载同名 bundle 时跳过）。
  Future<VenireQjsBundleInstallResult> ensureBundle({
    required String runtimeName,
    required String bundleName,
    required String bundleJs,
    Uint8List? bytecode,
    bool forceReplace = false,
  });

  /// 调用已加载 bundle 的导出函数（`module.exports[fnPath]`），参数与返回值均为 JSON 对象。
  /// 参数遵循 Rossi 统一信封约定：`{ ...core, extern: {...} }`。
  Future<Map<String, Object?>> callJson({
    required String runtimeName,
    required String sourceId,
    required String fnPath,
    required Map<String, Object?> args,
    Map<String, Object?> extern = const {},
    Map<String, Object?>? siteNetworkProfile,
    String taskGroupKey = '',
  });

  /// 按任务组取消指定 runtime 上仍在执行的异步 JS 任务。
  Future<void> cancelTaskGroup({
    required String runtimeName,
    required String taskGroupKey,
  });

  /// 释放指定 runtime（用于插件热更新或卸载）。
  Future<bool> dropRuntime(String runtimeName);
}

/// 可选扩展宿主契约：为外部 QuickJS 站点插件的更新、覆盖与热校验提供
/// 一次性 `getInfo()` 探测、Brotli 解压与复用全局网络策略的远程拉取。
abstract interface class VenireQjsPluginUpdateHost
    implements VenireQjsPluginHost {
  /// 在一次性隔离 QJS 运行时中执行 `getInfo()`（对齐 Rossi `callGetInfoByGlobalQjs`）。
  Future<Map<String, Object?>> inspectBundleInfo(String bundleJs);

  /// 使用原生 Brotli 解压 `.cjs.br` / `.br` 插件包（对齐 Rossi `decompressExtreme`）。
  Future<Uint8List> decompressBrotli(List<int> bytes);

  /// 使用宿主网络栈拉取远端资源（共享代理、DoH、ECH 与 TLS 策略）。
  Future<VenireQjsRemoteFetchResponse> fetchRemoteBytes(
    String url, {
    Map<String, String> headers = const {},
    Duration connectTimeout = const Duration(seconds: 12),
    Duration receiveTimeout = const Duration(seconds: 30),
  });
}

typedef VenireQjsHostListener = void Function();

/// 进程级共享 QuickJS 宿主注册中心。
final class VenireQjsPluginHostRegistry {
  VenireQjsPluginHostRegistry();

  static final VenireQjsPluginHostRegistry instance =
      VenireQjsPluginHostRegistry();

  VenireQjsPluginHost? _host;
  final List<VenireQjsHostListener> _listeners = [];

  VenireQjsPluginHost? get activeHost => _host;

  bool get isAvailable => _host?.isAvailable ?? false;

  void addListener(VenireQjsHostListener listener) {
    if (!_listeners.contains(listener)) {
      _listeners.add(listener);
    }
  }

  void removeListener(VenireQjsHostListener listener) {
    _listeners.remove(listener);
  }

  void _notify() {
    for (final listener in List<VenireQjsHostListener>.of(_listeners)) {
      listener();
    }
  }

  void registerHost(VenireQjsPluginHost host) {
    if (identical(_host, host)) return;
    _host = host;
    _notify();
  }

  void unregisterHost(VenireQjsPluginHost host) {
    if (!identical(_host, host)) return;
    _host = null;
    _notify();
  }
}

/// 单个 QuickJS 图站 / 创作者归档站插件描述（CommonJS bundle + 元数据）。
final class VenireQjsSitePlugin {
  const VenireQjsSitePlugin({
    required this.pluginId,
    required this.sourceId,
    required this.runtimeName,
    required this.version,
    required this.bundleJs,
    required this.descriptor,
    this.archetype = 'booru',
    this.aliases = const [],
    this.supportsPopular = false,
    this.supportsAutocomplete = false,
    this.supportsRemoteFavorite = false,
    this.supportsRemoteFollow = false,
    this.supportsComments = false,
    this.supportsNotes = false,
    this.supportsRelated = false,
    this.manifestJson,
    this.npmName = '',
    this.updateUrl = '',
    this.isExternalOverride = false,
    this.overrideSourceLabel,
    this.updatedAt,
  });

  final String pluginId;
  final String sourceId;
  final String runtimeName;
  final String version;
  final String bundleJs;
  final ContentSourceDescriptor descriptor;

  /// `'booru'` | `'creator_archive'` | `'comic'`
  final String archetype;

  /// 可匹配该插件的 sourceId 别名（例如 `['danbooru', 'booru.danbooru']`）。
  final List<String> aliases;

  final bool supportsPopular;
  final bool supportsAutocomplete;
  final bool supportsRemoteFavorite;
  final bool supportsRemoteFollow;
  final bool supportsComments;
  final bool supportsNotes;
  final bool supportsRelated;

  /// 动态 `getInfo().ptilo` 扩展清单 JSON（外部覆盖或新增站点时由脚本运行时提供）。
  final String? manifestJson;

  /// 插件自身 npm 更新通道包名（对齐 Rossi `getInfo().npmName`）。
  final String npmName;

  /// 插件自身远端更新通道地址（GitHub Release API 或直链，对齐 Rossi `getInfo().updateUrl`）。
  final String updateUrl;

  /// 是否来自外部更新 / 本地覆盖（而非编译时内置基线）。
  final bool isExternalOverride;

  /// 覆盖来源说明（例如 `'本地文件: danbooru.cjs'` 或 `'网络地址: https://...'`）。
  final String? overrideSourceLabel;

  /// 最近一次外部覆盖或更新的时间（UTC）。
  final DateTime? updatedAt;

  VenireQjsSitePlugin copyWith({
    String? pluginId,
    String? sourceId,
    String? runtimeName,
    String? version,
    String? bundleJs,
    ContentSourceDescriptor? descriptor,
    String? archetype,
    List<String>? aliases,
    bool? supportsPopular,
    bool? supportsAutocomplete,
    bool? supportsRemoteFavorite,
    bool? supportsRemoteFollow,
    bool? supportsComments,
    bool? supportsNotes,
    bool? supportsRelated,
    String? manifestJson,
    String? npmName,
    String? updateUrl,
    bool? isExternalOverride,
    String? overrideSourceLabel,
    DateTime? updatedAt,
  }) => VenireQjsSitePlugin(
    pluginId: pluginId ?? this.pluginId,
    sourceId: sourceId ?? this.sourceId,
    runtimeName: runtimeName ?? this.runtimeName,
    version: version ?? this.version,
    bundleJs: bundleJs ?? this.bundleJs,
    descriptor: descriptor ?? this.descriptor,
    archetype: archetype ?? this.archetype,
    aliases: aliases ?? this.aliases,
    supportsPopular: supportsPopular ?? this.supportsPopular,
    supportsAutocomplete: supportsAutocomplete ?? this.supportsAutocomplete,
    supportsRemoteFavorite:
        supportsRemoteFavorite ?? this.supportsRemoteFavorite,
    supportsRemoteFollow: supportsRemoteFollow ?? this.supportsRemoteFollow,
    supportsComments: supportsComments ?? this.supportsComments,
    supportsNotes: supportsNotes ?? this.supportsNotes,
    supportsRelated: supportsRelated ?? this.supportsRelated,
    manifestJson: manifestJson ?? this.manifestJson,
    npmName: npmName ?? this.npmName,
    updateUrl: updateUrl ?? this.updateUrl,
    isExternalOverride: isExternalOverride ?? this.isExternalOverride,
    overrideSourceLabel: overrideSourceLabel ?? this.overrideSourceLabel,
    updatedAt: updatedAt ?? this.updatedAt,
  );
}

/// QuickJS 站点插件注册表：按规范 sourceId 索引已注册的 JS 站点脚本，
/// 支持内置基线与外部更新/覆盖分层热替换，并在首次调用时惰性安装到
/// [VenireQjsPluginHostRegistry] 提供的宿主运行时。
final class VenireQjsSitePluginRegistry {
  VenireQjsSitePluginRegistry({VenireQjsPluginHostRegistry? hostRegistry})
    : _hostRegistry = hostRegistry ?? VenireQjsPluginHostRegistry.instance;

  static final VenireQjsSitePluginRegistry instance =
      VenireQjsSitePluginRegistry();

  final VenireQjsPluginHostRegistry _hostRegistry;
  final Map<String, VenireQjsSitePlugin> _builtInBySourceKey = {};
  final Map<String, VenireQjsSitePlugin> _overrideBySourceKey = {};
  final Map<String, VenireQjsSitePlugin> _bySourceKey = {};
  final Set<String> _installedRuntimeKeys = {};
  final Map<String, Future<void>> _installing = {};
  final Map<String, int> _runtimeGeneration = {};
  final List<VenireQjsHostListener> _listeners = [];

  static String normalizeSourceKey(String raw) {
    var s = raw.trim().toLowerCase();
    if (s.startsWith('booru.')) s = s.substring('booru.'.length);
    if (s.startsWith('prisma.')) s = s.substring('prisma.'.length);
    if (s == 'pawarchive') return 'pawchive';
    return s;
  }

  void addListener(VenireQjsHostListener listener) {
    if (!_listeners.contains(listener)) {
      _listeners.add(listener);
    }
  }

  void removeListener(VenireQjsHostListener listener) {
    _listeners.remove(listener);
  }

  void _notify() {
    for (final listener in List<VenireQjsHostListener>.of(_listeners)) {
      listener();
    }
  }

  Set<String> _keysForPlugin(
    VenireQjsSitePlugin plugin, {
    VenireQjsSitePlugin? fallbackBuiltIn,
  }) {
    final keys = <String>{normalizeSourceKey(plugin.sourceId)};
    for (final alias in plugin.aliases) {
      final k = normalizeSourceKey(alias);
      if (k.isNotEmpty) keys.add(k);
    }
    if (fallbackBuiltIn != null) {
      keys.add(normalizeSourceKey(fallbackBuiltIn.sourceId));
      for (final alias in fallbackBuiltIn.aliases) {
        final k = normalizeSourceKey(alias);
        if (k.isNotEmpty) keys.add(k);
      }
    }
    keys.removeWhere((k) => k.isEmpty);
    return keys;
  }

  void _invalidateRuntime(String runtimeName) {
    _runtimeGeneration[runtimeName] = (_runtimeGeneration[runtimeName] ?? 0) + 1;
    final marker = '::$runtimeName::';
    _installedRuntimeKeys.removeWhere((key) => key.contains(marker));
  }

  void register(VenireQjsSitePlugin plugin) {
    final keys = _keysForPlugin(plugin);
    for (final key in keys) {
      _builtInBySourceKey[key] = plugin;
      if (!_overrideBySourceKey.containsKey(key)) {
        _bySourceKey[key] = plugin;
      }
    }
    if (!keys.any(_overrideBySourceKey.containsKey)) {
      _installedRuntimeKeys.removeWhere(
        (key) => key.contains('::${plugin.runtimeName}::'),
      );
    }
  }

  void registerAll(Iterable<VenireQjsSitePlugin> plugins) {
    for (final p in plugins) {
      register(p);
    }
  }

  /// 应用外部更新或本地覆盖脚本（保留内置基线以便随时恢复）。
  void applyOverride(VenireQjsSitePlugin plugin) {
    final primaryKey = normalizeSourceKey(plugin.sourceId);
    final builtIn = _builtInBySourceKey[primaryKey];
    final effective = plugin.isExternalOverride
        ? plugin
        : plugin.copyWith(isExternalOverride: true);
    final keys = _keysForPlugin(effective, fallbackBuiltIn: builtIn);
    for (final key in keys) {
      _overrideBySourceKey[key] = effective;
      _bySourceKey[key] = effective;
    }
    _invalidateRuntime(effective.runtimeName);
    if (builtIn != null && builtIn.runtimeName != effective.runtimeName) {
      _invalidateRuntime(builtIn.runtimeName);
    }
    _notify();
  }

  /// 应用外部覆盖并在宿主就绪时立即热替换 QuickJS 运行时（先装后卸语义）。
  Future<void> applyOverrideAndReload(VenireQjsSitePlugin plugin) async {
    applyOverride(plugin);
    final active = bySourceId(plugin.sourceId);
    if (active == null) return;
    final host = _hostRegistry.activeHost;
    if (host == null || !host.isAvailable) return;
    await ensureLoaded(active, forceReplace: true);
  }

  /// 移除指定站点的外部覆盖，自动回退到编译时内置插件（若存在）。
  bool removeOverride(String sourceId) {
    final key = normalizeSourceKey(sourceId);
    final existing = _overrideBySourceKey[key];
    if (existing == null) return false;
    final builtIn = _builtInBySourceKey[key];
    final keys = _keysForPlugin(existing, fallbackBuiltIn: builtIn);
    for (final k in keys) {
      _overrideBySourceKey.remove(k);
      if (_builtInBySourceKey.containsKey(k)) {
        _bySourceKey[k] = _builtInBySourceKey[k]!;
      } else {
        _bySourceKey.remove(k);
      }
    }
    _invalidateRuntime(existing.runtimeName);
    if (builtIn != null && builtIn.runtimeName != existing.runtimeName) {
      _invalidateRuntime(builtIn.runtimeName);
    }
    _notify();
    return true;
  }

  /// 移除外部覆盖并释放旧 QuickJS 运行时，使下次调用重新加载内置脚本。
  Future<bool> removeOverrideAndReload(String sourceId) async {
    final existing = overrideBySourceId(sourceId);
    final removed = removeOverride(sourceId);
    if (!removed || existing == null) return false;
    final host = _hostRegistry.activeHost;
    if (host != null && host.isAvailable) {
      try {
        await host.dropRuntime(existing.runtimeName);
      } catch (_) {
        // 运行时尚未初始化或释放失败时不阻断回退流程。
      }
    }
    return true;
  }

  VenireQjsSitePlugin? bySourceId(String sourceId) =>
      _bySourceKey[normalizeSourceKey(sourceId)];

  VenireQjsSitePlugin? builtInBySourceId(String sourceId) =>
      _builtInBySourceKey[normalizeSourceKey(sourceId)];

  VenireQjsSitePlugin? overrideBySourceId(String sourceId) =>
      _overrideBySourceKey[normalizeSourceKey(sourceId)];

  bool hasOverride(String sourceId) => overrideBySourceId(sourceId) != null;

  bool hasPluginForSource(String sourceId) => bySourceId(sourceId) != null;

  List<VenireQjsSitePlugin> get all {
    final seen = <String>{};
    return [
      for (final p in _bySourceKey.values)
        if (seen.add('${p.pluginId}::${p.sourceId}')) p,
    ];
  }

  List<VenireQjsSitePlugin> get overrides {
    final seen = <String>{};
    return [
      for (final p in _overrideBySourceKey.values)
        if (seen.add('${p.pluginId}::${p.sourceId}')) p,
    ];
  }

  void clear() {
    _builtInBySourceKey.clear();
    _overrideBySourceKey.clear();
    _bySourceKey.clear();
    _installedRuntimeKeys.clear();
    _installing.clear();
    _runtimeGeneration.clear();
    _notify();
  }

  bool get hasAvailableHost => _hostRegistry.isAvailable;

  VenireQjsPluginHost? get activeHost => _hostRegistry.activeHost;

  /// 确保插件已在当前 QuickJS 宿主中加载，并发请求单飞去重。
  Future<VenireQjsPluginHost?> ensureLoaded(
    VenireQjsSitePlugin plugin, {
    bool forceReplace = false,
  }) async {
    final host = _hostRegistry.activeHost;
    if (host == null || !host.isAvailable) return null;
    final gen = _runtimeGeneration[plugin.runtimeName] ?? 0;
    final installKey =
        '${host.hostName}::${plugin.runtimeName}::${plugin.version}::g$gen';
    if (!forceReplace && _installedRuntimeKeys.contains(installKey)) {
      return host;
    }

    final inflight = _installing[installKey];
    if (!forceReplace && inflight != null) {
      await inflight;
      return host;
    }

    final shouldForce = forceReplace || gen > 0;
    final bundleName = gen == 0
        ? '${plugin.pluginId}@${plugin.version}'
        : '${plugin.pluginId}@${plugin.version}#g$gen';
    final future = () async {
      await host.ensureBundle(
        runtimeName: plugin.runtimeName,
        bundleName: bundleName,
        bundleJs: plugin.bundleJs,
        forceReplace: shouldForce,
      );
      _installedRuntimeKeys.add(installKey);
    }();
    _installing[installKey] = future;
    try {
      await future;
      return host;
    } finally {
      _installing.remove(installKey);
    }
  }

  /// 调用指定站点的 QuickJS 导出方法；宿主不可用或未注册插件时返回 `null`。
  Future<Map<String, Object?>?> invokeSite({
    required String sourceId,
    required String fnPath,
    required Map<String, Object?> args,
    Map<String, Object?> extern = const {},
    Map<String, Object?>? siteNetworkProfile,
    String taskGroupKey = '',
  }) async {
    final plugin = bySourceId(sourceId);
    if (plugin == null) return null;
    final host = await ensureLoaded(plugin);
    if (host == null) return null;
    return host.callJson(
      runtimeName: plugin.runtimeName,
      sourceId: plugin.sourceId,
      fnPath: fnPath,
      args: args,
      extern: extern,
      siteNetworkProfile: siteNetworkProfile,
      taskGroupKey: taskGroupKey,
    );
  }
}
