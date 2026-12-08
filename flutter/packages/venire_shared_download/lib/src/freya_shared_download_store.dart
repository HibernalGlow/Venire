import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:path/path.dart' as p;

import 'shared_download_models.dart';

/// Reads and updates the Freya shared download index
/// (`.freya/shared/metadata/downloads/<source>/<workId>.json`) using the exact
/// same schema and atomic `.part` publish protocol as Rust `freya_download_core`.
///
/// Supports static images, Pixiv Ugoira animations (`gif`/`webp`/`zip`/`mp4`),
/// generic videos (`mp4`/`webm`/`mov`/`mkv`), and any external source without
/// forcing a flat directory layout onto Ptilo's custom/categorized downloads.
class FreyaSharedDownloadStore {
  FreyaSharedDownloadStore({
    required this.sharedMetadataDir,
    this.sharedDownloadsDir,
  });

  factory FreyaSharedDownloadStore.fromFreyaRoot(String freyaRoot) {
    return FreyaSharedDownloadStore(
      sharedMetadataDir: p.join(freyaRoot, 'shared', 'metadata'),
      sharedDownloadsDir: p.join(freyaRoot, 'shared', 'downloads'),
    );
  }

  static const int indexVersion = 1;
  static int _atomicSeq = 0;

  final String sharedMetadataDir;
  final String? sharedDownloadsDir;

  static String sanitizeSegment(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return 'unknown';
    final cleaned = trimmed.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
    if (cleaned.isEmpty ||
        cleaned == '.' ||
        cleaned == '..' ||
        cleaned.contains('..')) {
      return 'invalid';
    }
    return cleaned;
  }

  static String normalizeFormat(String raw) {
    final cleaned = raw.trim().replaceFirst(RegExp(r'^\.+'), '').toLowerCase();
    if (cleaned.isNotEmpty &&
        cleaned.length <= 8 &&
        RegExp(r'^[a-z0-9]+$').hasMatch(cleaned)) {
      return cleaned;
    }
    return 'bin';
  }

  static String extractExtension(String input) {
    final cleaned = input.split(RegExp(r'[?#]')).first.split('/').last;
    final dot = cleaned.lastIndexOf('.');
    if (dot <= 0 || dot == cleaned.length - 1) return 'bin';
    return normalizeFormat(cleaned.substring(dot + 1));
  }

  static String assetMapKey(String slot, String variant) {
    final s = slot.trim();
    final v = variant.trim();
    if (v.isEmpty || v.toLowerCase() == 'default') return s;
    return '$s:$v';
  }

  String indexFilePath(String source, String workId) {
    return p.join(
      sharedMetadataDir,
      'downloads',
      sanitizeSegment(source.toLowerCase()),
      '${sanitizeSegment(workId)}.json',
    );
  }

  String legacyPixivIndexPath(String workId) {
    return p.join(
      sharedMetadataDir,
      'pixiv_downloads',
      '${sanitizeSegment(workId)}.json',
    );
  }

  /// Canonical fallback location under `.freya/shared/downloads/<source>/<workId>/`
  /// for callers that do not have a user-configured custom/categorized folder.
  String? sharedFallbackAssetPath({
    required String source,
    required String workId,
    required String slot,
    required String format,
  }) {
    final root = sharedDownloadsDir;
    if (root == null || root.trim().isEmpty) return null;
    final ext = normalizeFormat(format);
    final dir = p.join(
      root,
      sanitizeSegment(source.toLowerCase()),
      sanitizeSegment(workId),
    );
    if (source.trim().toLowerCase() == 'pixiv') {
      final pageMatch = RegExp(r'^p([0-9]+)$').firstMatch(slot.trim());
      if (pageMatch != null) {
        return p.join(dir, '${workId}_p${pageMatch[1]}.$ext');
      }
      if (slot.trim().toLowerCase() == 'ugoira') {
        return p.join(dir, 'ugoira_$workId.$ext');
      }
    }
    final safeSlot = slot.trim().replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_');
    final stem = safeSlot.isEmpty ? 'asset' : safeSlot;
    return p.join(dir, '${workId}_$stem.$ext');
  }

  static Future<bool> isPublishedFile(String path) async {
    if (path.trim().isEmpty) return false;
    final file = File(path);
    try {
      return await file.exists() && await file.length() > 0;
    } catch (_) {
      return false;
    }
  }

