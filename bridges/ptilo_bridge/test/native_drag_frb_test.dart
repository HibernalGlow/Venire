import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

/// Mirrors `MediaPipeline::stable_cache_filename` (FNV-1a 64 bit).
String _stableCacheName(String url) {
  final ext = url.split('?').first.split('.').last.toLowerCase();
  final mask = BigInt.parse('ffffffffffffffff', radix: 16);
  final prime = BigInt.parse('100000001b3', radix: 16);
  var hash = BigInt.parse('cbf29ce484222325', radix: 16);
  for (final byte in utf8.encode(url)) {
    hash = ((hash ^ BigInt.from(byte)) * prime) & mask;
  }
  return '${hash.toRadixString(16).padLeft(16, '0')}.$ext';
}

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final db = Platform.environment['PTILO_RUST_DB_PATH'];

  test(
    'drag original resolves through the real FRB image binding',
    () async {
      final dir = await Directory.systemTemp.createTemp('ptilo-drag-frb-');
      addTearDown(() => dir.delete(recursive: true));
      final transport = PtiloRustFrbTransport(
        libraryPath: library,
        prepareImageCache: () async => dir.path,
      );
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const url = 'https://i.pximg.net/img-original/42_p0.png';
      final cached = File('${dir.path}/${_stableCacheName(url)}');
      await cached.writeAsBytes([1, 2, 3, 4]);

      final result = await client.fetchImageToCache(url);
      expect(result.cached, isTrue);
      expect(result.path, cached.path);
      expect(result.sizeBytes, 4);
      expect(await File(result.path).readAsBytes(), [1, 2, 3, 4]);
      expect(transport.transportName, 'rust-frb-2.12.0');
    },
    skip: library == null || db == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );

  test(
    'invalid original reports the binding error without touching disk',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      await expectLater(
        client.fetchImageToCache(''),
        throwsA(predicate((error) => '$error'.contains('image url is empty'))),
      );
    },
    skip: library == null || db == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
