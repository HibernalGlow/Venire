import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _fontFamily = 'PingFang SC';
const _outDir =
    '/Users/glow/Base/Code/Freya/Venire/docs/parity/screenshots/inline_bento_detail';

Future<void> _loadFonts() async {
  for (final path in const [
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Light.ttc',
    '/System/Library/Fonts/Hiragino Sans GB.ttc',
  ]) {
    final f = File(path);
    if (f.existsSync()) {
      final bytes = f.readAsBytesSync();
      final loader = FontLoader(_fontFamily)
        ..addFont(Future.value(ByteData.sublistView(bytes)));
      await loader.load();
      break;
    }
  }
  const iconPath =
      '/opt/homebrew/Caskroom/flutter/3.47.4/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf';
  final iconFile = File(iconPath);
  if (iconFile.existsSync()) {
    final bytes = iconFile.readAsBytesSync();
    final loader = FontLoader('MaterialIcons')
      ..addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }
}

ThemeData _theme() {
  final base = VenireTheme.build(
    brightness: Brightness.dark,
    preset: VenirePalettePreset.fuyunjian,
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: _fontFamily),
  );
}

Future<void> _savePng(
  WidgetTester tester,
  GlobalKey key,
  String filename,
) async {
  await tester.runAsync(() async {
    final boundary =
        key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
    final image = await boundary.toImage(pixelRatio: 2.0);
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    final dir = Directory(_outDir);
    if (!dir.existsSync()) dir.createSync(recursive: true);
    File('$_outDir/$filename').writeAsBytesSync(data!.buffer.asUint8List());
  });
}

Widget _banner(BuildContext context, String label, {bool highlight = false}) {
  final scheme = Theme.of(context).colorScheme;
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
    decoration: ShapeDecoration(
      color: highlight ? scheme.primaryContainer : scheme.surfaceContainerHighest,
      shape: const StadiumBorder(),
    ),
    child: Text(
      label,
      style: Theme.of(context).textTheme.labelLarge?.copyWith(
        color: highlight ? scheme.onPrimaryContainer : scheme.onSurfaceVariant,
        fontWeight: FontWeight.w800,
      ),
    ),
  );
}

