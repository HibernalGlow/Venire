import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_fushi/module_fushi.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  testWidgets('novelReader.engine 默认 legacy，legacy → rust → legacy 重建活动阅读面', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1600, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    final module = FushiModule();
    addTearDown(module.dispose);
    const request = OpenNovelRequest(
      sourceId: 'pixiv',
      uri: 'ptilo://novel/7',
      title: '开关测试',
      authorName: '测试',
      contentText: '[chapter:一]\n正文',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => module.buildNovelReader(context, request)!,
          ),
        ),
      ),
    );
    await tester.pump();

    final prefs = module.novelPreferencesForTest;
    expect(prefs.engine, FushiNovelReaderEngine.legacy);
    expect(
      find.byKey(const ValueKey(FushiNovelReaderEngine.legacy)),
      findsOneWidget,
    );

    prefs.setEngine(FushiNovelReaderEngine.rust);
    await tester.pump();
    expect(
      find.byKey(const ValueKey('fushi_rust_novel_reader_view')),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey(FushiNovelReaderEngine.legacy)),
      findsNothing,
    );

    prefs.setEngine(FushiNovelReaderEngine.legacy);
    await tester.pump();
    expect(
      find.byKey(const ValueKey(FushiNovelReaderEngine.legacy)),
      findsOneWidget,
    );
    expect(
      find.byKey(const ValueKey('fushi_rust_novel_reader_view')),
      findsNothing,
    );
  });
}
