import 'dart:ui' show SemanticsAction, Tristate;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/checkbox.dart' as prism_checkbox;
import 'package:prism_ui/slider.dart' as prism_slider;
import 'package:prism_ui/switch.dart' as prism_switch;
import 'package:venire_design_system/venire_design_system.dart';

Widget _host(
  Widget child, {
  VenireMotionTier? tier,
  bool? platformDisableAnimations,
  bool respectSystemDisableAnimations = true,
}) {
  Widget body = Scaffold(body: Center(child: child));
  if (tier != null) {
    body = VenireMotionScope(
      tier: tier,
      respectSystemDisableAnimations: respectSystemDisableAnimations,
      child: body,
    );
  }
  if (platformDisableAnimations != null) {
    return MediaQuery(
      data: MediaQueryData(
        size: const Size(1024, 768),
        disableAnimations: platformDisableAnimations,
      ),
      child: MaterialApp(
        theme: VenireTheme.build(
          brightness: Brightness.light,
          preset: VenirePalettePreset.ptiloSage,
        ),
        home: body,
      ),
    );
  }
  return MaterialApp(
    theme: VenireTheme.build(
      brightness: Brightness.light,
      preset: VenirePalettePreset.ptiloSage,
    ),
    home: body,
  );
}

void main() {
  group('VenireMotionTier 能力矩阵与解析', () {
    test('四级动效能力开关与时长缩放精确匹配契约', () {
      expect(VenireMotionTier.off.isOff, isTrue);
      expect(VenireMotionTier.off.isReducedOrOff, isTrue);
      expect(VenireMotionTier.off.enableTransitions, isFalse);
      expect(VenireMotionTier.off.enableSpringPhysics, isFalse);
      expect(VenireMotionTier.off.enableDraggableControls, isFalse);
      expect(VenireMotionTier.off.enableListDiffMotion, isFalse);
      expect(VenireMotionTier.off.enableElasticPress, isFalse);
      expect(VenireMotionTier.off.enableGooSurface, isFalse);
      expect(VenireMotionTier.off.enableSparkleShader, isFalse);
      expect(VenireMotionTier.off.enableThemeCrossFade, isFalse);
      expect(VenireMotionTier.off.enableAnimatedGlyphs, isFalse);

      expect(VenireMotionTier.reduced.isOff, isFalse);
      expect(VenireMotionTier.reduced.isReducedOrOff, isTrue);
      expect(VenireMotionTier.reduced.enableTransitions, isTrue);
      expect(VenireMotionTier.reduced.enableSpringPhysics, isFalse);
      expect(VenireMotionTier.reduced.enableDraggableControls, isFalse);
      expect(VenireMotionTier.reduced.enableListDiffMotion, isFalse);
      expect(VenireMotionTier.reduced.enableElasticPress, isFalse);

      expect(VenireMotionTier.standard.isOff, isFalse);
      expect(VenireMotionTier.standard.isReducedOrOff, isFalse);
      expect(VenireMotionTier.standard.enableTransitions, isTrue);
      expect(VenireMotionTier.standard.enableSpringPhysics, isTrue);
      expect(VenireMotionTier.standard.enableDraggableControls, isTrue);
      expect(VenireMotionTier.standard.enableListDiffMotion, isTrue);
      expect(VenireMotionTier.standard.enableElasticPress, isFalse);
      expect(VenireMotionTier.standard.enableGooSurface, isFalse);
      expect(VenireMotionTier.standard.enableSparkleShader, isFalse);
      expect(VenireMotionTier.standard.enableThemeCrossFade, isFalse);
      expect(VenireMotionTier.standard.enableAnimatedGlyphs, isFalse);

      expect(VenireMotionTier.rich.enableSpringPhysics, isTrue);
      expect(VenireMotionTier.rich.enableDraggableControls, isTrue);
      expect(VenireMotionTier.rich.enableListDiffMotion, isTrue);
      expect(VenireMotionTier.rich.enableElasticPress, isTrue);
      expect(VenireMotionTier.rich.enableGooSurface, isTrue);
      expect(VenireMotionTier.rich.enableSparkleShader, isTrue);
      expect(VenireMotionTier.rich.enableThemeCrossFade, isTrue);
      expect(VenireMotionTier.rich.enableAnimatedGlyphs, isTrue);

      const full = Duration(milliseconds: 240);
      expect(VenireMotionTier.off.resolveDuration(full), Duration.zero);
      expect(
        VenireMotionTier.reduced.resolveDuration(full),
        const Duration(milliseconds: 120),
      );
      expect(
        VenireMotionTier.reduced.resolveDuration(
          const Duration(milliseconds: 500),
        ),
        const Duration(milliseconds: 150),
      );
      expect(VenireMotionTier.standard.resolveDuration(full), full);
      expect(VenireMotionTier.rich.resolveDuration(full), full);
    });

    test('parse / resolveFromSettings 与 VenireUiStrings 默认英文标签正确', () {
      expect(VenireMotionTier.parse('off'), VenireMotionTier.off);
      expect(VenireMotionTier.parse('LOW'), VenireMotionTier.reduced);
      expect(VenireMotionTier.parse('balanced'), VenireMotionTier.standard);
      expect(VenireMotionTier.parse('FULL'), VenireMotionTier.rich);
      expect(VenireMotionTier.parse('unknown'), VenireMotionTier.rich);

      expect(
        VenireMotionTier.resolveFromSettings(
          rawTier: '',
          legacyReducedMotion: true,
        ),
        VenireMotionTier.reduced,
      );
      expect(
        VenireMotionTier.resolveFromSettings(
          rawTier: 'standard',
          legacyReducedMotion: true,
        ),
        VenireMotionTier.standard,
      );
      expect(
        VenireMotionTier.resolveFromSettings(
          rawTier: null,
          legacyReducedMotion: false,
        ),
        VenireMotionTier.rich,
      );

      const s = VenireUiStrings.fallback;
      expect(VenireMotionTier.off.label(s), 'Off');
      expect(VenireMotionTier.reduced.label(s), 'Reduced');
      expect(VenireMotionTier.standard.label(s), 'Standard');
      expect(VenireMotionTier.rich.label(s), 'Rich');
      expect(VenireMotionTier.rich.description(s), contains('FlClash'));
    });
  });

  group('VenireMotionScope 继承、系统钳制与嵌套覆写', () {
    testWidgets('默认 rich；off 注入 disableAnimations；系统 disableAnimations 钳制为 off', (
      tester,
    ) async {
      late VenireMotionTier observedTier;
      late bool observedDisable;

      await tester.pumpWidget(
        _host(
          Builder(
            builder: (context) {
              observedTier = VenireMotionScope.of(context);
              observedDisable = MediaQuery.disableAnimationsOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );
      expect(observedTier, VenireMotionTier.rich);
      expect(observedDisable, isFalse);

      await tester.pumpWidget(
        _host(
          tier: VenireMotionTier.off,
          Builder(
            builder: (context) {
              observedTier = VenireMotionScope.of(context);
              observedDisable = MediaQuery.disableAnimationsOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );
      expect(observedTier, VenireMotionTier.off);
      expect(observedDisable, isTrue);

      await tester.pumpWidget(
        _host(
          tier: VenireMotionTier.rich,
          platformDisableAnimations: true,
          Builder(
            builder: (context) {
              observedTier = VenireMotionScope.of(context);
              observedDisable = MediaQuery.disableAnimationsOf(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      );
      expect(observedTier, VenireMotionTier.off);
      expect(observedDisable, isTrue);
    });

    testWidgets('嵌套 rich 可覆写外层 off（平台未关闭动画时），平台关闭时仍遵循系统开关', (
      tester,
    ) async {
      late VenireMotionTier innerTier;
      late bool innerDisable;

      await tester.pumpWidget(
        _host(
          tier: VenireMotionTier.off,
          VenireMotionScope(
            tier: VenireMotionTier.rich,
            child: Builder(
              builder: (context) {
                innerTier = VenireMotionScope.of(context);
                innerDisable = MediaQuery.disableAnimationsOf(context);
                return const SizedBox.shrink();
              },
            ),
          ),
        ),
      );
      expect(innerTier, VenireMotionTier.rich);
      expect(innerDisable, isFalse);

      await tester.pumpWidget(
        _host(
          tier: VenireMotionTier.off,
          platformDisableAnimations: true,
          VenireMotionScope(
            tier: VenireMotionTier.rich,
            child: Builder(
              builder: (context) {
                innerTier = VenireMotionScope.of(context);
                innerDisable = MediaQuery.disableAnimationsOf(context);
                return const SizedBox.shrink();
              },
            ),
          ),
        ),
      );
      expect(innerTier, VenireMotionTier.off);
      expect(innerDisable, isTrue);
    });
  });

  group('低等级零挂载（真不加载控制器、着色器与快照层）', () {
    testWidgets('各等级下精确挂载/跳过 FlClash 重型原语', (tester) async {
      const glyph = Glyphs.chevronForward;
      Widget sampleTree() => Column(
        children: [
          VenireThemeCrossFade(
            child: VenireElasticPress(
              child: VenireGooSurface(
                color: Colors.teal,
                child: VenireGooPane(
                  child: VenireAnimatedGlyph(glyph: glyph, filled: true),
                ),
              ),
            ),
          ),
          VenirePressSurface(
            fill: Colors.blue,
            shape: VenireShapes.cardShape,
            onPressed: () {},
            child: const Text('Press'),
          ),
          VenireSwitch(value: true, onChanged: (_) {}),
          VenireCheckbox(value: true, onChanged: (_) {}),
          SizedBox(
            height: 120,
            child: VenireKeyedAnimatedList<String>(
              items: const ['a', 'b'],
              keyOf: (item) => item,
              itemBuilder: (_, item) => Text(item),
            ),
          ),
        ],
      );

      // rich: 全量加载 FlClash 原语
      await tester.pumpWidget(_host(sampleTree(), tier: VenireMotionTier.rich));
      await tester.pump();
      expect(find.byType(ThemeCrossFade), findsOneWidget);
      expect(find.byType(ElasticPress), findsOneWidget);
      expect(find.byType(GooSurface), findsOneWidget);
      expect(find.byType(AnimatedGlyph), findsOneWidget);
      expect(find.byType(PressSurface), findsOneWidget);
      expect(find.byType(prism_switch.Switch), findsOneWidget);
      expect(find.byType(prism_checkbox.Checkbox), findsOneWidget);
      expect(find.byType(KeyedAnimatedList<String>), findsOneWidget);

      // standard: 保留 FlClash 控件与 KeyedAnimatedList，跳过重型 GPU/弹性按压/快照
      await tester.pumpWidget(
        _host(sampleTree(), tier: VenireMotionTier.standard),
      );
      await tester.pump();
      expect(find.byType(ThemeCrossFade), findsNothing);
      expect(find.byType(ElasticPress), findsNothing);
      expect(find.byType(GooSurface), findsNothing);
      expect(find.byType(AnimatedGlyph), findsNothing);
      expect(
        find.descendant(
          of: find.byType(VenireAnimatedGlyph),
          matching: find.byType(GlyphIcon),
        ),
        findsOneWidget,
      );
      expect(find.byType(PressSurface), findsOneWidget);
      expect(find.byType(prism_switch.Switch), findsOneWidget);
      expect(find.byType(prism_checkbox.Checkbox), findsOneWidget);
      expect(find.byType(KeyedAnimatedList<String>), findsOneWidget);

      // reduced: 跳过 KeyedAnimatedList，控件退化为 M3E
      await tester.pumpWidget(
        _host(sampleTree(), tier: VenireMotionTier.reduced),
      );
      await tester.pump();
      expect(find.byType(ThemeCrossFade), findsNothing);
      expect(find.byType(ElasticPress), findsNothing);
      expect(find.byType(GooSurface), findsNothing);
      expect(find.byType(AnimatedGlyph), findsNothing);
      expect(find.byType(prism_switch.Switch), findsNothing);
      expect(find.byType(M3ESwitch), findsOneWidget);
      expect(find.byType(prism_checkbox.Checkbox), findsNothing);
      expect(find.byType(M3ECheckbox), findsOneWidget);
      expect(find.byType(KeyedAnimatedList<String>), findsNothing);
      expect(find.byType(ListView), findsOneWidget);

      // off: 全部重型组件和动效控制器均不挂载
      await tester.pumpWidget(_host(sampleTree(), tier: VenireMotionTier.off));
      await tester.pump();
      expect(find.byType(ThemeCrossFade), findsNothing);
      expect(find.byType(ElasticPress), findsNothing);
      expect(find.byType(GooSurface), findsNothing);
      expect(find.byType(AnimatedGlyph), findsNothing);
      expect(
        find.descendant(
          of: find.byType(VenireAnimatedGlyph),
          matching: find.byType(GlyphIcon),
        ),
        findsOneWidget,
      );
      expect(find.byType(PressSurface), findsNothing);
      expect(find.byType(prism_switch.Switch), findsNothing);
      expect(find.byType(M3ESwitch), findsNothing);
      expect(find.byType(prism_checkbox.Checkbox), findsNothing);
      expect(find.byType(M3ECheckbox), findsNothing);
      expect(find.byType(KeyedAnimatedList<String>), findsNothing);
      expect(find.byType(ListView), findsOneWidget);
    });
  });

  group('VenireSwitch / VenireCheckbox / VenireSlider 多等级手势与交互', () {
    for (final tier in [VenireMotionTier.rich, VenireMotionTier.standard]) {
      testWidgets('$tier 下 VenireSwitch 支持点击、键盘激活与按住左右拖动切换', (
        tester,
      ) async {
        var value = false;
        await tester.pumpWidget(
          _host(
            tier: tier,
            StatefulBuilder(
              builder: (context, setState) => VenireSwitch(
                value: value,
                semanticLabel: 'Draggable toggle',
                onChanged: (next) => setState(() => value = next),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.byType(prism_switch.Switch), findsOneWidget);

        // 点击切换
        await tester.tap(find.byType(VenireSwitch));
        await tester.pumpAndSettle();
        expect(value, isTrue);

        // 水平拖动不足一半应回弹不切换
        await tester.drag(find.byType(VenireSwitch), const Offset(-20, 0));
        await tester.pumpAndSettle();
        expect(value, isTrue);

        // 水平拖动超过一半应切换到 false
        await tester.drag(find.byType(VenireSwitch), const Offset(-38, 0));
        await tester.pumpAndSettle();
        expect(value, isFalse);

        // 水平拖动超过一半应切换到 true
        await tester.drag(find.byType(VenireSwitch), const Offset(38, 0));
        await tester.pumpAndSettle();
        expect(value, isTrue);

        // 键盘 Enter 激活切换
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        await tester.sendKeyEvent(LogicalKeyboardKey.enter);
        await tester.pumpAndSettle();
        expect(value, isFalse);
      });
    }

    testWidgets('reduced 与 off 下 VenireSwitch 语义与点击正常且不加载 prism Switch', (
      tester,
    ) async {
      for (final tier in [VenireMotionTier.reduced, VenireMotionTier.off]) {
        var value = false;
        await tester.pumpWidget(
          _host(
            tier: tier,
            StatefulBuilder(
              builder: (context, setState) => VenireSwitch(
                value: value,
                semanticLabel: 'Tier switch',
                onChanged: (next) => setState(() => value = next),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.byType(prism_switch.Switch), findsNothing);
        if (tier == VenireMotionTier.reduced) {
          expect(find.byType(M3ESwitch), findsOneWidget);
        } else {
          expect(find.byType(M3ESwitch), findsNothing);
        }

        await tester.tap(find.byType(VenireSwitch));
        await tester.pumpAndSettle();
        expect(value, isTrue);
        final semanticsData = tester
            .getSemantics(find.bySemanticsLabel('Tier switch'))
            .getSemanticsData();
        expect(semanticsData.label, 'Tier switch');
        expect(semanticsData.flagsCollection.isToggled, Tristate.isTrue);
        expect(semanticsData.flagsCollection.isEnabled, Tristate.isTrue);
        expect(semanticsData.flagsCollection.isFocused, isNot(Tristate.none));
        expect(semanticsData.hasAction(SemanticsAction.tap), isTrue);
      }
    });

    testWidgets('VenireCheckbox 支持 bool / tristate null / isCircle across tiers', (
      tester,
    ) async {
      for (final tier in [
        VenireMotionTier.rich,
        VenireMotionTier.reduced,
        VenireMotionTier.off,
      ]) {
        bool? value = false;
        await tester.pumpWidget(
          _host(
            tier: tier,
            StatefulBuilder(
              builder: (context, setState) => Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  VenireCheckbox(
                    value: value,
                    semanticLabel: 'Standard box',
                    onChanged: (next) => setState(() => value = next),
                  ),
                  VenireCheckbox(
                    value: null,
                    isCircle: true,
                    semanticLabel: 'Circle mixed',
                    onChanged: (_) {},
                  ),
                ],
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.byType(VenireCheckbox).first);
        await tester.pumpAndSettle();
        expect(value, isTrue);
      }
    });

    testWidgets('VenireSlider 在 rich/reduced/off 与 min==max 下安全拖动与收尾', (
      tester,
    ) async {
      for (final tier in [
        VenireMotionTier.rich,
        VenireMotionTier.reduced,
        VenireMotionTier.off,
      ]) {
        var value = 0.2;
        double? ended;
        await tester.pumpWidget(
          _host(
            tier: tier,
            StatefulBuilder(
              builder: (context, setState) => Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 240,
                    child: VenireSlider(
                      value: value,
                      min: 0,
                      max: 1,
                      divisions: 10,
                      label: value.toStringAsFixed(1),
                      onChanged: (next) => setState(() => value = next),
                      onChangeEnd: (next) => ended = next,
                    ),
                  ),
                  VenireSlider(
                    value: 0,
                    min: 0,
                    max: 0,
                    divisions: 0,
                    onChanged: (_) {},
                  ),
                ],
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        if (tier.enableDraggableControls) {
          expect(find.byType(prism_slider.Slider), findsNWidgets(2));
        } else {
          expect(find.byType(prism_slider.Slider), findsNothing);
          expect(find.byType(Slider), findsNWidgets(2));
        }

        await tester.drag(find.byType(VenireSlider).first, const Offset(80, 0));
        await tester.pumpAndSettle();
        expect(value, greaterThan(0.2));
        expect(ended, value);
      }
    });
  });

  group('VenireSurfaceCard / showVenireFloatingDialog / VenireMoreMenuButton 门控', () {
    testWidgets('VenireSurfaceCard 仅在 rich 挂载 ElasticPress', (tester) async {
      Widget card() => VenireSurfaceCard(
        onTap: () {},
        child: const Text('Card'),
      );

      await tester.pumpWidget(_host(card(), tier: VenireMotionTier.rich));
      expect(find.byType(ElasticPress), findsOneWidget);

      await tester.pumpWidget(_host(card(), tier: VenireMotionTier.standard));
      expect(find.byType(ElasticPress), findsNothing);

      await tester.pumpWidget(_host(card(), tier: VenireMotionTier.off));
      expect(find.byType(ElasticPress), findsNothing);
    });

    testWidgets('showVenireFloatingDialog 在 rich 与 off 下均可打开关闭', (
      tester,
    ) async {
      for (final tier in [VenireMotionTier.rich, VenireMotionTier.off]) {
        await tester.pumpWidget(
          _host(
            tier: tier,
            Builder(
              builder: (context) => FilledButton(
                onPressed: () => showVenireFloatingDialog<void>(
                  context: context,
                  child: Card(
                    child: TextButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: const Text('Close dialog'),
                    ),
                  ),
                ),
                child: const Text('Open dialog'),
              ),
            ),
          ),
        );
        await tester.tap(find.text('Open dialog'));
        await tester.pumpAndSettle();
        expect(find.text('Close dialog'), findsOneWidget);

        await tester.tap(find.text('Close dialog'));
        await tester.pumpAndSettle();
        expect(find.text('Close dialog'), findsNothing);
      }
    });

    testWidgets('VenireMoreMenuButton 在 off 等级不挂载 ElasticPress', (
      tester,
    ) async {
      Widget menu() => VenireMoreMenuButton(
        itemsBuilder: (_) => [
          VenireMoreMenuItem(label: 'Item', onPressed: () {}),
        ],
      );

      await tester.pumpWidget(_host(menu(), tier: VenireMotionTier.rich));
      expect(find.byType(ElasticPress), findsOneWidget);

      await tester.pumpWidget(_host(menu(), tier: VenireMotionTier.off));
      expect(find.byType(ElasticPress), findsNothing);
    });
  });
}
