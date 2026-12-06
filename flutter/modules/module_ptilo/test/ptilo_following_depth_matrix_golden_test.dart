import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:module_ptilo/i18n/strings.g.dart';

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

/// 有界推进：工作区首帧存在持续排帧的来源（后端 hydrate 与图片预热的异步帧），
/// `pumpAndSettle` 会一直等到超时。这里按固定虚拟时长推进，保证 Golden 稳定落盘。
Future<void> _settle(WidgetTester tester, {int frames = 12}) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

/// 动态全深度（Depth 0 → Depth 1 → Depth 2）× 横竖屏双视口 × 可切换组件组合截图矩阵。
void main() {
  setUpAll(() => LocaleSettings.setLocale(AppLocale.zhCn));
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
        testWidgets('Depth 0-2 · 动态(瀑布流/信息流) → 快速回顾(卡堆/展开) → 画师气泡 → 详情页', (
          tester,
        ) async {
          tester.view.physicalSize = vp.size;
          tester.view.devicePixelRatio = 1.0;
          addTearDown(tester.view.resetPhysicalSize);

          final dispatcher = _NoopDispatcher();
          await tester.pumpWidget(
            _wrapWorkspace(viewport: vp.size, dispatcher: dispatcher),
          );
          await _settle(tester);

          // 切换到「动态」Tab
          await tester.tap(find.bySemanticsLabel('动态').first);
          await _settle(tester);
          expect(
            find.byKey(const ValueKey('ptilo_following_page')),
            findsOneWidget,
          );

          // Depth 0a：动态首页 · 瀑布流 · 全部关注
          await expectLater(
            find.byType(MaterialApp),
            matchesGoldenFile(
              '$goldenRoot/venire_${vp.tag}_07_following_masonry.png',
            ),
          );

          // Depth 0b：动态首页 · 公开关注 + 社交信息流
          await tester.tap(find.byKey(const ValueKey('following_restrict_1')));
          await _settle(tester);
          await tester.tap(
            find.byKey(const ValueKey('following_layout_mode_toggle')),
          );
          await _settle(tester);
          await expectLater(
            find.byType(MaterialApp),
            matchesGoldenFile(
              '$goldenRoot/venire_${vp.tag}_07_following_social.png',
            ),
          );

          // Depth 1a：从动态页右上角 ▶ 直达快速回顾（横屏 + 竖屏均覆盖！）
          await tester.tap(
            find.byKey(const ValueKey('following_open_recall_btn')),
          );
          await _settle(tester);
          await expectLater(
            find.byType(MaterialApp),
            matchesGoldenFile(
              '$goldenRoot/venire_${vp.tag}_20_quick_review.png',
            ),
          );

          // Depth 1b：快速回顾卡片栈深拉展开态
          final stackFinder = find.byKey(
            const ValueKey('ptilo_stack_review_engine'),
          );
          if (stackFinder.evaluate().isNotEmpty) {
            await tester.drag(stackFinder, const Offset(0, 380));
            await _settle(tester);
            await expectLater(
              find.byType(MaterialApp),
              matchesGoldenFile(
                '$goldenRoot/venire_${vp.tag}_21_quick_review_expanded.png',
              ),
            );
          }

          // Depth 2a：画师气泡工作区（横屏直接点左侧气泡，竖屏先点悬浮气泡再选画师）
          var artistBubble = find.text('白面鸮画师');
          if (artistBubble.evaluate().isEmpty) {
            // 竖屏下回动态页点顶部活跃画师胶囊进入画师气泡工作区
            await tester.tap(find.bySemanticsLabel('动态').first);
            await _settle(tester);
            artistBubble = find.text('白面鸮画师');
          }
          if (artistBubble.evaluate().isNotEmpty) {
            await tester.tap(artistBubble.first);
            await _settle(tester);
            await expectLater(
              find.byType(MaterialApp),
              matchesGoldenFile(
                '$goldenRoot/venire_${vp.tag}_49_workspace_artist_bubble.png',
              ),
            );
            // 使用结构化返回动作退出聚焦气泡，避免点击被悬浮台遮挡的内部工具栏。
            await tester.binding.handlePopRoute();
            await _settle(tester);
          }

          // Depth 2b：作品便当详情（横屏停靠 / 竖屏悬浮）
          final sampleWork = find.text('抚云间 · 晨雾中的白面鸮');
          if (sampleWork.evaluate().isNotEmpty) {
            await tester.tap(sampleWork.first);
            await _settle(tester);
            await expectLater(
              find.byType(MaterialApp),
              matchesGoldenFile(
                '$goldenRoot/venire_${vp.tag}_46_detail_inspector.png',
              ),
            );
          }
        }, tags: const ['golden']);
      },
    );
  }
}
