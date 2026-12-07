import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets('VenirePreviewStage 与子组件渲染并支持 VenireUiStringsScope 注入', (
    tester,
  ) async {
    var selected = 'a';
    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: VenireExpressiveThemeBridge(
          child: VenireUiStringsScope(
            strings: const VenireUiStrings(
              liveBadge: 'LIVE_CUSTOM',
              testHint: 'HINT_CUSTOM',
            ),
            child: Scaffold(
              body: SingleChildScrollView(
                child: StatefulBuilder(
                  builder: (context, setState) => VenirePreviewStage(
                    title: 'Stage Title',
                    subtitle: 'Stage Subtitle',
                    icon: Icons.palette_rounded,
                    stage: Column(
                      children: const [
                        VenireStageArtworkTile(seed: 3, width: 64, height: 64),
                        SizedBox(height: 8),
                        VenireStageStatusChip(label: 'Active', emphasized: true),
                      ],
                    ),
                    controls: Row(
                      children: [
                        VenireVisualOptionCard<String>(
                          value: 'a',
                          selectedValue: selected,
                          label: 'Option A',
                          onSelected: (v) => setState(() => selected = v),
                          preview: (_) => const SizedBox.shrink(),
                        ),
                        const SizedBox(width: 8),
                        VenireVisualOptionCard<String>(
                          value: 'b',
                          selectedValue: selected,
                          label: 'Option B',
                          onSelected: (v) => setState(() => selected = v),
                          preview: (_) => const SizedBox.shrink(),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Stage Title'), findsOneWidget);
    expect(find.text('LIVE_CUSTOM'), findsOneWidget);
    expect(find.text('HINT_CUSTOM'), findsOneWidget);
    expect(find.text('Active'), findsOneWidget);

    await tester.tap(find.text('Option B'));
    await tester.pumpAndSettle();
    expect(selected, 'b');
  });

  test('VenireMasonryGrid 宽高比阻尼与自适应列数计算准确', () {
    expect(
      computeVenireMasonryAspectRatio(
        width: 1920,
        height: 1080,
        mode: VenireCardAspectMode.masonry,
      ),
      closeTo(1.2489, 0.001),
    );
    expect(
      computeVenireMasonryAspectRatio(
        width: 500,
        height: 2000,
        mode: VenireCardAspectMode.masonry,
      ),
      0.60,
    );
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 390,
        layoutMode: VenireFeedLayoutMode.masonry,
      ),
      2,
    );
    expect(
      computeVenireAdaptiveColumnCount(
        viewportWidth: 1200,
        layoutMode: VenireFeedLayoutMode.stream,
      ),
      1,
    );
  });

  testWidgets('VenireMasonryGrid 与 VenireSliverMasonryGrid 正常排布', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: CustomScrollView(
            slivers: [
              VenireSliverMasonryGrid<int>(
                items: const [1, 2, 3, 4],
                columnCount: 2,
                itemBuilder: (_, item, __) => SizedBox(
                  height: 40.0 + item * 10,
                  child: Text('Sliver $item'),
                ),
              ),
              SliverToBoxAdapter(
                child: VenireMasonryGrid<int>(
                  items: const [5, 6],
                  columnCount: 2,
                  itemBuilder: (_, item, __) => SizedBox(
                    height: 40,
                    child: Text('Box $item'),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Sliver 1'), findsOneWidget);
    expect(find.text('Box 5'), findsOneWidget);
  });
}
