import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  test('loopback round-trip archives cleared completed tasks, preserves cancelled tasks and files, and tracks existence', () async {
    final dir = await Directory.systemTemp.createTemp('ptilo_dl_hist_bridge_');
    addTearDown(() async {
      if (await dir.exists()) await dir.delete(recursive: true);
    });
    final existingDir = Directory('${dir.path}/pixiv/101')..createSync(recursive: true);
    final existingFile = File('${existingDir.path}/101_p0.png')..writeAsBytesSync([1, 2, 3]);

    final transport = LoopbackPtiloTransport();
    final client = PtiloCoreClient(transport: transport);

    await client.downloadIllustration(101, outputDir: dir.path, title: 'Sunset');
    await client.downloadIllustration(202, outputDir: dir.path, title: 'Starlight');
    await client.downloadIllustration(303, outputDir: dir.path, title: 'CancelMe');
    await client.cancelDownloadTask('pixiv:303');

    final removed = await client.clearCompletedDownloadTasks(
      taskIds: ['pixiv:101', 'pixiv:202', 'pixiv:303'],
    );
    expect(removed, 2);
    expect(existingFile.existsSync(), isTrue);

    final remaining = await client.listDownloadTasks();
    expect(remaining.map((t) => t.taskId), ['pixiv:303']);

    final hist = await client.listDownloadHistory();
    expect(hist.totalCount, 2);
    expect(hist.existingCount, 1);
    expect(hist.missingCount, 1);
    final p101 = hist.items.firstWhere((e) => e.taskId == 'pixiv:101');
    expect(p101.fileExists, isTrue);
    expect(p101.clearedFromQueueAt, isNotNull);

    final searched = await client.listDownloadHistory(query: 'starlight');
    expect(searched.items.map((e) => e.taskId), ['pixiv:202']);

    existingFile.deleteSync();
    final missingOnly = await client.listDownloadHistory(fileStatus: 'missing');
    expect(missingOnly.existingCount, 0);
    expect(missingOnly.missingCount, 2);

    expect(await client.deleteDownloadHistoryEntry('pixiv:101'), isTrue);
    expect(await client.deleteDownloadHistoryEntry('missing:1'), isFalse);
    expect(await client.clearDownloadHistory(sourceId: 'pixiv'), 1);
    expect((await client.listDownloadHistory()).totalCount, 0);

    // Verify router routes tasks.history.* as Rust-only.
    const cfg = PtiloBackendRoutingConfig.singleRustFirst;
    expect(cfg.shouldRouteToRust('tasks.history.list'), isTrue);
    expect(cfg.isRustOnly('tasks.history.list'), isTrue);
    expect(cfg.isRustOnly('tasks.history.delete'), isTrue);
    expect(cfg.isRustOnly('tasks.history.clear'), isTrue);
  });

  test('forceRedownload is forwarded to booru_download.enqueue', () async {
    final calls = <(String, Map<String, Object?>)>[];
    final transport = _RecordingTransport(calls);
    final client = PtiloCoreClient(transport: transport);

    final res = await client.enqueueAndExecuteExternalDownload(
      sourceId: 'danbooru',
      nativeId: '42',
      title: 'Artwork 42',
      mediaUrl: 'https://cdn.example.test/42.png',
      destFilePath: '/tmp/42.png',
      forceRedownload: true,
    );
    expect(res['state'], 'COMPLETED');
    final enqueueCall = calls.firstWhere((c) => c.$1 == 'booru_download.enqueue');
    expect(enqueueCall.$2['forceRedownload'], isTrue);
  });
}

final class _RecordingTransport implements PtiloCoreTransport {
  _RecordingTransport(this.calls);
  final List<(String, Map<String, Object?>)> calls;

  @override
  bool get isConnected => true;
  @override
  String get transportName => 'recording';
  @override
  Future<void> connect() async {}
  @override
  Future<void> disconnect() async {}

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    calls.add((method, params));
    final data = switch (method) {
      'booru_download.enqueue' => {
        'added': true,
        'task': {
          'canonicalKey': params['canonicalKey'] ?? 'danbooru:42',
          'destFilePath': params['destFilePath'] ?? '/tmp/42.png',
        },
      },
      'booru_download.execute_one' => {
        'state': 'COMPLETED',
        'destFilePath': params['destFilePath'] ?? '/tmp/42.png',
      },
      _ => <String, Object?>{},
    };
    return PtiloBridgeResponse(
      id: method,
      ok: true,
      result: {'ok': true, 'data': data},
    );
  }
}
