import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_browser/venire_browser.dart';

void main() {
  test('selected text resolves only to web navigation', () {
    expect(
      browserSelectionTarget('  example.org/path '),
      Uri.parse('https://example.org/path'),
    );
    expect(
      browserSelectionTarget('two words')?.queryParameters['q'],
      'two words',
    );
    for (final input in [
      '',
      'file:///path',
      'javascript:alert(1)',
      'https://a:b@example.org',
      'data:text/plain,hello',
    ]) {
      expect(browserSelectionTarget(input), isNull);
    }
  });

  testWidgets('selection adds browser without removing normal copy action', (
    tester,
  ) async {
    final edits = TextEditingController(text: 'example.org');
    addTearDown(edits.dispose);
    final opened = <Uri>[];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: TextField(
            controller: edits,
            contextMenuBuilder: browserTextMenu(
              label: 'Browser',
              onOpen: opened.add,
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.byType(TextField));
    edits.selection = const TextSelection(baseOffset: 0, extentOffset: 11);
    await tester.pump();
    final state = tester.state<EditableTextState>(find.byType(EditableText));
    state.showToolbar();
    await tester.pumpAndSettle();
    expect(opened, isEmpty);
    expect(find.text('Copy'), findsOneWidget);
    await tester.tap(find.text('Browser'));
    await tester.pumpAndSettle();
    expect(opened.single, Uri.parse('https://example.org'));
  });

  final page = Uri.parse('https://example.org/');
  OtobanMediaCollection selection({bool save = false}) => OtobanMediaCollection(
    downloadOnSend: save,
    pageUri: page,
    pageTitle: 'Page',
    items: [
      for (final path in ['a', 'b'])
        OtobanMediaItem(
          uri: page.resolve(path),
          type: OtobanMediaType.image,
          pageUri: page,
          pageTitle: 'Page',
          headers: const {'Cookie': 'stale', 'User-Agent': 'ua'},
        ),
    ],
  );

  testWidgets('two live panels isolate tabs, pending sends, and media paths', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1800, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final slow = Completer<String?>();
    final sent = <String, OtobanMediaCollection>{};
    Widget panel(String id, int generation) => Expanded(
      key: ValueKey(id),
      child: VenireBrowser(
        initialUrl: page,
        navigationId: generation,
        onSendToReader: (result) => sent[id] = result,
        cookieLookup: (uri) async =>
            id == 'left' ? await slow.future : 'path=${uri.path}',
        webViewBuilder: (_, tab, host) => Text('$id:${tab.url}'),
      ),
    );
    Widget host(int generation, {bool left = true}) => MaterialApp(
      // ignore: deprecated_member_use
      builder: (_, child) => MaterialUiCompatibilityBridge(child: child!),
      home: Scaffold(
        body: Row(
          children: [if (left) panel('left', 1), panel('right', generation)],
        ),
      ),
    );
    await tester.pumpWidget(host(1));
    await tester.pump();
    final browsers = tester
        .widgetList<OtobanBrowser>(find.byType(OtobanBrowser))
        .toList();
    expect(browsers, hasLength(2));
    final left = browsers.first;
    final right = browsers.last;
    expect(left.controller, isNot(same(right.controller)));
    expect(left.controller!.store, isNot(same(right.controller!.store)));
    await tester.pumpWidget(host(2));
    await tester.pump();
    expect(left.controller!.tabs.tabs, hasLength(1));
    expect(right.controller!.tabs.tabs, hasLength(2));
    final lateSend = selection();
    left.onSendToReader(lateSend);
    await tester.pumpWidget(host(2, left: false));
    expect(lateSend.isReleased, isTrue);
    slow.complete('gone');
    final afterDispose = selection();
    left.onSendToReader(afterDispose);
    expect(afterDispose.isReleased, isTrue);
    final picked = selection(save: true);
    right.onSendToReader(picked);
    await tester.pumpAndSettle();
    expect(picked.isReleased, isTrue);
    expect(sent.keys, ['right']);
    expect(sent['right']!.downloadOnSend, isTrue);
    expect(sent['right']!.items.map((item) => item.headers['Cookie']), [
      'path=/a',
      'path=/b',
    ]);
    expect(sent['right']!.items.first.headers['User-Agent'], 'ua');
    sent['right']!.release();
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });
}
