import 'package:test/test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_runtime/venire_runtime.dart';

final class _FakeModule implements VenireModule {
  _FakeModule(
    this.descriptor, {
    this.shouldFailInit = false,
  });

  @override
  final ModuleDescriptor descriptor;
  final bool shouldFailInit;
  int initCount = 0;
  int disposeCount = 0;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    initCount++;
    if (shouldFailInit) {
      throw StateError('boom');
    }
  }

  @override
  Future<void> dispose() async {
    disposeCount++;
  }

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    return CapabilityResult.ok(
      handledByModuleId: descriptor.id,
      payload: {'capability': request.requiredCapability.name},
    );
  }
}

void main() {
  test('并发首用只初始化一次', () async {
    final module = _FakeModule(
      const ModuleDescriptor(
        id: 'rossi',
        displayName: 'Rossi',
        summary: '',
        capabilities: {ModuleCapability.mangaReader},
      ),
    );
    final registry = VenireModuleRegistry([module]);
    expect(
      await Future.wait(
        List.generate(20, (_) => registry.ensureInitialized('rossi')),
      ),
      everyElement(isTrue),
    );
    expect(module.initCount, 1);
    await registry.disposeAll();
    expect(module.disposeCount, 1);
  });

  test('动态主入口与懒加载：未激活模块保持 dormant', () async {
    final rossi = _FakeModule(
      const ModuleDescriptor(
        id: 'rossi',
        displayName: 'Rossi',
        summary: '漫画阅读器',
        capabilities: {ModuleCapability.mangaReader},
      ),
    );
    final ptilo = _FakeModule(
      const ModuleDescriptor(
        id: 'ptilo',
        displayName: 'Ptilo',
        summary: '插画发现',
        capabilities: {ModuleCapability.illustDiscovery},
      ),
    );

    final registry = VenireModuleRegistry(
      [rossi, ptilo],
      preferredEntryModuleId: 'ptilo',
    );

    expect(registry.activeModuleId, 'ptilo');
    expect(registry.statusOf('rossi'), ModuleStatus.dormant);
    expect(registry.statusOf('ptilo'), ModuleStatus.dormant);

    await registry.activate('ptilo');
    expect(ptilo.initCount, 1);
    expect(rossi.initCount, 0);
    expect(registry.statusOf('rossi'), ModuleStatus.dormant);

    // 跨模块能力请求按需唤醒 rossi
    final res = await registry.dispatch(
      const OpenMediaRequest(sourceId: 'ptilo', uri: 'file:///demo.cbz'),
    );
    expect(res.success, isTrue);
    expect(res.handledByModuleId, 'rossi');
    expect(rossi.initCount, 1);
  });

  test('故障隔离：单模块初始化失败不阻塞其他模块', () async {
    final broken = _FakeModule(
      const ModuleDescriptor(
        id: 'broken',
        displayName: 'Broken',
        summary: '测试故障模块',
        capabilities: {ModuleCapability.audioMedia},
      ),
      shouldFailInit: true,
    );
    final healthy = _FakeModule(
      const ModuleDescriptor(
        id: 'rossi',
        displayName: 'Rossi',
        summary: '漫画阅读器',
        capabilities: {ModuleCapability.mangaReader},
      ),
    );

    final registry = VenireModuleRegistry([broken, healthy]);
    expect(await registry.activate('broken'), isFalse);
    expect(registry.statusOf('broken'), ModuleStatus.failed);

    expect(await registry.activate('rossi'), isTrue);
    expect(registry.statusOf('rossi'), ModuleStatus.ready);
  });
}
