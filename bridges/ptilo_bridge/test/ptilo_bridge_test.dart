import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  group('PtiloCoreClient & 纯血 Kotlin 桥接契约测试', () {
    test('懒连接与能力清单对齐纯血 Kotlin 后端', () async {
      final transport = LoopbackPtiloTransport();
      final client = PtiloCoreClient(transport: transport);

      expect(transport.isConnected, isFalse);
      final caps = await client.getCapabilities();
      expect(transport.isConnected, isTrue);
      expect(caps.backendEngine, 'ptilo-pure-kotlin-cmp');
      expect(caps.mcpToolCount, greaterThanOrEqualTo(25));
      expect(caps.gestureTemplateCount, greaterThanOrEqualTo(14));

      await client.disconnect();
      expect(transport.isConnected, isFalse);
    });

    test('Keep / 稍后再看 / 屏蔽标签 / 本地标签池完整闭环', () async {
      final client = PtiloCoreClient();

      // Keep 独立状态切换
      final status1 = await client.toggleKeep(120001);
      expect(status1.kept, isTrue);
      expect(await client.listKeptIds(), contains(120001));
      final status2 = await client.toggleKeep(120001);
      expect(status2.kept, isFalse);

      // 稍后再看
      await client.addWatchLater(
        workId: 120099,
        title: '测试作品',
        authorName: '白面鸮画师',
      );
      final wl = await client.listWatchLater();
      expect(wl.any((e) => e.workId == 120099), isTrue);
      await client.removeWatchLater(120099);

      // 屏蔽标签
      await client.addMuteTag('AI生成');
      expect((await client.getMutes()).tags, contains('AI生成'));
      await client.removeMuteTag('AI生成');
      expect((await client.getMutes()).tags, isNot(contains('AI生成')));

      // 按需标签池创建与删除
      final created = await client.createLocalPool(
        sourceId: 'gelbooru',
        seedQuery: 'ptilopsis',
        name: 'Gelbooru 白面鸮池',
      );
      expect((await client.listLocalPools()).any((p) => p.poolId == created.poolId), isTrue);
      await client.deleteLocalPool(created.poolId);
    });

    test('手势识别透传纯血 Kotlin 引擎契约', () async {
      final client = PtiloCoreClient();
      final templates = await client.listGestureTemplates();
      expect(templates.any((t) => t.symbol == '○'), isTrue);

      final shortReject = await client.recognizeGesture(const [
        (x: 0, y: 0),
        (x: 1, y: 1),
      ]);
      expect(shortReject.matched, isFalse);

      final matched = await client.recognizeGesture(const [
        (x: 50, y: 0),
        (x: 100, y: 50),
        (x: 50, y: 100),
        (x: 0, y: 50),
        (x: 50, y: 0),
      ]);
      expect(matched.matched, isTrue);
      expect(matched.symbol, '○');
    });

    test(
      'searchIllustrations forwards startDate/endDate and parses effectiveSort/noticeCode',
      () async {
        final transport = _RecordingSearchTransport();
        final client = PtiloCoreClient(transport: transport);

        final page = await client.searchIllustrations(
          query: 'hifumi',
          sort: 'popular_preview',
          startDate: '2026-10-01',
          endDate: '2026-12-15',
        );

        expect(transport.lastMethod, 'search.illustrations');
        expect(transport.lastParams['startDate'], '2026-10-01');
        expect(transport.lastParams['endDate'], '2026-12-15');
        expect(transport.lastParams['sort'], 'popular_preview');
        expect(page.effectiveSort, 'date_desc');
        expect(page.noticeCode, 'popular_preview_disabled_for_date_filter');
        expect(page.items, hasLength(1));
        expect(page.items.single.id, 42);
      },
    );
  });
}

class _RecordingSearchTransport implements PtiloCoreTransport {
  String? lastMethod;
  Map<String, Object?> lastParams = const {};

  @override
  bool get isConnected => true;

  @override
  String get transportName => 'recording-search';

  @override
  Future<void> connect() async {}

  @override
  Future<void> disconnect() async {}

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    lastMethod = method;
    lastParams = Map<String, Object?>.from(params);
    return const PtiloBridgeResponse(
      id: 'search_1',
      ok: true,
      result: {
        'ok': true,
        'data': {
          'items': [
            {'id': 42, 'title': 'Hifumi', 'authorId': 7, 'authorName': 'Artist'},
          ],
          'nextCursor': null,
          'effectiveSort': 'date_desc',
          'noticeCode': 'popular_preview_disabled_for_date_filter',
        },
      },
    );
  }
}
