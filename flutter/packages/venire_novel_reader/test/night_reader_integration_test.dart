import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:night_reader/features/reader/text_view/reader_text_view.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/src/night_reader_document.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

void main() {
  test(
    'Pixiv logical page and UTF-16 position round-trip through Night Reader',
    () async {
      const source = '第一段😀\n[newpage]\n第二段正文\n最后一行';
      final document = NightReaderDocument(
        source: source,
        blocks: parseNovelContentBlocks(source),
        request: null,
      );
      expect(document.chapters, hasLength(2));
      for (final text in ['😀', '第二段正文', '最后一行']) {
        final sourceOffset = source.indexOf(text);
        final location = document.locationOf(sourceOffset);
        final chapter = await document.load(
          location.chapterIndex,
          document.chapters[location.chapterIndex],
        );
        expect(
          chapter.displayText.substring(location.charOffset),
          startsWith(text),
        );
        expect(document.offsetOf(location), sourceOffset);
      }
    },
  );

  test(
    'preserves source offsets after Pixiv tags and an illustration',
    () async {
      const source =
          '　[chapter:章名]\r\n'
          '  [[rb:本文>注音]]后续😀、[[jumpuri:链接>https://example.invalid]]结尾\r\n'
          '[uploadedimage:42]\r\n　图片下方';
      final document = NightReaderDocument(
        source: source,
        blocks: parseNovelContentBlocks(source),
        request: null,
      );
      final chapter = await document.load(0, document.chapters.single);
      expect(chapter.displayText, '章名\n\n本文（注音）后续😀、链接结尾\n\n图片下方');
      for (final text in ['章名', '本文', '注音', '后续', '😀', '链接', '结尾', '图片下方']) {
        final offset = source.indexOf(text);
        final location = document.locationOf(offset);
        expect(
          location.charOffset,
          chapter.displayText.indexOf(text),
          reason: text,
        );
        expect(document.offsetOf(location), offset, reason: text);
      }
      expect(
        document.locationOf(source.indexOf('[uploadedimage:42]')).charOffset,
        chapter.displayText.indexOf('图片下方'),
      );
    },
  );

  testWidgets(
    'single page uses native text, usable viewport and swipe commands',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(412, 800);
      tester.view.padding = const FakeViewPadding(top: 24, bottom: 24);
      addTearDown(tester.view.reset);
      final prefs = NovelReaderTypographyPreferences()
        ..setReadingMode(NovelReadingMode.paginated);
      addTearDown(prefs.dispose);
      final source = List.generate(80, (i) => '$i：春江潮水连海平，海上明月共潮生。').join('\n');
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: NovelReaderView(contentText: source, preferences: prefs),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final body = find.byType(ReaderTextView);
      final native = tester.widget<ReaderTextView>(body);
      await _pumpReaderUntil(
        tester,
        () => native.runtime.captureVisibleLocation() != null,
      );
      expect(native.runtime.captureVisibleLocation()?.charOffset, 0);
      expect(
        native.style.fontFamily,
        isNull,
        reason: 'Night Reader chooses the system fallback',
      );
      expect(tester.getRect(body), const Rect.fromLTRB(0, 50, 412, 752));
      expect(find.byType(PageView), findsNothing);
      expect(find.byType(NovelCompactFloatingToolbar), findsOneWidget);
      await tester.fling(body, const Offset(-300, 0), 1200);
      await _pumpReaderUntil(
        tester,
        () => (native.runtime.captureVisibleLocation()?.charOffset ?? 0) > 0,
      );
      expect(
        native.runtime.captureVisibleLocation()?.charOffset,
        greaterThan(0),
      );

      prefs.setReadingMode(NovelReadingMode.scroll);
      await tester.pumpAndSettle();
      expect(tester.widget<ReaderTextView>(body).runtime, same(native.runtime));
    },
  );

  testWidgets(
    'fullscreen reader hides only the status bar and restores it when covered',
    (tester) async {
      final events = <bool>[];
      const channel = MethodChannel('venire_novel_reader/system_bars');
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(channel, (call) async {
        expect(call.method, 'setStatusBarHidden');
        events.add(call.arguments as bool);
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      final prefs = NovelReaderTypographyPreferences();
      addTearDown(prefs.dispose);
      final navigator = GlobalKey<NavigatorState>();
      await tester.pumpWidget(
        MaterialApp(
          navigatorKey: navigator,
          home: Scaffold(
            body: NovelReaderView(contentText: '正文。', preferences: prefs),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final body = find.byType(ReaderTextView);
      expect(events, isEmpty);
      await tester.tap(body);
      await tester.pumpAndSettle();
      expect(events, [true]);
      navigator.currentState!.push(
        MaterialPageRoute<void>(
          builder: (_) => const Scaffold(body: Text('Other route')),
        ),
      );
      await tester.pumpAndSettle();
      expect(events, [true, false]);
      navigator.currentState!.pop();
      await tester.pumpAndSettle();
      expect(events, [true, false, true]);
      await tester.pumpWidget(const SizedBox());
      expect(events, [true, false, true, false]);
    },
  );
}

// The renderer hands off preprocessing to an isolate and commits layout on
// frame boundaries; neither pumpAndSettle nor fake time can drive both.
Future<void> _pumpReaderUntil(
  WidgetTester tester,
  bool Function() ready,
) async {
  final clock = Stopwatch()..start();
  while (!ready() && clock.elapsed < const Duration(seconds: 5)) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 5)),
    );
    await tester.pump(const Duration(milliseconds: 16));
  }
  expect(ready(), isTrue, reason: 'Reader viewport did not settle');
}
