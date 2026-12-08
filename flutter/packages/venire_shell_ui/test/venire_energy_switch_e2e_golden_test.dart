import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

const _goldenFontFamily = 'VenireGoldenCJK';
bool _fontsLoaded = false;

Future<void> _ensureGoldenFontsLoaded() async {
  if (_fontsLoaded) return;
  _fontsLoaded = true;

  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader(_goldenFontFamily);
    final bytes = await cjkFile.readAsBytes();
    loader.addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }

  final iconsFile = File(
    '/Users/glow/.local/share/mise/installs/flutter/3.50.0/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  );
  if (iconsFile.existsSync()) {
    final iconLoader = FontLoader('MaterialIcons');
    final bytes = await iconsFile.readAsBytes();
    iconLoader.addFont(Future.value(ByteData.sublistView(bytes)));
    await iconLoader.load();
  }
}

final class _LiveSwitchWorkspaceModule implements VenireUiModule {
  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'workspace',
    displayName: 'Venire Workspace',
    summary: 'Venire Real Host E2E',
    capabilities: {},
  );

  @override
  IconData get icon => Icons.auto_awesome_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async =>
      const CapabilityResult.unhandled('noop');

  @override
  Future<void> dispose() async {}

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    final baseTheme = Theme.of(context);
    final fontTheme = baseTheme.copyWith(
      splashFactory: InkRipple.splashFactory,
      textTheme: baseTheme.textTheme.apply(fontFamily: _goldenFontFamily),
      primaryTextTheme: baseTheme.primaryTextTheme.apply(
        fontFamily: _goldenFontFamily,
      ),
    );
    return Theme(
      data: fontTheme,
      child: const _LiveSwitchWorkspaceBody(),
    );
  }
}

class _LiveSwitchWorkspaceBody extends StatelessWidget {
  const _LiveSwitchWorkspaceBody();

