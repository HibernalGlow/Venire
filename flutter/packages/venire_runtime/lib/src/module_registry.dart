import 'package:venire_contracts/venire_contracts.dart';

/// 动态主入口与模块生命周期注册表：
/// 1. 支持通过编译期 `--dart-define=VENIRE_ENTRY=...` 或运行期用户偏好动态决定首屏模块；
/// 2. 严格懒加载（dormant -> initializing -> ready），未激活模块不占用内存与线程；
/// 3. 单模块初始化或能力调用失败自动降级，不影响其他模块运行。
final class VenireModuleRegistry implements CapabilityDispatcher {
  VenireModuleRegistry(
    List<VenireModule> modules, {
    String? preferredEntryModuleId,
  })  : assert(modules.isNotEmpty, '至少需要注册一个 VenireModule'),
        _modules = {
          for (final module in modules) module.descriptor.id: module,
        },
        _orderedIds = [for (final module in modules) module.descriptor.id],
        _activeModuleId = _resolveInitialEntry(modules, preferredEntryModuleId);

  final Map<String, VenireModule> _modules;
  final List<String> _orderedIds;
  final Map<String, ModuleStatus> _statuses = {};
  final Map<String, Object> _lastErrors = {};
  final Map<String, Future<bool>> _inFlightInits = {};
  String _activeModuleId;

  static String _resolveInitialEntry(
    List<VenireModule> modules,
    String? preferredEntryModuleId,
  ) {
    if (preferredEntryModuleId != null && preferredEntryModuleId.isNotEmpty) {
      for (final module in modules) {
        if (module.descriptor.id == preferredEntryModuleId) {
          return preferredEntryModuleId;
        }
      }
    }
    return modules.first.descriptor.id;
  }

  /// 当前已注册的所有模块元数据（按装配顺序）。
  List<ModuleDescriptor> get descriptors => [
        for (final id in _orderedIds) _modules[id]!.descriptor,
      ];

  /// 当前激活的主入口模块 ID。
  String get activeModuleId => _activeModuleId;

  VenireModule? moduleById(String id) => _modules[id];

  ModuleStatus statusOf(String id) => _statuses[id] ?? ModuleStatus.dormant;

  Object? lastErrorOf(String id) => _lastErrors[id];

  /// 切换当前主入口模块，并在需要时懒初始化该模块。
  Future<bool> activate(String moduleId) async {
    if (!_modules.containsKey(moduleId)) return false;
    _activeModuleId = moduleId;
    return ensureInitialized(moduleId);
  }

  /// 幂等懒加载：并发多次调用只触发一次 initialize，异常被隔离在模块边界内。
  Future<bool> ensureInitialized(String moduleId) {
    final module = _modules[moduleId];
    if (module == null) return Future<bool>.value(false);

    if (statusOf(moduleId) == ModuleStatus.ready) {
      return Future<bool>.value(true);
    }

    final existing = _inFlightInits[moduleId];
    if (existing != null) return existing;

    _statuses[moduleId] = ModuleStatus.initializing;
    _lastErrors.remove(moduleId);

    final future = () async {
      try {
        await module.initialize(this);
        _statuses[moduleId] = ModuleStatus.ready;
        return true;
      } catch (error) {
        _statuses[moduleId] = ModuleStatus.failed;
        _lastErrors[moduleId] = error;
        return false;
      } finally {
        _inFlightInits.remove(moduleId);
      }
    }();

    _inFlightInits[moduleId] = future;
    return future;
  }

  /// 跨模块能力路由：自动找到具备该能力的第一个模块并按需懒初始化后执行。
  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    final target = _findCapableModule(request);
    if (target == null) {
      return CapabilityResult.unhandled(
        '当前分发版本未装配支持 ${request.requiredCapability.name} 的模块',
      );
    }

    final targetId = target.descriptor.id;
    final ok = await ensureInitialized(targetId);
    if (!ok) {
      return CapabilityResult.failed(
        handledByModuleId: targetId,
        error: '目标模块 $targetId 初始化失败: ${_lastErrors[targetId]}',
      );
    }

    try {
      return await target.handleCapability(request);
    } catch (error) {
      return CapabilityResult.failed(
        handledByModuleId: targetId,
        error: error.toString(),
      );
    }
  }

  VenireModule? _findCapableModule(CapabilityRequest request) {
    if (request is SearchQueryRequest && request.preferredModuleId != null) {
      final preferred = _modules[request.preferredModuleId!];
      if (preferred != null &&
          preferred.descriptor.capabilities
              .contains(request.requiredCapability)) {
        return preferred;
      }
    }
    for (final id in _orderedIds) {
      final module = _modules[id]!;
      if (module.descriptor.capabilities.contains(request.requiredCapability)) {
        return module;
      }
    }
    return null;
  }

  /// 释放所有已经初始化的模块。
  Future<void> disposeAll() async {
    for (final id in _orderedIds) {
      if (statusOf(id) == ModuleStatus.ready) {
        await _modules[id]!.dispose();
        _statuses[id] = ModuleStatus.dormant;
      }
    }
  }
}