  /// Atomically publishes [bytes] to [finalPath] via a unique `.part` staging file.
  static Future<int> atomicWriteBytes(
    Uint8List bytes, {
    required String finalPath,
    bool preserveExisting = false,
  }) async {
    if (bytes.isEmpty) {
      throw ArgumentError('Cannot publish empty asset to $finalPath');
    }
    final target = File(finalPath);
    if (preserveExisting && await isPublishedFile(finalPath)) {
      return await target.length();
    }
    await target.parent.create(recursive: true);
    final stagePath =
        '$finalPath.part.$pid.${++_atomicSeq}';
    final stage = File(stagePath);
    try {
      await stage.writeAsBytes(bytes, flush: true);
      if (preserveExisting && await isPublishedFile(finalPath)) {
        return await target.length();
      }
      try {
        await stage.rename(finalPath);
      } on FileSystemException {
        if (preserveExisting && await isPublishedFile(finalPath)) {
          return await target.length();
        }
        rethrow;
      }
      return await target.length();
    } finally {
      try {
        if (await stage.exists()) await stage.delete();
      } catch (_) {}
    }
  }

  /// Atomically copies [sourcePath] to [finalPath] via a unique `.part` staging file.
  static Future<int> atomicCopyFile({
    required String sourcePath,
    required String finalPath,
    bool preserveExisting = false,
  }) async {
    if (!await isPublishedFile(sourcePath)) {
      throw StateError('Source file does not exist or is empty: $sourcePath');
    }
    if (sourcePath == finalPath) {
      return File(finalPath).length();
    }
    final target = File(finalPath);
    if (preserveExisting && await isPublishedFile(finalPath)) {
      return await target.length();
    }
    await target.parent.create(recursive: true);
    final stagePath =
        '$finalPath.part.copy.$pid.${++_atomicSeq}';
    final stage = File(stagePath);
    try {
      await File(sourcePath).copy(stagePath);
      if (preserveExisting && await isPublishedFile(finalPath)) {
        return await target.length();
      }
      try {
        await stage.rename(finalPath);
      } on FileSystemException {
        if (preserveExisting && await isPublishedFile(finalPath)) {
          return await target.length();
        }
        rethrow;
      }
      return await target.length();
    } finally {
      try {
        if (await stage.exists()) await stage.delete();
      } catch (_) {}
    }
  }

  Future<SharedDownloadAsset?> registerAsset({
    required String source,
    required String workId,
    required String slot,
    required String path,
    String? variant,
    SharedMediaKind? kind,
    String? format,
    String? sourceUrl,
  }) async {
    final sourceClean = source.trim().toLowerCase();
    final workClean = workId.trim();
    final slotClean = slot.trim();
    if (sourceClean.isEmpty || workClean.isEmpty || slotClean.isEmpty) {
      return null;
    }
    if (!await isPublishedFile(path)) return null;

    final file = File(path);
    final sizeBytes = await file.length();
    final resolvedFormat = normalizeFormat(format ?? extractExtension(path));
    final resolvedVariant =
        (variant != null && variant.trim().isNotEmpty) ? variant.trim() : resolvedFormat;
    final resolvedKind = kind ?? SharedMediaKind.fromExtension(resolvedFormat);

    final entry = SharedDownloadAsset(
      source: sourceClean,
      workId: workClean,
      slot: slotClean,
      variant: resolvedVariant,
      kind: resolvedKind,
      format: resolvedFormat,
      path: path,
      sizeBytes: sizeBytes,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
      sourceUrl: sourceUrl?.trim(),
    );

    final indexPath = indexFilePath(sourceClean, workClean);
    final assets = await _readRawAssetsMap(indexPath);
    assets[assetMapKey(slotClean, resolvedVariant)] = entry.toJson();

    final payload = utf8.encode(
      jsonEncode({
        'version': indexVersion,
        'source': sourceClean,
        'workId': workClean,
        'assets': assets,
      }),
    );
    await atomicWriteBytes(
      Uint8List.fromList(payload),
      finalPath: indexPath,
      preserveExisting: false,
    );
    return entry;
  }

