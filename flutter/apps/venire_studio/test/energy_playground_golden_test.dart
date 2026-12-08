import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_studio/src/energy_playground_page.dart';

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

ThemeData _energyGoldenTheme(Brightness brightness, {Color? seedColor}) {
  final base = VenireEnergyTheme.buildThemeData(
    brightness: brightness,
    seedColor: seedColor,
  );
  return base.copyWith(
    splashFactory: InkRipple.splashFactory,
    textTheme: base.textTheme.apply(fontFamily: _goldenFontFamily),
    primaryTextTheme: base.primaryTextTheme.apply(
      fontFamily: _goldenFontFamily,
    ),
  );
}

void main() {
  setUpAll(_ensureGoldenFontsLoaded);

  testWidgets('Render Venire EnergyUI Playground Dark & Light Goldens', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 1980);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    for (final brightness in [Brightness.dark, Brightness.light]) {
      final tag = brightness == Brightness.dark ? 'dark' : 'light';
      await tester.pumpWidget(
        MaterialApp(
          key: ValueKey('playground_$tag'),
          debugShowCheckedModeBanner: false,
          theme: _energyGoldenTheme(brightness),
          home: VenireEnergyPlaygroundPage(
            brightness: brightness,
            onToggleBrightness: () {},
            onOpenStudioCatalog: () {},
            animate: false,
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pump(const Duration(milliseconds: 450));

      await expectLater(
        find.byType(MaterialApp),
        matchesGoldenFile('goldens/energy_playground_$tag.png'),
      );
    }
  });

  testWidgets('Render EnergyUI Full Component Coverage Matrix Dark & Light', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1440, 940);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    for (final brightness in [Brightness.dark, Brightness.light]) {
      final tag = brightness == Brightness.dark ? 'dark' : 'light';
      await tester.pumpWidget(
        MaterialApp(
          key: ValueKey('components_matrix_$tag'),
          debugShowCheckedModeBanner: false,
          theme: _energyGoldenTheme(brightness),
          home: VenireExpressiveThemeBridge(
            child: _EnergyComponentCoverageGallery(brightness: brightness),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await expectLater(
        find.byType(MaterialApp),
        matchesGoldenFile('goldens/energy_components_coverage_$tag.png'),
      );
    }
  });
}

class _EnergyComponentCoverageGallery extends StatelessWidget {
  const _EnergyComponentCoverageGallery({required this.brightness});

  final Brightness brightness;

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final cs = Theme.of(context).colorScheme;
    final isDark = brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const VenireEnergyOverlapBadge(
              icon: Icons.auto_awesome_rounded,
              family: VenireEnergyAccentFamily.blue,
              size: 32,
            ),
            const SizedBox(width: 12),
            Text('Venire EnergyUI 全组件主题覆盖矩阵 · ${isDark ? "深色" : "浅色"}'),
          ],
        ),
        actions: [
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 6),
            child: Badge(label: Text('12'), child: Icon(Icons.notifications_outlined)),
          ),
          IconButton(onPressed: () {}, icon: const Icon(Icons.search_rounded)),
          IconButton(onPressed: () {}, icon: const Icon(Icons.tune_rounded)),
          const SizedBox(width: 8),
        ],
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(8),
          child: VenireEnergyHeaderHorizon(height: 2.5),
        ),
      ),
      body: Row(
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
              activeLeading: const VenireEnergyOverlapBadge(
                icon: Icons.auto_awesome_rounded,
                family: VenireEnergyAccentFamily.blue,
                size: 30,
              ),
              workspaces: const [
                VenireSidebarWorkspaceItem(
                  id: 'ptilo',
                  name: 'Ptilo',
                  iconText: 'PT',
                  subtitle: 'Energy 独立空间',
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
                id: 'library',
                group: '个人资产',
                label: '收藏',
                icon: Icon(Icons.favorite_border_rounded),
              ),
              VenireSidebarDestination(
                id: 'settings',
                group: '个人资产',
                label: '设置',
                icon: Icon(Icons.tune_rounded),
              ),
            ],
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
              child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Row 1: AI Mode Feathered Pill Input
            VenireEnergyPillInput(
              aiModeEnabled: true,
              onToggleAiMode: () {},
              hintText: '搜索作品、标签、画师，或输入语义描述开启 AI Mode...',
            ),
            const SizedBox(height: 20),

            // Row 2: Two-column Bento grid of all UI components
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Left column: Buttons + Inputs + Selection
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        VenireSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const VenireSectionHeader(
                                title: '按钮与操作原语',
                                subtitle: 'Filled / Tonal / Outlined / Elevated / Energy Sweep / FAB',
                                icon: Icons.smart_button_rounded,
                              ),
                              const SizedBox(height: 10),
                              Wrap(
                                spacing: 10,
                                runSpacing: 10,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  VenireEnergyButton(
                                    onPressed: () {},
                                    icon: const Icon(Icons.auto_awesome_rounded, size: 16),
                                    label: const Text('AI 执行'),
                                  ),
                                  FilledButton(
                                    onPressed: () {},
                                    child: const Text('主按钮'),
                                  ),
                                  FilledButton.tonal(
                                    onPressed: () {},
                                    child: const Text('次级按钮'),
                                  ),
                                  OutlinedButton(
                                    onPressed: () {},
                                    child: const Text('描边按钮'),
                                  ),
                                  ElevatedButton(
                                    onPressed: () {},
                                    child: const Text('卡片按钮'),
                                  ),
                                  TextButton(
                                    onPressed: () {},
                                    child: const Text('文字操作'),
                                  ),
                                  FloatingActionButton.small(
                                    heroTag: null,
                                    onPressed: () {},
                                    child: const Icon(Icons.add_rounded),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        VenireSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const VenireSectionHeader(
                                title: '选择控件与进度条',
                                subtitle: 'Switch / Checkbox / Radio / Slider / Progress',
                                icon: Icons.toggle_on_outlined,
                              ),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  Switch(value: true, onChanged: (_) {}),
                                  Switch(value: false, onChanged: (_) {}),
                                  const SizedBox(width: 8),
                                  Checkbox(value: true, onChanged: (_) {}),
                                  Checkbox(value: false, onChanged: (_) {}),
                                  const SizedBox(width: 8),
                                  RadioGroup<int>(
                                    groupValue: 0,
                                    onChanged: (_) {},
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Radio<int>(value: 0),
                                        Radio<int>(value: 1),
                                      ],
                                    ),
                                  ),
                                  const Spacer(),
                                  const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.5,
                                      value: 0.62,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Slider(value: 0.68, onChanged: (_) {}),
                              const SizedBox(height: 8),
                              const VenireEnergyProgressBar(progress: 0.72),
                              const SizedBox(height: 10),
                              const LinearProgressIndicator(value: 0.48),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        VenireSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const VenireSectionHeader(
                                title: '输入框与 SearchBar',
                                subtitle: '纯白/深灰底面 + 发丝线边框 + 焦点能量蓝',
                                icon: Icons.input_rounded,
                              ),
                              const SizedBox(height: 10),
                              const Row(
                                children: [
                                  Expanded(
                                    child: TextField(
                                      decoration: InputDecoration(
                                        hintText: '输入关键词或作品 ID...',
                                        prefixIcon: Icon(Icons.tag_rounded, size: 18),
                                      ),
                                    ),
                                  ),
                                  SizedBox(width: 12),
                                  Expanded(
                                    child: SearchBar(
                                      hintText: 'Material SearchBar',
                                      leading: Icon(Icons.search_rounded, size: 18),
                                      constraints: BoxConstraints(minHeight: 46, maxHeight: 46),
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
                  const SizedBox(width: 16),

                  // Right column: Navigation + Chips + Feedback + 1+1=3 Icons + Swatches
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        VenireSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const VenireSectionHeader(
                                title: '导航分段与标签芯片',
                                subtitle: 'SegmentedButton / VenireSegmentedTabs / Chips / Badges',
                                icon: Icons.view_carousel_outlined,
                              ),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  VenireSegmentedTabs<int>(
                                    items: const [
                                      VenireSegmentItem(value: 0, label: '插画', icon: Icons.brush_rounded),
                                      VenireSegmentItem(value: 1, label: '漫画', icon: Icons.auto_stories_rounded),
                                      VenireSegmentItem(value: 2, label: '小说', icon: Icons.menu_book_rounded),
                                    ],
                                    selected: 0,
                                    onSelected: (_) {},
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: SegmentedButton<int>(
                                      segments: const [
                                        ButtonSegment(value: 0, label: Text('全部')),
                                        ButtonSegment(value: 1, label: Text('精选')),
                                      ],
                                      selected: const {0},
                                      onSelectionChanged: (_) {},
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 12),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  ChoiceChip(label: const Text('Energy 精选'), selected: true, onSelected: (_) {}),
                                  ChoiceChip(label: const Text('全部作品'), selected: false, onSelected: (_) {}),
                                  FilterChip(label: const Text('仅全年龄'), selected: true, onSelected: (_) {}),
                                  const VenireBadge(label: 'Primary', tone: VenireTone.primary),
                                  const VenireBadge(label: 'Secondary', tone: VenireTone.secondary),
                                  const VenireBadge(label: 'Tertiary', tone: VenireTone.tertiary),
                                  const VenireBadge(label: 'Neutral', tone: VenireTone.neutral),
                                  const VenireBadge(label: 'Success', tone: VenireTone.success),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        VenireSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const VenireSectionHeader(
                                title: '1+1=3 交叠图标与灰度色阶',
                                subtitle: '单主色身份识别 × 零紫偏中性灰基座',
                                icon: Icons.layers_outlined,
                              ),
                              const SizedBox(height: 10),
                              const Row(
                                mainAxisAlignment: MainAxisAlignment.spaceAround,
                                children: [
                                  VenireEnergyOverlapBadge(icon: Icons.explore_rounded, family: VenireEnergyAccentFamily.blue, size: 44),
                                  VenireEnergyOverlapBadge(icon: Icons.local_fire_department_rounded, family: VenireEnergyAccentFamily.red, size: 44),
                                  VenireEnergyOverlapBadge(icon: Icons.lightbulb_rounded, family: VenireEnergyAccentFamily.yellow, size: 44),
                                  VenireEnergyOverlapBadge(icon: Icons.chat_bubble_rounded, family: VenireEnergyAccentFamily.green, size: 44),
                                  VenireEnergyOverlapBadge(icon: Icons.play_arrow_rounded, family: VenireEnergyAccentFamily.violet, size: 44),
                                ],
                              ),
                              const SizedBox(height: 12),
                              Row(
                                children: [
                                  _ToneSwatch(label: 'Surf', color: cs.surface, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'Low', color: cs.surfaceContainerLow, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'Cont', color: cs.surfaceContainer, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'High', color: cs.surfaceContainerHigh, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'Highest', color: cs.surfaceContainerHighest, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'PrimC', color: cs.primaryContainer, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'SecC', color: cs.secondaryContainer, border: cs.outlineVariant),
                                  _ToneSwatch(label: 'TertC', color: cs.tertiaryContainer, border: cs.outlineVariant),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        const VenireStatusBanner(
                          title: 'EnergyUI 主题已全局接管 M3E 与 Venire 组件',
                          subtitle: '极简中性灰框架 + 动态 Hue-Shifting 光谱 + 完成态即时退场。',
                          icon: Icons.check_circle_outline_rounded,
                          tone: VenireTone.primary,
                          animate: false,
                        ),
                        const SizedBox(height: 14),
                        VenireSurfaceCard(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Column(
                            children: [
                              ListTile(
                                leading: Icon(Icons.palette_outlined, color: energy.primaryAccent),
                                title: const Text('列表项与悬浮底栏'),
                                subtitle: const Text('零紫偏中性灰底面 + 1px 发丝线边框'),
                                trailing: const Icon(Icons.chevron_right_rounded),
                                selected: true,
                              ),
                              const Divider(),
                              Padding(
                                padding: const EdgeInsets.only(top: 6),
                                child: VenireFloatingNavigation(
                                  selectedIndex: 1,
                                  reduceMotion: true,
                                  onDestinationSelected: (_) {},
                                  destinations: const [
                                    VenireFloatingDestination(label: '推荐', icon: Icon(Icons.auto_awesome_outlined)),
                                    VenireFloatingDestination(label: '发现', icon: Icon(Icons.explore_outlined)),
                                    VenireFloatingDestination(label: '搜索', icon: Icon(Icons.search_rounded)),
                                    VenireFloatingDestination(label: '我的', icon: Icon(Icons.person_outline_rounded)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
          ),
        ],
      ),
    );
  }
}

class _ToneSwatch extends StatelessWidget {
  const _ToneSwatch({
    required this.label,
    required this.color,
    required this.border,
  });

  final String label;
  final Color color;
  final Color border;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 2),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              height: 26,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: border),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                fontSize: 10,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
