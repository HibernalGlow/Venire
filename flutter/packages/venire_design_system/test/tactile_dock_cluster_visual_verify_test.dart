import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _goldenFontFamily = 'VenireGoldenCJK';
bool _fontsLoaded = false;

Future<void> _ensureFontsLoaded() async {
  if (_fontsLoaded) return;
  _fontsLoaded = true;

  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader(_goldenFontFamily);
    final bytes = await cjkFile.readAsBytes();
    loader.addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }

  for (final path in const [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/Users/glow/.local/share/mise/installs/flutter/latest/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ]) {
    final iconsFile = File(path);
    if (iconsFile.existsSync()) {
      final iconLoader = FontLoader('MaterialIcons');
      final bytes = await iconsFile.readAsBytes();
      iconLoader.addFont(Future.value(ByteData.sublistView(bytes)));
      await iconLoader.load();
      break;
    }
  }
}

Widget _buildPreviewApp({
  required Brightness brightness,
  required Size size,
  required Widget home,
}) {
  final base = VenireTheme.build(
    brightness: brightness,
    preset: VenirePalettePreset.ptiloSage,
  );
  final themed = base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: _goldenFontFamily),
    primaryTextTheme: base.primaryTextTheme.apply(
      fontFamily: _goldenFontFamily,
    ),
  );
  return MediaQuery(
    data: MediaQueryData(size: size),
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: themed,
      home: VenireDesktopFeelScope(
        enabled: true,
        child: DefaultTextStyle.merge(
          style: const TextStyle(fontFamily: _goldenFontFamily),
          child: home,
        ),
      ),
    ),
  );
}

