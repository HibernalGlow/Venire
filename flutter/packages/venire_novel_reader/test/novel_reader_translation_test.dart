import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';
import 'package:venire_translation/venire_translation.dart';

void main() {
  test('detectNovelSourceLanguage classifies ja, ko, zh, and en', () {
    expect(detectNovelSourceLanguage('こんにちは世界'), 'ja');
    expect(detectNovelSourceLanguage('안녕하세요 세계'), 'ko');
    expect(detectNovelSourceLanguage('这是一段中文小说正文。'), 'zh-Hans');
    expect(detectNovelSourceLanguage('Hello world chapter one.'), 'en');
  });

  test('extractNovelParagraphAroundOffset strips markup and skips blanks', () {
    const sample =
        '第一段 [[rb:漢字 > かんじ]] 内容\n\n\n第三段正文在这里。';
    expect(extractNovelParagraphAroundOffset(sample, 4), '第一段 漢字 内容');
    expect(extractNovelParagraphAroundOffset(sample, 20), '第三段正文在这里。');
  });

  testWidgets('showNovelTranslateDialog renders translated result', (
    tester,
  ) async {
    TranslationRequest? seen;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => ElevatedButton(
              onPressed: () => showNovelTranslateDialog(
                context,
                '夜空に星が輝いている。',
                backend: (req) async {
                  seen = req;
                  return ['夜空中繁星闪烁。'];
                },
              ),
              child: const Text('打开翻译'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开翻译'));
    await tester.pumpAndSettle();

    expect(seen?.source, 'ja');
    expect(seen?.target, 'zh-Hans');
    expect(find.text('夜空に星が輝いている。'), findsOneWidget);
    expect(find.text('夜空中繁星闪烁。'), findsOneWidget);
  });

  testWidgets('showNovelTranslateDialog shows missing pack state cleanly', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => ElevatedButton(
              onPressed: () => showNovelTranslateDialog(
                context,
                '夜空に星が輝いている。',
                backend: (_) async => throw const TranslationException(
                  TranslationFailure.needsLanguagePack,
                ),
              ),
              child: const Text('打开翻译'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开翻译'));
    await tester.pumpAndSettle();

    expect(find.textContaining('缺少'), findsOneWidget);
    expect(find.text('重试'), findsOneWidget);
  });
}
