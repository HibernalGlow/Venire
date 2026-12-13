import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

void main() {
  testWidgets('canvas reflows wide cards, layers, and a growing editor', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1120, 830);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final height = ValueNotifier(100.0);
    addTearDown(height.dispose);
    const ids = ['a', 'b', 'c', 'd'];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: VenireSettingsLivePreview(
              overflow: VenireLivePreviewOverflow.callout,
              initialDisplayMode: VenireLivePreviewDisplayMode.canvas,
              calloutCardWidth: 340,
              strings: const VenireLivePreviewStrings(
                show: 'show',
                hidden: 'hide',
                close: 'close',
              ),
              stageBuilder: (_) => Column(
                key: const ValueKey('stage'),
                children: [
                  for (final id in ids)
                    VenirePreviewTarget(
                      id: id,
                      child: SizedBox(
                        height: 36,
                        width: double.infinity,
                        child: Text(id),
                      ),
                    ),
                ],
              ),
              items: [
                for (final id in ids)
                  VenireLivePreviewItem(
                    id: id,
                    visible: true,
                    label: id,
                    selfFramed: true,
                    editorBuilder: (_) => ValueListenableBuilder<double>(
                      valueListenable: height,
                      builder: (_, h, _) => SizedBox(
                        key: ValueKey('editor-$id'),
                        height: id == 'a' ? h : 182,
                        width: double.infinity,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    Future<void> check() async {
      await tester.pumpAndSettle();
      final rects = <Rect>[
        for (final id in ids)
          tester.getRect(find.byKey(ValueKey('editor-$id'))),
        tester.getRect(find.byKey(const ValueKey('stage')).last),
      ];
      for (var i = 0; i < rects.length; i++) {
        for (final other in rects.skip(i + 1)) {
          expect(
            rects[i].overlaps(other),
            isFalse,
            reason: '${rects[i]} overlaps $other',
          );
        }
      }
    }

    await check();
    height.value = 356;
    await check();
    await tester.tap(find.byKey(const ValueKey('venire-preview-layer-toggle')));
    await check();
    await tester.tap(find.byKey(const ValueKey('venire-preview-canvas-reset')));
    await check();
  });
  for (final width in [930.0, 400.0, 360.0]) {
    testWidgets('preview fits content and reflows at $width', (tester) async {
      tester.view.physicalSize = Size(width, 890);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final height = ValueNotifier(92.0);
      addTearDown(height.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: VenireSettingsLivePreview(
                overflow: VenireLivePreviewOverflow.callout,
                strings: const VenireLivePreviewStrings(
                  show: 'show',
                  hidden: 'hide',
                  close: 'close',
                ),
                stageBuilder: (_) => const SizedBox(height: 208),
                initialPlacements: const [
                  VenireWidgetPlacement(
                    id: venirePreviewStageWidgetId,
                    span: WidgetSpan(cols: 2, rows: 6),
                  ),
                  VenireWidgetPlacement(
                    id: 'a',
                    span: WidgetSpan(cols: 2, rows: 4),
                  ),
                  VenireWidgetPlacement(
                    id: 'b',
                    span: WidgetSpan(cols: 2, rows: 4),
                  ),
                  VenireWidgetPlacement(
                    id: 'c',
                    span: WidgetSpan(cols: 2, rows: 4),
                  ),
                  VenireWidgetPlacement(
                    id: 'd',
                    span: WidgetSpan(cols: 2, rows: 4),
                    customHeightDp: 150,
                  ),
                ],
                items: [
                  for (final id in ['a', 'b', 'c', 'd'])
                    VenireLivePreviewItem(
                      id: id,
                      visible: true,
                      label: id,
                      selfFramed: true,
                      editorBuilder: (_) => ValueListenableBuilder<double>(
                        valueListenable: height,
                        builder: (_, h, _) =>
                            SizedBox(height: id == 'a' ? h : 92),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      Rect card(String id) =>
          tester.getRect(find.byKey(ValueKey('venire-preview-grid-item-$id')));
      expect(card('a').height, 92);
      expect(card('b').top - card('a').bottom, 8);
      expect(card('d').height, 150);
      if (width > 680) {
        final stage = tester.getRect(
          find.byKey(const ValueKey('venire-preview-stage-grid-item')),
        );
        expect(stage.height, 208);
        expect(card('c').top - card('b').bottom, 8);
        expect(card('d').top - stage.bottom, 8);
        expect(card('d').left, stage.left);
      }
      height.value = 134;
      await tester.pumpAndSettle();
      expect(card('b').top - card('a').bottom, 8);
      if (width < 680) {
        expect(card('c').top - card('b').bottom, 8);
        expect(card('d').top - card('c').bottom, 8);
      }
      expect(tester.takeException(), isNull);
    });
  }
}