/// 改动前：Rossi 展墙原版手搓原地展开容器（平铺 surfaceContainerHigh + 裸标题 + ActionChip）
Widget _buildLegacyRossiComicInline(BuildContext context) {
  final theme = Theme.of(context);
  final scheme = theme.colorScheme;
  return Material(
    color: scheme.surfaceContainerHigh,
    borderRadius: BorderRadius.circular(28),
    clipBehavior: Clip.antiAlias,
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text('作品与操作', style: theme.textTheme.titleMedium),
              ),
              IconButton(onPressed: () {}, icon: const Icon(Icons.close_rounded)),
            ],
          ),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.menu_book_rounded),
                label: const Text('继续阅读 · 第 12 话'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.cloud_download_outlined),
                label: const Text('下载'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.star_rounded),
                label: const Text('已收藏'),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.notifications_none_rounded),
                label: const Text('追更'),
              ),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('刷新信息'),
              ),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.cloud_outlined),
                label: const Text('云端收藏'),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                flex: 3,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '标签',
                      style: theme.textTheme.labelLarge?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        ActionChip(
                          label: const Text('白面鸮'),
                          avatar: const Icon(Icons.favorite_rounded, size: 16),
                          backgroundColor: scheme.secondaryContainer,
                          shape: const StadiumBorder(),
                          side: BorderSide.none,
                          onPressed: () {},
                        ),
                        ActionChip(
                          label: const Text('明日方舟'),
                          avatar: const Text('#'),
                          backgroundColor: scheme.tertiaryContainer,
                          shape: const StadiumBorder(),
                          side: BorderSide.none,
                          onPressed: () {},
                        ),
                        ActionChip(
                          label: const Text('全彩画集'),
                          backgroundColor: scheme.surfaceContainerLow,
                          shape: const StadiumBorder(),
                          side: BorderSide.none,
                          onPressed: () {},
                        ),
                        ActionChip(
                          label: const Text('C105'),
                          backgroundColor: scheme.surfaceContainerLow,
                          shape: const StadiumBorder(),
                          side: BorderSide.none,
                          onPressed: () {},
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      '收录音律联觉与冬日巡礼系列未公开线稿、分镜草图与完稿插画，共 64 页高分辨率扫描版本。',
                      style: theme.textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 20),
              Expanded(
                flex: 2,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('画面预览', style: theme.textTheme.titleMedium),
                    const SizedBox(height: 8),
                    Container(
                      height: 170,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        gradient: LinearGradient(
                          colors: [
                            scheme.primaryContainer,
                            scheme.tertiaryContainer,
                          ],
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text('预览页 1 / 4', style: theme.textTheme.titleSmall),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('共 8 话', style: theme.textTheme.titleMedium),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.arrow_downward_rounded, size: 16),
                label: const Text('倒序'),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: Card.filled(
                  margin: EdgeInsets.zero,
                  child: const Padding(
                    padding: EdgeInsets.all(10),
                    child: Text('第 1 话 · 冬日来信'),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Card.filled(
                  margin: EdgeInsets.zero,
                  child: const Padding(
                    padding: EdgeInsets.all(10),
                    child: Text('第 2 话 · 抚云间'),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Center(
            child: FilledButton.tonalIcon(
              onPressed: () {},
              icon: const Icon(Icons.keyboard_arrow_up_rounded),
              label: const Text('收起详情'),
            ),
          ),
        ],
      ),
    ),
  );
}

/// 改动后：统一 VenireBentoDetailSurface（与 Ptilo 共用非对称超椭圆 Bento 卡、区块头、标签胶囊、收起胶囊）
Widget _buildUnifiedRossiComicInline(BuildContext context) {
  final theme = Theme.of(context);
  final scheme = theme.colorScheme;
  return VenireBentoDetailSurface(
    mode: VenireBentoDetailMode.inline,
    title: '作品与操作',
    onClose: () {},
    showBottomCollapse: true,
    collapseLabel: '收起详情',
    splitBreakpoint: 520,
    heroModule: DetailBentoSurface(
      variant: DetailBentoVariant.hero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.menu_book_rounded),
                label: const Text('继续阅读 · 第 12 话'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.cloud_download_outlined),
                label: const Text('下载'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.star_rounded),
                label: const Text('已收藏'),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.notifications_none_rounded),
                label: const Text('追更'),
              ),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('刷新信息'),
              ),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.cloud_outlined),
                label: const Text('云端收藏'),
              ),
            ],
          ),
        ],
      ),
    ),
    primaryModules: [
      VenireBentoDetailModuleCard(
        variant: DetailBentoVariant.tags,
        title: '作品标签',
        countText: '4',
        child: Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            VenireDetailTagChip(
              label: '白面鸮',
              tone: VenireDetailTagTone.accent,
              leadingIcon: Icons.favorite_rounded,
              onTap: () {},
            ),
            VenireDetailTagChip(
              label: '明日方舟',
              tone: VenireDetailTagTone.favorite,
              prefixText: '#',
              onTap: () {},
            ),
            VenireDetailTagChip(
              label: '全彩画集',
              prefixText: '#',
              onTap: () {},
            ),
            VenireDetailTagChip(
              label: 'C105',
              prefixText: '#',
              onTap: () {},
            ),
          ],
        ),
      ),
      DetailBentoSurface(
        variant: DetailBentoVariant.stats,
        child: Text(
          '收录音律联觉与冬日巡礼系列未公开线稿、分镜草图与完稿插画，共 64 页高分辨率扫描版本。',
          style: theme.textTheme.bodyMedium,
        ),
      ),
    ],
    secondaryModules: [
      VenireBentoDetailModuleCard(
        variant: DetailBentoVariant.gallery,
        title: '画面预览',
        countText: '4',
        trailing: [
          DetailMiniPill(
            label: '加载更多',
            leadingIcon: Icons.add_rounded,
            highlighted: true,
            onTap: () {},
          ),
        ],
        child: Container(
          height: 170,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            gradient: LinearGradient(
              colors: [scheme.primaryContainer, scheme.tertiaryContainer],
            ),
          ),
          alignment: Alignment.center,
          child: Text('预览页 1 / 4', style: theme.textTheme.titleSmall),
        ),
      ),
    ],
    fullWidthModules: [
      VenireBentoDetailModuleCard(
        variant: DetailBentoVariant.extension,
        title: '共 8 话',
        trailing: [
          DetailMiniPill(
            label: '倒序',
            leadingIcon: Icons.arrow_downward_rounded,
            onTap: () {},
          ),
        ],
        child: Row(
          children: [
            Expanded(
              child: Card.filled(
                margin: EdgeInsets.zero,
                child: const Padding(
                  padding: EdgeInsets.all(10),
                  child: Text('第 1 话 · 冬日来信'),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Card.filled(
                margin: EdgeInsets.zero,
                child: const Padding(
                  padding: EdgeInsets.all(10),
                  child: Text('第 2 话 · 抚云间'),
                ),
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

/// 改动前：文件管理器原版手搓原地展开
Widget _buildLegacyFileManagerInline(BuildContext context) {
  final theme = Theme.of(context);
  final scheme = theme.colorScheme;
  return Material(
    color: scheme.surfaceContainerHigh,
    borderRadius: BorderRadius.circular(28),
    clipBehavior: Clip.antiAlias,
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Arknights_Artbooks_2026',
                  style: theme.textTheme.titleLarge,
                ),
              ),
              IconButton(onPressed: () {}, icon: const Icon(Icons.close_rounded)),
            ],
          ),
          Text(
            '/Volumes/BOX/Comics/Arknights_Artbooks_2026',
            style: theme.textTheme.bodySmall,
          ),
          const SizedBox(height: 6),
          Text('24 项 · 1.82 GB', style: theme.textTheme.labelLarge),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.folder_outlined),
                label: const Text('进入文件夹'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.star_rounded),
                label: const Text('取消收藏'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                style: FilledButton.styleFrom(foregroundColor: scheme.error),
                icon: const Icon(Icons.delete_outline_rounded),
                label: const Text('移至废纸篓'),
              ),
              FilterChip(
                label: const Text('内部缩略图'),
                selected: false,
                onSelected: (_) {},
              ),
              TextButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.keyboard_arrow_up_rounded),
                label: const Text('收起子项'),
              ),
            ],
          ),
          const Divider(height: 24),
          const ListTile(
            dense: true,
            leading: Icon(Icons.keyboard_arrow_down_rounded),
            title: Text('Vol_01_Fuyunjian'),
          ),
          const Padding(
            padding: EdgeInsets.only(left: 20),
            child: ListTile(
              dense: true,
              leading: Icon(Icons.description_outlined, size: 18),
              title: Text('cover_01.cbz'),
            ),
          ),
          const ListTile(
            dense: true,
            leading: Icon(Icons.chevron_right_rounded),
            title: Text('Vol_02_Endfield'),
          ),
        ],
      ),
    ),
  );
}

