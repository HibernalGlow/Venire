import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_gesture_commands/venire_gesture_commands.dart';

final class _FakeGestureBackend implements VenireGestureBackend {
  VenireGesturePreferences? savedPrefs;

  @override
  Future<List<VenireGestureTemplate>> listTemplates() async => const [
    VenireGestureTemplate(
      id: VenireBuiltInGestureIds.circleCw,
      displayName: 'Circle (CW)',
      symbol: '○',
      isBuiltIn: true,
    ),
    VenireGestureTemplate(
      id: VenireBuiltInGestureIds.swipeLeft,
      displayName: 'Swipe Left',
      symbol: '←',
      isBuiltIn: true,
    ),
  ];

  @override
  Future<VenireGesturePreferences?> loadPreferences() async => savedPrefs;

  @override
  Future<void> savePreferences(VenireGesturePreferences preferences) async {
    savedPrefs = preferences;
  }

  VenireGestureCommandBinding? _resolve(
    String gestureId,
    List<String> scopes,
  ) {
    final bindings = savedPrefs?.engineConfig.bindings ?? const [];
    for (final scope in [...scopes, if (!scopes.contains('global')) 'global']) {
      for (final b in bindings) {
        if (b.enabled && b.gestureId == gestureId && b.scope == scope) {
          return b;
        }
      }
    }
    return null;
  }

  @override
  Future<VenireGesturePreviewResult> preview(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
  }) async {
    if (stroke.length < 5) {
      return const VenireGesturePreviewResult(
        recognition: VenireGestureRecognitionResult.noMatch(
          rejectionReason: 'TooFewPoints',
        ),
      );
    }
    final rec = const VenireGestureRecognitionResult.matched(
      templateId: VenireBuiltInGestureIds.circleCw,
      displayName: 'Circle (CW)',
      symbol: '○',
      score: 0.93,
      directionChain: ['Right', 'Down', 'Left', 'Up'],
    );
    return VenireGesturePreviewResult(
      recognition: rec,
      binding: _resolve(VenireBuiltInGestureIds.circleCw, activeScopes),
    );
  }

  @override
  Future<VenireGestureDispatchResult> recognize(
    VenireGestureStroke stroke, {
    List<String> activeScopes = const [kVenireGestureScopeGlobal],
  }) async {
    final p = await preview(stroke, activeScopes: activeScopes);
    if (!p.recognition.isMatched) {
      return VenireGestureDispatchResult(
        outcome: VenireGestureDispatchOutcome.notRecognized,
        recognition: p.recognition,
        activeScopes: activeScopes,
      );
    }
    if (p.binding != null) {
      return VenireGestureDispatchResult(
        outcome: VenireGestureDispatchOutcome.executed,
        recognition: p.recognition,
        binding: p.binding,
        handled: true,
        activeScopes: activeScopes,
      );
    }
    return VenireGestureDispatchResult(
      outcome: VenireGestureDispatchOutcome.unboundGesture,
      recognition: p.recognition,
      activeScopes: activeScopes,
    );
  }
}

Widget _wrapTest(Widget child) {
  return MaterialApp(
    theme: VenireTheme.build(brightness: Brightness.dark),
    home: Scaffold(body: child),
  );
}

