// ignore_for_file: deprecated_member_use
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' as mui;
import 'package:otoban_browser/otoban_browser.dart';
import 'package:ptilo_flutter/features/detail/ptilo_detail_and_workspace_views.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_browser_bubble.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_browser.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_models.dart';
import 'package:ptilo_flutter/features/web_media/ptilo_web_media_work_mapper.dart';
import 'package:ptilo_flutter/i18n/strings.g.dart' as ptilo_i18n;
import 'package:ptilo_flutter/workspace/ptilo_workspace_controller.dart';
import 'package:venire_browser/browser_strings.dart';
import 'package:venire_browser/src/venire_browser_icons.dart';
import 'package:venire_browser/venire_browser.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';
import 'package:zephyr/config/global/theme_shape.dart';
import 'package:zephyr/i18n/strings.g.dart' as rossi_i18n;
import 'package:zephyr/workspace/cubit/workspace_cubit.dart';
import 'package:zephyr/workspace/model/workspace_board_layout.dart';
import 'package:zephyr/workspace/model/workspace_layout_config.dart';
import 'package:zephyr/workspace/registry/workspace_ids.dart';
import 'package:zephyr/workspace/widgets/containers/embedded_browser_lane.dart';
import 'package:zephyr/workspace/widgets/swimlane/swimlane_column.dart';

const _fontFamily = 'PreviewCJK';

String? get _screenshotDir {
  final raw = Platform.environment['BROWSER_SCREENSHOT_DIR'];
  if (raw == null || raw.trim().isEmpty) return null;
  return raw.trim();
}

Future<void> _loadFonts() async {
  final fontCandidates = [
    '/Users/glow/Base/Code/Freya/Venire/flutter/packages/venire_assets/asset/fonts/LXGWWenKaiLite-Regular.ttf',
    '../../flutter/packages/venire_assets/asset/fonts/LXGWWenKaiLite-Regular.ttf',
    'flutter/packages/venire_assets/asset/fonts/LXGWWenKaiLite-Regular.ttf',
    '/System/Library/Fonts/Hiragino Sans GB.ttc',
  ];
  for (final path in fontCandidates) {
    final file = File(path);
    if (file.existsSync()) {
      final bytes = file.readAsBytesSync();
      await ui.loadFontFromList(bytes, fontFamily: _fontFamily);
      await ui.loadFontFromList(bytes, fontFamily: 'Roboto');
      break;
    }
  }
  final iconCandidates = [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/opt/homebrew/Caskroom/flutter/3.47.4/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ];
  for (final path in iconCandidates) {
    final file = File(path);
    if (file.existsSync()) {
      final bytes = file.readAsBytesSync();
      await ui.loadFontFromList(bytes, fontFamily: 'MaterialIcons');
      break;
    }
  }
}

ThemeData _buildTheme({Brightness brightness = Brightness.light}) {
  final base = VenireTheme.build(
    brightness: brightness,
    preset: VenirePalettePreset.fuyunjian,
  );
  final typography = Typography.material2021();
  final baseText = brightness == Brightness.dark
      ? typography.white
      : typography.black;
  return base.copyWith(
    textTheme: baseText
        .merge(base.textTheme)
        .apply(
          fontFamily: _fontFamily,
          fontFamilyFallback: const [_fontFamily],
        ),
  );
}

Future<void> _capture(
  WidgetTester tester,
  GlobalKey boundaryKey,
  String filename,
) async {
  final outDir = _screenshotDir;
  if (outDir == null) return;
  await tester.runAsync(() async {
    final boundary =
        boundaryKey.currentContext!.findRenderObject()!
            as RenderRepaintBoundary;
    final image = await boundary.toImage(pixelRatio: 2.0);
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    await Directory(outDir).create(recursive: true);
    await File('$outDir/$filename').writeAsBytes(data!.buffer.asUint8List());
    image.dispose();
  });
}