Widget _demoThumbnail(ColorScheme scheme) {
  return Container(
    decoration: BoxDecoration(
      gradient: LinearGradient(
        colors: [scheme.tertiaryContainer, scheme.primaryContainer],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
    ),
    alignment: Alignment.center,
    child: Icon(
      Icons.auto_awesome_mosaic_rounded,
      size: 22,
      color: scheme.onPrimaryContainer,
    ),
  );
}

class _TactileDockShowcase extends StatelessWidget {
  const _TactileDockShowcase();

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final leading = VenireTactileDockAction(
      icon: Icons.replay_10_rounded,
      tooltip: '后退 15 秒',
      onPressed: () {},
    );
    final primary = VenireTactileDockAction(
      icon: Icons.play_arrow_rounded,
      tooltip: '播放 / 恢复任务',
      onPressed: () {},
    );
    final trailing = VenireTactileDockAction(
      icon: Icons.forward_10_rounded,
      tooltip: '前进 15 秒',
      onPressed: () {},
    );

    return Scaffold(
      backgroundColor: scheme.surface,
      body: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'VenireTactileDockCluster 跨端触感积木底栏',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '手机 Compact 独立无外框积木 · 平板收拢至 Rail 底部 · 桌面收拢至 Sidebar 底部',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 24),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 1. Phone Compact Floating Unboxed Cluster
                  Expanded(
                    flex: 4,
                    child: Container(
                      padding: const EdgeInsets.all(20),
                      decoration: ShapeDecoration(
                        color: scheme.surfaceContainerLow,
                        shape: VenireShapes.islandShape,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '1. 手机端 · 无外框独立几何积木',
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          const Spacer(),
                          Center(
                            child: VenireTactileDockCluster(
                              mode: VenireTactileDockMode.compactFloating,
                              thumbnail: _demoThumbnail(scheme),
                              thumbnailTooltip: '展开画师气泡',
                              onThumbnailTap: () {},
                              leadingAction: leading,
                              primaryAction: primary,
                              trailingAction: trailing,
                            ),
                          ),
                          const SizedBox(height: 14),
                          // Simulated floating bottom navigation capsule below
                          Container(
                            height: 54,
                            decoration: ShapeDecoration(
                              color: scheme.surfaceContainerHighest,
                              shape: VenireShapes.pillShape,
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceAround,
                              children: [
                                Icon(Icons.home_outlined, color: scheme.onSurfaceVariant),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 16,
                                    vertical: 8,
                                  ),
                                  decoration: ShapeDecoration(
                                    color: scheme.primaryContainer,
                                    shape: VenireShapes.pillShape,
                                  ),
                                  child: Row(
                                    children: [
                                      Icon(
                                        Icons.emoji_events_rounded,
                                        size: 18,
                                        color: scheme.onPrimaryContainer,
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        '排行',
                                        style: Theme.of(context)
                                            .textTheme
                                            .labelLarge
                                            ?.copyWith(
                                              color: scheme.onPrimaryContainer,
                                              fontWeight: FontWeight.w700,
                                            ),
                                      ),
                                    ],
                                  ),
                                ),
                                Icon(Icons.explore_outlined, color: scheme.onSurfaceVariant),
                                Icon(Icons.star_outline_rounded, color: scheme.onSurfaceVariant),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 20),
                  // 2. Tablet Rail Docked
                  Expanded(
                    flex: 2,
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: ShapeDecoration(
                        color: scheme.surfaceContainerLow,
                        shape: VenireShapes.islandShape,
                      ),
                      child: Column(
                        children: [
                          Text(
                            '2. 平板 Rail',
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 20),
                          Icon(Icons.home_rounded, color: scheme.primary),
                          const SizedBox(height: 20),
                          Icon(Icons.explore_outlined, color: scheme.onSurfaceVariant),
                          const SizedBox(height: 20),
                          Icon(Icons.collections_bookmark_outlined, color: scheme.onSurfaceVariant),
                          const Spacer(),
                          VenireTactileDockCluster(
                            mode: VenireTactileDockMode.railDocked,
                            thumbnail: _demoThumbnail(scheme),
                            thumbnailTooltip: '展开画师气泡',
                            onThumbnailTap: () {},
                            leadingAction: leading,
                            primaryAction: primary,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 20),
                  // 3. Desktop Sidebar Docked
                  Expanded(
                    flex: 4,
                    child: Container(
                      padding: const EdgeInsets.all(18),
                      decoration: ShapeDecoration(
                        color: scheme.surfaceContainerLow,
                        shape: VenireShapes.islandShape,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '3. 桌面 Sidebar 底部槽位',
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 16),
                          for (final label in const ['发现画廊', '本地书架', '正在下载', '画师关注'])
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: VenireDesktopStateLayer(
                                shape: VenireShapes.allShape(10),
                                onTap: () {},
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 8,
                                  ),
                                  child: Text(label),
                                ),
                              ),
                            ),
                          const Spacer(),
                          SizedBox(
                            width: double.infinity,
                            child: VenireTactileDockCluster(
                              mode: VenireTactileDockMode.sidebarDocked,
                              thumbnail: _demoThumbnail(scheme),
                              thumbnailTooltip: '展开当前工作区',
                              onThumbnailTap: () {},
                              sidebarTitle: '画师工作区 · 3 项活跃',
                              sidebarSubtitle: '已收拢至侧栏，零遮挡',
                              leadingAction: leading,
                              primaryAction: primary,
                              trailingAction: trailing,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

void main() {
  const outRoot = '../../../../docs/parity/screenshots/tactile_expressive';

  setUpAll(() async {
    await _ensureFontsLoaded();
  });

  Future<void> capture(
    WidgetTester tester, {
    required Brightness brightness,
    required String filename,
  }) async {
    const vp = Size(1100, 620);
    tester.view.physicalSize = vp;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _buildPreviewApp(
        brightness: brightness,
        size: vp,
        home: const _TactileDockShowcase(),
      ),
    );
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('$outRoot/$filename'),
    );
  }

  testWidgets('视觉验证：TactileDockCluster 亮色模式', (tester) async {
    await capture(
      tester,
      brightness: Brightness.light,
      filename: 'tactile_dock_light.png',
    );
  });

  testWidgets('视觉验证：TactileDockCluster 暗色模式', (tester) async {
    await capture(
      tester,
      brightness: Brightness.dark,
      filename: 'tactile_dock_dark.png',
    );
  });
}
