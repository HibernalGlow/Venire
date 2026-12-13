import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  group('VenireMotionRegistry & VenireAutoMotion', () {
    testWidgets('按 VenireMotionTier 自动解析与降级动效规格', (tester) async {
      late VenireMotionSpec richStage;
      late VenireMotionSpec standardStage;
      late VenireMotionSpec reducedStage;
      late VenireMotionSpec offStage;

      await tester.pumpWidget(
        MaterialApp(
          home: Column(
            children: [
              VenireMotionScope(
                tier: VenireMotionTier.rich,
                child: Builder(
                  builder: (ctx) {
                    richStage = ctx.venireMotionRole(
                      VenireMotionRole.mediaStage,
                    );
                    return const SizedBox.shrink();
                  },
                ),
              ),
              VenireMotionScope(
                tier: VenireMotionTier.standard,
                child: Builder(
                  builder: (ctx) {
                    standardStage = ctx.venireMotionRole(
                      VenireMotionRole.mediaStage,
                    );
                    return const SizedBox.shrink();
                  },
                ),
              ),
              VenireMotionScope(
                tier: VenireMotionTier.reduced,
                child: Builder(
                  builder: (ctx) {
                    reducedStage = ctx.venireMotionRole(
                      VenireMotionRole.mediaStage,
                    );
                    return const SizedBox.shrink();
                  },
                ),
              ),
              VenireMotionScope(
                tier: VenireMotionTier.off,
                child: Builder(
                  builder: (ctx) {
                    offStage = ctx.venireMotionRole(
                      VenireMotionRole.mediaStage,
                    );
                    return const SizedBox.shrink();
                  },
                ),
              ),
            ],
          ),
        ),
      );

      expect(richStage.enableSpatialTransform, isTrue);
      expect(richStage.enableSharedFlight, isTrue);
      expect(standardStage.enableSpatialTransform, isTrue);
      expect(standardStage.enableSharedFlight, isFalse);
      expect(reducedStage.enableSpatialTransform, isFalse);
      expect(reducedStage.isInstant, isFalse);
      expect(offStage.isInstant, isTrue);
      expect(offStage.duration, Duration.zero);
    });

    testWidgets('VenireAutoMotion 在切换 key 时流畅过渡且在 off 档位零帧直切', (tester) async {
      var id = 'A';
      var tier = VenireMotionTier.rich;
      late StateSetter setHost;

      await tester.pumpWidget(
        MaterialApp(
          home: StatefulBuilder(
            builder: (context, setState) {
              setHost = setState;
              return VenireMotionScope(
                tier: tier,
                child: Scaffold(
                  body: VenireAutoMotion(
                    role: VenireMotionRole.mediaChrome,
                    direction: 1,
                    child: Text('Item $id', key: ValueKey(id)),
                  ),
                ),
              );
            },
          ),
        ),
      );

      expect(find.text('Item A'), findsOneWidget);

      setHost(() => id = 'B');
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      // 过渡中同时保留退场与进场子树
      expect(find.text('Item A'), findsOneWidget);
      expect(find.text('Item B'), findsOneWidget);

      await tester.pumpAndSettle();
      expect(find.text('Item A'), findsNothing);
      expect(find.text('Item B'), findsOneWidget);

      // off 档位应立即直切，不保留旧子树
      setHost(() {
        tier = VenireMotionTier.off;
        id = 'C';
      });
      await tester.pump();
      expect(find.text('Item B'), findsNothing);
      expect(find.text('Item C'), findsOneWidget);
    });
  });

  group('VenireAutoLayout (FLIP)', () {
    testWidgets('子项顺序重排时自动执行 FLIP 平滑补间并正确收敛', (tester) async {
      var order = const ['one', 'two', 'three'];
      late StateSetter setHost;

      await tester.pumpWidget(
        MaterialApp(
          home: VenireMotionScope(
            tier: VenireMotionTier.rich,
            child: Scaffold(
              body: StatefulBuilder(
                builder: (context, setState) {
                  setHost = setState;
                  return VenireAutoLayout(
                    spacing: 8,
                    children: [
                      for (final item in order)
                        SizedBox(
                          key: ValueKey(item),
                          height: 40,
                          child: Text(item),
                        ),
                    ],
                  );
                },
              ),
            ),
          ),
        ),
      );

      expect(find.text('one'), findsOneWidget);
      setHost(() => order = const ['three', 'one', 'two']);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      await tester.pumpAndSettle();
      expect(find.text('three'), findsOneWidget);
      expect(find.text('one'), findsOneWidget);
    });
  });

  group('VenireSharedOriginScope & Flight', () {
    testWidgets('跨栏锚点测量与顶层飞行动画正常完成并清理 Overlay', (tester) async {
      final registry = VenireSharedOriginRegistry();
      var arrived = false;
      late BuildContext hostContext;

      await tester.pumpWidget(
        MaterialApp(
          home: VenireMotionScope(
            tier: VenireMotionTier.rich,
            child: VenireSharedOriginScope(
              registry: registry,
              child: Builder(
                builder: (ctx) {
                  hostContext = ctx;
                  return Scaffold(
                    body: Align(
                      alignment: Alignment.topLeft,
                      child: VenireSharedOriginAnchor(
                        tag: 'art:42',
                        child: const SizedBox(width: 120, height: 160),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        ),
      );

      final measured = registry.measure('art:42');
      expect(measured, isNotNull);
      expect(measured!.globalRect.size, const Size(120, 160));

      final handle = VenireSharedFlightOverlay.launch(
        context: hostContext,
        sourceRect: measured.globalRect,
        targetRect: const Rect.fromLTWH(400, 80, 320, 420),
        sourceRadius: BorderRadius.circular(18),
        targetRadius: BorderRadius.circular(24),
        shuttle: const ColoredBox(color: Colors.amber),
        onArrived: () => arrived = true,
      );
      expect(handle, isNotNull);

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 80));
      expect(arrived, isFalse);

      await tester.pumpAndSettle();
      expect(arrived, isTrue);
    });
  });
}
