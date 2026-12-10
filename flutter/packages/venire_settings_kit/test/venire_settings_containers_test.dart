import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

const _strings = VenireLivePreviewStrings(show: 'show', hidden: 'hidden', close: 'close');

Widget _host(Widget child, {double width = 1200}) => MaterialApp(
  home: Scaffold(
    body: SingleChildScrollView(
      child: Center(child: SizedBox(width: width, child: child)),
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
            Positioned(left: 8, top: 8, child: VenirePreviewTarget(id: 'title', child: Text('stage-title'))),
            Positioned(right: 8, bottom: 8, child: VenirePreviewTarget(id: 'page', child: Text('stage-page'))),
          ],
        ),
      ),
    );
  }
}

void main() {
  testWidgets('FocusAccordion 同一时刻只展开一个分区，收起态显示摘要', (tester) async {
    await tester.pumpWidget(_host(VenireSettingsFocusAccordion(
      initialExpandedId: 'a',
      sections: [
        VenireFocusAccordionSection(id: 'a', title: 'A', summary: 'sum-a', builder: (_) => const Text('body-a')),
        VenireFocusAccordionSection(id: 'b', title: 'B', summary: 'sum-b', builder: (_) => const Text('body-b')),
      ],
    )));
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
    await tester.pumpWidget(StatefulBuilder(
      builder: (context, setState) => _host(VenireSettingsModeSwitcher<String>(
        selected: selected,
        onSelected: (v) => setState(() => selected = v),
        modes: [
          VenireSettingsMode(value: 'rossi', label: 'Rossi', builder: (_) => const Text('page-rossi')),
          VenireSettingsMode(value: 'mpv', label: 'mpv', builder: (_) => const Text('page-mpv')),
        ],
      )),
    ));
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
    await tester.pumpWidget(_host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.popover)));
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
    await tester.pumpWidget(_host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.popover), width: 400));
    await tester.pumpAndSettle();
    await tester.tap(find.text('stage-page'));
    await tester.pumpAndSettle();
    expect(find.text('editor-page'), findsOneWidget);
  });

  testWidgets('LivePreview callout：所有卡片常驻，隐藏后标记 hidden', (tester) async {
    tester.view.physicalSize = const Size(1400, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_host(const _PreviewHarness(overflow: VenireLivePreviewOverflow.callout)));
    await tester.pumpAndSettle();
    expect(find.text('editor-title'), findsOneWidget);
    expect(find.text('editor-page'), findsOneWidget);
    expect(find.text('hidden'), findsNothing);

    await tester.tap(find.byType(Switch).first);
    await tester.pumpAndSettle();
    expect(find.text('hidden'), findsOneWidget);
  });
}
