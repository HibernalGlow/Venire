import 'package:audio_service_platform_interface/audio_service_platform_interface.dart';
import 'package:night_reader/core/playback/tts_service.dart';
import 'package:night_reader/core/playback/audio_focus.dart';
import 'package:audio_session/audio_session.dart';

import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:night_reader/features/reader/text_view/reader_text_view.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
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
              contentText: '[chapter:序章]\n第一段正文，包含关键词星海。\n[newpage]\n[chapter:第二章]\n第二段正文，再次出现星海。',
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

    // 朗读按钮走内核系统 TTS（flutter_tts）
    final ttsCalls = _mockFlutterTts();
    await tester.tap(find.byKey(const ValueKey('novel_reader_tts_btn')));
    await tester.pumpAndSettle();
    for (var i = 0; i < 20 && !ttsCalls.contains('speak'); i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    expect(ttsCalls, contains('speak'));
    expect(find.textContaining('朗读 · 第'), findsNothing);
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
    await tester.tap(tick1);
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('novel_reader_image_preview_1')),
      findsNothing,
    );
    expect(find.text('已跳转到第 2 张插图'), findsOneWidget);

    ScaffoldMessenger.of(tester.element(tick0)).hideCurrentSnackBar();
    await tester.pumpAndSettle();

    // 长按轨道刻度线固定插图预览浮卡，再点击「跳转」按钮跳转
    await tester.longPress(tick0);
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

    // 2. 验证原版阅读设置（繁简转换 & 正文加粗）——先展开对应聚焦折叠分组
    await tester.tap(find.text('外观主题'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('版面、字体与繁简'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('简转繁'));
    await tester.pumpAndSettle();
    expect(prefs.chineseConvert, 1);

    await tester.tap(find.text('排版参数'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('版心、缩进与标点'));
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
    final ttsCalls = _mockFlutterTts();
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();
    expect(ttsCalls, contains('speak'));

    // 点击左上角（仍为唤起菜单）重新显示控制栏后打开设置重置九宫格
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

  testWidgets('进度条 M3ESlider 继承宿主 Theme 配色而非回退默认紫色', (tester) async {
    final prefs = NovelReaderTypographyPreferences();
    addTearDown(prefs.dispose);
    final emeraldScheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFF006D3B),
    );

    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(colorScheme: emeraldScheme, useMaterial3: true),
        home: Scaffold(
          body: NovelReaderView(
            request: const OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:9001',
              title: '主题继承测试',
              contentText: '正文内容测试。',
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final sliderContext = tester.element(find.byType(M3ESlider));
    final sliderTheme = Theme.of(sliderContext).colorScheme;
    expect(sliderTheme.primary.toARGB32(), emeraldScheme.primary.toARGB32());
    expect(
      find.ancestor(
        of: find.byType(M3ESlider),
        matching: find.byType(VenireExpressiveThemeBridge),
      ),
      findsOneWidget,
    );
    await _unmountReader(tester);
  });

  testWidgets('九宫格左右绑定翻页与跨章在双页模式下正常触发', (tester) async {
    tester.view.physicalSize = const Size(1000, 760);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final prefs = NovelReaderTypographyPreferences()
      ..setReadingMode(NovelReadingMode.dualPage)
      ..setClickAction(3, ReaderTapAction.prevPage.code)
      ..setClickAction(5, ReaderTapAction.nextPage.code)
      ..setClickAction(1, ReaderTapAction.prevChapter.code)
      ..setClickAction(7, ReaderTapAction.nextChapter.code);
    addTearDown(prefs.dispose);

    var prevChapterCalls = 0;
    var nextChapterCalls = 0;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NovelReaderView(
            request: OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:9002',
              title: '九宫格双页翻页测试',
              contentText: '[chapter:第一章]\n短章测试内容。',
              onOpenPrevChapter: () => prevChapterCalls++,
              onOpenNextChapter: () => nextChapterCalls++,
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // 第一次点击正文关闭控制栏
    await tester.tap(find.byType(ReaderTextView));
    await tester.pumpAndSettle();

    final rect = tester.getRect(find.byType(ReaderTextView));
    // 点击九宫格右中 (col=2, row=1) -> nextPage -> 边界触发下一章
    await tester.tapAt(Offset(rect.right - 32, rect.center.dy));
    await tester.pumpAndSettle();
    expect(nextChapterCalls, 1);

    // 点击九宫格左中 (col=0, row=1) -> prevPage -> 边界触发上一章
    await tester.tapAt(Offset(rect.left + 32, rect.center.dy));
    await tester.pumpAndSettle();
    expect(prevChapterCalls, 1);

    // 点击九宫格上中 (col=1, row=0) -> prevChapter
    await tester.tapAt(Offset(rect.center.dx, rect.top + 32));
    await tester.pumpAndSettle();
    expect(prevChapterCalls, 2);

    // 点击九宫格下中 (col=1, row=2) -> nextChapter
    await tester.tapAt(Offset(rect.center.dx, rect.bottom - 32));
    await tester.pumpAndSettle();
    expect(nextChapterCalls, 2);

    await _unmountReader(tester);
  });

  testWidgets('内核 TTS 联动悬浮控制条、语速同步与嵌入模式错误提示', (tester) async {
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
            request: const OpenNovelRequest(
              sourceId: 'pixiv',
              uri: 'novel:9003',
              title: 'TTS 联动测试',
              contentText: '[chapter:第一章]\n第一句朗读测试。第二句朗读测试。',
            ),
            preferences: prefs,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    var speakResult = 1;
    final ttsCalls = _mockFlutterTts(speakResultProvider: () => speakResult);

    // 1. 启动朗读：触发 speak 并展示 Expressive TTS 悬浮控制条
    await tester.tap(find.byKey(const ValueKey('novel_reader_tts_btn')));
    await tester.pumpAndSettle();
    for (var i = 0; i < 20 && !ttsCalls.contains('speak'); i++) {
      await tester.pump(const Duration(milliseconds: 50));
    }
    expect(ttsCalls, contains('speak'));
    expect(find.byType(NovelTtsFloatingPill), findsOneWidget);
    expect(find.text('正在朗读'), findsOneWidget);

    // 2. 切换倍速同步到内核 TTS
    await tester.tap(find.text('1.00x'));
    await tester.pumpAndSettle();
    expect(prefs.ttsSpeed, closeTo(1.25, 0.01));
    expect(ttsCalls, contains('setSpeechRate'));

    // 3. 暂停与关闭朗读
    await tester.tap(find.text('暂停'));
    await tester.pumpAndSettle();
    expect(find.text('朗读已暂停'), findsOneWidget);

    await tester.tap(find.byTooltip('关闭朗读'));
    await tester.pumpAndSettle();
    expect(find.byType(NovelTtsFloatingPill), findsNothing);

    // 4. 引擎播报失败时，嵌入模式通过 SnackBar 提示错误而非静默吞掉
    speakResult = 0;
    await tester.tap(find.byKey(const ValueKey('novel_reader_tts_btn')));
    await tester.pumpAndSettle();
    for (var i = 0; i < 20 && find.byType(SnackBar).evaluate().isEmpty; i++) {
      await tester.pump(const Duration(milliseconds: 50));
    }
    expect(find.byType(SnackBar), findsOneWidget);

    await _unmountReader(tester);
  });
}

class _ReadyAudioPlatform extends AudioServicePlatform {
  @override
  void setHandlerCallbacks(AudioHandlerCallbacks callbacks) {}
  @override
  Future<void> configure(ConfigureRequest request) async {}
  @override
  Future<void> setState(SetStateRequest request) async {}
  @override
  Future<void> setMediaItem(SetMediaItemRequest request) async {}
  @override
  Future<void> setQueue(SetQueueRequest request) async {}
}

class _GrantingAudioSession implements AudioFocusPlatform {
  @override
  Future<bool> activate() async => true;
  @override
  Future<void> deactivate() async {}
  @override
  Stream<AudioInterruptionEvent> get interruptions => const Stream.empty();
  @override
  Stream<void> get becomingNoisy => const Stream.empty();
}

/// 拦截内核 flutter_tts 通道，返回收到的方法名。
List<String> _mockFlutterTts({int Function()? speakResultProvider}) {
  final calls = <String>[];
  const channel = MethodChannel('flutter_tts');
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  messenger.setMockMethodCallHandler(channel, (call) async {
    calls.add(call.method);
    switch (call.method) {
      case 'getLanguages':
        return <String>['zh-CN'];
      case 'getEngines' || 'getVoices':
        return <Object>[];
      case 'speak':
        return speakResultProvider?.call() ?? 1;
    }
    return 1;
  });
  const pathChannel = MethodChannel('plugins.flutter.io/path_provider');
  messenger.setMockMethodCallHandler(
    pathChannel,
    (call) async => Directory.systemTemp.path,
  );
  // 测试环境没有 audio_session：换成总是给焦点的假会话（同内核测试）。
  // 测试环境没有 audio_service：换成马上开好的媒体工作阶段（同内核测试）。
  AudioServicePlatform.instance = _ReadyAudioPlatform();
  TTSService().audioFocus = AudioFocus(platform: _GrantingAudioSession());
  TTSService.debugEngineReplyWait = const Duration(milliseconds: 200);
  addTearDown(() {
    TTSService.debugEngineReplyWait = null;
    messenger.setMockMethodCallHandler(channel, null);
    messenger.setMockMethodCallHandler(pathChannel, null);
  });
  return calls;
}

Future<void> _unmountReader(WidgetTester tester) async {
  await tester.pumpWidget(const SizedBox());
  await tester.pump(const Duration(milliseconds: 1));
}
