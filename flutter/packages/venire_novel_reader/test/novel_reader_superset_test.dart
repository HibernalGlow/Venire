import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

void main() {
  testWidgets('默认 Night Reader 滚动面可滚动、非纯黑且返回按钮可退出', (tester) async {
    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);
    var popped = false;
    final longText = '[chapter:第一章 夜航]\n${'春江潮水连海平，海上明月共潮生。\n' * 60}';

    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData.dark().copyWith(
          colorScheme: const ColorScheme.dark(surface: Colors.black),
        ),
        home: Builder(
          builder: (context) => ElevatedButton(
            onPressed: () async {
              await Navigator.of(context).push<void>(
                MaterialPageRoute<void>(
                  builder: (_) => Scaffold(
                    body: NovelReaderView(
                      request: OpenNovelRequest(
                        sourceId: 'pixiv',
                        uri: 'novel:1001',
                        title: '夜航测试小说',
                        authorName: '测试作者',
                        contentText: longText,
                      ),
                      preferences: prefs,
                    ),
                  ),
                ),
              );
              popped = true;
            },
            child: const Text('打开小说'),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开小说'));
    await tester.pumpAndSettle();

    // 1. 渲染 Night Reader 连续滚动面且背景非纯黑
    expect(find.byKey(const ValueKey('novel_reader_scroll_view')), findsOneWidget);
    final paperColor = prefs.resolvePaper(const ColorScheme.dark(surface: Colors.black));
    expect(paperColor, isNot(Colors.black));
    expect(find.text('夜航测试小说'), findsOneWidget);

    // 2. 可正常拖动滚动
    await tester.drag(
      find.byKey(const ValueKey('novel_reader_scroll_view')),
      const Offset(0, -300),
    );
    await tester.pumpAndSettle();

    // 3. 返回按钮可见且点击可正常退出阅读器
    final backBtn = find.byKey(const ValueKey('novel_reader_back_btn'));
    expect(backBtn, findsOneWidget);
    await tester.tap(backBtn);
    await tester.pumpAndSettle();
    expect(popped, isTrue);
  });

  testWidgets('功能超集面板：目录书签、排版切换纸张与模式、搜索、朗读与会话委托', (tester) async {
    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);
    var bookmarked = false;
    var nextTapped = false;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:2002',
              title: '超集验证',
              authorName: '作者A',
              seriesTitle: '测试系列',
              description: '这是一段简介文字。',
              tags: const ['科幻', '短篇'],
              contentText:
                  '[chapter:序章]\n第一段正文，包含关键词星海。\n[newpage]\n[chapter:第二章]\n第二段正文，再次出现星海。',
              onOpenNextChapter: () => nextTapped = true,
              sessionDelegate: ReaderSessionDelegate(
                onToggleBookmark: () async {
                  bookmarked = !bookmarked;
                  return bookmarked;
                },
              ),
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // 收藏回调
    await tester.tap(find.byTooltip('收藏'));
    await tester.pumpAndSettle();
    expect(bookmarked, isTrue);

    // 下一章按钮（底栏控制条中的下一章）
    await tester.tap(find.text('下一章').last);
    await tester.pumpAndSettle();
    expect(nextTapped, isTrue);

    // 打开目录面板可见解析出的章节
    await tester.tap(find.byKey(const ValueKey('novel_reader_toc_btn')));
    await tester.pumpAndSettle();
    expect(find.text('序章'), findsOneWidget);
    expect(find.text('第二章'), findsOneWidget);
    Navigator.of(tester.element(find.text('序章'))).pop();
    await tester.pumpAndSettle();

    // 打开排版面板可切换护眼主题
    await tester.tap(find.byKey(const ValueKey('novel_reader_typography_btn')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('护眼绿'));
    await tester.pumpAndSettle();
    expect(prefs.themePreset, NovelPaperPreset.eyeGreen);
    Navigator.of(tester.element(find.text('护眼绿'))).pop();
    await tester.pumpAndSettle();

    // 开启句级朗读条
    await tester.tap(find.byKey(const ValueKey('novel_reader_tts_btn')));
    await tester.pumpAndSettle();
    expect(find.textContaining('朗读 · 第'), findsOneWidget);
    await tester.tap(find.byTooltip('关闭朗读'));
    await tester.pumpAndSettle();
  });

  testWidgets('气泡模式 reserveTopTrailingSpace 隐藏返回按钮避免与控制岛冲突', (tester) async {
    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: const OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:3003',
              title: '气泡小说',
              contentText: '气泡正文内容。',
              reserveTopTrailingSpace: true,
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('novel_reader_back_btn')), findsNothing);
    expect(find.text('气泡小说'), findsOneWidget);
  });
}
