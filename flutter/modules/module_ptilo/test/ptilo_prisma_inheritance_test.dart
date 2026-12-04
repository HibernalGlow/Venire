import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/src/ptilo_ranking_and_search_views.dart';
import 'package:module_ptilo/src/ptilo_workspace_controller.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final class _MockPrismaSource implements ContentSource {
  _MockPrismaSource({
    required this.descriptor,
    required this.works,
  });

  static const String previewPrefix = 'venire://mock/api';

  @override
  final ContentSourceDescriptor descriptor;
  final List<MediaWork> works;

  @override
  Future<List<String>> autocompleteTags(String prefix, {int limit = 10}) async =>
      const ['ptilopsis', 'fanbox'];

  @override
  Future<MediaWork?> fetchWorkDetail(String workId) async =>
      works.where((w) => w.id == workId).firstOrNull;

  @override
  Future<SourceSearchResult> search(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) async {
    final filtered = works.where((w) {
      if (query.creatorService != CreatorArchiveService.all &&
          w.creatorService != query.creatorService) {
        return false;
      }
      return true;
    }).toList();
    return SourceSearchResult(
      sourceId: descriptor.id,
      translated: translateQuery(query, credentials: credentials),
      works: filtered,
      totalEstimate: filtered.length,
    );
  }

  @override
  TranslatedSiteQuery translateQuery(
    SourceSearchQuery query, {
    SourceSiteCredentials? credentials,
  }) {
    return TranslatedSiteQuery(
      sourceId: descriptor.id,
      effectiveBaseUrl: previewPrefix,
      wireQuery: query.query,
      requestPreview: '$previewPrefix?q=${query.query}&service=${query.creatorService.name}',
      notes: const ['已通过 venire_source_contracts 零耦合继承 Prisma 方言'],
    );
  }
}

void main() {
  testWidgets('PtiloSearchView 零耦合继承 Prisma 多站点适配、创作者平台筛选与一键入池', (tester) async {
    tester.view.physicalSize = const Size(1280, 1400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final registry = ContentSourceRegistry();
    registry.registerAll([
      _MockPrismaSource(
        descriptor: const ContentSourceDescriptor(
          id: 'pawchive',
          displayName: 'Pawchive',
          category: ContentSourceCategory.creatorArchive,
          baseUrl: 'venire://pawchive',
          originProvider: 'prisma',
          description: '创作者归档',
          capabilities: ProviderCapabilities(
            creatorArchives: CapabilitySupport.native,
            multiAttachments: CapabilitySupport.native,
          ),
          supportedServices: [
            CreatorArchiveService.all,
            CreatorArchiveService.fanbox,
            CreatorArchiveService.patreon,
          ],
        ),
        works: const [
          MediaWork(
            id: 'pw_1',
            sourceId: 'pawchive',
            sourceDisplayName: 'Pawchive',
            category: ContentSourceCategory.creatorArchive,
            kind: MediaWorkKind.imageGallery,
            title: 'Fanbox 白面鸮差分包',
            artistId: 'a1',
            artistName: '白面鸮画师',
            tags: ['ptilopsis', 'fanbox'],
            score: 980,
            creatorService: CreatorArchiveService.fanbox,
            attachments: [
              CreatorPostAttachment(
                name: 'pack.zip',
                url: 'venire://pawchive/pack.zip',
                kind: 'archive',
                sizeBytes: 1024000,
              ),
            ],
          ),
        ],
      ),
      _MockPrismaSource(
        descriptor: const ContentSourceDescriptor(
          id: 'danbooru',
          displayName: 'Danbooru',
          category: ContentSourceCategory.booru,
          baseUrl: 'venire://danbooru',
          originProvider: 'prisma',
          description: 'Danbooru v2',
          capabilities: ProviderCapabilities(),
        ),
        works: const [
          MediaWork(
            id: 'db_1',
            sourceId: 'danbooru',
            sourceDisplayName: 'Danbooru',
            category: ContentSourceCategory.booru,
            kind: MediaWorkKind.singleImage,
            title: 'Rhine Lab Morning',
            artistId: 'a2',
            artistName: 'rhine_atelier',
            tags: ['ptilopsis'],
            score: 412,
          ),
        ],
      ),
    ]);

    final controller = PtiloWorkspaceController(sourceRegistry: registry);
    addTearDown(controller.dispose);
    PtiloArtworkItem? opened;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: AnimatedBuilder(
            animation: controller,
            builder: (context, _) => PtiloSearchView(
              controller: controller,
              onOpenDetail: (item) => opened = item,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('Pixiv + Prisma 继承 2 站'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('ptilo_src_pawchive')));
    await tester.pumpAndSettle();
    expect(find.textContaining('方言转译：'), findsOneWidget);
    expect(find.textContaining('Fanbox 白面鸮差分包'), findsOneWidget);
    expect(find.textContaining('1 附件'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('ptilo_prisma_to_pool_btn')));
    await tester.pumpAndSettle();
    expect(controller.localPools.any((p) => p.sourceId == 'pawchive'), isTrue);

    await tester.tap(find.textContaining('Fanbox 白面鸮差分包'));
    await tester.pumpAndSettle();
    expect(opened, isNotNull);
    expect(opened!.sourceId, 'pawchive');
  });
}
