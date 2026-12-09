import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

final class _FakeModule implements VenireUiModule {
  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'fake',
    displayName: 'Fake',
    summary: 'ADR-0008 root color verification module',
    capabilities: {},
  );

  @override
  IconData get icon => Icons.palette_outlined;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {}

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.unhandled('noop');

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    return Builder(
      builder: (workspaceContext) {
        final hostScope = VenireColorScope.maybeOf(workspaceContext);
        return Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const SizedBox(key: ValueKey('workspace_probe')),
              if (hostScope != null)
                SizedBox(
                  width: 100,
                  height: 100,
                  child: VenireSystemColorsBuilder(
                    builder: (nestedColors) {
                      return MaterialApp(
                        debugShowCheckedModeBanner: false,
                        themeMode: hostScope.themeMode,
                        theme: ThemeData.from(
                          colorScheme: nestedColors?.light ??
                              hostScope.colors.light,
                        ),
                        darkTheme: ThemeData.from(
                          colorScheme: nestedColors?.dark ??
                              hostScope.colors.dark,
                        ),
                        home: const SizedBox(key: ValueKey('nested_app_probe')),
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

void main() {
  const channel = MethodChannel('io.material.plugins/dynamic_color');

  testWidgets(
    'VenireApp resolves system palette once at root and propagates to routes and nested MaterialApp',
    (tester) async {
      final messenger = tester.binding.defaultBinaryMessenger;
      var platformReads = 0;
      messenger.setMockMethodCallHandler(channel, (call) async {
        platformReads++;
        if (call.method == 'getAccentColor') return Colors.orange.toARGB32();
        return null;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          enablePlatformMenuBar: false,
          amoledBlack: true,
          modules: [_FakeModule()],
        ),
      );
      await tester.pumpAndSettle();

      // Root DynamicColorBuilder reads getCorePalette + getAccentColor once.
      expect(platformReads, 2);

      BuildContext workspace() =>
          tester.element(find.byKey(const ValueKey('workspace_probe')));
      BuildContext nested() =>
          tester.element(find.byKey(const ValueKey('nested_app_probe')));

      final expectedLight = ColorScheme.fromSeed(seedColor: Colors.orange);
      final expectedDark = ColorScheme.fromSeed(
        seedColor: Colors.orange,
        brightness: Brightness.dark,
      );

      expect(Theme.of(workspace()).colorScheme.primary, expectedDark.primary);
      expect(Theme.of(workspace()).colorScheme.surface, Colors.black);
      expect(Theme.of(nested()).colorScheme.primary, expectedDark.primary);
      expect(Theme.of(nested()).colorScheme.surface, Colors.black);
      expect(VenireColorScope.maybeOf(workspace())?.colors.light, expectedLight);

      final shell = VenireShellScope.of(workspace());
      shell.setPreset(VenirePalettePreset.indigoNight);
      shell.setThemeMode(ThemeMode.light);
      await tester.pumpAndSettle();

      final indigoLight = VenireTheme.build(
        brightness: Brightness.light,
        preset: VenirePalettePreset.indigoNight,
      ).colorScheme;
      expect(Theme.of(workspace()).colorScheme, indigoLight);
      expect(Theme.of(nested()).colorScheme, indigoLight);

      shell.setPreset(VenirePalettePreset.system);
      await tester.pumpAndSettle();
      expect(Theme.of(workspace()).colorScheme, expectedLight);
      expect(Theme.of(nested()).colorScheme, expectedLight);
      expect(platformReads, 2);
    },
  );

  testWidgets(
    'VenireApp falls back to ptiloSage when platform returns null and honors customSeedColor priority',
    (tester) async {
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(channel, (call) async => null);
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          enablePlatformMenuBar: false,
          initialThemeMode: ThemeMode.light,
          modules: [_FakeModule()],
        ),
      );
      await tester.pumpAndSettle();

      BuildContext workspace() =>
          tester.element(find.byKey(const ValueKey('workspace_probe')));
      expect(
        Theme.of(workspace()).colorScheme,
        VenireTheme.build(
          brightness: Brightness.light,
          preset: VenirePalettePreset.ptiloSage,
        ).colorScheme,
      );

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          enablePlatformMenuBar: false,
          initialThemeMode: ThemeMode.light,
          customSeedColor: Colors.deepPurple,
          modules: [_FakeModule()],
        ),
      );
      await tester.pumpAndSettle();
      expect(
        Theme.of(workspace()).colorScheme,
        VenireTheme.build(
          brightness: Brightness.light,
          customSeedColor: Colors.deepPurple,
        ).colorScheme,
      );
    },
  );

  testWidgets(
    'VenireApp defaults to VenireMotionTier.rich and switches ThemeCrossFade + disableAnimations live',
    (tester) async {
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(channel, (call) async => null);
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      final changedTiers = <VenireMotionTier>[];
      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          enablePlatformMenuBar: false,
          modules: [_FakeModule()],
          onMotionTierChanged: changedTiers.add,
        ),
      );
      await tester.pumpAndSettle();

      BuildContext workspace() =>
          tester.element(find.byKey(const ValueKey('workspace_probe')));
      final shell = VenireShellScope.of(workspace());

      expect(shell.motionTier, VenireMotionTier.rich);
      expect(VenireMotionScope.of(workspace()), VenireMotionTier.rich);
      expect(MediaQuery.disableAnimationsOf(workspace()), isFalse);
      expect(find.byType(ThemeCrossFade), findsOneWidget);

      shell.setMotionTier(VenireMotionTier.off);
      await tester.pumpAndSettle();

      expect(changedTiers, [VenireMotionTier.off]);
      expect(VenireMotionScope.of(workspace()), VenireMotionTier.off);
      expect(MediaQuery.disableAnimationsOf(workspace()), isTrue);
      expect(find.byType(ThemeCrossFade), findsNothing);

      shell.setMotionTier(VenireMotionTier.rich);
      await tester.pumpAndSettle();

      expect(changedTiers, [VenireMotionTier.off, VenireMotionTier.rich]);
      expect(VenireMotionScope.of(workspace()), VenireMotionTier.rich);
      expect(MediaQuery.disableAnimationsOf(workspace()), isFalse);
      expect(find.byType(ThemeCrossFade), findsOneWidget);
    },
  );

  testWidgets(
    'VenireApp restores system dynamic color when switching from EnergyUI back to Expressive',
    (tester) async {
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(channel, (call) async {
        if (call.method == 'getAccentColor') return Colors.teal.toARGB32();
        return null;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          enablePlatformMenuBar: false,
          initialThemeMode: ThemeMode.light,
          modules: [_FakeModule()],
        ),
      );
      await tester.pumpAndSettle();

      BuildContext workspace() =>
          tester.element(find.byKey(const ValueKey('workspace_probe')));
      final shell = VenireShellScope.of(workspace());
      final expectedDynamicLight = ColorScheme.fromSeed(seedColor: Colors.teal);

      expect(
        Theme.of(workspace()).colorScheme.primary,
        expectedDynamicLight.primary,
      );

      // Simulate selecting EnergyUI preset + pack.
      shell.setPreset(VenirePalettePreset.energy);
      shell.setThemePackId(EnergyThemePack.packId);
      await tester.pumpAndSettle();

      expect(Theme.of(workspace()).extension<VenireEnergyTheme>(), isNotNull);

      // Switching back to Expressive must restore dynamic system color instead of Energy seed.
      shell.setThemePackId(ExpressiveThemePack.packId);
      await tester.pumpAndSettle();

      expect(Theme.of(workspace()).extension<VenireEnergyTheme>(), isNull);
      expect(shell.preset, VenirePalettePreset.system);
      expect(
        Theme.of(workspace()).colorScheme.primary,
        expectedDynamicLight.primary,
      );
    },
  );
}
