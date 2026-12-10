import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

const _strings = VenireLivePreviewStrings(show: 'show', hidden: 'hidden', close: 'close');

VenireLivePreviewItem _item(String id, {VenireLivePreviewPlacement placement = VenireLivePreviewPlacement.auto}) =>
    VenireLivePreviewItem(
      id: id,
      label: 'label-$id',
      visible: true,
      onVisibleChanged: (_) {},
      placement: placement,
      editorBuilder: (_) => Text('editor-$id'),
    );

Widget _app(List<VenireLivePreviewItem> items) => MaterialApp(
      home: Scaffold(
        body: SingleChildScrollView(
          child: SizedBox(
            width: 1200,
            child: VenireSettingsLivePreview(
              strings: _strings,
              items: items,
              stageBuilder: (_) => const SizedBox(
                height: 200,
                child: Center(child: VenirePreviewTarget(id: 'onstage', child: Text('stage-onstage'))),
              ),
            ),
          ),
        ),
      ),
    );

void main() {
  setUp(() {});

  testWidgets('auto：预览中有元素的项原地气泡，不常驻卡片', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app([_item('onstage')]));
    await tester.pumpAndSettle();
    expect(find.text('editor-onstage'), findsNothing);

    await tester.tap(find.text('stage-onstage'));
    await tester.pumpAndSettle();
    expect(find.text('editor-onstage'), findsOneWidget);
  });

  testWidgets('auto：预览中不出现的项与强制 callout 项走引线卡片常驻', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app([
      _item('onstage'),
      _item('offstage'),
      _item('pinned', placement: VenireLivePreviewPlacement.callout),
    ]));
    await tester.pumpAndSettle();
    expect(find.text('editor-offstage'), findsOneWidget);
    expect(find.text('editor-pinned'), findsOneWidget);
    expect(find.text('editor-onstage'), findsNothing);
  });
}
