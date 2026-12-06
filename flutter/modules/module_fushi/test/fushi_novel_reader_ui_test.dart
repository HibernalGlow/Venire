import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_fushi/module_fushi.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  OpenNovelRequest sampleRequest() => const OpenNovelRequest(
        sourceId: 'pixiv',
        uri: 'ptilo://novel/42',
        title: '晨雾中的白面鸮',
        authorName: '明澈',
        seriesTitle: '抚云间外传',
        tags: ['白面鸮', '短篇'],
        contentText: '[chapter:第一章 晨雾]\n\n清晨的雾气落在窗沿上。\n\n第二段正文测试点击翻译。',
      );

  testWidgets('移动端 389×800：采用底部悬浮工具胶囊 + 独立排版 FAB，低频翻译收进更多菜单', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(389, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    final module = FushiModule();
    addTearDown(module.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) =>
                module.buildNovelReader(context, sampleRequest())!,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('fushi_novel_reader_view')), findsOneWidget);
    expect(
      find.byKey(const ValueKey('fushi_reader_compact_toolbar')),
      findsOneWidget,
    );
    expect(find.byKey(const ValueKey('fushi_reader_side_rail')), findsNothing);
    expect(
      find.byKey(const ValueKey('fushi_reader_settings_fab')),
      findsOneWidget,
    );
    // 默认关闭「点击触发窗口翻译」，不会在主界面直接弹出翻译窗。
    expect(find.byKey(const ValueKey('fushi_novel_translate_popup')), findsNothing);

    // 打开「更多操作」面板并开启「点击段落触发窗口翻译」。
    await tester.tap(find.byKey(const ValueKey('fushi_reader_more_btn')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('fushi_more_tap_translate_switch')),
      findsOneWidget,
    );
    await tester.tap(
      find.byKey(const ValueKey('fushi_more_tap_translate_switch')),
    );
    await tester.pumpAndSettle();
    // 关闭更多面板后轻点段落应呼出悬浮翻译窗。
    await tester.tap(find.byTooltip('关闭'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('第二段正文测试点击翻译。'));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('fushi_novel_translate_popup')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('宽屏 1280×800：采用右侧留白区悬浮纵向工具岛 + 独立排版 FAB', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1280, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    final module = FushiModule();
    addTearDown(module.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) =>
                module.buildNovelReader(context, sampleRequest())!,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('fushi_reader_side_rail')), findsOneWidget);
    expect(
      find.byKey(const ValueKey('fushi_reader_compact_toolbar')),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });
}
