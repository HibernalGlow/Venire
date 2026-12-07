import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test('ExpressiveThemePack 为 Android 配置 VenirePredictiveBackPageTransitionsBuilder', () {
    final theme = VenireTheme.build(brightness: Brightness.dark);
    expect(
      theme.pageTransitionsTheme.builders[TargetPlatform.android],
      isA<VenirePredictiveBackPageTransitionsBuilder>(),
    );
  });

  testWidgets(
    'VenirePredictiveBackPageTransitionsBuilder 对重复 start / 中途 pop / commit 后孤立 cancel 保持手势计数归零',
    (tester) async {
      final navKey = GlobalKey<NavigatorState>();
      var homeTapCount = 0;

      await tester.pumpWidget(
        MaterialApp(
          navigatorKey: navKey,
          theme: ThemeData(
            platform: TargetPlatform.android,
            pageTransitionsTheme: const PageTransitionsTheme(
              builders: {
                TargetPlatform.android:
                    VenirePredictiveBackPageTransitionsBuilder(),
              },
            ),
          ),
          home: Scaffold(
            body: Center(
              child: ElevatedButton(
                key: const ValueKey('home_btn'),
                onPressed: () => homeTapCount++,
                child: const Text('Home'),
              ),
            ),
          ),
        ),
      );

      // 场景 1：重复 startBackGesture + commit + 孤立 cancel
      navKey.currentState!.push(
        MaterialPageRoute<void>(
          builder: (_) => const Scaffold(body: Text('Page 2')),
        ),
      );
      await tester.pumpAndSettle();

      const startEvt = PredictiveBackEvent.fromMap(<String, dynamic>{
        'touchOffset': <double>[10.0, 200.0],
        'progress': 0.1,
        'swipeEdge': 0,
      });
      const updateEvt = PredictiveBackEvent.fromMap(<String, dynamic>{
        'touchOffset': <double>[60.0, 200.0],
        'progress': 0.4,
        'swipeEdge': 0,
      });

      final binding = tester.binding;
      expect(binding.handleStartBackGesture(startEvt), isTrue);
      // 模拟 OEM 重复派发 startBackGesture
      expect(binding.handleStartBackGesture(updateEvt), isTrue);
      binding.handleCommitBackGesture();
      // 模拟平台在 commit 后重发 cancelBackGesture
      binding.handleCancelBackGesture();
      await tester.pumpAndSettle();

      expect(navKey.currentState!.userGestureInProgress, isFalse);
      await tester.tap(find.byKey(const ValueKey('home_btn')));
      expect(homeTapCount, 1);

      // 场景 2：手势进行中被程序化 pop
      navKey.currentState!.push(
        MaterialPageRoute<void>(
          builder: (_) => const Scaffold(body: Text('Page 3')),
        ),
      );
      await tester.pumpAndSettle();

      expect(binding.handleStartBackGesture(startEvt), isTrue);
      navKey.currentState!.pop();
      await tester.pumpAndSettle();

      expect(navKey.currentState!.userGestureInProgress, isFalse);
      await tester.tap(find.byKey(const ValueKey('home_btn')));
      expect(homeTapCount, 2);
    },
  );

  testWidgets('VenirePredictiveBackContainer 实时响应预测性返回手势、取消回弹与提交回调', (
    tester,
  ) async {
    var backCount = 0;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VenirePredictiveBackContainer(
            enabled: true,
            onBack: () => backCount++,
            child: const SizedBox.expand(child: Center(child: Text('Bubble'))),
          ),
        ),
      ),
    );

    const startEvt = PredictiveBackEvent.fromMap(<String, dynamic>{
      'touchOffset': <double>[12.0, 200.0],
      'progress': 0.15,
      'swipeEdge': 0,
    });
    const midEvt = PredictiveBackEvent.fromMap(<String, dynamic>{
      'touchOffset': <double>[80.0, 200.0],
      'progress': 0.5,
      'swipeEdge': 0,
    });

    final binding = tester.binding;
    expect(binding.handleStartBackGesture(startEvt), isTrue);
    await tester.pump();
    binding.handleUpdateBackGestureProgress(midEvt);
    await tester.pump();
    expect(find.byType(ClipRRect), findsOneWidget);
    expect(backCount, 0);

    // 取消手势：不触发 onBack 且平滑归位
    binding.handleCancelBackGesture();
    await tester.pumpAndSettle();
    expect(backCount, 0);
    expect(find.byType(ClipRRect), findsNothing);

    // 再次发起并提交：触发一次 onBack，重复提交被忽略
    expect(binding.handleStartBackGesture(startEvt), isTrue);
    await tester.pump();
    binding.handleCommitBackGesture();
    binding.handleCommitBackGesture();
    await tester.pumpAndSettle();
    expect(backCount, 1);
  });
}