/// 改动后：文件管理器适配统一 VenireBentoDetailSurface
Widget _buildUnifiedFileManagerInline(BuildContext context) {
  final theme = Theme.of(context);
  final scheme = theme.colorScheme;
  return VenireBentoDetailSurface(
    mode: VenireBentoDetailMode.inline,
    headerLeading: Container(
      width: 34,
      height: 34,
      decoration: BoxDecoration(
        color: scheme.primaryContainer,
        borderRadius: BorderRadius.circular(10),
      ),
      alignment: Alignment.center,
      child: Icon(
        Icons.folder_outlined,
        size: 18,
        color: scheme.onPrimaryContainer,
      ),
    ),
    title: 'Arknights_Artbooks_2026',
    headerTrailing: const [
      DetailMiniPill(label: '24 项 · 1.82 GB', highlighted: true),
    ],
    onClose: () {},
    heroModule: DetailBentoSurface(
      variant: DetailBentoVariant.hero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            '/Volumes/BOX/Comics/Arknights_Artbooks_2026',
            style: theme.textTheme.bodySmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.folder_outlined),
                label: const Text('进入文件夹'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                icon: const Icon(Icons.star_rounded),
                label: const Text('取消收藏'),
              ),
              FilledButton.tonalIcon(
                onPressed: () {},
                style: FilledButton.styleFrom(foregroundColor: scheme.error),
                icon: const Icon(Icons.delete_outline_rounded),
                label: const Text('移至废纸篓'),
              ),
            ],
          ),
        ],
      ),
    ),
    fullWidthModules: [
      VenireBentoDetailModuleCard(
        variant: DetailBentoVariant.extension,
        title: 'Arknights_Artbooks_2026',
        countText: '3',
        trailing: [
          DetailMiniPill(
            label: '内部缩略图',
            leadingIcon: Icons.view_list_rounded,
            onTap: () {},
          ),
          DetailMiniPill(
            label: '收起子项',
            trailingIcon: Icons.keyboard_arrow_up_rounded,
            highlighted: true,
            onTap: () {},
          ),
        ],
        child: const Column(
          children: [
            ListTile(
              dense: true,
              leading: Icon(Icons.keyboard_arrow_down_rounded),
              title: Text('Vol_01_Fuyunjian'),
            ),
            Padding(
              padding: EdgeInsets.only(left: 20),
              child: ListTile(
                dense: true,
                leading: Icon(Icons.description_outlined, size: 18),
                title: Text('cover_01.cbz'),
              ),
            ),
            ListTile(
              dense: true,
              leading: Icon(Icons.chevron_right_rounded),
              title: Text('Vol_02_Endfield'),
            ),
          ],
        ),
      ),
    ],
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(_loadFonts);

  testWidgets('capture Rossi comic inline BEFORE vs AFTER comparison', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1480, 760);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final key = GlobalKey();
    final theme = _theme();

    await tester.pumpWidget(
      MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: theme,
        home: Scaffold(
          backgroundColor: theme.colorScheme.surface,
          body: RepaintBoundary(
            key: key,
            child: Container(
              color: theme.colorScheme.surface,
              padding: const EdgeInsets.all(20),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Builder(
                      builder: (context) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _banner(context, 'BEFORE · Rossi 原版展墙原地展开'),
                          const SizedBox(height: 12),
                          _buildLegacyRossiComicInline(context),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 20),
                  Expanded(
                    child: Builder(
                      builder: (context) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _banner(
                            context,
                            'AFTER · 统一 VenireBentoDetailSurface（对齐 Ptilo Bento）',
                            highlight: true,
                          ),
                          const SizedBox(height: 12),
                          _buildUnifiedRossiComicInline(context),
                        ],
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
    await tester.pumpAndSettle();
    await _savePng(tester, key, 'rossi_comic_inline_before_vs_after.png');
    expect(tester.takeException(), isNull);
  });

  testWidgets('capture File Manager inline BEFORE vs AFTER comparison', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1480, 620);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final key = GlobalKey();
    final theme = _theme();

    await tester.pumpWidget(
      MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: theme,
        home: Scaffold(
          backgroundColor: theme.colorScheme.surface,
          body: RepaintBoundary(
            key: key,
            child: Container(
              color: theme.colorScheme.surface,
              padding: const EdgeInsets.all(20),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Builder(
                      builder: (context) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _banner(context, 'BEFORE · 文件管理器原版原地展开'),
                          const SizedBox(height: 12),
                          _buildLegacyFileManagerInline(context),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 20),
                  Expanded(
                    child: Builder(
                      builder: (context) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _banner(
                            context,
                            'AFTER · 文件管理器适配 VenireBentoDetailSurface',
                            highlight: true,
                          ),
                          const SizedBox(height: 12),
                          _buildUnifiedFileManagerInline(context),
                        ],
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
    await tester.pumpAndSettle();
    await _savePng(tester, key, 'rossi_file_manager_inline_before_vs_after.png');
    expect(tester.takeException(), isNull);
  });
}
