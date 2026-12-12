import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

const _strings = VenireLivePreviewStrings(
  show: 'show',
  hidden: 'hidden',
  close: 'close',
);

Widget _host(Widget child, {double width = 1200}) => MaterialApp(
  home: Scaffold(
    body: SingleChildScrollView(
      child: Center(
        child: SizedBox(width: width, child: child),
      ),
    ),
  ),
);

class _PreviewHarness extends StatefulWidget {
  const _PreviewHarness({required this.overflow});
  final VenireLivePreviewOverflow overflow;
  @override
  State<_PreviewHarness> createState() => _PreviewHarnessState();
}

class _PreviewHarnessState extends State<_PreviewHarness> {
  final vis = <String, bool>{'title': true, 'page': true};
  @override
  Widget build(BuildContext context) {
    return VenireSettingsLivePreview(
      overflow: widget.overflow,
      strings: _strings,
      items: [
        for (final id in vis.keys)
          VenireLivePreviewItem(
            id: id,
            label: 'label-$id',
            visible: vis[id]!,
            onVisibleChanged: (v) => setState(() => vis[id] = v),
            editorBuilder: (_) => Text('editor-$id'),
          ),
      ],
      stageBuilder: (_) => SizedBox(
        height: 200,
        child: Stack(
          children: const [
            Positioned(
              left: 8,
              top: 8,
              child: VenirePreviewTarget(
                id: 'title',
                child: Text('stage-title'),
              ),
            ),
            Positioned(
              right: 8,
              bottom: 8,
              child: VenirePreviewTarget(id: 'page', child: Text('stage-page')),
            ),
          ],
        ),
      ),
    );
  }
}

