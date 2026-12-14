import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _viewportKey = ValueKey('carousel_viewport');
Finder _activeItem(int index) => find.byKey(ValueKey('active_$index'));

Widget _buildCarouselHost({
  int count = 10,
  double width = 400,
  VenireCarouselSwipeConfig swipeConfig = const VenireCarouselSwipeConfig(),
  ValueChanged<int>? onFocusedIndexChanged,
}) {
  return MaterialApp(
    home: Scaffold(
      body: Center(
        child: SizedBox(
          key: _viewportKey,
          width: width,
          height: 260,
          child: _CarouselFocusHost(
            count: count,
            swipeConfig: swipeConfig,
            onFocusedIndexChanged: onFocusedIndexChanged,
          ),
        ),
      ),
    ),
  );
}

class _CarouselFocusHost extends StatefulWidget {
  const _CarouselFocusHost({
    required this.count,
    required this.swipeConfig,
    this.onFocusedIndexChanged,
  });

  final int count;
  final VenireCarouselSwipeConfig swipeConfig;
  final ValueChanged<int>? onFocusedIndexChanged;

  @override
  State<_CarouselFocusHost> createState() => _CarouselFocusHostState();
}

class _CarouselFocusHostState extends State<_CarouselFocusHost> {
  int _focused = 0;

  @override
  Widget build(BuildContext context) {
    return VenireExpressiveCarousel.multiBrowse(
      flexWeights: const [1, 8, 1],
      swipeConfig: widget.swipeConfig,
      onFocusedIndexChanged: (idx) {
        setState(() => _focused = idx);
        widget.onFocusedIndexChanged?.call(idx);
      },
      children: [
        for (var i = 0; i < widget.count; i++)
          ColoredBox(
            key: ValueKey('item_$i'),
            color: Colors.blueGrey,
            child: i == _focused
                ? Center(
                    key: ValueKey('active_$i'),
                    child: Text('Item $i'),
                  )
                : Center(child: Text('Item $i')),
          ),
      ],
    );
  }
}

void main() {
  test('VenireCarouselScrollPhysics.applyTo 去重，避免嵌套缩放两次', () {
    const first = VenireCarouselScrollPhysics(
      firstWeightFraction: 0.1,
      swipeConfig: VenireCarouselSwipeConfig(),
      parent: ClampingScrollPhysics(),
    );
    const second = VenireCarouselScrollPhysics(
      firstWeightFraction: 0.1,
      swipeConfig: VenireCarouselSwipeConfig(),
    );
    final combined = second.applyTo(first);
    expect(combined.parent, isA<ClampingScrollPhysics>());
    expect(combined.parent, isNot(isA<VenireCarouselScrollPhysics>()));
    expect(combined.dragScale, closeTo(0.1, 1e-6));
  });

  testWidgets('默认模式：拖满一屏宽仅前进 1 页，高初速轻甩也最多前进 1 页，微拖回弹', (
    tester,
  ) async {
    final changes = <int>[];
    await tester.pumpWidget(
      _buildCarouselHost(onFocusedIndexChanged: changes.add),
    );
    await tester.pumpAndSettle();
    expect(_activeItem(0), findsOneWidget);

    // 1. 拖拽完整 1 屏宽度（400px）仅翻 1 张：0 -> 1
    await tester.drag(find.byKey(_viewportKey), const Offset(-400, 0));
    await tester.pumpAndSettle();
    expect(_activeItem(1), findsOneWidget);

    // 2. 高初速长距离轻甩也最多前进 1 页：1 -> 2
    await tester.fling(find.byKey(_viewportKey), const Offset(-400, 0), 2500);
    await tester.pumpAndSettle();
    expect(_activeItem(2), findsOneWidget);

    // 3. 轻短左滑（100px + 900px/s）稳定前进 1 页：2 -> 3
    await tester.fling(find.byKey(_viewportKey), const Offset(-100, 0), 900);
    await tester.pumpAndSettle();
    expect(_activeItem(3), findsOneWidget);

    // 4. 小幅度慢速拖拽（30px）松手回弹回第 3 页
    await tester.drag(find.byKey(_viewportKey), const Offset(-30, 0));
    await tester.pumpAndSettle();
    expect(_activeItem(3), findsOneWidget);
  });

  testWidgets('开启按滑动距离翻页：按阈值连续翻多页，动态切换配置保持当前页', (
    tester,
  ) async {
    await tester.pumpWidget(
      _buildCarouselHost(
        swipeConfig: const VenireCarouselSwipeConfig(
          distancePaging: true,
          distancePerPageFraction: 0.25,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(_activeItem(0), findsOneWidget);

    // 阈值 25%：拖 400px（100% 屏宽）连续翻 4 页：0 -> 4
    await tester.drag(find.byKey(_viewportKey), const Offset(-400, 0));
    await tester.pumpAndSettle();
    expect(_activeItem(4), findsOneWidget);

    // 阈值 25%：拖 200px（50% 屏宽）翻 2 页：4 -> 6
    await tester.drag(find.byKey(_viewportKey), const Offset(-200, 0));
    await tester.pumpAndSettle();
    expect(_activeItem(6), findsOneWidget);

    // 动态切换阈值到 50%：保持当前第 6 页不变，再拖 400px 翻 2 页：6 -> 8
    await tester.pumpWidget(
      _buildCarouselHost(
        swipeConfig: const VenireCarouselSwipeConfig(
          distancePaging: true,
          distancePerPageFraction: 0.50,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(_activeItem(6), findsOneWidget);

    await tester.drag(find.byKey(_viewportKey), const Offset(-400, 0));
    await tester.pumpAndSettle();
    expect(_activeItem(8), findsOneWidget);
  });
}
