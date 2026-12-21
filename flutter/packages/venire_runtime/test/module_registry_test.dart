import 'package:test/test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_runtime/venire_runtime.dart';

final class _FakeModule implements VenireModule {
  _FakeModule(this.descriptor, {this.shouldFailInit = false});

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

  test('四个开关独立，缺能力、版本不兼容或未启用沿用原路由', () {
    for (var bits = 0; bits < 16; bits++) {
      final flags = MigrationFlags(
        files: bits.isOdd,
        picker: bits & 2 != 0,
        reader: bits & 4 != 0,
        presenter: bits & 8 != 0,
      );
      for (final slot in MigrationSlot.values) {
        String route(int version, List<String> caps) => flags.resolve(
          slot,
          legacy: 'old',
          candidate: 'new',
          version: version,
          capabilities: caps,
        );
        expect(
          route(1, [slot.capability]),
          bits & (1 << slot.index) != 0 ? 'new' : 'old',
        );
        expect(route(0, [slot.capability]), 'old');
        expect(route(1, []), 'old');
        expect(const MigrationFlags().enabled(slot), isFalse);
      }
    }
  });

  test('焦点和首帧就绪后接管，隐藏取消自身任务，恢复后拒绝过期回执', () {
    final session = PanelSession('rossi', 'file', '1');
    final other = PanelSession('rossi', 'file', '1');
    var stopped = 0;
    final a = session.begin(() => stopped++);
    final b = other.begin(() => stopped++);
    session.focus(true);
    expect(session.ready, isFalse);
    session.frame(b);
    expect(session.ready, isFalse);
    session.frame(a);
    expect(session.ready, isTrue);
    session.focus(false);
    expect(session.ready, isFalse);
    session.begin(() => throw StateError('adapter'));
    session.hide();
    expect(session.back(), isFalse);
    expect(stopped, 1);
    expect(other.complete(b), isTrue);
    session.show('2');
    expect(session.complete(a), isFalse);
    final c = session.begin(() => stopped++);
    expect(c.matches(a.toMap()), isFalse);
    session.cancel(c);
    session.cancel(c);
    expect(stopped, 2);
    expect(session.back(), isTrue);
    expect(session.back(), isFalse);
    expect(() => session.begin(() {}), throwsStateError);
    other.dispose();
  });

  test('旧代次无效，错误协议显式失败', () {
    final ticket = PanelSession('rossi', 'file', 'rev').begin(() {});
    final message = <String, Object>{
      'ticket': ticket.toMap(),
      'protocolVersion': 1,
      'capabilities': ['image.single'],
      'kind': 'select',
      'id': '3',
    };
    PanelReceipt? parse() => PanelReceipt.decode(
      message,
      ticket,
      const MigrationFlags(picker: true),
      MigrationSlot.picker,
    );
    expect(parse()?.id, '3');
    message['protocolVersion'] = 99;
    expect(parse()?.kind, PanelEvent.failed);
    message['ticket'] = {...ticket.toMap(), 'generation': 0};
    expect(parse(), isNull);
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

    final registry = VenireModuleRegistry([
      rossi,
      ptilo,
    ], preferredEntryModuleId: 'ptilo');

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