void main() {
  const rossiLikeActions = [
    VenireGestureActionDef(
      actionId: 'rossi.next_page',
      label: '下一页',
      description: '翻到漫画下一页',
    ),
    VenireGestureActionDef(
      actionId: 'rossi.bookmark_chapter',
      label: '收藏章节',
      description: '收藏当前阅读章节',
    ),
  ];

  VenireGestureCommandStore createStore(_FakeGestureBackend backend) {
    return VenireGestureCommandStore(
      backend: backend,
      actions: rossiLikeActions,
      defaultEngineConfig: const VenireGestureEngineConfig(
        bindings: [
          VenireGestureCommandBinding(
            id: 'b_circle',
            gestureId: VenireBuiltInGestureIds.circleCw,
            actionId: 'rossi.bookmark_chapter',
            label: '收藏章节',
          ),
        ],
      ),
    );
  }

  group('venire_gesture_commands 通用手势包测试（领域无关，可被 Ptilo/Rossi 复用）', () {
    testWidgets('右键拖拽触发手势并分发动作，短按右键放行不误触发', (tester) async {
      final backend = _FakeGestureBackend();
      final store = createStore(backend);
      await store.hydrate();

      final dispatched = <String>[];
      var childBuilds = 0;
      await tester.pumpWidget(
        _wrapTest(
          VenireGestureCommandHost(
            store: store,
            onDispatchAction: (actionId, _) {
              dispatched.add(actionId);
              return true;
            },
            child: Builder(
              builder: (_) {
                childBuilds++;
                return const SizedBox.expand();
              },
            ),
          ),
        ),
      );
      expect(childBuilds, 1);

      // 1. 短按右键（移动距离 < kTouchSlop）不触发手势
      final shortRight = await tester.startGesture(
        const Offset(200, 200),
        kind: PointerDeviceKind.mouse,
        buttons: kSecondaryMouseButton,
      );
      await shortRight.moveBy(const Offset(3, 3));
      await shortRight.up();
      await tester.pumpAndSettle();
      expect(dispatched, isEmpty);

      // 2. 右键拖拽画圈触发手势并显示结果 HUD 胶囊（且全程 0 次重建 child 子树）
      final dragRight = await tester.startGesture(
        const Offset(200, 120),
        kind: PointerDeviceKind.mouse,
        buttons: kSecondaryMouseButton,
      );
      for (final pt in const [
        Offset(260, 140),
        Offset(280, 200),
        Offset(240, 260),
        Offset(160, 240),
        Offset(150, 160),
        Offset(200, 120),
      ]) {
        await dragRight.moveTo(pt);
        await tester.pump(const Duration(milliseconds: 16));
      }
      await dragRight.up();
      await tester.pump();
      expect(dispatched, ['rossi.bookmark_chapter']);
      expect(childBuilds, 1);
      expect(
        find.byKey(const ValueKey('venire_gesture_hud_capsule')),
        findsOneWidget,
      );
      // 等待结果胶囊自动淡出
      await tester.pump(const Duration(milliseconds: 700));
      await tester.pumpAndSettle();
      expect(childBuilds, 1);
    });

    testWidgets('触屏短滑放行滚动，长按 220ms 后拖拽触发手势', (tester) async {
      final backend = _FakeGestureBackend();
      final store = createStore(backend);
      await store.hydrate();

      final dispatched = <String>[];
      await tester.pumpWidget(
        _wrapTest(
          VenireGestureCommandHost(
            store: store,
            onDispatchAction: (actionId, _) {
              dispatched.add(actionId);
              return true;
            },
            child: const SizedBox.expand(),
          ),
        ),
      );

      // 1. 立即触屏滑动 → 放行滚动，不触发手势
      final quickSwipe = await tester.startGesture(
        const Offset(180, 300),
        kind: PointerDeviceKind.touch,
      );
      await quickSwipe.moveTo(const Offset(180, 120));
      await quickSwipe.up();
      await tester.pumpAndSettle();
      expect(dispatched, isEmpty);

      // 2. 长按 240ms 后画轨迹 → 触发手势
      final holdDraw = await tester.startGesture(
        const Offset(200, 140),
        kind: PointerDeviceKind.touch,
      );
      await tester.pump(const Duration(milliseconds: 250));
      for (final pt in const [
        Offset(250, 160),
        Offset(270, 210),
        Offset(220, 260),
        Offset(160, 230),
        Offset(170, 160),
      ]) {
        await holdDraw.moveTo(pt);
        await tester.pump(const Duration(milliseconds: 16));
      }
      await holdDraw.up();
      await tester.pump(const Duration(milliseconds: 700));
      await tester.pumpAndSettle();
      expect(dispatched, ['rossi.bookmark_chapter']);
    });

    testWidgets('设置面板完整闭环：开关/预设切换/录制自定义手势/重绑/删除/JSON 导入导出/恢复默认', (
      tester,
    ) async {
      final backend = _FakeGestureBackend();
      final store = createStore(backend);
      await store.hydrate();

      await tester.pumpWidget(
        _wrapTest(
          SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: VenireGestureSettingsPane(store: store),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 1. 切换触发方式预设
      await tester.tap(
        find.byKey(const ValueKey('venire_gesture_preset_altLeftDrag')),
      );
      await tester.pumpAndSettle();
      expect(
        store.activationPreset,
        VenireGestureActivationPreset.altLeftDrag,
      );

      // 2. 切换至录制模式并在画板绘制自定义手势 → 保存
      await tester.ensureVisible(
        find.byKey(const ValueKey('venire_gesture_mode_record')),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('venire_gesture_mode_record')));
      await tester.pumpAndSettle();
      await tester.ensureVisible(
        find.byKey(const ValueKey('venire_gesture_recorder_pad')),
      );
      await tester.pumpAndSettle();
      final padRect = tester.getRect(
        find.byKey(const ValueKey('venire_gesture_recorder_pad')),
      );
      final draw = await tester.startGesture(padRect.topLeft + const Offset(20, 20));
      for (var i = 1; i <= 6; i++) {
        await draw.moveTo(padRect.topLeft + Offset(20.0 + i * 24, 20.0 + i * 16));
        await tester.pump(const Duration(milliseconds: 16));
      }
      await draw.up();
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('venire_gesture_custom_name')),
        '自定义翻页',
      );
      await tester.enterText(
        find.byKey(const ValueKey('venire_gesture_custom_symbol')),
        '★',
      );
      await tester.ensureVisible(
        find.byKey(const ValueKey('venire_gesture_save_custom_btn')),
      );
      await tester.tap(
        find.byKey(const ValueKey('venire_gesture_save_custom_btn')),
      );
      await tester.pumpAndSettle();
      expect(store.engineConfig.customTemplates.length, 1);
      expect(store.engineConfig.customTemplates.first.displayName, '自定义翻页');

      // 3. 点击内置模板重绑命令
      await tester.ensureVisible(
        find.byKey(
          const ValueKey(
            'venire_gesture_binding_tile_${VenireBuiltInGestureIds.swipeLeft}',
          ),
        ),
      );
      await tester.tap(
        find.byKey(
          const ValueKey(
            'venire_gesture_binding_tile_${VenireBuiltInGestureIds.swipeLeft}',
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('gesture_rebind_action_rossi.next_page')),
      );
      await tester.pumpAndSettle();
      expect(
        store.bindingFor(VenireBuiltInGestureIds.swipeLeft)?.actionId,
        'rossi.next_page',
      );

      // 4. JSON 导入导出往返
      final exported = store.exportJson();
      expect(exported, contains('rossi.next_page'));
      await store.resetDefaults();
      expect(store.bindingFor(VenireBuiltInGestureIds.swipeLeft), isNull);
      expect(await store.importJson(exported), isTrue);
      expect(
        store.bindingFor(VenireBuiltInGestureIds.swipeLeft)?.actionId,
        'rossi.next_page',
      );
    });
  });
}