  /// Finds the best currently published on-disk asset for `(source, workId, slot)`.
  ///
  /// Lookup priority:
  /// 1. Universal index `.freya/shared/metadata/downloads/<source>/<workId>.json`
  /// 2. Legacy Pixiv page index `.freya/shared/metadata/pixiv_downloads/<workId>.json`
  /// 3. Shared fallback directory `.freya/shared/downloads/<source>/<workId>/`
  Future<SharedDownloadAsset?> findAsset({
    required String source,
    required String workId,
    required String slot,
    List<String> preferredFormats = const [],
  }) async {
    final sourceClean = source.trim().toLowerCase();
    final workClean = workId.trim();
    final slotClean = slot.trim();
    if (sourceClean.isEmpty || workClean.isEmpty || slotClean.isEmpty) {
      return null;
    }

    final wanted = [
      for (final f in preferredFormats)
        if (normalizeFormat(f) != 'bin') normalizeFormat(f),
    ];

    final rawAssets = await _readRawAssetsMap(indexFilePath(sourceClean, workClean));
    final matching = <SharedDownloadAsset>[];
    for (final value in rawAssets.values) {
      if (value is! Map) continue;
      final asset = SharedDownloadAsset.fromJson(
        Map<String, Object?>.from(value),
        source: sourceClean,
        workId: workClean,
      );
      if (asset == null || asset.slot != slotClean) continue;
      if (await isPublishedFile(asset.path)) {
        matching.add(asset);
      }
    }
    if (matching.isNotEmpty) {
      if (wanted.isNotEmpty) {
        for (final fmt in wanted) {
          for (final asset in matching) {
            if (asset.format.toLowerCase() == fmt ||
                asset.variant.toLowerCase() == fmt) {
              return asset;
            }
          }
        }
      } else {
        matching.sort((a, b) => b.updatedAtMs.compareTo(a.updatedAtMs));
        return matching.first;
      }
    }

    // Legacy Pixiv static page index fallback.
    if (sourceClean == 'pixiv') {
      final pageMatch = RegExp(r'^p([0-9]+)$').firstMatch(slotClean);
      if (pageMatch != null) {
        final legacyHit = await _findLegacyPixivPage(
          workClean,
          pageMatch[1]!,
          wanted,
        );
        if (legacyHit != null) return legacyHit;
      }
    }

    // Shared fallback directory lookup.
    final probeFormats = wanted.isNotEmpty
        ? wanted
        : slotClean.toLowerCase() == 'ugoira'
        ? const ['gif', 'mp4', 'webp', 'zip']
        : slotClean.toLowerCase() == 'video'
        ? const ['mp4', 'webm', 'mov', 'mkv']
        : const ['jpg', 'png', 'webp', 'gif', 'mp4'];

    for (final fmt in probeFormats) {
      final candidate = sharedFallbackAssetPath(
        source: sourceClean,
        workId: workClean,
        slot: slotClean,
        format: fmt,
      );
      if (candidate != null && await isPublishedFile(candidate)) {
        final size = await File(candidate).length();
        return SharedDownloadAsset(
          source: sourceClean,
          workId: workClean,
          slot: slotClean,
          variant: fmt,
          kind: SharedMediaKind.fromExtension(fmt),
          format: fmt,
          path: candidate,
          sizeBytes: size,
        );
      }
    }
    return null;
  }

  /// Lists all currently published assets registered for `(source, workId)`.
  Future<List<SharedDownloadAsset>> listWorkAssets({
    required String source,
    required String workId,
  }) async {
    final sourceClean = source.trim().toLowerCase();
    final workClean = workId.trim();
    final rawAssets = await _readRawAssetsMap(indexFilePath(sourceClean, workClean));
    final result = <SharedDownloadAsset>[];
    for (final value in rawAssets.values) {
      if (value is! Map) continue;
      final asset = SharedDownloadAsset.fromJson(
        Map<String, Object?>.from(value),
        source: sourceClean,
        workId: workClean,
      );
      if (asset != null && await isPublishedFile(asset.path)) {
        result.add(asset);
      }
    }
    return result;
  }

  Future<Map<String, Object?>> _readRawAssetsMap(String path) async {
    final file = File(path);
    try {
      if (!await file.exists()) return {};
      final decoded = jsonDecode(await file.readAsString());
      if (decoded is Map && decoded['assets'] is Map) {
        return Map<String, Object?>.from(decoded['assets'] as Map);
      }
    } catch (_) {
      // Corrupt or mid-write index files never block reading.
    }
    return {};
  }

  Future<SharedDownloadAsset?> _findLegacyPixivPage(
    String workId,
    String pageIndex,
    List<String> wantedFormats,
  ) async {
    final file = File(legacyPixivIndexPath(workId));
    try {
      if (!await file.exists()) return null;
      final decoded = jsonDecode(await file.readAsString());
      if (decoded is! Map) return null;
      final pages = decoded['pages'];
      if (pages is! Map) return null;
      final rawPath = pages[pageIndex];
      if (rawPath is! String || rawPath.trim().isEmpty) return null;
      final trimmed = rawPath.trim();
      if (!await isPublishedFile(trimmed)) return null;
      final ext = extractExtension(trimmed);
      if (wantedFormats.isNotEmpty && !wantedFormats.contains(ext)) {
        return null;
      }
      return SharedDownloadAsset(
        source: 'pixiv',
        workId: workId,
        slot: 'p$pageIndex',
        variant: ext,
        kind: SharedMediaKind.fromExtension(ext),
        format: ext,
        path: trimmed,
        sizeBytes: await File(trimmed).length(),
      );
    } catch (_) {
      return null;
    }
  }
}
