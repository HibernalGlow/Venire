import 'dart:io';

import 'package:flutter/services.dart';

/// Result returned when the user selects a custom SAF tree on Android.
final class FreyaSafTreeSelection {
  const FreyaSafTreeSelection({
    required this.treeUri,
    required this.displayName,
    required this.permissionOk,
  });

  final String treeUri;
  final String displayName;
  final bool permissionOk;

  factory FreyaSafTreeSelection.fromMap(Map<Object?, Object?> raw) {
    return FreyaSafTreeSelection(
      treeUri: (raw['treeUri'] as String?) ?? '',
      displayName: (raw['displayName'] as String?) ?? 'Freya',
      permissionOk: raw['permissionOk'] != false,
    );
  }
}

/// Result returned after atomic MediaStore publishing on Android.
final class FreyaMediaStorePublishResult {
  const FreyaMediaStorePublishResult({
    required this.contentUri,
    required this.bytesWritten,
    required this.relativePath,
    this.path,
  });

  final String contentUri;
  final int bytesWritten;
  final String relativePath;
  final String? path;

  factory FreyaMediaStorePublishResult.fromMap(Map<Object?, Object?> raw) {
    return FreyaMediaStorePublishResult(
      contentUri: (raw['contentUri'] as String?) ?? '',
      bytesWritten: (raw['bytesWritten'] as num?)?.toInt() ?? 0,
      relativePath: (raw['relativePath'] as String?) ?? '',
      path: raw['path'] as String?,
    );
  }
}

/// Result returned after atomic SAF document publishing on Android.
final class FreyaSafPublishResult {
  const FreyaSafPublishResult({
    required this.documentUri,
    required this.bytesWritten,
  });

  final String documentUri;
  final int bytesWritten;

  factory FreyaSafPublishResult.fromMap(Map<Object?, Object?> raw) {
    return FreyaSafPublishResult(
      documentUri: (raw['documentUri'] as String?) ?? '',
      bytesWritten: (raw['bytesWritten'] as num?)?.toInt() ?? 0,
    );
  }
}

/// Platform channel bridge to Android's `FreyaStorageBridge` (`com.hibernalglow.freya/storage`).
/// On non-Android platforms (macOS/Windows/Linux/iOS), Android-only operations gracefully no-op.
class FreyaPlatformStorageBridge {
  const FreyaPlatformStorageBridge({
    MethodChannel channel = defaultChannel,
    bool? forceAndroidForTest,
  }) : _channel = channel,
       _forceAndroidForTest = forceAndroidForTest;

  static const String channelName = 'com.hibernalglow.freya/storage';
  static const MethodChannel defaultChannel = MethodChannel(channelName);

  final MethodChannel _channel;
  final bool? _forceAndroidForTest;

  bool get _isAndroid => _forceAndroidForTest ?? Platform.isAndroid;

  /// Launches Android's `ACTION_OPEN_DOCUMENT_TREE` picker and persists read/write access.
  /// Returns `null` if cancelled or invoked on non-Android platforms.
  Future<FreyaSafTreeSelection?> pickSafTree() async {
    if (!_isAndroid) return null;
    final raw = await _channel.invokeMethod<Map<Object?, Object?>>(
      'pickSafTree',
    );
    if (raw == null) return null;
    final selection = FreyaSafTreeSelection.fromMap(raw);
    return selection.treeUri.isEmpty ? null : selection;
  }

  /// Checks whether the persisted SAF read/write permission for [treeUri] is still valid.
  Future<bool> checkSafPermission(String treeUri) async {
    if (!_isAndroid || treeUri.trim().isEmpty) return false;
    final ok = await _channel.invokeMethod<bool>('checkSafPermission', {
      'treeUri': treeUri.trim(),
    });
    return ok == true;
  }

  /// Creates the public Download subdirectory through MediaStore, without storage permission prompts.
  Future<String?> ensureMediaStoreDirectory(String relativePath) async =>
      (await prepareMediaStoreDirectory(relativePath))?.relativePath;

  /// Returns a filesystem path only when the host verified direct file access.
  Future<({String relativePath, String? writablePath})?>
  prepareMediaStoreDirectory(String relativePath) async {
    if (!_isAndroid) return null;
    final raw = await _channel.invokeMethod<Map<Object?, Object?>>(
      'ensureMediaStoreDirectory',
      {'relativePath': relativePath},
    );
    final created = raw?['relativePath'] as String?;
    if (created == null || created.isEmpty) return null;
    final path = raw?['writablePath'] as String?;
    return (
      relativePath: created,
      writablePath:
          path != null && path.startsWith('/') && path.endsWith('/$created')
          ? path
          : null,
    );
  }

  /// Atomically publishes a private staged file to Android MediaStore
  /// (`Pictures/Freya/<app>`, `Movies/Freya/<app>`, or `Download/Freya/<app>`).
  Future<FreyaMediaStorePublishResult?> publishToMediaStore({
    required String stagedPath,
    required String collection,
    required String relativePath,
    required String fileName,
    required String mimeType,
  }) async {
    if (!_isAndroid) return null;
    final raw = await _channel.invokeMethod<Map<Object?, Object?>>(
      'publishToMediaStore',
      {
        'stagedPath': stagedPath,
        'collection': collection,
        'relativePath': relativePath,
        'fileName': fileName,
        'mimeType': mimeType,
      },
    );
    if (raw == null) return null;
    return FreyaMediaStorePublishResult.fromMap(raw);
  }

  /// Atomically writes a private staged file into a persisted Android SAF tree.
  Future<FreyaSafPublishResult?> publishToSafTree({
    required String stagedPath,
    required String treeUri,
    required String relativePath,
    required String fileName,
    required String mimeType,
  }) async {
    if (!_isAndroid) return null;
    final raw = await _channel.invokeMethod<Map<Object?, Object?>>(
      'publishToSafTree',
      {
        'stagedPath': stagedPath,
        'treeUri': treeUri,
        'relativePath': relativePath,
        'fileName': fileName,
        'mimeType': mimeType,
      },
    );
    if (raw == null) return null;
    return FreyaSafPublishResult.fromMap(raw);
  }

  /// Invokes Android `MediaScannerConnection.scanFile` after `.nomedia` changes or downloads.
  /// Returns the number of rescanned paths (0 on desktop).
  Future<int> rescanMediaPaths(List<String> paths) async {
    if (!_isAndroid) return 0;
    final clean = paths
        .map((p) => p.trim())
        .where((p) => p.isNotEmpty)
        .toList(growable: false);
    if (clean.isEmpty) return 0;
    final raw = await _channel.invokeMethod<Map<Object?, Object?>>(
      'rescanMediaPaths',
      {'paths': clean},
    );
    return (raw?['scannedCount'] as num?)?.toInt() ?? 0;
  }
}
