// Opt-in Flutter smoke test. Use an isolated database and the built native libraries.
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart'
    show ExternalLibrary;
import 'package:flutter_test/flutter_test.dart';
import 'package:module_rossi/src/rossi_qjs_plugin_host.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:ptilo_flutter/workspace/ptilo_workspace_controller.dart';
import 'package:ptilo_flutter/workspace/ptilo_external_sources_mixin.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/src/rust/frb_generated.dart' show RustLib;

class _DownloadProbe implements PtiloCoreTransport {
  _DownloadProbe(this.rust, this.directory);
  final PtiloRustFrbTransport rust;
  final Directory directory;
  final methods = <String>[];
  @override
  String get transportName => rust.transportName;
  @override
  bool get isConnected => rust.isConnected;
  @override
  Future<void> connect() => rust.connect();
  @override
  Future<void> disconnect() => rust.disconnect();

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    methods.add(method);
    if (method == 'download.default_dir') {
      return PtiloBridgeResponse(
        id: method,
        ok: true,
        result: {
          'data': {'path': directory.path},
        },
      );
    }
    return rust.invoke(method, params);
  }
}

void main() {
  final lib = Platform.environment['PTILO_RUST_LIB'];
  final db = Platform.environment['PTILO_RUST_DB_PATH'];
  final windcore = Platform.environment['PTILO_WINDCORE'];
  test(
    'Gelbooru search, detail, download and local uploader follow',
    () async {
      final dir = await Directory.systemTemp.createTemp('ptilo-gelbooru-');
      final probe = _DownloadProbe(
        PtiloRustFrbTransport(libraryPath: lib),
        dir,
      );
      await RustLib.init(externalLibrary: ExternalLibrary.open(windcore!));
      final host = RossiQjsPluginHost();
      final hosts = VenireQjsPluginHostRegistry.instance..registerHost(host);
      final client = PtiloCoreClient(transport: probe);
      final c = PtiloWorkspaceController(
        client: client,
        sourceRegistry: ContentSourceRegistry(),
      );
      const site = 'gelbooru';
      addTearDown(() async {
        c.dispose();
        final plugin = VenireQjsSitePluginRegistry.instance.bySourceId(site);
        if (plugin != null) await host.dropRuntime(plugin.runtimeName);
        hosts.unregisterHost(host);
        RustLib.dispose();
        await probe.disconnect();
        await dir.delete(recursive: true);
      });
      await probe.connect();
      final page = await c.readExternalPage(
        sourceId: site,
        page: 1,
        isCurrent: () => true,
        ratings: const ['general'],
        sort: 'score_desc',
        query: 'si_(arknights)',
      );
      const target = '14817026';
      final hit = page!.items.singleWhere((w) => w.id == target);
      final card = c.externalWorkToArtworkItem(hit);
      expect(await c.resolveDownloadDirectory(), dir.path);
      await c.enqueueDownload(card);
      final art = c.detailedArtwork(card);
      final w = art.externalWork!;
      expect((art.width, art.height), (1978, 2048));
      expect(w.uploaderName, 'danbooru');
      expect(w.originalUrl, isNot(hit.previewUrl));
      expect(probe.methods, contains('booru_download.execute_one'));
      expect(probe.methods, isNot(contains('booru.post_detail')));
      final files = await dir
          .list(recursive: true)
          .where((f) => f is File && f.path.endsWith('.jpg'))
          .toList();
      final file = files.single as File;
      final bytes = await file.readAsBytes();
      final buffer = await ui.ImmutableBuffer.fromUint8List(bytes);
      final image = await ui.ImageDescriptor.encoded(buffer);
      expect((image.width, image.height), (art.width, art.height));
      image.dispose();
      buffer.dispose();
      print(
        '#$target ${art.width}x${art.height} ${bytes.length} bytes via ${probe.transportName}',
      );
      expect(await c.toggleUploaderFollow(site, w.uploaderName), isTrue);
      await probe.disconnect();
      c.followedUploaders.clear();
      await c.hydrateExternalFollowsAndBookmarks(sourceId: site);
      expect(c.followedUploaders[(site, 'danbooru')], w.uploaderName);
      expect(c.followedArtistIds, isEmpty);
      expect(await c.toggleUploaderFollow(site, w.uploaderName), isTrue);
      expect(
        (await client.listSourceFollowsRust(sourceId: site))['items'],
        isEmpty,
      );
      final uploads = await c.readExternalPage(
        sourceId: site,
        page: 1,
        isCurrent: () => true,
        ratings: const ['general'],
        query: 'user:danbooru',
      );
      expect(uploads!.items, isNotEmpty);
      final sample = await c.resolveSiteOriginal(
        c.externalWorkToArtworkItem(uploads.items.first),
      );
      expect(sample.uploaderName.toLowerCase(), 'danbooru');
      expect(probe.methods, isNot(contains('booru.search')));
      expect(probe.methods, isNot(contains('booru.post_detail')));
      print(
        'user:danbooru ${uploads.items.length} results, uploader confirmed on #${sample.id}',
      );
    },
    timeout: const Timeout(Duration(minutes: 3)),
    skip: lib == null || db == null || windcore == null || File(db).existsSync()
        ? 'Supply PTILO_WINDCORE, PTILO_RUST_LIB and a fresh PTILO_RUST_DB_PATH'
        : false,
  );
}