Widget _mockWebPage({
  required String hostBadge,
  required OtobanBrowserTab tab,
}) {
  final urlText = tab.url?.toString() ?? 'about:blank';
  final title = tab.displayTitle.isEmpty ? urlText : tab.displayTitle;
  return LayoutBuilder(
    builder: (context, constraints) {
      final scheme = Theme.of(context).colorScheme;
      final tt = Theme.of(context).textTheme;
      final compact = constraints.maxWidth < 460;
      return Container(
        color: scheme.surfaceContainerLowest,
        padding: EdgeInsets.all(compact ? 12 : 20),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: scheme.primaryContainer.withValues(alpha: 0.45),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: scheme.primary.withValues(alpha: 0.25),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: scheme.primary,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            hostBadge,
                            style: tt.labelSmall?.copyWith(
                              color: scheme.onPrimary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            '视口宽 ${constraints.maxWidth.round()}px × ${constraints.maxHeight.round()}px',
                            style: tt.labelMedium?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      title,
                      style: tt.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      urlText,
                      style: tt.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  for (var i = 1; i <= (compact ? 2 : 4); i++)
                    Container(
                      width: compact ? double.infinity : 190,
                      height: 110,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: scheme.outlineVariant),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Icon(
                            i.isEven
                                ? Icons.videocam_outlined
                                : Icons.image_outlined,
                            color: scheme.primary,
                          ),
                          Text(
                            i.isEven ? '页面视频卡片 #$i' : '页面插画卡片 #$i',
                            style: tt.titleSmall,
                          ),
                          Text(
                            'WebView 模拟页面内容',
                            style: tt.bodySmall?.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      );
    },
  );
}

final class _VisualPtiloLauncher implements PtiloWebMediaBrowserLauncher {
  _VisualPtiloLauncher({
    required this.onRequestExit,
    this.hostBadge = 'Ptilo 气泡',
  });

  final VoidCallback onRequestExit;
  final String hostBadge;

  @override
  Widget buildBrowser({
    required Uri initialUrl,
    required ValueChanged<PtiloWebMediaScanResult> onMediaSelected,
    Widget? toolbarTrailing,
  }) => VenireBrowser(
    initialUrl: initialUrl,
    onRequestExitBrowser: onRequestExit,
    toolbarTrailing: toolbarTrailing,
    onSendToReader: (selection) =>
        onMediaSelected(ptiloBrowserSelection(selection)),
    webViewBuilder: (_, tab, _) => _mockWebPage(hostBadge: hostBadge, tab: tab),
  );
}

Widget _appShell({
  required GlobalKey boundaryKey,
  required Widget child,
  ThemeData? theme,
}) {
  final effectiveTheme = theme ?? _buildTheme();
  return ptilo_i18n.TranslationProvider(
    child: rossi_i18n.TranslationProvider(
      child: RepaintBoundary(
        key: boundaryKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          locale: const Locale('zh', 'CN'),
          supportedLocales: const [Locale('zh', 'CN'), Locale('en', 'US')],
          localizationsDelegates: GlobalMaterialLocalizations.delegates,
          theme: effectiveTheme,
          home: mui.MaterialUiCompatibilityBridge(
            child: mui.Material(
              type: mui.MaterialType.transparency,
              child: ThemeShapeScope(
                radius: kDefaultPanelRadius,
                child: VenireResponsiveContainer(child: child),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

OtobanMediaScanResult _sampleScanResult(Uri pageUri) => OtobanMediaScanResult(
  pageUri: pageUri,
  pageTitle: '第 12 话 · 画集与视频花絮',
  referer: pageUri,
  headers: {'Referer': pageUri.toString(), 'User-Agent': 'OtobanAudit/1.0'},
  items: [
    OtobanMediaItem(
      uri: Uri.parse('https://img.example.test/01.jpg'),
      type: OtobanMediaType.image,
      pageUri: pageUri,
      pageTitle: '第 12 话 · 画集与视频花絮',
      width: 1440,
      height: 2048,
      label: '封面原图 01.jpg',
    ),
    OtobanMediaItem(
      uri: Uri.parse('https://cdn.example.test/clip.mp4'),
      type: OtobanMediaType.video,
      pageUri: pageUri,
      pageTitle: '第 12 话 · 画集与视频花絮',
      poster: Uri.parse('https://img.example.test/poster.jpg'),
      width: 1920,
      height: 1080,
      durationSeconds: 48,
      mimeType: 'video/mp4',
      label: '花絮直链视频 clip.mp4',
    ),
  ],
  rejected: const [
    OtobanRejectedMedia(
      type: OtobanMediaType.video,
      reason: OtobanRejectedMediaReason.blobUrl,
      rawSource: 'blob:https://example.test/stream-1',
      label: '主播放器 (blob:)',
    ),
    OtobanRejectedMedia(
      type: OtobanMediaType.video,
      reason: OtobanRejectedMediaReason.drmEncrypted,
      rawSource: 'https://drm.example.test/protected.mp4',
      label: '加密正片 (DRM)',
    ),
  ],
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    await _loadFonts();
    ptilo_i18n.LocaleSettings.setLocaleSync(ptilo_i18n.AppLocale.zhCn);
    rossi_i18n.LocaleSettings.setLocaleSync(rossi_i18n.AppLocale.zhCn);
  });

  testWidgets('capture standalone OtobanBrowser desktop + mobile views', (
    tester,
  ) async {
    final boundary = GlobalKey();
    final page1 = Uri.parse('https://gallery.example.org/works/1042');
    final page2 = Uri.parse('https://news.example.org/articles/fushi-otoban');
    final page3 = Uri.parse('https://video.example.org/watch/v=demo');

    // 1. Desktop 1280x800 with sidebar open and 3 tabs
    tester.view.physicalSize = const Size(1280, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final desktopCtrl = OtobanBrowserController(
      preferences: OtobanBrowserPreferences(
        tabStyle: OtobanTabStyle.sidebar,
        sidebarOpen: true,
      ),
      mediaScanRunner: (tab) async => _sampleScanResult(tab.url ?? page1),
    );
    desktopCtrl
        .openTab(page1)
        .update(title: '画廊作品 #1042 · 原画集', canGoBack: true, canGoForward: true);
    desktopCtrl.openTab(page2, activate: false).update(title: 'Otoban 浏览器设计笔记');
    desktopCtrl.openTab(page3, activate: false).update(title: '演示视频播放页');
    addTearDown(desktopCtrl.dispose);

    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: Builder(
          builder: (context) => OtobanBrowser(
            controller: desktopCtrl,
            strings: browserStrings(context),
            initialUrl: page1,
            incognitoAvailable: false,
            enableNetworkImages: false,
            iconBuilder: buildVenireBrowserIcon,
            onSendToReader: (c) => c.release(),
            webViewBuilder: (_, tab, _) => _mockWebPage(
              hostBadge:
                  desktopCtrl.preferences.tabStyle == OtobanTabStyle.topStrip
                  ? '独立桌面 · 顶部标签栏模式'
                  : '独立桌面 · 侧边栏模式',
              tab: tab,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '01_standalone_desktop_sidebar_1280x800.png',
    );
    expect(tester.takeException(), isNull);

    // 2. Desktop topStrip mode
    desktopCtrl.preferences.update(tabStyle: OtobanTabStyle.topStrip);
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '02_standalone_desktop_topstrip_1280x800.png',
    );
    expect(tester.takeException(), isNull);

    // 3. Mobile 390x844 standalone
    tester.view.physicalSize = const Size(390, 844);
    final mobileCtrl = OtobanBrowserController(
      mediaScanRunner: (tab) async => _sampleScanResult(tab.url ?? page1),
    );
    mobileCtrl.openTab(page1).update(title: '移动端浏览页 · 画集', canGoBack: true);
    mobileCtrl.openTab(page2, activate: false).update(title: '第二页标签');
    addTearDown(mobileCtrl.dispose);

    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: Builder(
          builder: (context) => OtobanBrowser(
            controller: mobileCtrl,
            strings: browserStrings(context),
            initialUrl: page1,
            incognitoAvailable: false,
            enableNetworkImages: false,
            iconBuilder: buildVenireBrowserIcon,
            onSendToReader: (c) => c.release(),
            webViewBuilder: (_, tab, _) =>
                _mockWebPage(hostBadge: '独立移动端 390×844', tab: tab),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '03_standalone_mobile_390x844.png');
    expect(tester.takeException(), isNull);

    // 4. Open mobile media picker sheet (showing blob/DRM rejection + multi-select)
    await tester.tap(find.byKey(const ValueKey('otoban_scan_media_button')));
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '04_standalone_mobile_media_picker_390x844.png',
    );
    expect(tester.takeException(), isNull);

    // Tear down the mobile MaterialApp (with open modal sheet) before tablet capture.
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();

    // 4b. Tablet 720x900 standalone (medium layout + overlay drawer + topStrip toggle)
    tester.view.physicalSize = const Size(720, 900);
    final tabletCtrl = OtobanBrowserController(
      preferences: OtobanBrowserPreferences(tabStyle: OtobanTabStyle.sidebar),
      mediaScanRunner: (tab) async => _sampleScanResult(tab.url ?? page1),
    );
    tabletCtrl
        .openTab(page1)
        .update(title: '平板浏览页 · 画集 #1042', canGoBack: true, canGoForward: true);
    tabletCtrl.openTab(page2, activate: false).update(title: '平板侧边栏标签 #2');
    addTearDown(tabletCtrl.dispose);

    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: Builder(
          builder: (context) => OtobanBrowser(
            controller: tabletCtrl,
            strings: browserStrings(context),
            initialUrl: page1,
            incognitoAvailable: false,
            enableNetworkImages: false,
            iconBuilder: buildVenireBrowserIcon,
            onSendToReader: (c) => c.release(),
            webViewBuilder: (_, tab, _) =>
                _mockWebPage(hostBadge: '平板中等宽度 720×900', tab: tab),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '14_standalone_tablet_720x900.png');
    await tester.tap(
      find.byKey(const ValueKey('otoban_sidebar_toggle_button')),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '15_standalone_tablet_drawer_720x900.png');
    await tester.tap(
      find.byKey(const ValueKey('otoban_sidebar_switch_to_top_tabs')),
    );
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '16_standalone_tablet_topstrip_720x900.png',
    );
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });

  testWidgets('capture Rossi desktop swimlane and mobile views', (
    tester,
  ) async {
    final boundary = GlobalKey();
    final workspace = WorkspaceCubit();
    addTearDown(workspace.close);
    workspace.setPanelVisible(
      WorkspacePanelId.browser,
      true,
      preserveOrder: true,
    );
    workspace.setActivePanel(LaneId.right, WorkspacePanelId.browser);
    workspace.activateLane(LaneId.right);

    Widget buildRossiDesktop({required double rightLaneWidth}) {
      const leftWidth = 280.0;
      return BlocProvider.value(
        value: workspace,
        child: mui.Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(8),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  width: leftWidth,
                  child: SwimlaneColumn(
                    laneId: LaneId.left,
                    config: const LaneConfig(
                      width: leftWidth,
                      minWidth: 220,
                      maxWidth: 600,
                      title: '书架与收藏',
                    ),
                    resolvedWidth: leftWidth,
                    viewportWidth: 1440,
                    isSolo: false,
                    isActive: false,
                    panelSide: WorkspacePanelSide.left,
                    onToggleCollapse: () {},
                    onToggleSolo: () {},
                    child: const Center(child: Text('左泳道 · 书架占位')),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SwimlaneColumn(
                    laneId: LaneId.reader,
                    config: const LaneConfig(
                      width: 600,
                      widthRatio: 0.45,
                      minWidth: 260,
                      maxWidth: 1200,
                      title: '阅读器',
                    ),
                    resolvedWidth: 1440 - 16 - leftWidth - rightLaneWidth - 16,
                    viewportWidth: 1440,
                    isSolo: false,
                    isActive: false,
                    onToggleCollapse: () {},
                    onToggleSolo: () {},
                    child: const Center(child: Text('中央阅读器泳道')),
                  ),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  width: rightLaneWidth,
                  child: SwimlaneColumn(
                    laneId: LaneId.right,
                    config: LaneConfig(
                      width: rightLaneWidth,
                      minWidth: 280,
                      maxWidth: 1400,
                      title: '发现与工具',
                    ),
                    resolvedWidth: rightLaneWidth,
                    viewportWidth: 1440,
                    isSolo: false,
                    isActive: true,
                    panelSide: WorkspacePanelSide.right,
                    onToggleCollapse: () {},
                    onToggleSolo: () {},
                    child: EmbeddedBrowserLane(
                      webViewBuilder: (_, tab, _) => _mockWebPage(
                        hostBadge: 'Rossi 右泳道 (${rightLaneWidth.toInt()}px)',
                        tab: tab,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    // 5. Rossi desktop default right lane width (360px)
    tester.view.physicalSize = const Size(1440, 900);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    workspace.browserNavigation.value = (
      url: Uri.parse('https://rossi.example.test/gallery/1'),
      id: Object(),
    );

    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: buildRossiDesktop(rightLaneWidth: 360),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '05_rossi_desktop_swimlane_360w.png');
    expect(tester.takeException(), isNull);

    // 6. Rossi desktop widened right lane (680px)
    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: buildRossiDesktop(rightLaneWidth: 680),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '06_rossi_desktop_swimlane_680w.png');
    expect(tester.takeException(), isNull);

    // 7. Rossi mobile pushed page (from WorkspaceMobileHomePage globe button)
    tester.view.physicalSize = const Size(390, 844);
    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: Builder(
          builder: (context) => Scaffold(
            body: VenireBrowser(
              initialUrl: Uri.parse('https://rossi-mobile.example.test/home'),
              onSendToReader: (c) => c.release(),
              webViewBuilder: (_, tab, _) =>
                  _mockWebPage(hostBadge: 'Rossi 移动端路由页', tab: tab),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '07_rossi_mobile_route_390x844.png');
    expect(tester.takeException(), isNull);

    // 8. Rossi touch paged lane mode (390x844)
    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: BlocProvider.value(
          value: workspace,
          child: mui.Scaffold(
            body: SafeArea(
              child: SwimlaneColumn(
                laneId: LaneId.right,
                config: const LaneConfig(
                  width: 390,
                  minWidth: 280,
                  maxWidth: 1400,
                  title: '发现与工具',
                ),
                resolvedWidth: 390,
                viewportWidth: 390,
                isSolo: false,
                isActive: true,
                panelSide: WorkspacePanelSide.right,
                onSelectPage: (_) {},
                onToggleCollapse: () {},
                onToggleSolo: () {},
                child: EmbeddedBrowserLane(
                  webViewBuilder: (_, tab, _) =>
                      _mockWebPage(hostBadge: 'Rossi 触屏分页泳道', tab: tab),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '08_rossi_mobile_paged_lane_390x844.png');
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });

  testWidgets('capture Ptilo desktop and mobile bubble views', (tester) async {
    final boundary = GlobalKey();
    final ptilo = PtiloWorkspaceController();
    addTearDown(() {
      PtiloWebMediaWorkRegistry.instance.clearForTest();
      ptilo.dispose();
    });

    Widget buildPtiloStage({required bool isPhone}) {
      return Scaffold(
        body: Stack(
          fit: StackFit.expand,
          children: [
            Container(
              color: Colors.grey.shade100,
              padding: const EdgeInsets.all(24),
              child: const Align(
                alignment: Alignment.topLeft,
                child: Text('Ptilo 主界面（底层信息流）'),
              ),
            ),
            ListenableBuilder(
              listenable: ptilo.bubbles,
              builder: (_, _) => WorkspaceFloatingStage(
                controller: ptilo.bubbles,
                isPhone: isPhone,
                child: PtiloBubbleWorkspaceHost(
                  controller: ptilo,
                  onOpenDetail: (_) {},
                ),
              ),
            ),
          ],
        ),
      );
    }

    // 9. Ptilo Desktop Floating Bubble (1280x800)
    tester.view.physicalSize = const Size(1280, 800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      _appShell(boundaryKey: boundary, child: buildPtiloStage(isPhone: false)),
    );
    final ctxDesktop = tester.element(find.byType(PtiloBubbleWorkspaceHost));
    openPtiloBrowserBubble(
      ctxDesktop,
      ptilo.bubbles,
      initialUrl: Uri.parse('https://ptilo.example.test/illusts/9981'),
      launcher: _VisualPtiloLauncher(
        hostBadge: 'Ptilo 桌面悬浮气泡',
        onRequestExit: () {
          final id = ptilo.bubbles.selectedWorkspaceId;
          if (id != null) ptilo.bubbles.dismissWorkspace(id);
        },
      ),
    );
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '09_ptilo_desktop_floating_bubble_1280x800.png',
    );
    expect(tester.takeException(), isNull);

    // 10. Ptilo Desktop Fullscreen Bubble (1280x800)
    ptilo.bubbles.setWindowMode(WorkspaceWindowMode.fullscreen);
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '10_ptilo_desktop_fullscreen_bubble_1280x800.png',
    );
    expect(tester.takeException(), isNull);

    // 11. Ptilo Mobile Floating Bubble (390x844)
    tester.view.physicalSize = const Size(390, 844);
    final mobilePtilo = PtiloWorkspaceController();
    addTearDown(mobilePtilo.dispose);
    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: Scaffold(
          body: Stack(
            fit: StackFit.expand,
            children: [
              Container(
                color: Colors.grey.shade100,
                padding: const EdgeInsets.all(24),
                child: const Align(
                  alignment: Alignment.topLeft,
                  child: Text('Ptilo 移动端主界面'),
                ),
              ),
              ListenableBuilder(
                listenable: mobilePtilo.bubbles,
                builder: (_, _) => WorkspaceFloatingStage(
                  controller: mobilePtilo.bubbles,
                  isPhone: true,
                  child: PtiloBubbleWorkspaceHost(
                    controller: mobilePtilo,
                    onOpenDetail: (_) {},
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    final ctxMobile = tester.element(find.byType(PtiloBubbleWorkspaceHost));
    openPtiloBrowserBubble(
      ctxMobile,
      mobilePtilo.bubbles,
      initialUrl: Uri.parse('https://ptilo.example.test/illusts/9981'),
      launcher: _VisualPtiloLauncher(
        hostBadge: 'Ptilo 移动端气泡',
        onRequestExit: () {
          final id = mobilePtilo.bubbles.selectedWorkspaceId;
          if (id != null) mobilePtilo.bubbles.dismissWorkspace(id);
        },
      ),
    );
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '11_ptilo_mobile_floating_bubble_390x844.png',
    );
    expect(tester.takeException(), isNull);

    // 12. Ptilo Mobile Fullscreen Bubble (390x844)
    mobilePtilo.bubbles.setWindowMode(WorkspaceWindowMode.fullscreen);
    await tester.pumpAndSettle();
    await _capture(
      tester,
      boundary,
      '12_ptilo_mobile_fullscreen_bubble_390x844.png',
    );
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });

  testWidgets('capture dual-host coexistence (Rossi lane + Ptilo bubble)', (
    tester,
  ) async {
    final boundary = GlobalKey();
    tester.view.physicalSize = const Size(1600, 900);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final rossi = WorkspaceCubit();
    final ptilo = PtiloWorkspaceController();
    addTearDown(() {
      PtiloWebMediaWorkRegistry.instance.clearForTest();
      rossi.close();
      ptilo.dispose();
    });

    rossi.setPanelVisible(WorkspacePanelId.browser, true, preserveOrder: true);
    rossi.setActivePanel(LaneId.right, WorkspacePanelId.browser);
    rossi.activateLane(LaneId.right);
    rossi.browserNavigation.value = (
      url: Uri.parse('https://rossi-host.example.test/chapter/1'),
      id: Object(),
    );

    await tester.pumpWidget(
      _appShell(
        boundaryKey: boundary,
        child: BlocProvider.value(
          value: rossi,
          child: mui.Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    width: 440,
                    child: SwimlaneColumn(
                      laneId: LaneId.right,
                      config: const LaneConfig(
                        width: 440,
                        minWidth: 280,
                        maxWidth: 1400,
                        title: 'Rossi 浏览器泳道',
                      ),
                      resolvedWidth: 440,
                      viewportWidth: 1600,
                      isSolo: false,
                      isActive: true,
                      panelSide: WorkspacePanelSide.right,
                      onToggleCollapse: () {},
                      onToggleSolo: () {},
                      child: EmbeddedBrowserLane(
                        webViewBuilder: (_, tab, _) =>
                            _mockWebPage(hostBadge: 'Rossi 泳道实例', tab: tab),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ListenableBuilder(
                      listenable: ptilo.bubbles,
                      builder: (_, _) => WorkspaceFloatingStage(
                        controller: ptilo.bubbles,
                        isPhone: false,
                        child: PtiloBubbleWorkspaceHost(
                          controller: ptilo,
                          onOpenDetail: (_) {},
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    final ptiloCtx = tester.element(find.byType(PtiloBubbleWorkspaceHost));
    openPtiloBrowserBubble(
      ptiloCtx,
      ptilo.bubbles,
      initialUrl: Uri.parse('https://ptilo-host.example.test/gallery/88'),
      launcher: _VisualPtiloLauncher(
        hostBadge: 'Ptilo 悬浮气泡实例',
        onRequestExit: () {
          final id = ptilo.bubbles.selectedWorkspaceId;
          if (id != null) ptilo.bubbles.dismissWorkspace(id);
        },
      ),
    );
    await tester.pumpAndSettle();
    await _capture(tester, boundary, '13_dual_host_coexistence_1600x900.png');
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });
}
