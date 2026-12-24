import 'dart:io';
import 'dart:ui' show PointerDeviceKind;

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
    preset: VenirePalettePreset.fuyunjian,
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

class _DesktopFeelShowcase extends StatefulWidget {
  const _DesktopFeelShowcase();

  @override
  State<_DesktopFeelShowcase> createState() => _DesktopFeelShowcaseState();
}

class _DesktopFeelShowcaseState extends State<_DesktopFeelShowcase> {
  final _scrollController = ScrollController();

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      backgroundColor: scheme.surface,
      body: Padding(
        padding: const EdgeInsets.all(28),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Left column: State layers & expanded cover card
            Expanded(
              flex: 5,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'DesktopFeel 交互手感层',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '零 Ripple · 0.08/0.12 即时绘制态层 · 外扩不裁剪文字 · 8dp 胶囊滚动条',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      Expanded(
                        child: VenireDesktopStateLayer(
                          key: const ValueKey('hover_card'),
                          expandInsets: const EdgeInsets.all(8),
                          shape: VenireShapes.cardShape,
                          onTap: () {},
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                height: 140,
                                decoration: ShapeDecoration(
                                  color: scheme.primaryContainer,
                                  shape: VenireShapes.cardShape,
                                ),
                                alignment: Alignment.center,
                                child: Icon(
                                  Icons.collections_bookmark_rounded,
                                  size: 44,
                                  color: scheme.onPrimaryContainer,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '外扩态层封面卡片（悬停态 0.08）',
                                style: Theme.of(context).textTheme.titleSmall
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              Text(
                                'expandInsets: 8dp · 边缘文字零裁剪',
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(color: scheme.onSurfaceVariant),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 24),
                      Expanded(
                        child: VenireDesktopStateLayer(
                          key: const ValueKey('selected_card'),
                          selected: true,
                          expandInsets: const EdgeInsets.all(8),
                          shape: VenireShapes.cardShape,
                          onTap: () {},
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                height: 140,
                                decoration: ShapeDecoration(
                                  color: scheme.secondaryContainer,
                                  shape: VenireShapes.cardShape,
                                ),
                                alignment: Alignment.center,
                                child: Icon(
                                  Icons.auto_stories_rounded,
                                  size: 44,
                                  color: scheme.onSecondaryContainer,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '按压/选中态卡片（0.12）',
                                style: Theme.of(context).textTheme.titleSmall
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              Text(
                                '零悬停回弹 · 零水波纹扩散',
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(color: scheme.onSurfaceVariant),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),
                  Row(
                    children: [
                      Builder(
                        builder: (btnCtx) => FilledButton.tonalIcon(
                          key: const ValueKey('open_menu_btn'),
                          onPressed: () {
                            final box = btnCtx.findRenderObject() as RenderBox;
                            final rect =
                                box.localToGlobal(Offset.zero) & box.size;
                            showVenireDesktopCompactContextMenu(
                              context: btnCtx,
                              anchorRect: rect,
                              items: [
                                VenireMoreMenuItem(
                                  label: '在新工作区气泡打开',
                                  icon: Icons.open_in_new_rounded,
                                  detail: 'Cmd+Enter',
                                  onPressed: () {},
                                ),
                                VenireMoreMenuItem(
                                  label: '单帧切换动态主题种子',
                                  icon: Icons.palette_outlined,
                                  checked: true,
                                  onPressed: () {},
                                ),
                                VenireMoreMenuItem(
                                  label: '复制作品链接',
                                  icon: Icons.link_rounded,
                                  detail: 'Cmd+C',
                                  dividerBefore: true,
                                  sectionTitle: '快捷操作',
                                  onPressed: () {},
                                ),
                                VenireMoreMenuItem(
                                  label: '移出当前画板',
                                  icon: Icons.delete_outline_rounded,
                                  danger: true,
                                  dividerBefore: true,
                                  onPressed: () {},
                                ),
                              ],
                            );
                          },
                          icon: const Icon(Icons.menu_open_rounded, size: 18),
                          label: const Text('锚点紧凑右键菜单（248dp / 32dp）'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 32),
            // Right column: 8dp always-visible capsule scrollbar
            Expanded(
              flex: 4,
              child: Container(
                height: 580,
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerLow,
                  shape: VenireShapes.islandShape,
                ),
                padding: const EdgeInsets.fromLTRB(12, 12, 6, 12),
                child: VenireDesktopScrollbar(
                  key: const ValueKey('desktop_scrollbar'),
                  controller: _scrollController,
                  child: ListView.separated(
                    controller: _scrollController,
                    padding: const EdgeInsets.only(right: 14),
                    itemCount: 24,
                    separatorBuilder: (_, __) => const SizedBox(height: 4),
                    itemBuilder: (context, index) => VenireDesktopStateLayer(
                      shape: VenireShapes.allShape(10),
                      onTap: () {},
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.folder_outlined,
                              size: 18,
                              color: scheme.onSurfaceVariant,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                '画板条目 #${index + 1} · 8dp 胶囊滚动条',
                                style: Theme.of(context).textTheme.bodyMedium,
                              ),
                            ),
                            Text(
                              '${(index + 1) * 12}',
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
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
    const vp = Size(1100, 680);
    tester.view.physicalSize = vp;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _buildPreviewApp(
        brightness: brightness,
        size: vp,
        home: const _DesktopFeelShowcase(),
      ),
    );
    await tester.pumpAndSettle();

    // Hover the left cover card and open the compact desktop context menu
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);
    await mouse.moveTo(tester.getCenter(find.byKey(const ValueKey('hover_card'))));
    await tester.pump();

    await tester.tap(find.byKey(const ValueKey('open_menu_btn')));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('$outRoot/$filename'),
    );
  }

  testWidgets('视觉验证：DesktopFeel 亮色模式', (tester) async {
    await capture(
      tester,
      brightness: Brightness.light,
      filename: 'desktop_feel_light.png',
    );
  });

  testWidgets('视觉验证：DesktopFeel 暗色模式', (tester) async {
    await capture(
      tester,
      brightness: Brightness.dark,
      filename: 'desktop_feel_dark.png',
    );
  });
}
