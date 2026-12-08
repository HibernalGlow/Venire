import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_fushi/module_fushi.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  testWidgets('host progress takes precedence and mounting does not write it', (
    tester,
  ) async {
    final writes = <(int, int)>[];
    final fushi = FushiModule();
    addTearDown(fushi.dispose);
    const uri = 'ptilo://novel/42';
    Widget reader({
      required int initialPage,
      ReaderSessionDelegate? delegate,
    }) => MaterialApp(
      home: Scaffold(
        body: Builder(
          builder: (context) => fushi.buildNovelReader(
            context,
            OpenNovelRequest(
              sourceId: 'pixiv',
              uri: uri,
              title: 'Novel',
              contentText:
                  'First page\n[newpage]\nSecond page\n[newpage]\nThird page',
              initialPage: initialPage,
              sessionDelegate: delegate,
            ),
          )!,
        ),
      ),
    );
    await tester.pumpWidget(reader(initialPage: 0));
    tester.widget<Slider>(find.byType(Slider)).onChanged!(1);
    await tester.pump();
    expect(find.text('Second page'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpWidget(
      reader(
        initialPage: 2,
        delegate: ReaderSessionDelegate(
          onProgressChanged: (page, total) => writes.add((page, total)),
        ),
      ),
    );
    expect(find.text('Third page'), findsOneWidget);
    expect(writes, isEmpty);
    tester.widget<Slider>(find.byType(Slider)).onChanged!(0);
    await tester.pump();
    expect(writes, [(0, 3)]);
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpWidget(reader(initialPage: 0));
    expect(find.text('Second page'), findsOneWidget);
  });

  testWidgets(
    'typed Pixiv image keys do not collide and offscreen images stay lazy',
    (tester) async {
      final requests = <String>[];
      final fushi = FushiModule();
      addTearDown(fushi.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) => fushi.buildNovelReader(
                context,
                OpenNovelRequest(
                  sourceId: 'pixiv',
                  uri: 'ptilo://novel/43',
                  title: 'Novel',
                  contentText:
                      '[uploadedimage:1]\n[pixivimage:1]\n${List.filled(100, 'Paragraph').join('\n')}\n[pixivimage:2]',
                  embeddedImageUrls: const {
                    'uploadedimage:1': 'https://example.invalid/upload.jpg',
                    'pixivimage:1': 'https://example.invalid/illust.jpg',
                    'pixivimage:2': 'https://example.invalid/offscreen.jpg',
                  },
                  imageFileResolver: (url) async {
                    requests.add(url);
                    return null;
                  },
                ),
              )!,
            ),
          ),
        ),
      );
      await tester.pump();
      expect(requests, [
        'https://example.invalid/upload.jpg',
        'https://example.invalid/illust.jpg',
      ]);
      expect(tester.takeException(), isNull);
    },
  );
}