  @override
  Widget build(BuildContext context) {
    final shell = VenireShellScope.of(context);
    final cs = Theme.of(context).colorScheme;
    final isEnergy = shell.themePackId == EnergyThemePack.packId;
    final isDark = shell.isDarkMode;

    return Row(
      children: [
        VenireSidebar(
          expanded: true,
          selectedIndex: 1,
          reduceMotion: true,
          onSelected: (_) {},
          workspaceConfig: VenireSidebarWorkspaceConfig(
            activeWorkspaceId: 'ptilo',
            onSelectWorkspace: (_) {},
            onManageWorkspaces: () {},
            activeLeading: isEnergy
                ? const VenireEnergyOverlapBadge(
                    icon: Icons.auto_awesome_rounded,
                    family: VenireEnergyAccentFamily.blue,
                    size: 30,
                  )
                : null,
            workspaces: const [
              VenireSidebarWorkspaceItem(
                id: 'ptilo',
                name: 'Ptilo',
                iconText: 'PT',
                subtitle: '真实宿主切换验证',
                pinned: true,
              ),
              VenireSidebarWorkspaceItem(
                id: 'rossi',
                name: 'Rossi',
                iconText: 'RS',
                subtitle: '漫画阅读器',
              ),
            ],
          ),
          destinations: const [
            VenireSidebarDestination(
              id: 'recommend',
              group: '探索',
              label: '推荐',
              icon: Icon(Icons.auto_awesome_outlined),
            ),
            VenireSidebarDestination(
              id: 'discover',
              group: '探索',
              label: '发现',
              icon: Icon(Icons.explore_rounded),
              badgeText: 'AI',
            ),
            VenireSidebarDestination(
              id: 'search',
              group: '探索',
              label: '搜索',
              icon: Icon(Icons.search_rounded),
            ),
            VenireSidebarDestination(
              id: 'settings',
              group: '系统',
              label: '外观与主题',
              icon: Icon(Icons.tune_rounded),
            ),
          ],
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(24),
            children: [
              Row(
                children: [
                  if (isEnergy) ...[
                    const VenireEnergyOverlapBadge(
                      icon: Icons.palette_rounded,
                      family: VenireEnergyAccentFamily.blue,
                      size: 36,
                    ),
                    const SizedBox(width: 12),
                  ],
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isEnergy
                              ? 'Venire EnergyUI · 实时宿主模式'
                              : 'Material 3 Expressive · 原版默认模式',
                          style: Theme.of(context).textTheme.headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        Text(
                          '当前色板：${shell.preset.name} · 明暗：${isDark ? "深色" : "浅色"}',
                          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: cs.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton.tonalIcon(
                    key: const ValueKey('e2e_open_playground'),
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => Builder(
                            builder: (innerCtx) {
                              final liveShell = VenireShellScope.of(innerCtx);
                              final liveDark = liveShell.isDarkMode;
                              final liveEnergy =
                                  liveShell.themePackId ==
                                  EnergyThemePack.packId;
                              final base = Theme.of(innerCtx);
                              return Theme(
                                data: base.copyWith(
                                  textTheme: base.textTheme.apply(
                                    fontFamily: _goldenFontFamily,
                                  ),
                                  primaryTextTheme: base.primaryTextTheme.apply(
                                    fontFamily: _goldenFontFamily,
                                  ),
                                ),
                                child: VenireEnergyPlaygroundView(
                                  brightness: liveDark
                                      ? Brightness.dark
                                      : Brightness.light,
                                  isEnergyStyle: liveEnergy,
                                  animate: false,
                                  onToggleBrightness: liveShell.toggleThemeMode,
                                  onToggleThemeStyle: () =>
                                      liveShell.setThemePackId(
                                        liveEnergy
                                            ? ExpressiveThemePack.packId
                                            : EnergyThemePack.packId,
                                      ),
                                ),
                              );
                            },
                          ),
                        ),
                      );
                    },
                    icon: const Icon(Icons.science_outlined, size: 18),
                    label: const Text('打开内置光学实验台'),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              VenireSurfaceCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const VenireSectionHeader(
                      title: '界面设计风格引擎（实时热切换）',
                      subtitle: '保留原版 Material 3 Expressive，可随时与 EnergyUI 自由切换',
                      icon: Icons.auto_awesome_rounded,
                    ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        ChoiceChip(
                          key: const ValueKey('e2e_select_expressive'),
                          label: const Text('Material 3 Expressive'),
                          selected: !isEnergy,
                          onSelected: (_) => shell.setThemePackId(
                            ExpressiveThemePack.packId,
                          ),
                        ),
                        ChoiceChip(
                          key: const ValueKey('e2e_select_energy'),
                          label: const Text('Venire EnergyUI'),
                          selected: isEnergy,
                          onSelected: (_) =>
                              shell.setThemePackId(EnergyThemePack.packId),
                        ),
                        OutlinedButton.icon(
                          key: const ValueKey('e2e_toggle_dark_light'),
                          onPressed: shell.toggleThemeMode,
                          icon: Icon(
                            isDark
                                ? Icons.light_mode_outlined
                                : Icons.dark_mode_outlined,
                            size: 16,
                          ),
                          label: Text(isDark ? '切换浅色' : '切换深色'),
                        ),
                        OutlinedButton(
                          key: const ValueKey('e2e_select_sakura_seed'),
                          onPressed: () =>
                              shell.setPreset(VenirePalettePreset.sakuraClay),
                          child: const Text('切换樱花粉色板'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              VenireSurfaceCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const VenireSectionHeader(
                      title: 'AI 触点与原语实时响应',
                      subtitle: '切换风格引擎后，侧栏、分段、横幅、卡片与 AI 组件同步响应',
                      icon: Icons.layers_outlined,
                    ),
                    const SizedBox(height: 12),
                    VenireSegmentedTabs<int>(
                      items: const [
                        VenireSegmentItem(
                          value: 0,
                          label: '插画',
                          icon: Icons.brush_rounded,
                        ),
                        VenireSegmentItem(
                          value: 1,
                          label: '漫画',
                          icon: Icons.auto_stories_rounded,
                        ),
                        VenireSegmentItem(
                          value: 2,
                          label: '小说',
                          icon: Icons.menu_book_rounded,
                        ),
                      ],
                      selected: 0,
                      onSelected: (_) {},
                    ),
                    const SizedBox(height: 14),
                    const VenireStatusBanner(
                      title: '主题切换引擎实时同步验证',
                      subtitle: 'Expressive 保持原版表现力色板；EnergyUI 启用极简灰度 + 能量光效。',
                      icon: Icons.check_circle_outline_rounded,
                      animate: false,
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        for (var i = 0; i < 6; i++) ...[
                          VenireEnergyThinkingMorph(
                            size: 40,
                            animate: false,
                            phase: i.toDouble(),
                          ),
                          if (i < 5) const SizedBox(width: 10),
                        ],
                        const SizedBox(width: 18),
                        const Expanded(
                          child: VenireEnergyVoiceBeacon(
                            height: 64,
                            animate: false,
                            phase: 0.35,
                            label: 'Voice Beacon',
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

Future<void> _settle(WidgetTester tester, {int frames = 10}) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

void main() {
  setUpAll(_ensureGoldenFontsLoaded);

  testWidgets(
    'Real VenireApp E2E: Expressive <-> EnergyUI live switch, Dynamic Seed & Built-in Playground',
    (tester) async {
      const size = Size(1280, 780);
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      String? persistedPack;
      ThemeMode? persistedMode;
      VenirePalettePreset? persistedPreset;

      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(size: size),
          child: VenireApp(
            title: 'Venire Real Host E2E',
            modules: [_LiveSwitchWorkspaceModule()],
            preferredEntryModuleId: 'workspace',
            initialPreset: VenirePalettePreset.ptiloSage,
            initialThemePackId: ExpressiveThemePack.packId,
            initialThemeMode: ThemeMode.dark,
            initialMotionTier: VenireMotionTier.off,
            enablePlatformMenuBar: false,
            onThemePackIdChanged: (id) => persistedPack = id,
            onThemeModeChanged: (m) => persistedMode = m,
            onPresetChanged: (p) => persistedPreset = p,
          ),
        ),
      );
      await _settle(tester);

      // 1. Default Material 3 Expressive is untouched
      var ctx = tester.element(find.byType(_LiveSwitchWorkspaceBody));
      final shell = VenireShellScope.of(ctx);
      expect(shell.themePackId, ExpressiveThemePack.packId);
      expect(Theme.of(ctx).extension<VenireEnergyTheme>(), isNull);
      expect(ctx.venireTokens.styleId, 'material_3_expressive');

      await expectLater(
        find.byType(VenireApp),
        matchesGoldenFile('goldens/venire_e2e_01_expressive_dark.png'),
      );

      // 2. Tap「Venire EnergyUI」-> live switch + callback fires
      await tester.tap(find.byKey(const ValueKey('e2e_select_energy')));
      await _settle(tester);

      ctx = tester.element(find.byType(_LiveSwitchWorkspaceBody));
      expect(shell.themePackId, EnergyThemePack.packId);
      expect(persistedPack, EnergyThemePack.packId);
      expect(Theme.of(ctx).extension<VenireEnergyTheme>(), isNotNull);
      expect(ctx.venireTokens.styleId, 'venire_energy');

      await expectLater(
        find.byType(VenireApp),
        matchesGoldenFile('goldens/venire_e2e_02_energy_dark.png'),
      );

      // 3. Switch Dynamic Seed (Sakura) while staying in EnergyUI -> EnergyUI ignores dynamic seed and stays canonical!
      await tester.tap(find.byKey(const ValueKey('e2e_select_sakura_seed')));
      await _settle(tester);
      ctx = tester.element(find.byType(_LiveSwitchWorkspaceBody));
      expect(persistedPreset, VenirePalettePreset.sakuraClay);
      expect(
        Theme.of(ctx).extension<VenireEnergyTheme>()!.primaryAccent,
        VenireEnergyTokens.blueBase,
      );
      expect(
        Theme.of(ctx).colorScheme.surface,
        VenireEnergyTokens.darkSurface,
      );

      // 4. Open Built-in EnergyUI Playground directly from host app!
      await tester.tap(find.byKey(const ValueKey('e2e_open_playground')));
      await _settle(tester);
      expect(find.byType(VenireEnergyPlaygroundView), findsOneWidget);
      expect(find.byType(VenireEnergyCanvasStage), findsOneWidget);
      expect(find.byType(VenireEnergyPillInput), findsOneWidget);

      await expectLater(
        find.byType(VenireApp),
        matchesGoldenFile('goldens/venire_e2e_03_builtin_playground.png'),
      );

      // 5. Switch style BACK to Expressive + toggle Light Mode directly inside Playground!
      await tester.tap(
        find.byKey(const ValueKey('energy_playground_toggle_style')),
      );
      await _settle(tester);
      expect(shell.themePackId, ExpressiveThemePack.packId);
      expect(persistedPack, ExpressiveThemePack.packId);

      await tester.tap(
        find.byKey(const ValueKey('energy_playground_toggle_brightness')),
      );
      await _settle(tester);
      expect(shell.isDarkMode, isFalse);
      expect(persistedMode, ThemeMode.light);

      // 6. Pop back to Workspace -> confirm real Expressive + Light is active
      Navigator.of(
        tester.element(find.byType(VenireEnergyPlaygroundView)),
      ).pop();
      await _settle(tester);
      ctx = tester.element(find.byType(_LiveSwitchWorkspaceBody));
      expect(Theme.of(ctx).extension<VenireEnergyTheme>(), isNull);
      expect(Theme.of(ctx).brightness, Brightness.light);

      await expectLater(
        find.byType(VenireApp),
        matchesGoldenFile('goldens/venire_e2e_04_expressive_light_restored.png'),
      );
    },
  );
}
