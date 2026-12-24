import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Future<void> _loadFonts() async {
  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader('VenireGoldenCJK')
      ..addFont(
        Future<ByteData>.value(
          ByteData.sublistView(cjkFile.readAsBytesSync()),
        ),
      );
    await loader.load();
  }
  final iconFile = File(
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  );
  if (iconFile.existsSync()) {
    final loader = FontLoader('MaterialIcons')
      ..addFont(
        Future<ByteData>.value(
          ByteData.sublistView(iconFile.readAsBytesSync()),
        ),
      );
    await loader.load();
  }
}

Widget _mockCover(List<Color> colors, IconData icon) {
  return DecoratedBox(
    decoration: BoxDecoration(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: colors,
      ),
    ),
    child: Center(
      child: Icon(icon, size: 48, color: Colors.white.withValues(alpha: 0.78)),
    ),
  );
}

Widget _buildShowcase(Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: const Color(0xFF5D7A44),
    brightness: brightness,
  );
  final theme = ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    fontFamily: 'VenireGoldenCJK',
  );

  const entityMeta = [
    (VenireEntityShape.album, '专辑 / 图包', 'Bun'),
    (VenireEntityShape.itemOrCreator, '单图 / 创作者', 'Circle'),
    (VenireEntityShape.activeOrPlaying, '活跃 / 播放中', 'Triangle'),
    (VenireEntityShape.collectionOrPool, '收藏夹 / 标签池', 'Ghostish'),
    (VenireEntityShape.honorScoreSelected, '荣誉 / 选中态', 'Cookie12'),
    (VenireEntityShape.destructiveClear, '破坏性清除', 'Cookie9'),
  ];

  return MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: theme,
    home: Scaffold(
      backgroundColor: isDark ? const Color(0xFF0A0C0E) : scheme.surface,
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Left: Entity Semantic Shapes + Rank Hero + Rank SubCards
            SizedBox(
              width: 560,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    '实体语义形状体系（tokens.entity_shapes）',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      for (var i = 0; i < entityMeta.length; i++)
                        Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox(
                              width: 56,
                              height: 56,
                              child: DecoratedBox(
                                decoration: ShapeDecoration(
                                  color: i == 5
                                      ? scheme.errorContainer
                                      : i == 4
                                      ? scheme.primary
                                      : scheme.primaryContainer,
                                  shape: entityMeta[i].$1.toShapeBorder(),
                                ),
                                child: Center(
                                  child: Text(
                                    i == 4 ? '1' : '${i + 1}',
                                    style: TextStyle(
                                      color: i == 5
                                          ? scheme.onErrorContainer
                                          : i == 4
                                          ? scheme.onPrimary
                                          : scheme.onPrimaryContainer,
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              entityMeta[i].$2,
                              style: theme.textTheme.labelSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              entityMeta[i].$3,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  VenireCoverTintedBentoCard(
                    variant: VenireCoverTintedBentoVariant.rankHero,
                    coverSeedColor: const Color(0xFF4CAF50),
                    rankBadgeText: '1',
                    durationBadgeText: '05:06',
                    title: '《万家一巷》第一回｜一根面，三百里',
                    subtitle: '令狐本狐ovo',
                    metrics: const [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.play_circle_outline_rounded),
                          SizedBox(width: 4),
                          Text('373.2万'),
                        ],
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.thumb_up_alt_outlined),
                          SizedBox(width: 4),
                          Text('33.2万'),
                        ],
                      ),
                    ],
                    cover: _mockCover(
                      const [Color(0xFF2B6E8C), Color(0xFFE08B49)],
                      Icons.auto_stories_rounded,
                    ),
                    onTap: () {},
                  ),
                ],
              ),
            ),
            const SizedBox(width: 24),
            // Right: Dual Tinted SubCards + Feed Bento Card with Glyph Connected Action Bar
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: VenireCoverTintedBentoCard(
                          variant: VenireCoverTintedBentoVariant.rankSubCard,
                          coverSeedColor: const Color(0xFFB55D74),
                          rankBadgeText: '2',
                          durationBadgeText: '04:39',
                          title: '封面取色染色次卡（玫瑰粉种子）',
                          subtitle: '创作者甲',
                          cover: _mockCover(
                            const [Color(0xFF8C3B56), Color(0xFFD68AA2)],
                            Icons.brush_rounded,
                          ),
                          onTap: () {},
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: VenireCoverTintedBentoCard(
                          variant: VenireCoverTintedBentoVariant.rankSubCard,
                          coverSeedColor: const Color(0xFFE5811C),
                          rankBadgeText: '3',
                          durationBadgeText: '01:27',
                          title: '封面取色染色次卡（琥珀橙种子）',
                          subtitle: '创作者乙',
                          cover: _mockCover(
                            const [Color(0xFFB35E1E), Color(0xFFF0B27A)],
                            Icons.palette_rounded,
                          ),
                          onTap: () {},
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  VenireCoverTintedBentoCard(
                    variant: VenireCoverTintedBentoVariant.feedBentoCard,
                    coverSeedColor: const Color(0xFF2E6F5E),
                    durationBadgeText: '07:46',
                    authorHeader: Row(
                      children: [
                        SizedBox(
                          width: 32,
                          height: 32,
                          child: DecoratedBox(
                            decoration: ShapeDecoration(
                              color: scheme.primaryContainer,
                              shape: VenireEntityShape.itemOrCreator
                                  .toShapeBorder(),
                            ),
                            child: Icon(
                              Icons.person_rounded,
                              size: 18,
                              color: scheme.onPrimaryContainer,
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Venire 设计实验室',
                              style: theme.textTheme.labelLarge?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            Text(
                              '33分钟前 · 投稿了新作品',
                              style: theme.textTheme.labelSmall,
                            ),
                          ],
                        ),
                      ],
                    ),
                    title: '信息流 Bento 卡片：底部自动收束为带 Glyph 图标的 Connected 互动条',
                    cover: _mockCover(
                      const [Color(0xFF1F4E5F), Color(0xFF79A8A9)],
                      Icons.grid_view_rounded,
                    ),
                    actions: [
                      VenireCoverTintedBentoAction(
                        icon: const GlyphIcon(AppGlyphs.export, size: 15),
                        label: '转发',
                        onPressed: () {},
                      ),
                      VenireCoverTintedBentoAction(
                        icon: const GlyphIcon(AppGlyphs.listAdd, size: 15),
                        label: '收藏 4',
                        onPressed: () {},
                      ),
                      VenireCoverTintedBentoAction(
                        icon: const GlyphIcon(AppGlyphs.checkCircle, size: 15),
                        label: '赞 27',
                        selected: true,
                        onPressed: () {},
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

void main() {
  setUpAll(_loadFonts);

  testWidgets('render entity shapes + cover tinted bento light', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1360, 920);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(_buildShowcase(Brightness.light));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile(
        '../../../../docs/parity/screenshots/tactile_expressive/entity_shapes_tinted_bento_light.png',
      ),
    );
  });

  testWidgets('render entity shapes + cover tinted bento dark', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1360, 920);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(_buildShowcase(Brightness.dark));
    await tester.pumpAndSettle();

    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile(
        '../../../../docs/parity/screenshots/tactile_expressive/entity_shapes_tinted_bento_dark.png',
      ),
    );
  });
}
