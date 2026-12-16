import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_window_chrome/venire_window_chrome.dart';
import 'package:venire_window_chrome/src/window_material_library_locator.dart';

void main() {
  group('窗口材质原生库定位', () {
    test('macOS app bundle 从 Frameworks 目录加载 Native Asset', () {
      final candidates = windowMaterialLibraryCandidates(
        operatingSystem: 'macos',
        executablePath: '/Applications/Ptilo.app/Contents/MacOS/Ptilo',
      );

      expect(
        candidates,
        contains(
          '/Applications/Ptilo.app/Contents/MacOS/../Frameworks/'
          'venire_window_material.framework/venire_window_material',
        ),
      );
    });

    test('显式动态库覆盖优先查找', () {
      final candidates = windowMaterialLibraryCandidates(
        operatingSystem: 'macos',
        executablePath: '/Applications/Ptilo.app/Contents/MacOS/Ptilo',
        explicitLibraryPath: '/tmp/libvenire_window_material.dylib',
      );

      expect(candidates.first, '/tmp/libvenire_window_material.dylib');
    });
  });

  group('VenireTitleBarStyle 档位语义', () {
    test('native 不收起原生栏、不占顶部安全区', () {
      const style = VenireTitleBarStyle.native;
      expect(style.hidesNativeTitleBar, isFalse);
      expect(style.contentUnderTitleBar, isFalse);
      expect(style.reservesTrafficLightInset, isFalse);
    });

    test('transparent 收起原生栏，保留独立透明栏并让出红绿灯高度', () {
      const style = VenireTitleBarStyle.transparent;
      expect(style.hidesNativeTitleBar, isTrue);
      expect(style.contentUnderTitleBar, isFalse);
      expect(style.reservesTrafficLightInset, isTrue);
    });

    test('fused 收起原生栏且内容顶到最上方', () {
      const style = VenireTitleBarStyle.fused;
      expect(style.hidesNativeTitleBar, isTrue);
      expect(style.contentUnderTitleBar, isTrue);
      expect(style.reservesTrafficLightInset, isTrue);
    });
  });

  group('两档布尔开关与三档标题栏互转', () {
    test('resolve 覆盖全部四种组合', () {
      expect(
        resolveVenireTitleBarStyle(transparent: false, fused: false),
        VenireTitleBarStyle.native,
      );
      expect(
        resolveVenireTitleBarStyle(transparent: true, fused: false),
        VenireTitleBarStyle.transparent,
      );
      expect(
        resolveVenireTitleBarStyle(transparent: true, fused: true),
        VenireTitleBarStyle.fused,
      );
      // fused 单独为真没有意义：没有透明栏就没有可融合的栏，回落到原生。
      expect(
        resolveVenireTitleBarStyle(transparent: false, fused: true),
        VenireTitleBarStyle.native,
      );
    });

    test('split 与 resolve 互为逆运算', () {
      for (final style in VenireTitleBarStyle.values) {
        final split = splitVenireTitleBarStyle(style);
        expect(
          resolveVenireTitleBarStyle(
            transparent: split.transparent,
            fused: split.fused,
          ),
          style,
        );
      }
    });
  });

  group('顶部安全区几何', () {
    test('透明与内嵌档在 macOS 上让出 32pt', () {
      expect(
        VenireWindowChromeMetrics.topInsetFor(
          TargetPlatform.macOS,
          reserveTrafficLights: true,
        ),
        VenireWindowChromeMetrics.titleBarHeight,
      );
      expect(
        VenireWindowChromeMetrics.topInsetFor(
          TargetPlatform.macOS,
          reserveTrafficLights: false,
        ),
        0,
      );
    });

    test('Windows / Linux 不额外留白（自绘栏自己决定高度）', () {
      for (final platform in [TargetPlatform.windows, TargetPlatform.linux]) {
        expect(
          VenireWindowChromeMetrics.topInsetFor(
            platform,
            reserveTrafficLights: true,
          ),
          0,
        );
      }
    });

    test('红绿灯安全区取 FlClash 实测的 78x32', () {
      expect(VenireWindowChromeMetrics.trafficLightsArea, const Size(78, 32));
    });
  });

  group('VenireWindowChromeScope 下发', () {
    testWidgets('transparent 档在 macOS 上也会把 32pt topInset 传给子树', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      double? observedInset;
      VenireTitleBarStyle? observedStyle;
      Size? observedTrafficLights;

      await tester.pumpWidget(
        VenireWindowChromeHost(
          style: VenireTitleBarStyle.transparent,
          applyToWindow: false,
          child: Builder(
            builder: (context) {
              observedInset = VenireWindowChromeScope.topInsetOf(context);
              observedStyle = VenireWindowChromeScope.styleOf(context);
              observedTrafficLights =
                  VenireWindowChromeScope.trafficLightsAreaOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );

      expect(observedStyle, VenireTitleBarStyle.transparent);
      expect(observedInset, VenireWindowChromeMetrics.titleBarHeight);
      expect(
        observedTrafficLights,
        VenireWindowChromeMetrics.trafficLightsArea,
      );
    });

    testWidgets('fused 档在 macOS 上把 topInset 传给子树', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      double? observedInset;
      VenireTitleBarStyle? observedStyle;

      await tester.pumpWidget(
        VenireWindowChromeHost(
          style: VenireTitleBarStyle.fused,
          applyToWindow: false,
          child: Builder(
            builder: (context) {
              observedInset = VenireWindowChromeScope.topInsetOf(context);
              observedStyle = VenireWindowChromeScope.styleOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );

      expect(observedStyle, VenireTitleBarStyle.fused);
      expect(observedInset, VenireWindowChromeMetrics.titleBarHeight);
    });

    testWidgets('setStyleOf 可在运行时即时切换档位并刷新 topInset', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      BuildContext? captured;
      double? observedInset;
      VenireTitleBarStyle? observedStyle;

      await tester.pumpWidget(
        VenireWindowChromeHost(
          style: VenireTitleBarStyle.native,
          applyToWindow: false,
          child: Builder(
            builder: (context) {
              captured = context;
              observedInset = VenireWindowChromeScope.topInsetOf(context);
              observedStyle = VenireWindowChromeScope.styleOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );

      expect(observedStyle, VenireTitleBarStyle.native);
      expect(observedInset, 0);

      await VenireWindowChromeScope.setStyleOf(
        captured!,
        VenireTitleBarStyle.transparent,
      );
      await tester.pump();

      expect(observedStyle, VenireTitleBarStyle.transparent);
      expect(observedInset, VenireWindowChromeMetrics.titleBarHeight);

      await VenireWindowChromeScope.setStyleOf(
        captured!,
        VenireTitleBarStyle.fused,
      );
      await tester.pump();

      expect(observedStyle, VenireTitleBarStyle.fused);
      expect(observedInset, VenireWindowChromeMetrics.titleBarHeight);
    });

    testWidgets('native 档 topInset 为 0', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      double? observedInset;
      await tester.pumpWidget(
        VenireWindowChromeHost(
          style: VenireTitleBarStyle.native,
          applyToWindow: false,
          child: Builder(
            builder: (context) {
              observedInset = VenireWindowChromeScope.topInsetOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );

      expect(observedInset, 0);
    });

    testWidgets('没有 scope 时回退到原生档与 0', (tester) async {
      double? observedInset;
      VenireTitleBarStyle? observedStyle;
      await tester.pumpWidget(
        Builder(
          builder: (context) {
            observedInset = VenireWindowChromeScope.topInsetOf(context);
            observedStyle = VenireWindowChromeScope.styleOf(context);
            return const SizedBox.shrink();
          },
        ),
      );

      expect(observedInset, 0);
      expect(observedStyle, VenireTitleBarStyle.native);
    });
  });

  group('VenireTrafficLightsSpacer', () {
    testWidgets('高度为 0 时不占空间', (tester) async {
      await tester.pumpWidget(
        Directionality(
          textDirection: TextDirection.ltr,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [VenireTrafficLightsSpacer(height: 0)],
          ),
        ),
      );
      expect(tester.getSize(find.byType(VenireTrafficLightsSpacer)).height, 0);
    });

    testWidgets('有高度时占满宽度并成为拖拽区', (tester) async {
      await tester.pumpWidget(
        Directionality(
          textDirection: TextDirection.ltr,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [VenireTrafficLightsSpacer(height: 32)],
          ),
        ),
      );
      final size = tester.getSize(find.byType(VenireTrafficLightsSpacer));
      expect(size.height, 32);
      expect(size.width, 800);
    });
  });
}
