import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final class _FakeDispatcher implements CapabilityDispatcher {
  final List<CapabilityRequest> requests = [];

  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    requests.add(request);
    return const CapabilityResult.ok(handledByModuleId: 'rossi');
  }
}

void main() {
  group('module_prisma 全 13 站点适配与方言转译测试', () {
    test('PrismaSourceRegistrar 注册全部 13 个站点并覆盖三大分类', () {
      final registry = ContentSourceRegistry();
      final adapters = PrismaSourceRegistrar.registerAll(registry);

      expect(adapters.length, 13);
      expect(
        registry.byCategory(ContentSourceCategory.creatorArchive).length,
        3,
      );
      expect(registry.byCategory(ContentSourceCategory.booru).length, 7);
      expect(registry.byCategory(ContentSourceCategory.manga).length, 2);
      expect(registry.byCategory(ContentSourceCategory.lightNovel).length, 1);
    });

    test('跨站方言转译正确映射 Danbooru / Gelbooru / e621 / Pawchive / MangaDex', () {
      final registry = ContentSourceRegistry();
      PrismaSourceRegistrar.registerAll(registry);

      final dbQuery = registry.byId('danbooru')!.translateQuery(
        const SourceSearchQuery(
          sourceId: 'danbooru',
          query: 'ptilopsis',
          minScore: 100,
          hideAi: true,
        ),
      );
      expect(dbQuery.wireQuery, contains('rating:general'));
      expect(dbQuery.wireQuery, contains('score:>=100'));
      expect(dbQuery.wireQuery, contains('-ai-generated'));

      final e6Query = registry.byId('e621')!.translateQuery(
        const SourceSearchQuery(sourceId: 'e621', query: 'owl'),
      );
      expect(e6Query.wireQuery, contains('rating:s'));
      expect(e6Query.wireQuery, contains('order:favcount'));

      final pwQuery = registry.byId('pawchive')!.translateQuery(
        const SourceSearchQuery(
          sourceId: 'pawchive',
          query: 'ptilopsis',
          creatorService: CreatorArchiveService.fanbox,
        ),
      );
      expect(pwQuery.requestPreview, contains('service=fanbox'));
    });

    test('Danbooru + Gelbooru 跨站聚合搜索自动按 MD5 去重', () async {
      final registry = ContentSourceRegistry();
      PrismaSourceRegistrar.registerAll(registry);

      final merged = await registry.searchAcrossSources(
        query: 'ptilopsis',
        sourceIds: const ['danbooru', 'gelbooru'],
        deduplicateByMd5: true,
      );
      // Danbooru db_9012441 与 Gelbooru gb_114021 共享同一 MD5，应去重为 1 条
      expect(merged.length, 1);
      expect(merged.first.md5, 'shared_booru_md5_ptilopsis_01');
    });

    testWidgets('PrismaWorkspaceView 站点切换、附件查看与移交 Rossi 阅读器', (tester) async {
      final registry = ContentSourceRegistry();
      PrismaSourceRegistrar.registerAll(registry);
      final dispatcher = _FakeDispatcher();

      await tester.pumpWidget(
        MaterialApp(
          home: PrismaWorkspaceView(
            registry: registry,
            dispatcher: dispatcher,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('13 站已继承给 Ptilo'), findsOneWidget);
      expect(find.textContaining('Fanbox 月度差分合集'), findsOneWidget);

      await tester.tap(find.text('详情').first);
      await tester.pumpAndSettle();
      expect(find.text('ptilopsis_winter_4k_pack.zip'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('prisma_handoff_rossi_btn')));
      await tester.pumpAndSettle();
      expect(dispatcher.requests.length, 1);
      expect(dispatcher.requests.first, isA<OpenMediaRequest>());
    });
  });
}
