import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_profile_page.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

class _FakeCatalog implements CreatorCatalogCapability {
  _FakeCatalog() {
    _favController.add(_favorites);
  }

  final _favController = StreamController<Set<CreatorRef>>.broadcast();
  final Set<CreatorRef> _favorites = {
    const CreatorRef(providerId: 'pawchive', service: 'fanbox', creatorId: '1'),
  };

  static final List<MediaWork> works = [
    MediaWork(
      id: 'w1',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.imageGallery,
      title: '冬季限定角色设定集',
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
      title: '厚涂上色全流程延时录屏',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['timelapse'],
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
      kind: MediaWorkKind.imageGallery,
      title: '笔刷合集与分镜草稿归档',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['psd'],
      aspectRatio: 0.92,
      pageCount: 6,
      publishedAt: DateTime(2026, 11, 29),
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
    postCount: 3,
    tags: const [
      SourceCreatorTag(tag: 'character_design', postCount: 2),
      SourceCreatorTag(tag: 'timelapse', postCount: 1),
    ],
  );

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => CreatorWorksPage(
    items: offset == 0 ? works : const [],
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

  void dispose() => _favController.close();
}

Future<_FakeCatalog> _pumpProfile(
  WidgetTester tester, {
  void Function(List<MediaWork> works)? onDownload,
}) async {
  await tester.binding.setSurfaceSize(const Size(1280, 900));
  addTearDown(() => tester.binding.setSurfaceSize(null));

  final catalog = _FakeCatalog();
  addTearDown(catalog.dispose);
  await tester.pumpWidget(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: const ExpressiveThemePack().buildTheme(
        preset: VenirePalettePreset.ptiloSage,
        brightness: Brightness.light,
      ),
      home: VenireMotionScope(
        tier: VenireMotionTier.off,
        child: CreatorProfilePage(
          catalog: catalog,
          creator: const CreatorRef(
            providerId: 'pawchive',
            service: 'fanbox',
            creatorId: '1',
          ),
          initialName: 'Anna Anon',
          persistWorkspaceConfig: false,
          onOpenWork: (_, _, _) {},
          onOpenLink: (_) {},
          onDownloadWorks: onDownload == null
              ? null
              : (_, works) => onDownload(works),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return catalog;
}

void main() {
  testWidgets('collection filter narrows the grid and exposes active chips', (
    tester,
  ) async {
    await _pumpProfile(tester);

    expect(find.byKey(const ValueKey('w1')), findsOneWidget);
    expect(find.byKey(const ValueKey('w2')), findsOneWidget);
    expect(find.byKey(const ValueKey('w3')), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('creator_profile_collection_filter')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('creator_collection_filter_sheet')), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('creator_tag_filter_timelapse')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('creator_collection_filter_apply_btn')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('w2')), findsOneWidget);
    expect(find.byKey(const ValueKey('w1')), findsNothing);
    expect(find.byKey(const ValueKey('w3')), findsNothing);
    expect(find.byKey(const ValueKey('creator_collection_chip_tag')), findsOneWidget);
    expect(find.text('1 / 3'), findsOneWidget);
  });

  testWidgets('clearing the filter chip restores every work', (tester) async {
    await _pumpProfile(tester);

    await tester.tap(find.byKey(const ValueKey('creator_profile_collection_filter')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('creator_tag_filter_timelapse')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('creator_collection_filter_apply_btn')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('w1')), findsNothing);

    await tester.tap(find.byKey(const ValueKey('creator_collection_chip_tag')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('w1')), findsOneWidget);
    expect(find.byKey(const ValueKey('w2')), findsOneWidget);
    expect(find.byKey(const ValueKey('w3')), findsOneWidget);
  });

  testWidgets('multi-select only downloads works that pass the filter', (
    tester,
  ) async {
    List<MediaWork>? downloaded;
    await _pumpProfile(tester, onDownload: (works) => downloaded = works);

    await tester.tap(find.byKey(const ValueKey('creator_profile_collection_filter')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('含视频'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('creator_collection_filter_apply_btn')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('w1')), findsNothing);

    await tester.tap(find.byKey(const ValueKey('creator_profile_select_mode')));
    await tester.pumpAndSettle();
    expect(find.text('已选 0 项'), findsOneWidget);

    await tester.tap(find.byTooltip('全选当前列表'));
    await tester.pumpAndSettle();
    expect(find.text('已选 1 项'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('creator_profile_bulk_download')));
    await tester.pumpAndSettle();

    expect(downloaded, isNotNull);
    expect(downloaded!.map((w) => w.id), ['w2']);
  });
}
