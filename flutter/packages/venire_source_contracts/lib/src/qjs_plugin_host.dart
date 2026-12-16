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
}

/// QuickJS 站点插件注册表：按规范 sourceId 索引已注册的 JS 站点脚本，
/// 并在首次调用时惰性安装到 [VenireQjsPluginHostRegistry] 提供的宿主运行时。
final class VenireQjsSitePluginRegistry {
  VenireQjsSitePluginRegistry({VenireQjsPluginHostRegistry? hostRegistry})
    : _hostRegistry = hostRegistry ?? VenireQjsPluginHostRegistry.instance;

  static final VenireQjsSitePluginRegistry instance =
      VenireQjsSitePluginRegistry();

  final VenireQjsPluginHostRegistry _hostRegistry;
  final Map<String, VenireQjsSitePlugin> _bySourceKey = {};
  final Set<String> _installedRuntimeKeys = {};
  final Map<String, Future<void>> _installing = {};

  static String normalizeSourceKey(String raw) {
    var s = raw.trim().toLowerCase();
    if (s.startsWith('booru.')) s = s.substring('booru.'.length);
    if (s.startsWith('prisma.')) s = s.substring('prisma.'.length);
    if (s == 'pawarchive') return 'pawchive';
    return s;
  }

  void register(VenireQjsSitePlugin plugin) {
    final primaryKey = normalizeSourceKey(plugin.sourceId);
    _bySourceKey[primaryKey] = plugin;
    for (final alias in plugin.aliases) {
      final k = normalizeSourceKey(alias);
      if (k.isNotEmpty) _bySourceKey[k] = plugin;
    }
    _installedRuntimeKeys.remove('${plugin.runtimeName}::${plugin.version}');
  }

  void registerAll(Iterable<VenireQjsSitePlugin> plugins) {
    for (final p in plugins) {
      register(p);
    }
  }

  VenireQjsSitePlugin? bySourceId(String sourceId) =>
      _bySourceKey[normalizeSourceKey(sourceId)];

  bool hasPluginForSource(String sourceId) => bySourceId(sourceId) != null;

  List<VenireQjsSitePlugin> get all {
    final seen = <String>{};
    return [
      for (final p in _bySourceKey.values)
        if (seen.add(p.pluginId)) p,
    ];
  }

  void clear() {
    _bySourceKey.clear();
    _installedRuntimeKeys.clear();
    _installing.clear();
  }

  bool get hasAvailableHost => _hostRegistry.isAvailable;

  /// 确保插件已在当前 QuickJS 宿主中加载，并发请求单飞去重。
  Future<VenireQjsPluginHost?> ensureLoaded(VenireQjsSitePlugin plugin) async {
    final host = _hostRegistry.activeHost;
    if (host == null || !host.isAvailable) return null;
    final installKey =
        '${host.hostName}::${plugin.runtimeName}::${plugin.version}';
    if (_installedRuntimeKeys.contains(installKey)) return host;

    final inflight = _installing[installKey];
    if (inflight != null) {
      await inflight;
      return host;
    }

    final future = () async {
      await host.ensureBundle(
        runtimeName: plugin.runtimeName,
        bundleName: '${plugin.pluginId}@${plugin.version}',
        bundleJs: plugin.bundleJs,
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
