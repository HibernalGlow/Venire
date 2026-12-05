import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';

final class _NoopDispatcher implements CapabilityDispatcher {
  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async =>
      const CapabilityResult.ok(handledByModuleId: 'rossi');
}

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

Widget _wrapWorkspace({
  required Size viewport,
  required CapabilityDispatcher dispatcher,
  Brightness brightness = Brightness.light,
}) {
  final baseTheme = VenireTheme.build(
    brightness: brightness,
    preset: VenirePalettePreset.ptiloSage,
  );
  final themed = baseTheme.copyWith(
    textTheme: baseTheme.textTheme.apply(fontFamily: _goldenFontFamily),
    primaryTextTheme: baseTheme.primaryTextTheme.apply(
      fontFamily: _goldenFontFamily,
    ),
  );
  return MediaQuery(
    data: MediaQueryData(size: viewport),
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: themed,
      home: PtiloInteractiveWorkspace(dispatcher: dispatcher),
    ),
  );
}

/// 动态全深度（Depth 0 → Depth 1 → Depth 2）× 横竖屏双视口 × 可切换组件组合截图矩阵：
/// - 横屏（Desktop 1280×800）+ 竖屏（Mobile 390×844）
/// - 统一输出至 `docs/parity/screenshots/following_slice/venire_*.png`，
///   与同目录 `baseline_*.png`（原版 Ptilo CMP 截图）并排对比。
///
/// 宿主机生成截图命令：
/// ```bash
/// mise exec flutter@3.50.0 -- flutter test \
///   flutter/modules/module_ptilo/test/ptilo_following_depth_matrix_golden_test.dart \
///   --update-goldens
/// ```
void main() {
  const goldenRoot = '../../../../docs/parity/screenshots/following_slice';

  setUpAll(() async {
    await _ensureGoldenFontsLoaded();
  });

  for (final vp in const [
    (tag: 'landscape', size: Size(1280, 800)),
    (tag: 'portrait', size: Size(390, 844)),
  ]) {
    group(
      '动态全深度截图矩阵 [${vp.tag} ${vp.size.width.toInt()}x${vp.size.height.toInt()}]',
      () {
        testWidgets(
          'Depth 0-2 · 动态首页（瀑布流/信息流/关注范围）→ 快速回顾 → 画师气泡工作区 → 作品详情',
          (tester) async {
            tester.view.physicalSize = vp.size;
            tester.view.devicePixelRatio = 1.0;
            addTearDown(tester.view.resetPhysicalSize);

            final dispatcher = _NoopDispatcher();
            await tester.pumpWidget(
              _wrapWorkspace(viewport: vp.size, dispatcher: dispatcher),
            );
            await tester.pumpAndSettle();

            // 切换到「动态」Tab
            await tester.tap(find.text('动态').first);
            await tester.pumpAndSettle();
            expect(
              find.byKey(const ValueKey('ptilo_following_page')),
              findsOneWidget,
            );
            expect(find.text('关注动态'), findsOneWidget);

            // Depth 0a：动态首页 · 瀑布流 · 全部关注
            await expectLater(
              find.byType(MaterialApp),
              matchesGoldenFile(
                '$goldenRoot/venire_${vp.tag}_07_following_masonry.png',
              ),
            );

            // Depth 0b：动态首页 · 公开关注 + 社交信息流
            await tester.tap(
              find.byKey(const ValueKey('following_restrict_1')),
            );
            await tester.pumpAndSettle();
            await tester.tap(
              find.byKey(const ValueKey('following_layout_mode_toggle')),
            );
            await tester.pumpAndSettle();
            await expectLater(
              find.byType(MaterialApp),
              matchesGoldenFile(
                '$goldenRoot/venire_${vp.tag}_07_following_social.png',
              ),
            );

            // Depth 1a：快速回顾（从导航或动态回顾入口进入）
            final qrKey = find.byKey(const ValueKey('quickReview:false'));
            if (qrKey.evaluate().isNotEmpty) {
              await tester.tap(qrKey.first);
              await tester.pumpAndSettle();
              await expectLater(
                find.byType(MaterialApp),
                matchesGoldenFile(
                  '$goldenRoot/venire_${vp.tag}_20_quick_review.png',
                ),
              );
            }

            // Depth 1b-2a：画师气泡工作区（点击工作区气泡）
            final artistBubble = find.text('白面鸮画师');
            if (artistBubble.evaluate().isNotEmpty) {
              await tester.tap(artistBubble.first);
              await tester.pumpAndSettle();
              await expectLater(
                find.byType(MaterialApp),
                matchesGoldenFile(
                  '$goldenRoot/venire_${vp.tag}_49_workspace_artist_bubble.png',
                ),
              );
              final backBtn = find.byIcon(Icons.arrow_back_rounded);
              if (backBtn.evaluate().isNotEmpty) {
                await tester.tap(backBtn.first);
                await tester.pumpAndSettle();
              }
            }

            // Depth 2b：作品便当详情（横屏停靠 / 竖屏悬浮）
            final sampleWork = find.text('抚云间 · 晨雾中的白面鸮');
            if (sampleWork.evaluate().isNotEmpty) {
              await tester.tap(sampleWork.first);
              await tester.pumpAndSettle();
              await expectLater(
                find.byType(MaterialApp),
                matchesGoldenFile(
                  '$goldenRoot/venire_${vp.tag}_46_detail_inspector.png',
                ),
              );
            }
          },
          tags: const ['golden'],
        );
      },
    );
  }
}
