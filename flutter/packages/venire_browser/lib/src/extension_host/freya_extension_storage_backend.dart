import 'dart:convert';
import 'dart:io';

import 'extension_models.dart';
import 'extension_storage.dart';

/// Canonical subpath under `<freyaRoot>` for Venire browser extension storage
/// (ADR-0023: `.freya/projects/venire/plugins/...`).
const String kFreyaBrowserExtensionStorageSubpath =
    'projects/venire/plugins/browser_extensions/storage';

const String _kFreyaDirName = '.freya';
const String _kAndroidDefaultFreyaRoot = '/storage/emulated/0/.freya';

String _joinPlatform(String base, List<String> segments) {
  final String sep = Platform.pathSeparator;
  final String trimmed = base.replaceAll(RegExp(r'[/\\]+$'), '');
  return <String>[trimmed, ...segments].join(sep);
}

String _ensureDotFreyaSuffix(String rawRoot) {
  final String trimmed = rawRoot.trim().replaceAll(RegExp(r'[/\\]+$'), '');
  final List<String> parts = trimmed.split(RegExp(r'[/\\]+'));
  if (parts.isNotEmpty && parts.last == _kFreyaDirName) {
    return trimmed;
  }
  return _joinPlatform(trimmed, const <String>[_kFreyaDirName]);
}

/// Resolves the canonical Freya root directory following ADR-0023:
/// - Explicit [freyaRootOverride] or `FREYA_ROOT` env var (appending `.freya`
///   if not already ending with `.freya`)
/// - Android: `/storage/emulated/0/.freya`
/// - macOS / Linux: `$HOME/.freya`
/// - Windows: `%USERPROFILE%\.freya`
Directory resolveFreyaRootDirectory({
  Directory? freyaRootOverride,
  Map<String, String>? environment,
}) {
  if (freyaRootOverride != null) {
    final String path = freyaRootOverride.path.trim();
    if (path.isNotEmpty) {
      return Directory(_ensureDotFreyaSuffix(path));
    }
  }
  final Map<String, String> env = environment ?? Platform.environment;
  final String? envOverride = env['FREYA_ROOT']?.trim();
  if (envOverride != null && envOverride.isNotEmpty) {
    return Directory(_ensureDotFreyaSuffix(envOverride));
  }
  if (Platform.isAndroid) {
    return Directory(_kAndroidDefaultFreyaRoot);
  }
  final String home = Platform.isWindows
      ? (env['USERPROFILE'] ?? env['HOME'] ?? '').trim()
      : (env['HOME'] ?? env['USERPROFILE'] ?? '').trim();
  if (home.isEmpty) {
    return Directory(_kFreyaDirName);
  }
  return Directory(_joinPlatform(home, const <String>[_kFreyaDirName]));
}

/// Resolves `<freyaRoot>/projects/venire/plugins/browser_extensions/storage`.
Directory resolveFreyaBrowserExtensionStorageDir({
  Directory? freyaRootOverride,
  Map<String, String>? environment,
}) {
  final Directory root = resolveFreyaRootDirectory(
    freyaRootOverride: freyaRootOverride,
    environment: environment,
  );
  return Directory(
    _joinPlatform(
      root.path,
      kFreyaBrowserExtensionStorageSubpath.split('/'),
    ),
  );
}

/// File-backed [VenireExtensionStorageBackend] persisting each extension's
/// `chrome.storage.local` namespace as an isolated JSON file under Freya's
/// Venire project plugin directory:
///
/// `<freyaRoot>/projects/venire/plugins/browser_extensions/storage/<extId>.json`
///
/// Safety properties:
/// - Strictly validates [extensionId] against [isValidVenireExtensionId] and
///   rejects path traversal (`..`, `/`, `\`) or symlinks.
/// - Writes atomically via `<extId>.json.tmp` + rename (with Windows fallback).
/// - Caps loaded file size to [maxReadBytes] and degrades corrupted JSON to `{}`.
final class FreyaVenireExtensionStorageBackend
    implements VenireExtensionStorageBackend {
  FreyaVenireExtensionStorageBackend({
    Directory? storageDir,
    Directory? freyaRootOverride,
    Map<String, String>? environment,
    this.maxReadBytes = 256 * 1024,
  }) : storageDir =
           storageDir ??
           resolveFreyaBrowserExtensionStorageDir(
             freyaRootOverride: freyaRootOverride,
             environment: environment,
           );

  /// Directory containing `<extensionId>.json` namespace files.
  final Directory storageDir;

  /// Hard upper bound on bytes read from a single namespace file.
  final int maxReadBytes;

  File? _fileFor(String extensionId) {
    if (!isValidVenireExtensionId(extensionId) ||
        extensionId.contains('..') ||
        extensionId.contains('/') ||
        extensionId.contains(r'\')) {
      return null;
    }
    return File(
      _joinPlatform(storageDir.path, <String>['$extensionId.json']),
    );
  }

  bool _isSafeTarget(FileSystemEntity entity) {
    try {
      return !FileSystemEntity.isLinkSync(entity.path);
    } on FileSystemException {
      return false;
    }
  }

  @override
  Future<Map<String, Object?>> loadNamespace(String extensionId) async {
    final File? file = _fileFor(extensionId);
    if (file == null) return <String, Object?>{};
    try {
      if (!_isSafeTarget(storageDir) || !_isSafeTarget(file)) {
        return <String, Object?>{};
      }
      if (!await file.exists()) return <String, Object?>{};
      final int length = await file.length();
      if (length <= 0 || length > maxReadBytes) {
        return <String, Object?>{};
      }
      final String raw = await file.readAsString();
      final Object? decoded = jsonDecode(raw);
      if (decoded is! Map) return <String, Object?>{};
      return <String, Object?>{
        for (final MapEntry<Object?, Object?> e in decoded.entries)
          if (e.key is String) e.key! as String: e.value,
      };
    } on Object {
      return <String, Object?>{};
    }
  }

  @override
  Future<void> saveNamespace(
    String extensionId,
    Map<String, Object?> data,
  ) async {
    final File? file = _fileFor(extensionId);
    if (file == null) return;
    if (!_isSafeTarget(storageDir) || !_isSafeTarget(file)) return;

    if (data.isEmpty) {
      try {
        if (await file.exists()) {
          await file.delete();
        }
      } on FileSystemException {
        // Ignore best-effort cleanup failure.
      }
      return;
    }

    await storageDir.create(recursive: true);
    if (!_isSafeTarget(storageDir)) return;

    final String encoded = '${const JsonEncoder.withIndent('  ').convert(data)}\n';
    final File tmp = File('${file.path}.tmp');
    if (!_isSafeTarget(tmp)) return;

    await tmp.writeAsString(encoded, flush: true);
    try {
      await tmp.rename(file.path);
    } on FileSystemException {
      // Windows rename does not overwrite existing files; fall back safely.
      await file.writeAsString(encoded, flush: true);
      try {
        if (await tmp.exists()) {
          await tmp.delete();
        }
      } on FileSystemException {
        // Ignore temp cleanup failure.
      }
    }
  }
}
