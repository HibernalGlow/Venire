import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _CountingTransport implements PtiloCoreTransport {
  _CountingTransport(this.transportName, {this.failMethods = const {}});

  @override
  final String transportName;
  final Set<String> failMethods;
  final List<String> invoked = [];
  bool _connected = false;

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async => _connected = true;

  @override
  Future<void> disconnect() async => _connected = false;

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    invoked.add(method);
    if (failMethods.contains(method)) {
      return PtiloBridgeResponse(
        id: 'fail_$method',
        ok: false,
        error: PtiloBridgeError(code: 'RUST_ERR', message: method),
      );
    }
    return PtiloBridgeResponse(
      id: 'ok_$method',
      ok: true,
      result: {'ok': true, 'data': <String, Object?>{}},
    );
  }
}

void main() {
  test('dictionary tag RPCs route Rust-only without Kotlin fallback', () async {
    final kotlin = _CountingTransport('kotlin');
    const methods = [
      'dictionary.presets',
      'tags.lookup',
      'tags.search',
      'tags.translate_batch',
      'tags.resolve_for_remote',
      'tags.archive.observed_list',
    ];
    final rust = _CountingTransport('rust', failMethods: {'tags.lookup'});
    final router = PtiloBackendRouter(
      kotlinTransport: kotlin,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    for (final m in methods) {
      final resp = await router.invoke(m);
      expect(resp.ok, m != 'tags.lookup');
    }
    expect(rust.invoked, methods);
    expect(kotlin.invoked, isEmpty);
  });

  test('typed dictionary client covers presets, sync/rollback, overrides, aliases, and Pawchive observed tags', () async {
    final client = PtiloCoreClient(transport: LoopbackPtiloTransport());
    await client.connect();

    final presets = await client.dictionaryPresets();
    expect(
      presets.map((p) => p.id),
      containsAll([
        'ffdkj_pixiv',
        'ffdkj_danbooru',
        'deepghs_danbooru_wiki',
        'deepghs_danbooru_alias',
      ]),
    );

    // Bulk wiki names land in their own namespace; aliases enrich the dictionary.
    final wikiSync = await client.dictionarySync(
      preset: 'deepghs_danbooru_wiki',
    );
    expect(wikiSync.siteNamespace, 'danbooru_wiki');
    expect(wikiSync.format, 'danbooru_wiki_pages_csv');
    final aliasSync = await client.dictionarySync(
      preset: 'deepghs_danbooru_alias',
    );
    expect(aliasSync.siteNamespace, 'danbooru');
    expect(aliasSync.format, 'danbooru_tag_aliases_csv');

    final syncRep = await client.dictionarySync(preset: 'ffdkj_pixiv');
    expect(syncRep.siteNamespace, 'pixiv');
    expect(syncRep.rollbackAvailable, isTrue);

    final versions = await client.dictionaryListVersions(site: 'pixiv');
    expect(versions, hasLength(1));
    expect(versions.first.versions.length, greaterThanOrEqualTo(2));

    final rolled = await client.dictionaryRollback(site: 'pixiv');
    expect(rolled.activeRev, isNot(syncRep.revision));

    // User Override overrides curated translation with locked priority
    await client.dictionarySetOverride(
      site: 'pixiv',
      rawTag: '初音ミク',
      displayName: '公主殿下',
      isLocked: true,
      note: 'custom lock',
    );
    final card = await client.lookupTag(site: 'pixiv', tag: '初音ミク');
    expect(card, isNotNull);
    expect(card!.preferredDisplay?.displayName, '公主殿下');
    expect(card.preferredDisplay?.isLocked, isTrue);

    // Search + Alias CRUD
    final hits = await client.searchTags(site: 'danbooru', query: 'blue');
    expect(hits.map((c) => c.rawTag), contains('blue_eyes'));

    await client.dictionaryAddAlias(
      site: 'pixiv',
      alias: '公主别名',
      targetCanonical: '初音ミク',
    );
    final aliasCard = await client.lookupTag(site: 'pixiv', tag: '公主别名');
    expect(aliasCard?.canonicalTag, '初音ミク');
    expect(aliasCard?.matchedVia, 'user_alias');

    expect(await client.dictionaryListOverrides(site: 'pixiv'), hasLength(1));
    expect(await client.dictionaryListAliases(site: 'pixiv'), hasLength(1));
    expect(
      await client.dictionaryDeleteOverride(site: 'pixiv', rawTag: '初音ミク'),
      isTrue,
    );
    expect(
      await client.dictionaryDeleteAlias(site: 'pixiv', alias: '公主别名'),
      isTrue,
    );

    // Pawchive observed tags remain scoped by service
    final fanbox = await client.listObservedArchiveTags(service: 'fanbox');
    expect(fanbox.map((e) => e.rawTag), contains('高画質版'));
    expect(fanbox.every((e) => e.service == 'fanbox'), isTrue);

    // Opt-in online lookup gate
    final offlineBatch = await client.translateTagsBatch(
      site: 'pixiv',
      tags: ['未收录测试标签'],
      allowOnlineLookup: false,
    );
    expect(offlineBatch.onlineLookupUsed, isFalse);
    expect(offlineBatch.items.single.found, isFalse);

    final onlineBatch = await client.translateTagsBatch(
      site: 'pixiv',
      tags: ['未收录测试标签'],
      allowOnlineLookup: true,
    );
    expect(onlineBatch.onlineLookupUsed, isTrue);
    expect(onlineBatch.items.single.found, isTrue);

    // Sync config preserves syncIncludeTagDictionary
    final syncInit = await client.getSyncStatus();
    expect(syncInit['syncIncludeTagDictionary'], isTrue);
    await client.saveSyncConfig({'syncIncludeTagDictionary': false});
    final syncAfter = await client.getSyncStatus();
    expect(syncAfter['syncIncludeTagDictionary'], isFalse);

    await client.disconnect();
  });

  test(
    'cross-site correspondence links Pixiv tags to Danbooru cards',
    () async {
      final client = PtiloCoreClient(transport: LoopbackPtiloTransport());
      await client.connect();

      final resolution = await client.correspondTag(site: 'pixiv', tag: '初音ミク');
      expect(resolution.site, 'pixiv');
      expect(resolution.card, isNotNull);
      expect(resolution.links, hasLength(1));

      final link = resolution.links.first;
      expect(link.targetSite, 'danbooru');
      expect(link.targetCanonical, 'hatsune_miku');
      expect(link.matchedVia, 'danbooru_name');
      expect(link.confidence, greaterThan(0.9));
      expect(link.card?.categories, ['character']);
      expect(link.card?.postCount, 151152);
      // Wiki other names stay separate from recall aliases.
      expect(link.card?.otherNames, contains('初音ミク'));
      expect(link.card?.aliases, isNot(contains('初音ミク')));

      // Unknown tag resolves to no card and no links rather than throwing.
      final missing = await client.correspondTag(site: 'pixiv', tag: '不存在的标签');
      expect(missing.card, isNull);
      expect(missing.links, isEmpty);
    },
  );

  test('dictionaryBuildCrossLinks rebuilds derived cross_links and records its release', () async {
    final client = PtiloCoreClient(transport: LoopbackPtiloTransport());
    await client.connect();

    final report = await client.dictionaryBuildCrossLinks();
    expect(report.sourceSite, 'pixiv');
    expect(report.targetSite, 'danbooru');
    expect(report.linkCount, greaterThan(0));
    expect(
      report.byName + report.byAlias + report.byOtherName,
      report.linkCount,
    );
    expect(report.revision, startsWith('cross-pixiv-danbooru-'));

    final status = await client.dictionaryStatus();
    final cross = status.sites.singleWhere(
      (s) => s.siteNamespace == 'cross_links',
    );
    expect(cross.rowCount, report.linkCount);
    expect(cross.activeRev, report.revision);

    await client.disconnect();
  });

  test('Remote Tag Guard and Agent plan -> apply -> idempotent replay -> rollback work end to end', () async {
    final client = PtiloCoreClient(transport: LoopbackPtiloTransport());
    await client.connect();

    // Display-only Chinese tag is blocked in strict_raw mode for remote bookmarks
    final blockedPlan = await client.createBookmarkOrganizePlan(
      source: 'pixiv',
      workIds: ['120001'],
      targetScope: 'remote_bookmark_tags',
      tagResolutionMode: 'strict_raw',
      addTags: ['初音未来'],
    );
    expect(blockedPlan.isBlocked, isTrue);
    expect(blockedPlan.unresolvedCount, 1);
    expect(blockedPlan.displayTagWarnings, isNotEmpty);
    expect(blockedPlan.displayTagWarnings.first.candidates, contains('初音ミク'));

    // Raw tag passes and applies -> idempotent replay -> rollback restores before state
    final validPlan = await client.createBookmarkOrganizePlan(
      source: 'pixiv',
      workIds: ['120001'],
      targetScope: 'remote_bookmark_tags',
      tagResolutionMode: 'strict_raw',
      addTags: ['新規追加'],
    );
    expect(validPlan.isBlocked, isFalse);

    final apply = await client.applyBookmarkOrganizePlan(
      planId: validPlan.planId,
      expectedPlanHash: validPlan.planHash,
      confirmedByUser: true,
      idempotencyKey: 'idem_test_1',
    );
    expect(apply.succeededCount, 1);
    expect(apply.idempotentReplay, isFalse);

    final replay = await client.applyBookmarkOrganizePlan(
      planId: validPlan.planId,
      expectedPlanHash: validPlan.planHash,
      confirmedByUser: true,
      idempotencyKey: 'idem_test_1',
    );
    expect(replay.idempotentReplay, isTrue);

    final detail = await client.inspectBookmarkOrganizePlan(validPlan.planId);
    expect(detail.plan.status, 'APPLIED');
    expect(detail.items.single.afterState['tags'], contains('新規追加'));

    final inspectedAfterApply = await client.inspectUnifiedBookmark(
      source: 'pixiv',
      workId: '120001',
    );
    expect(inspectedAfterApply.remoteTags, contains('新規追加'));

    final rollback = await client.rollbackBookmarkOrganizePlan(
      planId: validPlan.planId,
      confirmedByUser: true,
    );
    expect(rollback.rolledBackCount, 1);

    final inspectedAfterRollback = await client.inspectUnifiedBookmark(
      source: 'pixiv',
      workId: '120001',
    );
    expect(inspectedAfterRollback.remoteTags, isNot(contains('新規追加')));

    // Local tags patch roundtrip
    final patched = await client.patchBookmarkLocalTags(
      source: 'pixiv',
      workId: '120001',
      addTags: ['色彩收藏'],
    );
    expect(patched, contains('色彩收藏'));

    await client.disconnect();
  });
}
