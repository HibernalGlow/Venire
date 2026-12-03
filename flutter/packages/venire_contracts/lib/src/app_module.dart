import 'capability_request.dart';

/// 模块对外声明的能力标签，用于跨模块能力路由而不产生直接源码依赖。
enum ModuleCapability {
  mangaReader,
  illustDiscovery,
  novelReader,
  audioMedia,
  videoMedia,
  ocrTranslate,
  localTagPool,
  p2pSync,
}

/// 模块生命周期状态，用于懒加载与故障隔离展示。
enum ModuleStatus {
  dormant,
  initializing,
  ready,
  failed,
}

/// 静态元数据，外壳在未初始化模块引擎前即可渲染导航轨、气泡入口与入口选择器。
final class ModuleDescriptor {
  const ModuleDescriptor({
    required this.id,
    required this.displayName,
    required this.summary,
    required this.capabilities,
    this.supportsSwimlane = true,
    this.supportsBubble = true,
  });

  final String id;
  final String displayName;
  final String summary;
  final Set<ModuleCapability> capabilities;
  final bool supportsSwimlane;
  final bool supportsBubble;
}

/// 跨模块能力调度器接口，注入给每个模块，彻底禁止 modules/* 之间互相 import。
abstract interface class CapabilityDispatcher {
  Future<CapabilityResult> dispatch(CapabilityRequest request);
}

/// 所有接入 Venire 的子项目（Rossi / Ptilo / Fushi / 未来项目）统一实现的隔离模块契约。
abstract interface class VenireModule {
  ModuleDescriptor get descriptor;

  /// 仅当用户真正切入该模块或被跨模块能力命中时才触发，保持未用引擎零内存驻留。
  Future<void> initialize(CapabilityDispatcher dispatcher);

  /// 模块被关闭或独立卸载时释放自身数据库、Rust 线程池或本地 Daemon。
  Future<void> dispose();

  /// 处理来自其他模块的能力请求（如 Ptilo 把漫画移交 Rossi 阅读器打开）。
  Future<CapabilityResult> handleCapability(CapabilityRequest request);
}
