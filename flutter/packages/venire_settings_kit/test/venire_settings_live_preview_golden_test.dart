@Tags(['golden'])
library;

import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';

const _strings = VenireLivePreviewStrings(show: 'Enable', hidden: 'Off', close: 'Close', more: 'Other scenes');

Future<void> _loadFont(String family, String file) async {
  final roots = [
    if (Platform.environment['FLUTTER_ROOT'] case final r?) r,
    '/opt/homebrew/share/flutter',
  ];
  File? f;
  for (final root in roots) {
    final c = File('$root/bin/cache/artifacts/material_fonts/$file');
    if (c.existsSync()) {
      f = c;
      break;
    }
  }
  if (f == null) return;
  final loader = FontLoader(family)
    ..addFont(Future.value(ByteData.sublistView(f.readAsBytesSync())));
  await loader.load();
}

// 测试环境默认不带字体：文字与图标会渲染成方块
Future<void> _loadRoboto() async {
  await _loadFont('Roboto', 'Roboto-Regular.ttf');
  await _loadFont('MaterialIcons', 'MaterialIcons-Regular.otf');
}

class _Harness extends StatefulWidget {
  const _Harness();
  @override
  State<_Harness> createState() => _HarnessState();
}

class _HarnessState extends State<_Harness> {
  final vis = <String, bool>{
    'footprint': true,
    'follow': true,
    'filter': true,
    'filter_rank': false,
    'filter_search': true,
  };

  VenireLivePreviewItem _item(String id, String label, {VenireLivePreviewPlacement placement = VenireLivePreviewPlacement.auto, Widget? editor}) =>
      VenireLivePreviewItem(
        id: id,
        label: label,
        visible: vis[id]!,
        placement: placement,
        onVisibleChanged: (v) => setState(() => vis[id] = v),
        editorBuilder: (_) => editor ?? const SizedBox.shrink(),
      );

  Widget _chip(String id, String text) => VenirePreviewTarget(
        id: id,
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: Chip(label: Text(text)),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return VenireSettingsLivePreview(
      strings: _strings,
      items: [
        _item('footprint', 'Record history'),
        _item('follow', 'Follow artist on bookmark',
            editor: SwitchListTile(
              dense: true,
              contentPadding: EdgeInsets.zero,
              title: const Text('Private follow by default'),
              value: false,
              onChanged: (_) {},
            )),
        _item('filter', 'Hide bookmarked (feed)'),
        _item('filter_rank', 'Hide bookmarked (rankings)'),
        _item('filter_search', 'Hide bookmarked (search)'),
      ],
      stageBuilder: (_) => Card(
        child: SizedBox(
          height: 220,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Browse sandbox', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(children: [
                  _chip('footprint', 'Footprint'),
                  _chip('follow', 'Follow'),
                  _chip('filter', 'Filter'),
                ]),
                const Spacer(),
                Container(height: 80, color: Colors.black12),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

Widget _app(double width) => MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(useMaterial3: true, fontFamily: 'Roboto', colorSchemeSeed: Colors.deepOrange),
      home: Scaffold(
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Center(child: SizedBox(width: width, child: const _Harness())),
        ),
      ),
    );

// flutter_test 默认把阴影画成实心黑边；截图需要真实阴影，且须在测试体内恢复
void _goldenTest(String name, WidgetTesterCallback body) {
  testWidgets(name, (tester) async {
    debugDisableShadows = false;
    try {
      await body(tester);
    } finally {
      debugDisableShadows = true;
    }
  });
}

void main() {
  setUpAll(_loadRoboto);

  _goldenTest('golden: 宽屏 auto，引线卡片（画面中不出现的项）', (tester) async {
    tester.view.physicalSize = const Size(1280, 720);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app(1200));
    await tester.pumpAndSettle();
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/live_preview_wide_callout.png'));
  });

  _goldenTest('golden: 宽屏 auto，点元素原地气泡', (tester) async {
    tester.view.physicalSize = const Size(1280, 720);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app(1200));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Follow'));
    await tester.pumpAndSettle();
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/live_preview_wide_popover.png'));
  });

  _goldenTest('golden: 窄屏 360dp，原地展开 + 编号列表', (tester) async {
    tester.view.physicalSize = const Size(392, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app(360));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Follow'));
    await tester.pumpAndSettle();
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/live_preview_narrow_360.png'));
  });
}