void main() {
  testWidgets('FocusAccordion 同一时刻只展开一个分区，收起态显示摘要', (tester) async {
    await tester.pumpWidget(
      _host(
        VenireSettingsFocusAccordion(
          initialExpandedId: 'a',
          sections: [
            VenireFocusAccordionSection(
              id: 'a',
              title: 'A',
              summary: 'sum-a',
              builder: (_) => const Text('body-a'),
            ),
            VenireFocusAccordionSection(
              id: 'b',
              title: 'B',
              summary: 'sum-b',
              builder: (_) => const Text('body-b'),
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('body-a'), findsOneWidget);
    expect(find.text('body-b'), findsNothing);
    expect(find.text('sum-b'), findsOneWidget);
    expect(find.text('sum-a'), findsNothing);

    await tester.tap(find.text('B'));
    await tester.pumpAndSettle();
    expect(find.text('body-a'), findsNothing);
    expect(find.text('body-b'), findsOneWidget);
    expect(find.text('sum-a'), findsOneWidget);

    await tester.tap(find.text('B'));
    await tester.pumpAndSettle();
    expect(find.text('body-b'), findsNothing);
  });

  testWidgets('ModeSwitcher 切换选项并保持默认值', (tester) async {
    var selected = 'rossi';
    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => _host(
          VenireSettingsModeSwitcher<String>(
            selected: selected,
            onSelected: (v) => setState(() => selected = v),
            modes: [
              VenireSettingsMode(
                value: 'rossi',
                label: 'Rossi',
                builder: (_) => const Text('page-rossi'),
              ),
              VenireSettingsMode(
                value: 'mpv',
                label: 'mpv',
                builder: (_) => const Text('page-mpv'),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(selected, 'rossi');
    expect(find.text('page-rossi'), findsWidgets);

    await tester.tap(find.text('mpv'));
    await tester.pumpAndSettle();
    expect(selected, 'mpv');
    expect(find.text('page-mpv'), findsWidgets);

    await tester.tap(find.text('Rossi'));
    await tester.pumpAndSettle();
    expect(selected, 'rossi');
  });

  testWidgets('LivePreview popover：点元素原地弹出，Esc 关闭', (tester) async {
    await tester.pumpWidget(
      _host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.popover)),
    );
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsNothing);

    await tester.tap(find.text('stage-title'));
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsOneWidget);

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsNothing);
  });

  testWidgets('LivePreview popover 窄屏：在预览下方原地展开', (tester) async {
    await tester.pumpWidget(
      _host(
        const _PreviewHarness(overflow: VenireLivePreviewOverflow.popover),
        width: 400,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('stage-page'));
    await tester.pumpAndSettle();
    expect(find.text('editor-page'), findsOneWidget);
  });

  testWidgets('LivePreview callout：宽屏标出所有目标', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout)),
    );
    await tester.pumpAndSettle();

    // 两个目标各有虚线命中框，且舞台仍保留一层引线画布。
    expect(
      find.byKey(const ValueKey('venire-preview-marker-title')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-marker-page')),
      findsOneWidget,
    );
  });

  testWidgets('LivePreview callout：窄屏显示编号与随机形状徽章', (tester) async {
    tester.view.physicalSize = const Size(392, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(
        const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout),
        width: 360,
      ),
    );
    await tester.pumpAndSettle();
    // 窄屏舞台目标显示 Badge 编号，对应 Bento 编辑卡显示同色 M3EShapeContainer 编号。
    expect(find.byType(Badge), findsNWidgets(2));
    expect(find.byType(M3EShapeContainer), findsNWidgets(2));
  });

  testWidgets('LivePreview callout：所有卡片常驻，隐藏后标记 hidden', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout)),
    );
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsOneWidget);
    expect(find.text('editor-page'), findsOneWidget);
    expect(find.text('hidden'), findsNothing);

    await tester.tap(find.byType(VenireSwitch).first);
    await tester.pumpAndSettle();
    expect(find.text('hidden'), findsOneWidget);
  });

  testWidgets('LivePreview 真开关：原位点击直接切换，无连线卡片与编号', (tester) async {
    tester.view.physicalSize = const Size(392, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var quickOn = true;
    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => _host(
          VenireSettingsLivePreview(
            overflow: VenireLivePreviewOverflow.callout,
            strings: const VenireLivePreviewStrings(
              show: 'show',
              hidden: 'hidden',
              close: 'close',
              tapToToggle: '点击开关',
            ),
            items: [
              VenireLivePreviewItem(
                id: 'quick_toggle',
                label: '快捷开关',
                visible: quickOn,
                interaction: VenireLivePreviewInteraction.toggle,
                onVisibleChanged: (v) => setState(() => quickOn = v),
              ),
              VenireLivePreviewItem(
                id: 'panel',
                label: '面板项',
                visible: true,
                onVisibleChanged: (_) {},
                editorBuilder: (_) => const Text('editor-panel'),
              ),
            ],
            stageBuilder: (_) => const SizedBox(
              height: 160,
              child: Stack(
                children: [
                  Positioned(
                    left: 8,
                    top: 8,
                    child: VenirePreviewTarget(
                      id: 'quick_toggle',
                      child: Text('stage-toggle'),
                    ),
                  ),
                  Positioned(
                    right: 8,
                    bottom: 8,
                    child: VenirePreviewTarget(
                      id: 'panel',
                      child: Text('stage-panel'),
                    ),
                  ),
                ],
              ),
            ),
          ),
          width: 360,
        ),
      ),
    );
    await tester.pumpAndSettle();

    // 真开关使用专属指示标，不生成引线虚线框，不生成卡片，也不参与窄屏编号。
    expect(
      find.byKey(const ValueKey('venire-preview-toggle-quick_toggle')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-marker-quick_toggle')),
      findsNothing,
    );
    expect(find.text('快捷开关'), findsNothing);
    // 只有 panel 1 个引线项 -> 舞台 1 个 Badge + 卡片 1 个 M3EShapeContainer。
    expect(find.byType(Badge), findsNWidgets(1));
    expect(find.byType(M3EShapeContainer), findsNWidgets(1));

    await tester.tap(find.text('stage-toggle'));
    await tester.pumpAndSettle();
    expect(quickOn, isFalse);

    await tester.tap(find.text('stage-toggle'));
    await tester.pumpAndSettle();
    expect(quickOn, isTrue);
  });

  testWidgets('LivePreview 切换项：单击顺次切换，长按展开详细说明面板，无编号', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    const modes = ['A', 'B', 'C'];
    var idx = 0;
    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => _host(
          VenireSettingsLivePreview(
            overflow: VenireLivePreviewOverflow.callout,
            strings: const VenireLivePreviewStrings(
              show: 'show',
              hidden: 'hidden',
              close: 'close',
              tapToCycleHoldDetails: '点击切换 · 长按查看说明',
            ),
            items: [
              VenireLivePreviewItem(
                id: 'mode',
                label: '渲染模式',
                description: '不同模式影响渲染细节与性能消耗。',
                visible: true,
                interaction: VenireLivePreviewInteraction.cycle,
                onCycle: () => setState(() => idx = (idx + 1) % modes.length),
                editorBuilder: (_) => Text('detail-mode-${modes[idx]}'),
              ),
              VenireLivePreviewItem(
                id: 'panel',
                label: '面板项',
                visible: true,
                onVisibleChanged: (_) {},
                editorBuilder: (_) => const Text('editor-panel'),
              ),
            ],
            stageBuilder: (_) => SizedBox(
              height: 160,
              child: Stack(
                children: [
                  Positioned(
                    left: 8,
                    top: 8,
                    child: VenirePreviewTarget(
                      id: 'mode',
                      child: Text('stage-mode-${modes[idx]}'),
                    ),
                  ),
                  const Positioned(
                    right: 8,
                    bottom: 8,
                    child: VenirePreviewTarget(
                      id: 'panel',
                      child: Text('stage-panel'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.byKey(const ValueKey('venire-preview-cycle-mode')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-marker-mode')),
      findsNothing,
    );
    expect(find.text('不同模式影响渲染细节与性能消耗。'), findsNothing);

    // 单击原位顺次切换，不弹出详情面板。
    await tester.tap(find.text('stage-mode-A'));
    await tester.pumpAndSettle();
    expect(find.text('stage-mode-B'), findsOneWidget);
    expect(find.text('不同模式影响渲染细节与性能消耗。'), findsNothing);

    // 长按打开带详细说明的面板。
    await tester.longPress(find.text('stage-mode-B'));
    await tester.pumpAndSettle();
    expect(find.text('不同模式影响渲染细节与性能消耗。'), findsOneWidget);
    expect(find.text('detail-mode-B'), findsOneWidget);

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(find.text('不同模式影响渲染细节与性能消耗。'), findsNothing);
  });

  testWidgets('LivePreview callout：多目标分配不同彩色，编号徽标同色', (tester) async {
    tester.view.physicalSize = const Size(392, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(
        const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout),
        width: 360,
      ),
    );
    await tester.pumpAndSettle();

    final badges = tester.widgetList<Badge>(find.byType(Badge)).toList();
    final emblems = tester
        .widgetList<M3EShapeContainer>(find.byType(M3EShapeContainer))
        .toList();
    expect(badges, hasLength(2));
    expect(emblems, hasLength(2));
    // 舞台目标 1 与卡片 1 同色，目标 2 与卡片 2 同色，且 1 与 2 颜色不同。
    final c1Stage = badges[0].backgroundColor;
    final c2Stage = badges[1].backgroundColor;
    final c1Card = emblems[0].color;
    final c2Card = emblems[1].color;
    expect(c1Stage, isNotNull);
    expect(c2Stage, isNotNull);
    expect(c1Stage, equals(c1Card));
    expect(c2Stage, equals(c2Card));
    expect(c1Stage, isNot(equals(c2Stage)));
  });

  testWidgets('LivePreview StageOnlyScope：隐藏侧边引线与编号，仅保留紧凑交互舞台', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(
        const VenireLivePreviewStageOnlyScope(
          stageOnly: true,
          child: _PreviewHarness(overflow: VenireLivePreviewOverflow.callout),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('stage-title'), findsOneWidget);
    expect(find.text('stage-page'), findsOneWidget);
    // 紧凑舞台不渲染侧边引线画布与常驻设置卡片。
    expect(find.byKey(const ValueKey('venire-preview-leads')), findsNothing);
    expect(find.text('editor-title'), findsNothing);
    expect(find.byType(Badge), findsNothing);

    // 仍支持点击元素原地弹出气泡编辑。
    await tester.tap(find.text('stage-title'));
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsOneWidget);
  });

  testWidgets('LivePreview 图层捕获舞台按图层宽度重新布局真实组件', (tester) async {
    tester.view.physicalSize = const Size(1280, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    final measuredWidths = <double>{};
    await tester.pumpWidget(
      _host(
        VenireSettingsLivePreview(
          overflow: VenireLivePreviewOverflow.callout,
          strings: _strings,
          items: [
            VenireLivePreviewItem(
              id: 'responsive',
              label: 'responsive',
              visible: true,
              onVisibleChanged: (_) {},
              editorBuilder: (_) => const SizedBox.shrink(),
            ),
          ],
          stageBuilder: (_) => LayoutBuilder(
            builder: (context, constraints) {
              if (constraints.hasBoundedWidth) {
                measuredWidths.add(constraints.maxWidth);
              }
              return const SizedBox(
                height: 120,
                child: Center(
                  child: VenirePreviewTarget(
                    id: 'responsive',
                    child: Text('responsive-stage'),
                  ),
                ),
              );
            },
          ),
        ),
        width: 900,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('venire-preview-mode-canvas')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('venire-preview-layer-toggle')));
    await tester.pumpAndSettle();

    expect(measuredWidths, contains(380));
    expect(measuredWidths, contains(188));
    expect(
      find.byKey(const ValueKey('venire-preview-layer-image-responsive')),
      findsOneWidget,
    );
  });

  testWidgets('LivePreview 画布模式：窄屏与宽屏均可切换，并支持开启图层拆解中间层', (tester) async {
    tester.view.physicalSize = const Size(392, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      _host(
        const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout),
        width: 360,
      ),
    );
    await tester.pumpAndSettle();

    // 窄屏默认编号列表，点击切换进入自由画布模式。
    expect(
      find.byKey(const ValueKey('venire-preview-narrow-list')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const ValueKey('venire-preview-mode-canvas')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire-preview-node-canvas')),
      findsOneWidget,
    );

    // 默认未开启图层拆解，开启后出现独立图层节点。
    expect(
      find.byKey(const ValueKey('venire-preview-layer-title')),
      findsNothing,
    );
    await tester.tap(find.byKey(const ValueKey('venire-preview-layer-toggle')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire-preview-layer-title')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-layer-page')),
      findsOneWidget,
    );

    // 图层拆解自动复用已匹配的舞台目标，不需要为每个设置项手写 preview builder。
    expect(
      find.byKey(const ValueKey('venire-preview-layer-image-title')),
      findsOneWidget,
    );
    expect(find.bySemanticsLabel('图层拆解: label-title'), findsOneWidget);

    // 切回列表模式。
    await tester.tap(find.byKey(const ValueKey('venire-preview-mode-list')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire-preview-narrow-list')),
      findsOneWidget,
    );
  });

  test('Expressive Bento 算法：按内容权重切行铺满且同组随机形状互不重复', () {
    final items = [
      VenireLivePreviewItem(
        id: 'compact_a',
        label: '轮播',
        visible: true,
        placement: VenireLivePreviewPlacement.callout,
        onVisibleChanged: (_) {},
      ),
      VenireLivePreviewItem(
        id: 'compact_b',
        label: '聚光灯',
        visible: true,
        placement: VenireLivePreviewPlacement.callout,
        onVisibleChanged: (_) {},
      ),
      VenireLivePreviewItem(
        id: 'rich_slider',
        label: '画框比例与圆角',
        visible: true,
        editorBuilder: (_) => const SizedBox.shrink(),
      ),
    ];
    final metrics = venireBuildBentoMetrics(items, shuffleSeed: 0);
    expect(metrics['compact_a']!.isCompactPill, isTrue);
    expect(metrics['compact_b']!.isCompactPill, isTrue);
    expect(metrics['rich_slider']!.isCompactPill, isFalse);
    expect(
      metrics['rich_slider']!.weight,
      greaterThan(metrics['compact_a']!.weight),
    );
    // 同组 3 项分配互不重复的随机 M3E 形状。
    final shapes = {for (final m in metrics.values) m.emblemShape};
    expect(shapes, hasLength(3));

    // 移动端行容量 2.45：两个紧凑 Glyph 按钮并排占第 1 行，富控件滑块卡独占第 2 行。
    final mobileRows = venirePackBentoRows(
      items,
      metricsById: metrics,
      targetRowWeight: 2.45,
    );
    expect(mobileRows, hasLength(2));
    expect(mobileRows[0], hasLength(2));
    expect(mobileRows[1], hasLength(1));
    expect(mobileRows[1][0].item.id, 'rich_slider');

    // 径向重要度排序：importance 越高越靠近中心舞台（优先进侧翼/内圈，低重要度排在外圈末尾）。
    final ranked = [
      VenireLivePreviewItem(
        id: 'outer_low',
        label: '外圈低频项',
        visible: true,
        importance: 0,
      ),
      VenireLivePreviewItem(
        id: 'inner_core',
        label: '核心高优项',
        visible: true,
        importance: 3,
      ),
      VenireLivePreviewItem(
        id: 'mid_freq',
        label: '中圈常用项',
        visible: true,
        importance: 2,
      ),
    ];
    final narrowOrder = venirePartitionStageAroundBento(
      items: ranked,
      metricsById: venireBuildBentoMetrics(ranked),
      leftSideHint: const {},
      knownTargets: const {},
      tier: VenireLivePreviewLayoutTier.narrow,
    ).bottomItems;
    expect(
      [for (final i in narrowOrder) i.id],
      ['inner_core', 'mid_freq', 'outer_low'],
    );
  });

  testWidgets('LivePreview 紧凑开关：渲染为专属 Glyph 触控按钮，无 VenireSwitch 且点击整块切换', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    var carouselOn = false;
    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) => _host(
          VenireSettingsLivePreview(
            overflow: VenireLivePreviewOverflow.callout,
            strings: _strings,
            items: [
              VenireLivePreviewItem(
                id: 'carousel',
                icon: Icons.view_carousel_rounded,
                label: '多图轮播',
                visible: carouselOn,
                placement: VenireLivePreviewPlacement.callout,
                onVisibleChanged: (v) => setState(() => carouselOn = v),
              ),
            ],
            stageBuilder: (_) => const SizedBox(height: 120),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // 紧凑开关直接以专属 Glyph 触控按钮形态渲染，不再占用宽大的 VenireSwitch。
    expect(find.byType(VenireSwitch), findsNothing);
    expect(find.byType(VenireAutoGlyphIcon), findsOneWidget);
    expect(find.text('多图轮播'), findsOneWidget);
    expect(carouselOn, isFalse);

    await tester.tap(find.text('多图轮播'));
    await tester.pumpAndSettle();
    expect(carouselOn, isTrue);

    await tester.tap(find.text('多图轮播'));
    await tester.pumpAndSettle();
    expect(carouselOn, isFalse);
  });

  testWidgets('LivePreview 复用小组件二维网格：舞台、设置卡与留空占位同入 Grid', (tester) async {
    tester.view.physicalSize = const Size(1280, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _host(
        VenireSettingsLivePreview(
          overflow: VenireLivePreviewOverflow.callout,
          strings: _strings,
          stageSpacerCells: 3,
          items: [
            VenireLivePreviewItem(
              id: 'title',
              label: '显示作品标题',
              visible: true,
              onVisibleChanged: (_) {},
              editorBuilder: (_) => const Text('editor-title'),
            ),
          ],
          stageBuilder: (_) => const SizedBox(
            height: 160,
            child: VenirePreviewTarget(id: 'title', child: Text('stage-title')),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(VenireWidgetBoard), findsOneWidget);
    expect(
      find.byKey(const ValueKey('venire-preview-stage-grid-item')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-stage-spacer')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('venire-preview-grid-item-title')),
      findsOneWidget,
    );
  });

  testWidgets('LivePreview 复用 VenireWidgetBoard 定制布局：支持编辑态拖动/缩放/恢复默认', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    List<VenireWidgetPlacement>? saved;
    await tester.pumpWidget(
      _host(
        VenireSettingsLivePreview(
          overflow: VenireLivePreviewOverflow.callout,
          strings: _strings,
          onPlacementsChanged: (next) => saved = next,
          items: [
            VenireLivePreviewItem(
              id: 'title',
              label: '显示作品标题',
              visible: true,
              onVisibleChanged: (_) {},
              editorBuilder: (_) => const Text('editor-title'),
            ),
            VenireLivePreviewItem(
              id: 'badge',
              label: '角标显示',
              visible: true,
              onVisibleChanged: (_) {},
              editorBuilder: (_) => const Text('editor-badge'),
            ),
          ],
          stageBuilder: (_) => const SizedBox(
            height: 160,
            child: VenirePreviewTarget(id: 'title', child: Text('stage-title')),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(VenireWidgetBoard), findsOneWidget);
    expect(find.byType(CardResizeHandle), findsNothing);

    // 进入定制布局编辑态：显示拖拽/外观控制条与右下角自由缩放手柄。
    await tester.tap(find.byKey(const ValueKey('venire-preview-edit-layout')));
    await tester.pumpAndSettle();
    expect(find.byType(VenireWidgetEditControls), findsNWidgets(3));
    expect(find.byType(CardResizeHandle), findsNWidgets(3));
    expect(
      find.byKey(const ValueKey('venire-preview-reset-layout')),
      findsOneWidget,
    );

    // 点击跨度轮换按钮触发布局变更回调。
    await tester.tap(find.byType(ActionChip).first);
    await tester.pumpAndSettle();
    expect(saved, isNotNull);
    expect(saved, isNotEmpty);

    // 点击恢复默认清空定制布局。
    await tester.tap(find.byKey(const ValueKey('venire-preview-reset-layout')));
    await tester.pumpAndSettle();
    expect(saved, isEmpty);
  });
}
