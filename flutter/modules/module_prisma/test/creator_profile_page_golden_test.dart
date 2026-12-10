import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_profile_page.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

const _goldenFontFamily = 'VenireGoldenCJK';
bool _fontsLoaded = false;

Future<void> _ensureGoldenFontsLoaded() async {
  if (_fontsLoaded) return;
  _fontsLoaded = true;

  final cjkFile = File('/System/Library/Fonts/Hiragino Sans GB.ttc');
  if (cjkFile.existsSync()) {
    final loader = FontLoader(_goldenFontFamily);
    final bytes = await cjkFile.readAsBytes();
    loader.addFont(Future.value(ByteData.sublistView(bytes)));
    await loader.load();
  }

  const iconCandidates = [
    '/opt/homebrew/share/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    '/Users/glow/.local/share/mise/installs/flutter/3.44.8/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
  ];
  for (final path in iconCandidates) {
    final f = File(path);
    if (f.existsSync()) {
      final iconLoader = FontLoader('MaterialIcons');
      final bytes = await f.readAsBytes();
      iconLoader.addFont(Future.value(ByteData.sublistView(bytes)));
      await iconLoader.load();
      break;
    }
  }
}

class _FakeProfileCatalog implements CreatorCatalogCapability {
  _FakeProfileCatalog() {
    _favController.add(_favorites);
  }

  final _favController = StreamController<Set<CreatorRef>>.broadcast();
  final Set<CreatorRef> _favorites = {
    const CreatorRef(providerId: 'pawchive', service: 'fanbox', creatorId: '1'),
  };

  static final List<MediaWork> _sampleWorks = [
    MediaWork(
      id: 'w1',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.imageGallery,
      title: '2026 冬季限定角色设定集（含差分 18P）',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['character_design', 'winter'],
      aspectRatio: 0.78,
      pageCount: 18,
      publishedAt: DateTime(2026, 12, 8),
    ),
    MediaWork(
      id: 'w2',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.audioVideo,
      title: '厚涂上色全流程延时录屏 4K',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['timelapse', 'painting'],
      aspectRatio: 1.35,
      publishedAt: DateTime(2026, 12, 6),
      attachments: const [
        CreatorPostAttachment(
          name: 'timelapse_4k.mp4',
          url: 'pawchive://media/timelapse_4k.mp4',
          kind: 'video',
        ),
      ],
    ),
    MediaWork(
      id: 'w3',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.singleImage,
      title: '12 月更新排期与赞助者问答公告',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['notice'],
      description: '本月预计更新三套完整角色立绘与两段 4K 绘画过程视频，PSD 工程文件会同步打包在附件区，感谢大家支持！',
      publishedAt: DateTime(2026, 12, 3),
    ),
    MediaWork(
      id: 'w4',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.imageGallery,
      title: '笔刷合集与分镜草稿归档（PSD + ZIP）',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['psd', 'brushes'],
      aspectRatio: 0.92,
      pageCount: 6,
      publishedAt: DateTime(2026, 11, 29),
      attachments: const [
        CreatorPostAttachment(
          name: 'brushes_v4.zip',
          url: 'pawchive://media/brushes_v4.zip',
          kind: 'archive',
        ),
        CreatorPostAttachment(
          name: 'draft_pack.psd',
          url: 'pawchive://media/draft_pack.psd',
          kind: 'file',
        ),
      ],
    ),
  ];

  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async => CreatorPage(items: const [], page: query.page, hasMore: false);

  @override
  Future<List<CreatorSummary>> recommendedCreators() async => const [];

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async => CreatorProfile(
    ref: ref,
    name: 'Anna Anon',
    url: 'pawchive://creator/1',
    postCount: 57568,
    updatedAt: DateTime(2026, 12, 8),
    tags: const [
      SourceCreatorTag(tag: 'original', postCount: 120),
      SourceCreatorTag(tag: 'character_design', postCount: 84),
      SourceCreatorTag(tag: 'timelapse', postCount: 36),
    ],
    links: const [
      SourceCreatorLink(id: 'l1', service: 'patreon', name: 'Anna Anon'),
      SourceCreatorLink(id: 'l2', service: 'gumroad', name: 'Anna Studio'),
    ],
    announcements: [
      SourceCreatorAnnouncement(
        service: 'fanbox',
        userId: '1',
        content: '12 月冬季新作合集已开始连载，附带高分辨率原图与分层 PSD。',
        addedAt: DateTime(2026, 12, 7),
      ),
    ],
  );

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => CreatorWorksPage(
    items: offset == 0 ? _sampleWorks : const [],
    offset: offset,
    hasMore: false,
  );

  @override
  Future<void> toggleFavorite(CreatorRef ref) async {
    if (!_favorites.remove(ref)) _favorites.add(ref);
    _favController.add(Set<CreatorRef>.of(_favorites));
  }

  @override
  Stream<Set<CreatorRef>> watchFavorites() async* {
    yield Set<CreatorRef>.of(_favorites);
    yield* _favController.stream;
  }

  void dispose() {
    _favController.close();
  }
}

ThemeData _withGoldenFont(ThemeData base) => base.copyWith(
  splashFactory: InkRipple.splashFactory,
  textTheme: base.textTheme.apply(fontFamily: _goldenFontFamily),
  primaryTextTheme: base.primaryTextTheme.apply(fontFamily: _goldenFontFamily),
);

Future<void> _settle(WidgetTester tester, {int frames = 8}) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

void main() {
  setUpAll(_ensureGoldenFontsLoaded);

  testWidgets('CreatorProfilePage visual goldens across themes', (
    tester,
  ) async {
    const desktopSize = Size(1280, 780);
    tester.view.physicalSize = desktopSize;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final catalog = _FakeProfileCatalog();
    addTearDown(catalog.dispose);
    const ref = CreatorRef(
      providerId: 'pawchive',
      service: 'fanbox',
      creatorId: '1',
    );

    Widget buildProfileHarness(ThemeData theme) => MediaQuery(
      data: const MediaQueryData(size: desktopSize),
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: _withGoldenFont(theme),
        home: VenireMotionScope(
          tier: VenireMotionTier.off,
          child: CreatorProfilePage(
            catalog: catalog,
            creator: ref,
            initialName: 'Anna Anon',
            persistWorkspaceConfig: false,
            onOpenWork: (_, _, _) {},
            onOpenLink: (_) {},
            onDownloadWorks: (_, _) {},
          ),
        ),
      ),
    );

    // 1. Expressive Light Desktop
    final expressiveLight = const ExpressiveThemePack().buildTheme(
      preset: VenirePalettePreset.ptiloSage,
      brightness: Brightness.light,
    );
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_profile_expressive_light'),
        child: buildProfileHarness(expressiveLight),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile(
        'goldens/creator_profile_01_expressive_light_desktop.png',
      ),
    );

    // 2. EnergyUI Dark Desktop
    final energyDark = const EnergyThemePack().buildTheme(
      preset: VenirePalettePreset.ptiloSage,
      brightness: Brightness.dark,
    );
    await tester.pumpWidget(
      KeyedSubtree(
        key: const ValueKey('golden_profile_energy_dark'),
        child: buildProfileHarness(energyDark),
      ),
    );
    await _settle(tester);
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/creator_profile_02_energy_dark_desktop.png'),
    );
  });
}
