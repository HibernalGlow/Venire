import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_list_page.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

class _FakeCatalog
    implements CreatorCatalogCapability, CreatorWorkSearchCapability {
  _FakeCatalog();

  final List<String> calls = [];
  final List<CreatorArchiveService> workServices = [];

  static const _ref = CreatorRef(
    providerId: 'pawchive',
    service: 'fanbox',
    creatorId: '1',
  );

  static final List<MediaWork> works = [
    MediaWork(
      id: 'w1',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.imageGallery,
      title: 'Anna 冬季设定集',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['winter'],
      aspectRatio: 0.8,
      pageCount: 18,
      publishedAt: DateTime(2026, 12, 8),
      creatorService: CreatorArchiveService.fanbox,
    ),
    MediaWork(
      id: 'w2',
      sourceId: 'pawchive',
      sourceDisplayName: 'Pawchive',
      category: ContentSourceCategory.creatorArchive,
      kind: MediaWorkKind.audioVideo,
      title: 'Anna 上色录屏',
      artistId: '1',
      artistName: 'Anna Anon',
      tags: const ['timelapse'],
      aspectRatio: 1.3,
      publishedAt: DateTime(2026, 12, 6),
      creatorService: CreatorArchiveService.fanbox,
      attachments: const [
        CreatorPostAttachment(
          name: 'clip.mp4',
          url: 'pawchive://media/clip.mp4',
          kind: 'video',
        ),
      ],
    ),
  ];

  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async {
    calls.add('creators:${query.query}:${query.service.name}');
    return CreatorPage(
      items: const [
        CreatorSummary(ref: _ref, name: 'Anna Anon', postCount: 42),
      ],
      page: query.page,
      hasMore: false,
    );
  }

  @override
  Future<List<CreatorSummary>> recommendedCreators() async => const [];

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async =>
      CreatorProfile(ref: ref, name: 'Anna Anon');

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => CreatorWorksPage(items: const [], offset: offset, hasMore: false);

  @override
  Stream<Set<CreatorRef>> watchFavorites() => Stream.value(const {});

  @override
  Future<void> toggleFavorite(CreatorRef ref) async {}

  @override
  Future<CreatorWorksPage> searchWorks({
    required String query,
    CreatorArchiveService service = CreatorArchiveService.all,
    int page = 1,
    int limit = 30,
  }) async {
    calls.add('works:$query:$page');
    workServices.add(service);
    return CreatorWorksPage(items: works, offset: 0, hasMore: false);
  }
}

