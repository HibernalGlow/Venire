import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

const _strings = VenireLivePreviewStrings(
  show: '启用',
  hidden: '已隐藏',
  close: '关闭',
  pin: '固定到看板',
);

Widget _host(Widget child, {double width = 900}) => MaterialApp(
  home: Scaffold(
    body: SingleChildScrollView(
      child: Center(
        child: SizedBox(width: width, child: child),
      ),
    ),
  ),
);

void main() {
  testWidgets('VenireSettingAnchor 在非预览态下零开销直接透传 child', (tester) async {
    bool? previewing;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: VenireSettingAnchor(
            id: 'cards.title',
            child: Builder(
              builder: (context) {
                previewing = VenireSettingAnchor.isPreviewing(context);
                return const Text('plain-child');
              },
            ),
          ),
        ),
      ),
    );
    expect(previewing, isFalse);
    expect(find.text('plain-child'), findsOneWidget);
    expect(find.byType(InkWell), findsNothing);
    expect(find.byKey(const ValueKey('venire-preview-marker-cards.title')), findsNothing);
  });

  testWidgets('VenireSettingAnchor 在实时预览内自动接入锚点、高亮与固定按钮', (tester) async {
    tester.view.physicalSize = const Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    bool? previewing;
    String? pinnedId;
    var titleVisible = true;

    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) {
          final entry = VenireSettingEntry(
            id: 'cards.title',
            keys: const ['cards.cardShowTitle'],
            label: '作品标题',
            icon: Icons.title_rounded,
            visible: titleVisible,
            onVisibleChanged: (v) => setState(() => titleVisible = v),
            editorBuilder: (_) => const Text('title-editor'),
          );
          return _host(
            VenireSettingsLivePreview(
              overflow: VenireLivePreviewOverflow.callout,
              minStageWidth: 300,
              strings: _strings,
              onPinItem: (item) => pinnedId = item.entryId ?? item.id,
              items: [entry.toLivePreviewItem(anchorId: 'title')],
              stageBuilder: (_) => SizedBox(
                height: 180,
                child: Center(
                  child: VenireSettingAnchor(
                    id: 'title',
                    child: Builder(
                      builder: (ctx) {
                        previewing = VenireSettingAnchor.isPreviewing(ctx);
                        return const Text('real-card-title');
                      },
                    ),
                  ),
                ),
              ),
            ),
            width: 900,
          );
        },
      ),
    );
    await tester.pumpAndSettle();

    expect(previewing, isTrue);
    expect(find.byKey(const ValueKey('venire-preview-marker-title')), findsOneWidget);
    expect(find.byKey(const ValueKey('venire-preview-dual-callout')), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('venire-preview-pin-title')));
    await tester.pumpAndSettle();
    expect(pinnedId, 'cards.title');
  });

  testWidgets('VenireSettingsLivePreview 三档宽度：双侧连线 / 单侧连线 / 窄屏编号', (tester) async {
    tester.view.physicalSize = const Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    Widget buildAt(double width) => _host(
      VenireSettingsLivePreview(
        overflow: VenireLivePreviewOverflow.callout,
        minStageWidth: 300,
        strings: _strings,
        items: [
          VenireLivePreviewItem(
            id: 'a',
            label: 'Item A',
            visible: true,
            onVisibleChanged: (_) {},
            editorBuilder: (_) => const Text('editor-a'),
          ),
        ],
        stageBuilder: (_) => const SizedBox(
          height: 160,
          child: Center(
            child: VenireSettingAnchor(id: 'a', child: Text('stage-a')),
          ),
        ),
      ),
      width: width,
    );

    // 860dp >= 2*(230+48)+300 (856) -> 双侧引线
    await tester.pumpWidget(buildAt(880));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire-preview-dual-callout')), findsOneWidget);

    // 640dp >= 230+48+300 (578) 且 < 856 -> 单侧引线
    await tester.pumpWidget(buildAt(640));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire-preview-single-callout')), findsOneWidget);

    // 480dp < 578 -> 窄屏编号列表
    await tester.pumpWidget(buildAt(480));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire-preview-narrow-list')), findsOneWidget);
    expect(find.descendant(of: find.byType(Badge), matching: find.text('1')), findsOneWidget);
    expect(find.descendant(
      of: find.byKey(const ValueKey('venire-preview-grid-item-a')),
      matching: find.text('1'),
    ), findsOneWidget);
  });

  testWidgets('VenireSettingWidget 支持 native 原样模式与自动小组件化（开关/选项/滑块/定制）', (tester) async {
    var toggled = true;
    var chosen = 'all';
    var sliderVal = 18.0;

    VenireWidgetScope makeScope({
      required String id,
      WidgetPresentation presentation = WidgetPresentation.widget,
      WidgetSpan span = WidgetSpan.wide2x1,
    }) => VenireWidgetScope(
      id: id,
      effectiveSpan: span,
      declaredSpan: span,
      widthDp: 320,
      heightDp: 148,
      presentation: presentation,
    );

    await tester.pumpWidget(
      StatefulBuilder(
        builder: (context, setState) {
          final toggleEntry = VenireSettingEntry(
            id: 'cards.title',
            keys: const ['cards.cardShowTitle'],
            label: '作品标题',
            icon: Icons.title_rounded,
            visible: toggled,
            onVisibleChanged: (v) => setState(() => toggled = v),
            editorBuilder: (_) => const Text('native-title-editor'),
          );
          final choiceEntry = VenireSettingEntry(
            id: 'cards.tags',
            keys: const ['cards.cardTagDisplayMode'],
            label: '卡片标签',
            icon: Icons.label_outline_rounded,
            editorBuilder: (_) => const Text('native-tags-editor'),
            choiceSpec: VenireSettingChoiceSpec(
              value: chosen,
              onChanged: (v) => setState(() => chosen = v),
              options: const [
                VenireSettingChoiceOption(value: 'off', label: '关闭'),
                VenireSettingChoiceOption(value: 'all', label: '全部'),
              ],
            ),
          );
          final sliderEntry = VenireSettingEntry(
            id: 'cards.radius',
            keys: const ['cards.cardCornerRadiusDp'],
            label: '卡片圆角',
            icon: Icons.rounded_corner_rounded,
            editorBuilder: (_) => const Text('native-radius-editor'),
            sliderSpec: VenireSettingSliderSpec(
              value: sliderVal,
              min: 4,
              max: 32,
              divisions: 14,
              unit: 'dp',
              onChanged: (v) => setState(() => sliderVal = v),
            ),
          );
          return MaterialApp(
            home: Scaffold(
              body: ListView(
                children: [
                  SizedBox(
                    height: 150,
                    child: VenireSettingWidget(
                      entry: toggleEntry,
                      scope: makeScope(
                        id: toggleEntry.widgetId,
                        presentation: WidgetPresentation.native,
                      ),
                      editControls: const SizedBox.shrink(),
                    ),
                  ),
                  SizedBox(
                    height: 150,
                    child: VenireSettingWidget(
                      entry: toggleEntry,
                      scope: makeScope(id: toggleEntry.widgetId),
                      editControls: const SizedBox.shrink(),
                    ),
                  ),
                  SizedBox(
                    height: 150,
                    child: VenireSettingWidget(
                      entry: choiceEntry,
                      scope: makeScope(id: choiceEntry.widgetId),
                      editControls: const SizedBox.shrink(),
                    ),
                  ),
                  SizedBox(
                    height: 150,
                    child: VenireSettingWidget(
                      entry: sliderEntry,
                      scope: makeScope(id: sliderEntry.widgetId),
                      editControls: const SizedBox.shrink(),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('native-title-editor'), findsOneWidget);
    expect(find.byKey(const ValueKey('venire-setting-widget-toggle-cards.title')), findsOneWidget);
    expect(find.byKey(const ValueKey('venire-setting-widget-choice-cards.tags')), findsOneWidget);
    expect(find.byKey(const ValueKey('venire-setting-widget-slider-cards.radius')), findsOneWidget);
    expect(find.text('18dp'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('venire-setting-widget-toggle-cards.title')));
    await tester.pumpAndSettle();
    expect(toggled, isFalse);

    await tester.tap(find.text('关闭'));
    await tester.pumpAndSettle();
    expect(chosen, 'off');
  });
}
