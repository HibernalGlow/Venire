import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  group('Me / Library / Downloads / Stats Rust RPCs', () {
    late PtiloCoreClient client;

    setUp(() {
      final lib = PtiloDaemonLocator.locateRustLibrary();
      if (lib != null) {
        final rust = PtiloRustFrbTransport(libraryPath: lib);
        final router = PtiloBackendRouter(
          kotlinTransport: LoopbackPtiloTransport(),
          rustTransport: rust,
          config: PtiloBackendRoutingConfig.singleRustFirst,
        );
        client = PtiloCoreClient(transport: router);
      } else {
        client = PtiloCoreClient(transport: LoopbackPtiloTransport());
      }
    });

    test('singleRustFirst routes layout, download, mirror, history methods to Rust', () {
      const cfg = PtiloBackendRoutingConfig.singleRustFirst;
      expect(cfg.shouldRouteToRust('workspace.pack_widget_slots'), isTrue);
      expect(cfg.shouldRouteToRust('workspace.resolve_widget_board'), isTrue);
      expect(cfg.shouldRouteToRust('download.summarize_queue'), isTrue);
      expect(cfg.shouldRouteToRust('mirror.filter_library'), isTrue);
      expect(cfg.shouldRouteToRust('history.compute_stats'), isTrue);
    });

    test('packWidgetSlotsRust & resolveWidgetBoardRust pack 4-col and 2-col grids', () async {
      final lib = PtiloDaemonLocator.locateRustLibrary();
      if (lib == null) return;

      final resolved = await client.resolveWidgetBoardRust(
        saved: [
          {'id': 'me_downloads', 'cols': 2, 'rows': 1, 'visible': true},
          {'id': 'obsolete_widget', 'cols': 1, 'rows': 1, 'visible': true},
        ],
        defaults: [
          {'id': 'me_library', 'cols': 2, 'rows': 2, 'visible': true},
          {'id': 'me_downloads', 'cols': 2, 'rows': 1, 'visible': true},
          {'id': 'me_statistics', 'cols': 1, 'rows': 1, 'visible': true},
        ],
      );
      final items = (resolved['items'] as List).cast<Map<String, Object?>>();
      expect(items.map((e) => e['id']).toList(), [
        'me_downloads',
        'me_library',
        'me_statistics',
      ]);

      final packed = await client.packWidgetSlotsRust(
        items: items,
        columns: 4,
      );
      expect(packed['columns'], 4);
      expect((packed['rects'] as List).length, 3);
      expect(packed['totalRows'], 2);
    });

    test('summarizeDownloadQueueRust summarizes counts and filters tasks', () async {
      final lib = PtiloDaemonLocator.locateRustLibrary();
      if (lib == null) return;

      final summary = await client.summarizeDownloadQueueRust(
        stateFilter: 'failed',
        typeFilter: 'novel',
        query: 'sushi',
        tasks: [
          {
            'taskId': 't1',
            'workId': 101,
            'title': 'Summer Hat',
            'authorName': 'Maki',
            'workType': 'illust',
            'status': 'completed',
            'downloadedBytes': 2048,
            'totalBytes': 2048,
            'outputPath': '/tmp/101.png',
          },
          {
            'taskId': 't2',
            'workId': 102,
            'title': 'Rainy Station',
            'authorName': 'sheep',
            'workType': 'illust',
            'status': 'downloading',
            'downloadedBytes': 1024,
            'totalBytes': 2048,
            'outputPath': '/tmp/102.png',
          },
          {
            'taskId': 't3',
            'workId': 103,
            'title': 'Tamago Sushi',
            'authorName': 'Chai',
            'workType': 'novel',
            'status': 'failed',
            'downloadedBytes': 0,
            'totalBytes': 1024,
            'outputPath': '/tmp/103.txt',
          },
        ],
      );
      expect(summary['total'], 3);
      expect(summary['completed'], 1);
      expect(summary['running'], 1);
      expect(summary['failed'], 1);
      expect(summary['progressPercent'], 33);
      expect(summary['filteredTaskIds'], ['t3']);
    });

    test('filterLibraryItemsRust & computeStatsOverviewRust return facets and metrics', () async {
      final lib = PtiloDaemonLocator.locateRustLibrary();
      if (lib == null) return;

      final filtered = await client.filterLibraryItemsRust(
        section: 'watch_later',
        sort: 'bookmarks',
        items: [
          {
            'id': '1',
            'numericId': 1,
            'title': 'Alpha',
            'authorId': 'artist:1',
            'authorName': 'Maki',
            'workType': 'illust',
            'tags': ['白面鸮', '水着'],
            'bookmarks': 1200,
          },
          {
            'id': '2',
            'numericId': 2,
            'title': 'Beta',
            'authorId': 'artist:2',
            'authorName': 'Sumiye',
            'workType': 'manga',
            'tags': ['漫画', '白面鸮'],
            'bookmarks': 5100,
          },
        ],
      );
      expect(filtered['matchedIds'], ['2', '1']);
      expect((filtered['topTags'] as List).first['tag'], '白面鸮');
      expect((filtered['artists'] as List).length, 2);

      final stats = await client.computeStatsOverviewRust(
        range: '30d',
        keptCount: 4,
        watchLaterCount: 2,
        followingArtistCount: 5,
        historyItems: [
          {
            'id': '1',
            'authorName': 'Maki',
            'tags': ['白面鸮'],
            'sourceId': 'pixiv',
          },
        ],
        bookmarks: [
          {
            'id': '1',
            'authorName': 'Maki',
            'tags': ['白面鸮'],
            'sourceId': 'pixiv',
          },
        ],
      );
      final ov = stats['overview'] as Map<String, Object?>;
      expect(ov['totalViews'], 1);
      expect(ov['totalBookmarks'], 1);
      expect(ov['keptCount'], 4);
      expect((stats['heatmapCells'] as List).length, 84);
    });
  });
}
