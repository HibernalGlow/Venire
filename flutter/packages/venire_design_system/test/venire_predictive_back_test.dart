import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Future<void> _sendBackGesture(
  WidgetTester tester,
  String method, [
  Map<String, Object?>? arguments,
]) async {
  await tester.binding.defaultBinaryMessenger.handlePlatformMessage(
    SystemChannels.backGesture.name,
    const StandardMethodCodec().encodeMethodCall(MethodCall(method, arguments)),
    (ByteData? _) {},
  );
}

Map<String, Object?> _gestureEvent(double progress) => <String, Object?>{
  'touchOffset': <Object?>[10.0, 100.0],
  'progress': progress,
  'swipeEdge': 0,
};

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
      debugDefaultTargetPlatformOverride = TargetPlatform.android;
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

      await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.0));
      await tester.pump();
      await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.15));
      await tester.pump();
      await _sendBackGesture(tester, 'commitBackGesture');
      await _sendBackGesture(tester, 'cancelBackGesture');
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

      await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.0));
      await tester.pump();
      navKey.currentState!.pop();
      await tester.pumpAndSettle();
      await _sendBackGesture(tester, 'commitBackGesture');
      await tester.pumpAndSettle();

      expect(navKey.currentState!.userGestureInProgress, isFalse);
      await tester.tap(find.byKey(const ValueKey('home_btn')));
      expect(homeTapCount, 2);

      debugDefaultTargetPlatformOverride = null;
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
            child: ListView.builder(
              itemCount: 60,
              itemExtent: 50,
              itemBuilder: (_, index) => Text('Row $index'),
            ),
          ),
        ),
      ),
    );

    final list = find.byType(Scrollable);
    final state = tester.state<ScrollableState>(list);
    final position = state.position;
    position.jumpTo(500);
    await tester.pump();
    void expectRetained() {
      expect(tester.state(list), same(state));
      expect(state.position, same(position));
      expect(position.pixels, 500);
    }

    await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.15));
    await tester.pump();
    expectRetained();
    await _sendBackGesture(
      tester,
      'updateBackGestureProgress',
      _gestureEvent(0.5),
    );
    await tester.pump();
    expectRetained();
    final clip = find.byType(ClipRRect);
    expect(tester.widget<ClipRRect>(clip).clipBehavior, Clip.antiAlias);
    expect(backCount, 0);

    // 取消手势：不触发 onBack 且平滑归位
    await _sendBackGesture(tester, 'cancelBackGesture');
    await tester.pumpAndSettle();
    expect(backCount, 0);
    expectRetained();
    expect(tester.widget<ClipRRect>(clip).clipBehavior, Clip.none);

    // 再次发起并提交：触发一次 onBack，重复提交被忽略
    await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.15));
    await tester.pump();
    await _sendBackGesture(tester, 'commitBackGesture');
    await _sendBackGesture(tester, 'commitBackGesture');
    await tester.pumpAndSettle();
    expect(backCount, 1);
    expectRetained();
  });

  testWidgets('切换返回拦截保留列表，后台页面不处理其他页面拦截的返回', (tester) async {
    var backs = 0;
    Widget host({
      required bool enabled,
      bool outerCanPop = true,
      bool interceptPopScope = true,
    }) =>
        MaterialApp(
          home: PopScope(
            canPop: outerCanPop,
            child: VenirePredictiveBackContainer(
              enabled: enabled,
              interceptPopScope: interceptPopScope,
              onBack: () => backs++,
              child: ListView.builder(
                itemCount: 60,
                itemExtent: 50,
                itemBuilder: (_, index) => Text('Row $index'),
              ),
            ),
          ),
        );

    await tester.pumpWidget(host(enabled: true));
    final list = find.byType(Scrollable);
    final state = tester.state<ScrollableState>(list);
    state.position.jumpTo(500);
    await tester.pump();

    await tester.pumpWidget(host(enabled: false));
    expect(tester.state(list), same(state));
    expect(state.position.pixels, 500);
    expect(
      ModalRoute.of(state.context)!.popDisposition,
      RoutePopDisposition.bubble,
    );

    await tester.pumpWidget(host(enabled: false, outerCanPop: false));
    await tester.binding.handlePopRoute();
    expect(backs, 0);

    await tester.pumpWidget(
      host(enabled: true, interceptPopScope: false, outerCanPop: false),
    );
    await tester.binding.handlePopRoute();
    expect(backs, 0);
    expect(tester.state(list), same(state));
    expect(state.position.pixels, 500);

    await tester.pumpWidget(host(enabled: true));
    await tester.binding.handlePopRoute();
    expect(backs, 1);
    expect(tester.state(list), same(state));
    expect(state.position.pixels, 500);
  });

  testWidgets('提供 background 时目的地不随手势缩放且前景状态不重挂载', (
    tester,
  ) async {
    final fgKey = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VenirePredictiveBackContainer(
            enabled: true,
            onBack: () {},
            background: const SizedBox.expand(child: Text('Feed')),
            child: SizedBox.expand(key: fgKey, child: const Text('Detail')),
          ),
        ),
      ),
    );
    final feedSizeBefore = tester.getSize(find.text('Feed'));
    final fgElement = fgKey.currentContext;
    await _sendBackGesture(tester, 'startBackGesture', _gestureEvent(0.15));
    await tester.pump();
    await _sendBackGesture(
      tester,
      'updateBackGestureProgress',
      _gestureEvent(0.6),
    );
    await tester.pump();
    expect(find.text('Feed'), findsOneWidget);
    expect(tester.getSize(find.text('Feed')), feedSizeBefore);
    expect(fgKey.currentContext, same(fgElement));
    await _sendBackGesture(tester, 'cancelBackGesture');
    await tester.pumpAndSettle();
    expect(fgKey.currentContext, same(fgElement));
  });
}
