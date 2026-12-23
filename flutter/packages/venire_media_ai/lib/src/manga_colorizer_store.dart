/// Shared, on-demand storage for manga colorizer model weights.
library;

import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:path/path.dart' as p;

import 'manga_colorizer_catalog.dart';

enum MangaColorizerInstallState { missing, installed, invalid }

final class MangaColorizerInstallResult {
  const MangaColorizerInstallResult({
    required this.path,
    required this.bytesWritten,
    required this.sha256,
  });

  final String path;
  final int bytesWritten;
  final String sha256;
}

final class MangaColorizerStore {
  MangaColorizerStore({
    required this.modelsDir,
    HttpClient Function()? httpClientFactory,
  }) : _httpClientFactory = httpClientFactory ?? HttpClient.new {
    if (!p.isAbsolute(modelsDir)) {
      throw ArgumentError.value(modelsDir, 'modelsDir', 'must be absolute');
    }
  }

  final String modelsDir;
  final HttpClient Function() _httpClientFactory;

  String pathFor(MangaColorizerModel model) =>
      p.join(modelsDir, 'onnx', model.id, model.fileName);

  Future<MangaColorizerInstallState> state(MangaColorizerModel model) async {
    final file = File(pathFor(model));
    if (!await file.exists()) return MangaColorizerInstallState.missing;
    if (await file.length() != model.sizeBytes) {
      return MangaColorizerInstallState.invalid;
    }
    final digest = await sha256.bind(file.openRead()).first;
    return digest.toString() == model.sha256
        ? MangaColorizerInstallState.installed
        : MangaColorizerInstallState.invalid;
  }

  Future<MangaColorizerInstallResult> install(
    MangaColorizerModel model, {
    void Function(int received, int? total)? onProgress,
  }) async {
    final client = _httpClientFactory();
    final target = File(pathFor(model));
    await target.parent.create(recursive: true);
    final part = File('${target.path}.part');
    IOSink? output;
    try {
      final request = await client.getUrl(model.downloadUri);
      final response = await request.close();
      if (response.statusCode != HttpStatus.ok) {
        await response.drain<void>();
        throw HttpException(
          'Model download returned HTTP ${response.statusCode}',
          uri: model.downloadUri,
        );
      }

      final hasher = _DigestSink();
      final digestInput = sha256.startChunkedConversion(hasher);
      output = part.openWrite();
      var received = 0;
      await for (final chunk in response) {
        received += chunk.length;
        digestInput.add(chunk);
        output.add(chunk);
        onProgress?.call(
          received,
          response.contentLength > 0 ? response.contentLength : model.sizeBytes,
        );
      }
      digestInput.close();
      await output.flush();
      await output.close();
      output = null;

      final actualDigest = hasher.value!.toString();
      if (received != model.sizeBytes || actualDigest != model.sha256) {
        throw StateError(
          'Model verification failed (bytes=$received, sha256=$actualDigest)',
        );
      }
      await part.rename(target.path);
      return MangaColorizerInstallResult(
        path: target.path,
        bytesWritten: received,
        sha256: actualDigest,
      );
    } catch (_) {
      await output?.close();
      if (await part.exists()) await part.delete();
      rethrow;
    } finally {
      client.close(force: true);
    }
  }

  Future<void> remove(MangaColorizerModel model) async {
    final file = File(pathFor(model));
    if (await file.exists()) await file.delete();
    final directory = file.parent;
    if (await directory.exists() && await directory.list().isEmpty) {
      await directory.delete();
    }
  }

  Map<String, Object> licenseDetails(MangaColorizerModel model) => {
    'modelId': model.id,
    'revision': model.revision,
    'attribution': model.attribution,
    'license': model.license,
    'licenseUri': model.licenseUri.toString(),
    'usesSamEncoder': false,
  };
}

final class _DigestSink implements Sink<Digest> {
  Digest? value;

  @override
  void add(Digest digest) => value = digest;

  @override
  void close() {}
}
