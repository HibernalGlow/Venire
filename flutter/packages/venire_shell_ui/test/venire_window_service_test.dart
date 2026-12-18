import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('desktop service opens and tracks module window instances', () async {
    const moduleTarget = VenireWindowTarget(moduleId: 'ptilo');
    const siteTarget = VenireWindowTarget(
      moduleId: 'ptilo',
      instanceId: 'pixiv:default',
    );
    final opened = <VenireWindowTarget>[];
    final service = VenireWindowService(
      mode: VenireWindowMode.desktopMultiWindow,
      onOpenModuleWindow: (_) async {},
      onOpenWindow: (target) async => opened.add(target),
    );
    addTearDown(service.dispose);

    expect(service.supportsWindowInstances, isTrue);
    await service.openWindow(siteTarget);
    service.updateOpenWindows({moduleTarget, siteTarget});

    expect(opened, [siteTarget]);
    expect(service.openWindowTargets, {moduleTarget, siteTarget});
    expect(service.isWindowOpen('ptilo'), isTrue);
    expect(service.isWindowTargetOpen(siteTarget), isTrue);

    const rossi = VenireWindowTarget(moduleId: 'rossi');
    service.updateOpenWindows({rossi, siteTarget});
    expect(service.isWindowOpen('rossi'), isTrue);
    expect(service.isWindowOpen('ptilo'), isFalse);
    expect(service.isWindowTargetOpen(siteTarget), isTrue);
    service.updateOpenWindows({rossi, siteTarget, moduleTarget});
    expect(service.isWindowOpen('ptilo'), isTrue);
    expect(service.openWindowTargets, hasLength(3));
  });

  test(
    'single-window service routes instance requests through module fallback',
    () async {
      final openedModules = <String>[];
      final service = VenireWindowService(
        mode: VenireWindowMode.singleWindow,
        onOpenModuleWindow: (moduleId) async => openedModules.add(moduleId),
      );
      addTearDown(service.dispose);

      await service.openWindow(
        const VenireWindowTarget(
          moduleId: 'ptilo',
          instanceId: 'pixiv:default',
        ),
      );

      expect(service.supportsWindowInstances, isFalse);
      expect(openedModules, ['ptilo']);
    },
  );

  test(
    'Android instance request preserves module-task routing fallback',
    () async {
      const channel = MethodChannel(VenireWindowService.androidChannelName);
      final calls = <MethodCall>[];
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, (call) async {
            calls.add(call);
            return true;
          });
      addTearDown(
        () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(channel, null),
      );

      final service = VenireWindowService.android(currentModuleId: 'ptilo');
      addTearDown(service.dispose);
      await service.openWindow(
        const VenireWindowTarget(
          moduleId: 'ptilo',
          instanceId: 'pixiv:default',
        ),
      );

      expect(service.supportsWindowInstances, isFalse);
      expect(calls, hasLength(1));
      expect(calls.single.method, 'openModuleTask');
      expect(calls.single.arguments, {'moduleId': 'ptilo'});
    },
  );
}
