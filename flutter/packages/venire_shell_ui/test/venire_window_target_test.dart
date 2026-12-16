import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

final class _WindowedModule implements VenireWindowedUiModule {
  @override
  final ModuleDescriptor descriptor = const ModuleDescriptor(
    id: 'ptilo',
    displayName: 'Ptilo',
    summary: 'Test module',
    capabilities: {},
  );

  @override
  IconData get icon => Icons.apps;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {}

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.unhandled('noop');

  @override
  Widget buildWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) => const SizedBox.shrink();

  @override
  Widget buildWindowWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
    VenireWindowTarget target,
  ) => Text(target.instanceId ?? 'module');
}

void main() {
  test('module window and site instances have distinct value identities', () {
    const moduleWindow = VenireWindowTarget(moduleId: 'ptilo');
    const siteWindowA = VenireWindowTarget(
      moduleId: 'ptilo',
      instanceId: 'pixiv:default',
    );
    const siteWindowB = VenireWindowTarget(
      moduleId: 'ptilo',
      instanceId: 'danbooru:default',
    );

    expect(moduleWindow.isModuleWindow, isTrue);
    expect(siteWindowA.isModuleWindow, isFalse);
    expect({moduleWindow, siteWindowA, siteWindowB}, hasLength(3));
    expect(
      siteWindowA,
      VenireWindowTarget(moduleId: 'ptilo', instanceId: 'pixiv:default'),
    );
  });

  test('windowed module contract retains the module workspace contract', () {
    final module = _WindowedModule();
    expect(module, isA<VenireUiModule>());
    expect(module, isA<VenireWindowedUiModule>());
  });

  test(
    'window host reuses targets, isolates close, and detects final close',
    () {
      final windows = VenireWindowTargetRegistry<Object>();
      final moduleTarget = VenireWindowTarget(moduleId: 'ptilo');
      final pixivTarget = VenireWindowTarget(
        moduleId: 'ptilo',
        instanceId: 'pixiv:default',
      );
      final danbooruTarget = VenireWindowTarget(
        moduleId: 'ptilo',
        instanceId: 'danbooru:default',
      );
      var created = 0;

      final moduleWindow = windows.getOrCreate(moduleTarget, () {
        created++;
        return Object();
      });
      expect(
        windows.getOrCreate(moduleTarget, () => Object()),
        same(moduleWindow),
      );
      final pixivWindow = windows.getOrCreate(pixivTarget, Object.new);
      final danbooruWindow = windows.getOrCreate(danbooruTarget, Object.new);
      expect(created, 1);
      expect(windows.length, 3);

      expect(windows.focus(danbooruTarget), isTrue);
      expect(windows.focusedTarget, danbooruTarget);
      expect(
        windows.remove(pixivTarget, expected: Object()),
        VenireWindowRemovalResult.notFound,
      );
      expect(windows[pixivTarget], same(pixivWindow));
      expect(
        windows.remove(pixivTarget, expected: pixivWindow),
        VenireWindowRemovalResult.removed,
      );
      expect(windows[danbooruTarget], same(danbooruWindow));
      expect(
        windows.remove(danbooruTarget, expected: danbooruWindow),
        VenireWindowRemovalResult.removed,
      );
      expect(windows.focusedTarget, moduleTarget);
      expect(
        windows.remove(moduleTarget, expected: moduleWindow),
        VenireWindowRemovalResult.lastWindow,
      );
      expect(windows.focusedTarget, isNull);
    },
  );
}
