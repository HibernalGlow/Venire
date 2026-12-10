import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

const _strings = VenireLivePreviewStrings(show: 'show', hidden: 'hidden', close: 'close');

Widget _app({required double topPad, required ScrollController controller}) {
  return MaterialApp(
    home: Scaffold(
      body: SingleChildScrollView(
        controller: controller,
        child: Column(
          children: [
            SizedBox(height: topPad),
            SizedBox(
              width: 800,
              child: VenireSettingsLivePreview(
                strings: _strings,
                items: [
                  VenireLivePreviewItem(
                    id: 'a',
                    label: 'label-a',
                    visible: true,
                    onVisibleChanged: (_) {},
                    editorBuilder: (_) => const SizedBox(height: 120, child: Text('editor-a')),
                  ),
                ],
                stageBuilder: (_) => const SizedBox(
                  height: 60,
                  child: Center(child: VenirePreviewTarget(id: 'a', child: Text('stage-a'))),
                ),
              ),
            ),
            const SizedBox(height: 1200),
          ],
        ),
      ),
    ),
  );
}

void main() {
  setUp(() {});

  testWidgets('popover 空间够时在元素下方，滚动后跟随元素', (tester) async {
    tester.view.physicalSize = const Size(1000, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final controller = ScrollController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(topPad: 100, controller: controller));
    await tester.tap(find.text('stage-a'));
    await tester.pumpAndSettle();

    final anchor = tester.getRect(find.text('stage-a'));
    final pop = tester.getRect(find.text('editor-a'));
    expect(pop.top, greaterThan(anchor.bottom));

    controller.jumpTo(50);
    await tester.pumpAndSettle();
    final anchor2 = tester.getRect(find.text('stage-a'));
    final pop2 = tester.getRect(find.text('editor-a'));
    expect(anchor2.top, closeTo(anchor.top - 50, 0.5));
    expect(pop2.top, closeTo(pop.top - 50, 0.5));
  });

  testWidgets('popover 下方放不下时翻到元素上方', (tester) async {
    tester.view.physicalSize = const Size(1000, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final controller = ScrollController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(topPad: 700, controller: controller));
    await tester.tap(find.text('stage-a'));
    await tester.pumpAndSettle();

    final anchor = tester.getRect(find.text('stage-a'));
    final pop = tester.getRect(find.text('editor-a'));
    expect(pop.bottom, lessThan(anchor.top));
  });
}