Future<void> _pumpCatalog(
  WidgetTester tester,
  _FakeCatalog catalog,
  List<MediaWork> opened,
) async {
  await tester.binding.setSurfaceSize(const Size(1280, 900));
  addTearDown(() => tester.binding.setSurfaceSize(null));
  await tester.pumpWidget(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: const ExpressiveThemePack().buildTheme(
        preset: VenirePalettePreset.ptiloSage,
        brightness: Brightness.light,
      ),
      home: VenireMotionScope(
        tier: VenireMotionTier.off,
        child: CreatorListPage(
          catalog: catalog,
          onOpenCreator: (_, _) {},
          onOpenWork: (_, work, _) => opened.add(work),
          persistWorkspaceConfig: false,
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> _search(WidgetTester tester, String text) async {
  await tester.enterText(find.byType(TextField), text);
  await tester.testTextInput.receiveAction(TextInputAction.search);
  await tester.pumpAndSettle();
  // 让 300ms 防抖计时器也跑完，确认不会重复请求。
  await tester.pump(const Duration(milliseconds: 400));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('keyboard animation keeps the creator grid stable', (
    tester,
  ) async {
    final catalog = _FakeCatalog();
    await _pumpCatalog(tester, catalog, []);
    addTearDown(tester.view.resetViewInsets);
    await tester.tap(find.byType(EditableText));
    await tester.pumpAndSettle();
    expect(tester.testTextInput.isVisible, isTrue);
    final calls = catalog.calls.length;
    final grid = find.byType(CustomScrollView);
    final size = tester.getSize(grid);
    for (final height in [90.0, 180.0, 270.0, 90.0, 0.0]) {
      tester.view.viewInsets = FakeViewPadding(bottom: height);
      await tester.pump(const Duration(milliseconds: 16));
      expect(tester.getSize(grid), size);
    }
    expect(catalog.calls, hasLength(calls));
  });

  testWidgets('search returns works alongside creators', (tester) async {
    final catalog = _FakeCatalog();
    final opened = <MediaWork>[];
    await _pumpCatalog(tester, catalog, opened);

    expect(find.text('相关作品'), findsNothing);
    expect(find.text('全部画师'), findsOneWidget);

    await _search(tester, 'anna');

    expect(catalog.calls, contains('creators:anna:all'));
    expect(catalog.calls, contains('works:anna:1'));
    expect(find.text('相关作品'), findsOneWidget);
    expect(find.text('相关画师'), findsOneWidget);
    expect(find.byKey(const ValueKey('creator_list_work_w1')), findsOneWidget);
    expect(find.byKey(const ValueKey('creator_list_work_w2')), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('creator_list_work_w1')));
    await tester.pumpAndSettle();
    expect(opened.single.id, 'w1');
  });

  testWidgets('clearing the query hides the works section', (tester) async {
    final catalog = _FakeCatalog();
    await _pumpCatalog(tester, catalog, []);

    await _search(tester, 'anna');
    expect(find.text('相关作品'), findsOneWidget);

    await _search(tester, '');

    expect(find.text('相关作品'), findsNothing);
    expect(find.text('全部画师'), findsOneWidget);
  });

  testWidgets('service filter also narrows the works search', (tester) async {
    final catalog = _FakeCatalog();
    await _pumpCatalog(tester, catalog, []);

    await _search(tester, 'anna');
    catalog.workServices.clear();

    await tester.tap(find.text('Patreon').first);
    await tester.pumpAndSettle();

    expect(catalog.workServices.last, CreatorArchiveService.patreon);
    expect(catalog.calls, contains('works:anna:1'));
    expect(catalog.calls, contains('creators:anna:patreon'));
  });

  testWidgets('catalog without work search keeps the artist-only hint', (
    tester,
  ) async {
    final catalog = _CreatorOnlyCatalog();
    await tester.binding.setSurfaceSize(const Size(1280, 900));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      MaterialApp(
        home: VenireMotionScope(
          tier: VenireMotionTier.off,
          child: CreatorListPage(
            catalog: catalog,
            onOpenCreator: (_, _) {},
            onOpenWork: (_, _, _) {},
            persistWorkspaceConfig: false,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('搜索画师…'), findsOneWidget);
    await _search(tester, 'anna');
    expect(find.text('相关作品'), findsNothing);
  });
}

class _CreatorOnlyCatalog implements CreatorCatalogCapability {
  @override
  Future<CreatorPage> listCreators({
    CreatorQuery query = const CreatorQuery(),
  }) async => CreatorPage(
    items: const [
      CreatorSummary(
        ref: CreatorRef(
          providerId: 'pawchive',
          service: 'fanbox',
          creatorId: '1',
        ),
        name: 'Anna Anon',
      ),
    ],
    page: query.page,
    hasMore: false,
  );

  @override
  Future<List<CreatorSummary>> recommendedCreators() async => const [];

  @override
  Future<CreatorProfile> fetchCreator(CreatorRef ref) async =>
      CreatorProfile(ref: ref, name: 'Anna Anon');

  @override
  Future<CreatorWorksPage> fetchWorks(
    CreatorRef ref, {
    int offset = 0,
    CreatorWorkFilter filter = CreatorWorkFilter.all,
  }) async => CreatorWorksPage(items: const [], offset: offset, hasMore: false);

  @override
  Stream<Set<CreatorRef>> watchFavorites() => Stream.value(const {});

  @override
  Future<void> toggleFavorite(CreatorRef ref) async {}
}
