import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:night_reader/features/reader/text_view/reader_text_view.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';
import 'package:venire_shapes/venire_shapes.dart';

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  testWidgets('Night Reader 滚动面可滚动、非纯黑且返回按钮可退出', (tester) async {
    final prefs = NovelReaderTypographyPreferences()
      ..setReadingMode(NovelReadingMode.scroll);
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
    expect(find.byType(ReaderTextView), findsOneWidget);
    final paperColor = prefs.resolvePaper(
      const ColorScheme.dark(surface: Colors.black),
    );
    expect(paperColor, isNot(Colors.black));
    expect(find.text('夜航测试小说'), findsOneWidget);

    // 2. 可正常拖动滚动（拖动时控制栏会自动收起）
    await tester.drag(find.byType(ReaderTextView), const Offset(0, -300));
    await tester.pumpAndSettle();

    // 3. 轻触正文唤出控制栏，返回按钮可见且点击可正常退出阅读器
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();
    final backBtn = find.byKey(const ValueKey('novel_reader_back_btn'));
    expect(backBtn, findsOneWidget);
    await tester.tap(backBtn);
    await tester.pumpAndSettle();
    expect(popped, isTrue);
    await _unmountReader(tester);
  });

  testWidgets('宽屏 CMP 悬浮侧边工具岛、3 分页排版设置面板、目录、朗读与会话委托', (tester) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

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

    // 宽屏渲染右侧悬浮工具岛，而非窄屏底栏
    expect(find.byType(NovelFloatingSideRail), findsOneWidget);
    expect(find.byType(NovelCompactFloatingToolbar), findsNothing);

    // 收藏回调
    await tester.tap(find.byTooltip('收藏'));
    await tester.pumpAndSettle();
    expect(bookmarked, isTrue);

    // 下一章按钮（底部进度胶囊中的下一章）
    await tester.tap(find.text('下一章').last);
    await tester.pumpAndSettle();
    expect(nextTapped, isTrue);

    // 打开目录侧卡可见解析出的章节，并通过侧卡关闭按钮关闭
    await tester.tap(find.byKey(const ValueKey('novel_reader_toc_btn')));
    await tester.pumpAndSettle();
    expect(find.byType(NovelExpressiveSheet), findsOneWidget);
    expect(find.text('序章'), findsOneWidget);
    expect(find.text('第二章'), findsOneWidget);
    await tester.tap(
      find.byKey(const ValueKey('novel_reader_sheet_close_btn')),
    );
    await tester.pumpAndSettle();
    expect(find.byType(NovelExpressiveSheet), findsNothing);

    // 打开排版与主题侧卡：验证 3 分页 + 7 种纸张预设 + 护眼绿切换 + 排版参数页 A+ 步进
    await tester.tap(find.byKey(const ValueKey('novel_reader_typography_btn')));
    await tester.pumpAndSettle();
    expect(find.text('外观主题'), findsOneWidget);
    expect(find.text('排版参数'), findsOneWidget);
    expect(find.text('朗读与辅助'), findsOneWidget);
    await tester.tap(find.text('护眼绿'));
    await tester.pumpAndSettle();
    expect(prefs.themePreset, NovelPaperPreset.eyeGreen);

    await tester.tap(find.text('排版参数'));
    await tester.pumpAndSettle();
    final beforeSize = prefs.fontSize;
    await tester.tap(find.text('A+'));
    await tester.pumpAndSettle();
    expect(prefs.fontSize, beforeSize + 1);

    await tester.tap(
      find.byKey(const ValueKey('novel_reader_sheet_close_btn')),
    );
    await tester.pumpAndSettle();

    // 开启句级朗读胶囊条
    await tester.tap(find.byKey(const ValueKey('novel_reader_tts_btn')));
    await tester.pumpAndSettle();
    expect(find.textContaining('朗读 · 第'), findsOneWidget);
    await tester.tap(find.byTooltip('关闭朗读'));
    await tester.pumpAndSettle();
    await _unmountReader(tester);
  });

  testWidgets('窄屏自动回落为底部 M3E Floating Toolbar', (tester) async {
    tester.view.physicalSize = const Size(420, 840);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: const OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:4004',
              title: '窄屏测试',
              contentText: '测试正文内容。',
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(NovelCompactFloatingToolbar), findsOneWidget);
    expect(find.byType(NovelFloatingSideRail), findsNothing);
    await _unmountReader(tester);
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
    await _unmountReader(tester);
  });

  testWidgets('进度条插图断点支持轨道刻度线单击直跳、预览跳转及长按快跳', (tester) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);

    final content =
        '${'前文段落内容。\n' * 25}[uploadedimage:img_1]\n${'中段正文内容。\n' * 25}[pixivimage:998877]\n${'尾声内容。\n' * 25}';

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:5005',
              title: '插图断点测试',
              contentText: content,
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final tick0 = find.byKey(const ValueKey('novel_reader_image_tick_0'));
    final tick1 = find.byKey(const ValueKey('novel_reader_image_tick_1'));
    expect(tick0, findsOneWidget);
    expect(tick1, findsOneWidget);

    // 单击轨道刻度线直接跳转，无需先展开预览
    await tester.tap(tick0);
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('novel_reader_image_preview_0')),
      findsNothing,
    );
    expect(find.text('已跳转到第 1 张插图'), findsOneWidget);

    final marker0 = find.byKey(const ValueKey('novel_reader_image_marker_0'));
    final marker1 = find.byKey(const ValueKey('novel_reader_image_marker_1'));
    expect(marker0, findsOneWidget);
    expect(marker1, findsOneWidget);

    await tester.tap(marker0);
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('novel_reader_image_preview_0')),
      findsOneWidget,
    );
    final jumpBtn = find.byKey(const ValueKey('novel_reader_image_jump_0'));
    expect(jumpBtn, findsOneWidget);

    await tester.tap(jumpBtn);
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('novel_reader_image_preview_0')),
      findsNothing,
    );
    expect(find.text('已跳转到第 1 张插图'), findsOneWidget);

    await tester.longPress(marker1);
    await tester.pumpAndSettle();
    expect(find.text('已跳转到第 2 张插图'), findsOneWidget);
    await _unmountReader(tester);
  });

  testWidgets('无 Rust 核心时左右分页与双页模式仍由 ReaderPage 统一承载且不报未加载', (tester) async {
    tester.view.physicalSize = const Size(420, 760);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final prefs = NovelReaderTypographyPreferences();
    prefs.setReadingMode(NovelReadingMode.paginated);
    addTearDown(prefs.dispose);

    final longText =
        '[chapter:第一章 分页回退]\n${'山重水复疑无路，柳暗花明又一村。夜航的灯火映照在水面上。\n' * 36}[newpage]\n[chapter:第二章 续篇]\n${'长风破浪会有时，直挂云帆济沧海。\n' * 12}';

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:6006',
              title: '分页回退测试',
              contentText: longText,
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Rust 小说核心未加载'), findsNothing);
    expect(find.byType(ReaderTextView), findsOneWidget);
    expect(find.byKey(const ValueKey('novel_reader_pages')), findsNothing);

    tester.view.physicalSize = const Size(1200, 800);
    prefs.setReadingMode(NovelReadingMode.dualPage);
    await tester.pumpAndSettle();
    expect(find.text('Rust 小说核心未加载'), findsNothing);
    expect(find.byType(ReaderTextView), findsOneWidget);
    expect(find.byKey(const ValueKey('novel_reader_pages')), findsNothing);
    await _unmountReader(tester);
  });

  testWidgets('全局 VenireShapeScope 驱动阅读器按钮形态并杜绝普通圆角矩形', (tester) async {
    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: VenireShapeScope(
          config: const VenireShapeConfig(
            morphEnabled: true,
            randomTrigger: VenireShapeRandomTrigger.fixed,
            fixedHeroPreset: VenireShapePreset.cookie12Sided,
          ),
          child: Scaffold(
            body: NovelReaderView(
              request: const OpenNovelRequest(
                sourceId: 'pixiv',
                uri: 'novel:7007',
                title: '全局形状测试',
                contentText: '正文内容测试。',
              ),
              preferences: prefs,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fab = find.byKey(const ValueKey('novel_reader_typography_btn'));
    expect(fab, findsOneWidget);
    expect(
      find.descendant(of: fab, matching: find.byType(ClipPath)),
      findsOneWidget,
    );
    await _unmountReader(tester);
  });

  testWidgets('九宫格点击区域配置、重置、朗读桥接与原版阅读设置同步', (tester) async {
    tester.view.physicalSize = const Size(1280, 820);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:8008',
              title: '九宫格测试小说',
              contentText: '[chapter:第一章]\n${'星海航行的第一句正文。第二句正文继续展开。\n' * 16}',
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // 1. 打开设置面板 -> 朗读与辅助，检查 9 宫格并把正中(4)绑定为朗读
    await tester.tap(find.byKey(const ValueKey('novel_reader_typography_btn')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('朗读与辅助'));
    await tester.pumpAndSettle();

    for (var i = 0; i < 9; i++) {
      expect(find.byKey(ValueKey('novel_tap_zone_$i')), findsOneWidget);
    }
    expect(prefs.isClickActionsDefault, isTrue);

    await tester.tap(find.byKey(const ValueKey('novel_tap_zone_4')));
    await tester.pumpAndSettle();
    expect(find.text('点击区域 · 正中'), findsOneWidget);
    await tester.tap(
      find.byKey(const ValueKey('novel_tap_action_option_toggleTts')),
    );
    await tester.pumpAndSettle();
    expect(prefs.clickActions[4], ReaderTapAction.toggleTts.code);
    expect(prefs.isClickActionsDefault, isFalse);
    expect(
      find.byKey(const ValueKey('novel_tap_grid_reset_btn')),
      findsOneWidget,
    );

    // 2. 验证原版阅读设置（繁简转换 & 正文加粗）
    await tester.tap(find.text('外观主题'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('简转繁'));
    await tester.pumpAndSettle();
    expect(prefs.chineseConvert, 1);

    await tester.tap(find.text('排版参数'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('正文加粗'),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.tap(find.text('正文加粗'));
    await tester.pumpAndSettle();
    expect(prefs.bodyBold, isTrue);

    // 3. 关闭设置面板并收起控制栏，点击正文正中触发九宫格 -> 桥接 Venire 朗读胶囊
    await tester.tap(
      find.byKey(const ValueKey('novel_reader_sheet_close_btn')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();
    expect(find.textContaining('朗读 · 第'), findsOneWidget);

    // 关闭朗读胶囊，点击左上角（仍为唤起菜单）重新显示控制栏后打开设置重置九宫格
    await tester.tap(find.byTooltip('关闭朗读'));
    await tester.pumpAndSettle();
    final readerRect = tester.getRect(find.byType(ReaderTextView));
    await tester.tapAt(readerRect.topLeft + const Offset(24, 24));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('novel_reader_typography_btn')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('朗读与辅助'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('novel_tap_grid_reset_btn')));
    await tester.pumpAndSettle();
    expect(prefs.isClickActionsDefault, isTrue);
    await _unmountReader(tester);
  });
}

Future<void> _unmountReader(WidgetTester tester) async {
  await tester.pumpWidget(const SizedBox());
  await tester.pump(const Duration(milliseconds: 1));
}
