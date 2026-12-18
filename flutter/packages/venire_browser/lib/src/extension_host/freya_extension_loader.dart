import 'dart:convert';
import 'dart:io';

import 'extension_models.dart';
import 'freya_extension_storage_backend.dart';

/// Canonical subpath under `<freyaRoot>` for user-installed MV3 browser
/// extension bundles (ADR-0023: `.freya/projects/venire/plugins/...`).
const String kFreyaBrowserExtensionsSubpath =
    'projects/venire/plugins/browser_extensions/extensions';

/// Resolves `<freyaRoot>/projects/venire/plugins/browser_extensions/extensions`.
Directory resolveFreyaBrowserExtensionsDir({
  Directory? freyaRootOverride,
  Map<String, String>? environment,
}) {
  final Directory root = resolveFreyaRootDirectory(
    freyaRootOverride: freyaRootOverride,
    environment: environment,
  );
  final String sep = Platform.pathSeparator;
  final String base = root.path.replaceAll(RegExp(r'[/\\]+$'), '');
  return Directory(
    <String>[base, ...kFreyaBrowserExtensionsSubpath.split('/')].join(sep),
  );
}

bool _isSafePathEntity(FileSystemEntity entity) {
  try {
    return !FileSystemEntity.isLinkSync(entity.path);
  } on FileSystemException {
    return false;
  }
}

bool _isSafeRelativeAssetPath(String rawPath) {
  final String normalized = rawPath.trim().replaceAll(r'\', '/');
  if (normalized.isEmpty ||
      normalized.startsWith('/') ||
      normalized.contains(':')) {
    return false;
  }
  final List<String> segments = normalized.split('/');
  for (final String seg in segments) {
    if (seg.isEmpty || seg == '.' || seg == '..') return false;
  }
  return true;
}

List<VenireBrowserExtension> _parseExtensionDirectorySync(
  Directory entity, {
  required int maxAssetBytes,
}) {
  if (!_isSafePathEntity(entity)) return const <VenireBrowserExtension>[];
  final String extId =
      entity.uri.pathSegments.where((s) => s.isNotEmpty).lastOrNull ?? '';
  if (!isValidVenireExtensionId(extId) || extId.contains('..')) {
    return const <VenireBrowserExtension>[];
  }

  final String sep = Platform.pathSeparator;
  final File manifestFile = File('${entity.path}${sep}manifest.json');
  if (!_isSafePathEntity(manifestFile) || !manifestFile.existsSync()) {
    return const <VenireBrowserExtension>[];
  }

  Map<String, dynamic> manifest;
  try {
    final int len = manifestFile.lengthSync();
    if (len <= 0 || len > maxAssetBytes) return const <VenireBrowserExtension>[];
    final Object? decoded = jsonDecode(manifestFile.readAsStringSync());
    if (decoded is! Map) return const <VenireBrowserExtension>[];
    manifest = Map<String, dynamic>.from(decoded);
  } on Object {
    return const <VenireBrowserExtension>[];
  }

  final Object? rawGroups = manifest['content_scripts'];
  if (rawGroups is! List) return const <VenireBrowserExtension>[];
  final Set<String> assetPaths = <String>{};
  for (final Object? group in rawGroups) {
    if (group is! Map) continue;
    for (final String field in const <String>['js', 'css']) {
      final Object? list = group[field];
      if (list is! List) continue;
      for (final Object? item in list) {
        if (item is String && _isSafeRelativeAssetPath(item)) {
          assetPaths.add(item);
        }
      }
    }
  }

  final Map<String, String> files = <String, String>{};
  for (final String rel in assetPaths) {
    final List<String> segments = rel.replaceAll(r'\', '/').split('/');
    final File assetFile = File(<String>[entity.path, ...segments].join(sep));
    if (!_isSafePathEntity(assetFile) || !assetFile.existsSync()) continue;
    try {
      final int len = assetFile.lengthSync();
      if (len <= 0 || len > maxAssetBytes) continue;
      files[rel] = assetFile.readAsStringSync();
    } on Object {
      continue;
    }
  }

  final bool enabled = manifest['enabled'] != false;
  return VenireBrowserExtension.fromManifestJson(
    manifest,
    id: extId,
    files: files,
    enabled: enabled,
  );
}

/// Synchronously loads MV3 `content_scripts` extension folders from
/// [extensionsDir] so `VenireBrowser` can register `AT_DOCUMENT_START` user
/// scripts on the very first WebView mount without startup races.
///
/// Invalid directories, symlinks, path-traversal asset paths, oversized files,
/// and malformed manifests are skipped gracefully without throwing.
List<VenireBrowserExtension> loadFreyaBrowserExtensionsSync({
  Directory? extensionsDir,
  Directory? freyaRootOverride,
  Map<String, String>? environment,
  int maxAssetBytes = 256 * 1024,
}) {
  final Directory root =
      extensionsDir ??
      resolveFreyaBrowserExtensionsDir(
        freyaRootOverride: freyaRootOverride,
        environment: environment,
      );
  if (!_isSafePathEntity(root) || !root.existsSync()) {
    return const <VenireBrowserExtension>[];
  }

  final List<FileSystemEntity> children;
  try {
    children = root.listSync(followLinks: false);
  } on FileSystemException {
    return const <VenireBrowserExtension>[];
  }
  children.sort((a, b) => a.path.compareTo(b.path));

  final List<VenireBrowserExtension> loaded = <VenireBrowserExtension>[];
  for (final FileSystemEntity entity in children) {
    if (entity is! Directory) continue;
    loaded.addAll(
      _parseExtensionDirectorySync(entity, maxAssetBytes: maxAssetBytes),
    );
  }
  return List<VenireBrowserExtension>.unmodifiable(loaded);
}

/// Async counterpart to [loadFreyaBrowserExtensionsSync].
Future<List<VenireBrowserExtension>> loadFreyaBrowserExtensions({
  Directory? extensionsDir,
  Directory? freyaRootOverride,
  Map<String, String>? environment,
  int maxAssetBytes = 256 * 1024,
}) async => loadFreyaBrowserExtensionsSync(
  extensionsDir: extensionsDir,
  freyaRootOverride: freyaRootOverride,
  environment: environment,
  maxAssetBytes: maxAssetBytes,
);
