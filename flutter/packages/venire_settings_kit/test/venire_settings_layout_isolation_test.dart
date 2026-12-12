import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

void main() {
  for (final width in [400.0, 1200.0]) {
    testWidgets(
      'layout chrome keeps live content mounted at ${width.round()}dp',
      (tester) async {
        await tester.binding.setSurfaceSize(Size(width, 890));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final liveFocus = FocusNode();
        addTearDown(liveFocus.dispose);
        var liveTaps = 0;
        final changes = <List<VenireWidgetPlacement>>[];

        Widget liveButton(String label, {FocusNode? focusNode}) => TextButton(
          focusNode: focusNode,
          onPressed: () => liveTaps++,
          child: Text(label),
        );

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: SingleChildScrollView(
                child: VenireSettingsLivePreview(
                  overflow: VenireLivePreviewOverflow.callout,
                  strings: const VenireLivePreviewStrings(
                    show: 'Show',
                    hidden: 'Hidden',
                    close: 'Close',
                    editLayout: 'Customize layout',
                    doneLayout: 'Done editing layout',
                  ),
                  items: [
                    VenireLivePreviewItem(
                      id: 'live',
                      label: 'Live editor',
                      visible: true,
                      editorBuilder: (_) => liveButton('Live editor action'),
                    ),
                    const VenireLivePreviewItem(
                      id: 'hidden',
                      label: 'Hidden card',
                      visible: true,
                    ),
                  ],
                  initialPlacements: const [
                    VenireWidgetPlacement(
                      id: 'hidden',
                      span: WidgetSpan.wide2x1,
                      visible: false,
                    ),
                  ],
                  onPlacementsChanged: changes.add,
                  stageBuilder: (_) => VenirePreviewTarget(
                    id: 'live',
                    child: liveButton(
                      'Live stage action',
                      focusNode: liveFocus,
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final stageText = find.text('Live stage action');
        final editorText = find.text('Live editor action');
        final stage = tester.element(stageText);
        final editor = tester.element(editorText);
        final grid = tester.state(find.byType(SuperGrid));
        bool hasLabel(String label) => tester.semantics
            .simulatedAccessibilityTraversal()
            .any((node) => node.label.contains(label));
        final toolbar = find.byKey(
          const ValueKey('venire-preview-edit-layout'),
        );
        final restores = find.byKey(const ValueKey('widget_restore_hidden'));
        expect(hasLabel('Live stage action'), isTrue);
        expect(restores, findsNothing);

        for (var pass = 0; pass < 2; pass++) {
          await tester.tap(toolbar);
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);
          expect(tester.state(find.byType(SuperGrid)), same(grid));
          expect(tester.element(stageText), same(stage));
          expect(tester.element(editorText), same(editor));
          expect(hasLabel('Live stage action'), isFalse);
          expect(hasLabel('Live editor action'), isFalse);
          expect(hasLabel('Done editing layout'), isTrue);
          expect(restores, findsOneWidget);
          expect(find.byType(CardResizeHandle), findsWidgets);
          expect(liveFocus.canRequestFocus, isFalse);
          await tester.tap(stageText, warnIfMissed: false);
          expect(liveTaps, pass);

          final cycle = find.descendant(
            of: find.byType(VenireWidgetEditControls),
            matching: find.byType(ActionChip),
          );
          await tester.tap(cycle.first);
          await tester.pumpAndSettle();
          expect(changes, hasLength(pass + 1));
          final saved = changes.last;

          await tester.tap(toolbar);
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);
          expect(tester.state(find.byType(SuperGrid)), same(grid));
          expect(tester.element(stageText), same(stage));
          expect(tester.element(editorText), same(editor));
          expect(hasLabel('Live stage action'), isTrue);
          expect(find.byType(CardResizeHandle), findsNothing);
          expect(restores, findsNothing);
          expect(changes.last, same(saved));
          expect(changes, hasLength(pass + 1));
          expect(liveFocus.canRequestFocus, isTrue);
          await tester.tap(stageText);
          expect(liveTaps, pass + 1);
        }
      },
    );
  }
}
