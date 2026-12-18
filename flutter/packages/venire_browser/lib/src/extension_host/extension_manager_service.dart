import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'extension_models.dart';
import 'freya_extension_loader.dart';
import 'freya_extension_storage_backend.dart';

/// Pluggable HTTP text fetcher for installing/updating MV3 browser extensions.
typedef VenireExtensionHttpFetcher = Future<String> Function(Uri uri);

/// Compares two dot-separated semantic version strings (e.g. `1.2.0` vs `v1.10.0`).
/// Returns `> 0` if [a] is newer than [b], `0` if equal, `< 0` if older.
int compareVenireExtensionVersions(String a, String b) {
  (List<int>, String) parse(String raw) {
    final String stripped = raw
        .trim()
        .replaceFirst(RegExp(r'^[vV]'), '')
        .split('+')
        .first;
    final int dash = stripped.indexOf('-');
    final String core = dash >= 0 ? stripped.substring(0, dash) : stripped;
    final String prerelease = dash >= 0 ? stripped.substring(dash + 1) : '';
    final List<int> nums = core.isEmpty
        ? const <int>[0]
        : <int>[
            for (final String part in core.split('.')) int.tryParse(part) ?? 0,
          ];
    return (nums, prerelease);
  }

  final (List<int> va, String pa) = parse(a);
  final (List<int> vb, String pb) = parse(b);
  final int len = va.length > vb.length ? va.length : vb.length;
  for (int i = 0; i < len; i++) {
    final int na = i < va.length ? va[i] : 0;
    final int nb = i < vb.length ? vb[i] : 0;
    if (na != nb) return na.compareTo(nb);
  }
  if (pa.isEmpty && pb.isEmpty) return 0;
  if (pa.isEmpty) return 1;
  if (pb.isEmpty) return -1;
  return pa.compareTo(pb);
}

bool _isSafeWebUri(Uri? uri) =>
    uri != null &&
    (uri.scheme == 'http' || uri.scheme == 'https') &&
    uri.host.isNotEmpty &&
    uri.userInfo.isEmpty;

bool _isSafeEntity(FileSystemEntity entity) {
  try {
    return !FileSystemEntity.isLinkSync(entity.path);
  } on FileSystemException {
    return false;
  }
}

bool _isSafeRelativePath(String rawPath) {
  final String normalized = rawPath.trim().replaceAll(r'\', '/');
  if (normalized.isEmpty ||
      normalized.startsWith('/') ||
      normalized.contains(':')) {
    return false;
  }
  for (final String seg in normalized.split('/')) {
    if (seg.isEmpty || seg == '.' || seg == '..') return false;
  }
  return true;
}

/// Metadata snapshot of an installed MV3 browser extension under Freya.
@immutable
class VenireInstalledExtensionRecord {
  const VenireInstalledExtensionRecord({
    required this.id,
    required this.name,
    required this.version,
    required this.enabled,
    required this.matches,
    required this.runAt,
    required this.dirPath,
    this.description = '',
    this.updateUrl,
    this.homepage,
    this.availableUpdateVersion,
  });

  final String id;
  final String name;
  final String version;
  final String description;
  final bool enabled;
  final List<String> matches;
  final VenireExtensionRunAt runAt;
  final String dirPath;
  final String? updateUrl;
  final String? homepage;
  final String? availableUpdateVersion;

  bool get hasUpdateUrl =>
      updateUrl != null && _isSafeWebUri(Uri.tryParse(updateUrl!));

  bool get hasUpdate =>
      availableUpdateVersion != null &&
      compareVenireExtensionVersions(availableUpdateVersion!, version) > 0;

  VenireInstalledExtensionRecord copyWith({
    bool? enabled,
    String? availableUpdateVersion,
    bool clearAvailableUpdate = false,
  }) => VenireInstalledExtensionRecord(
    id: id,
    name: name,
    version: version,
    description: description,
    enabled: enabled ?? this.enabled,
    matches: matches,
    runAt: runAt,
    dirPath: dirPath,
    updateUrl: updateUrl,
    homepage: homepage,
    availableUpdateVersion: clearAvailableUpdate
        ? null
        : (availableUpdateVersion ?? this.availableUpdateVersion),
  );
}

/// Manages lifecycle, enable/disable toggles, local/network installation,
/// remote version checks, updates, and storage cleanup for Freya-hosted
/// MV3 browser extensions.
class VenireBrowserExtensionManager extends ChangeNotifier {
  VenireBrowserExtensionManager({
    Directory? extensionsDir,
    Directory? storageDir,
    VenireExtensionHttpFetcher? httpFetcher,
    this.maxAssetBytes = 256 * 1024,
  }) : extensionsDir = extensionsDir ?? resolveFreyaBrowserExtensionsDir(),
       storageDir = storageDir ?? resolveFreyaBrowserExtensionStorageDir(),
       _httpFetcher = httpFetcher ?? _defaultHttpFetch;

  final Directory extensionsDir;
  final Directory storageDir;
  final VenireExtensionHttpFetcher _httpFetcher;
  final int maxAssetBytes;

  List<VenireInstalledExtensionRecord> _installed =
      const <VenireInstalledExtensionRecord>[];
  bool _busy = false;
  String _statusMessage = '';
  String _errorMessage = '';
  final Set<String> _busyIds = <String>{};
  final Map<String, String> _knownUpdates = <String, String>{};
  bool _disposed = false;

  List<VenireInstalledExtensionRecord> get installed => _installed;
  bool get busy => _busy;
  String get statusMessage => _statusMessage;
  String get errorMessage => _errorMessage;
  bool isBusyFor(String id) => _busyIds.contains(id);

  int get updateAvailableCount =>
      _installed.where((VenireInstalledExtensionRecord r) => r.hasUpdate).length;

  void _safeNotify() {
    if (!_disposed) notifyListeners();
  }

  /// Scans [extensionsDir] and refreshes [installed].
  void refresh() {
    if (!_isSafeEntity(extensionsDir) || !extensionsDir.existsSync()) {
      _installed = const <VenireInstalledExtensionRecord>[];
      _safeNotify();
      return;
    }
    final List<FileSystemEntity> children;
    try {
      children = extensionsDir.listSync(followLinks: false);
    } on FileSystemException {
      _installed = const <VenireInstalledExtensionRecord>[];
      _safeNotify();
      return;
    }
    children.sort((a, b) => a.path.compareTo(b.path));

    final String sep = Platform.pathSeparator;
    final List<VenireInstalledExtensionRecord> records =
        <VenireInstalledExtensionRecord>[];
    for (final FileSystemEntity entity in children) {
      if (entity is! Directory || !_isSafeEntity(entity)) continue;
      final String id =
          entity.uri.pathSegments.where((s) => s.isNotEmpty).lastOrNull ?? '';
      if (!isValidVenireExtensionId(id) || id.contains('..')) continue;

      final File manifestFile = File('${entity.path}${sep}manifest.json');
      if (!_isSafeEntity(manifestFile) || !manifestFile.existsSync()) continue;
      try {
        if (manifestFile.lengthSync() > maxAssetBytes) continue;
        final Object? decoded = jsonDecode(manifestFile.readAsStringSync());
        if (decoded is! Map) continue;
        final Map<String, dynamic> manifest = Map<String, dynamic>.from(decoded);
        final String name =
            (manifest['name'] as String?)?.trim().isNotEmpty == true
            ? (manifest['name'] as String).trim()
            : id;
        final String version =
            (manifest['version'] as String?)?.trim().isNotEmpty == true
            ? (manifest['version'] as String).trim()
            : '1.0.0';
        final String description =
            (manifest['description'] as String?)?.trim() ?? '';
        final bool enabled = manifest['enabled'] != false;
        final String? updateUrl =
            (manifest['update_url'] as String?)?.trim().isNotEmpty == true
            ? (manifest['update_url'] as String).trim()
            : null;
        final String? homepage =
            (manifest['homepage_url'] as String?)?.trim().isNotEmpty == true
            ? (manifest['homepage_url'] as String).trim()
            : null;

        final List<String> matches = <String>[];
        VenireExtensionRunAt runAt = VenireExtensionRunAt.documentIdle;
        final Object? rawGroups = manifest['content_scripts'];
        if (rawGroups is List) {
          for (final Object? g in rawGroups) {
            if (g is! Map) continue;
            if (g['run_at'] == 'document_start') {
              runAt = VenireExtensionRunAt.documentStart;
            }
            final Object? rawMatches = g['matches'];
            if (rawMatches is List) {
              for (final Object? m in rawMatches) {
                if (m is String &&
                    parseVenireExtensionMatchPattern(m) != null &&
                    !matches.contains(m)) {
                  matches.add(m);
                }
              }
            }
          }
        }

        final String? cachedRemote = _knownUpdates[id];
        final String? availableUpdate =
            cachedRemote != null &&
                compareVenireExtensionVersions(cachedRemote, version) > 0
            ? cachedRemote
            : null;

        records.add(
          VenireInstalledExtensionRecord(
            id: id,
            name: name,
            version: version,
            description: description,
            enabled: enabled,
            matches: List<String>.unmodifiable(matches),
            runAt: runAt,
            dirPath: entity.path,
            updateUrl: updateUrl,
            homepage: homepage,
            availableUpdateVersion: availableUpdate,
          ),
        );
      } on Object {
        continue;
      }
    }

    _installed = List<VenireInstalledExtensionRecord>.unmodifiable(records);
    _safeNotify();
  }

  /// Toggles an installed extension's `enabled` flag in its `manifest.json`.
  Future<bool> setEnabled(String id, bool enabled) async {
    if (!isValidVenireExtensionId(id) || id.contains('..')) return false;
    final String sep = Platform.pathSeparator;
    final File manifestFile = File('${extensionsDir.path}$sep$id${sep}manifest.json');
    if (!_isSafeEntity(manifestFile) || !manifestFile.existsSync()) {
      return false;
    }
    _busyIds.add(id);
    _errorMessage = '';
    _safeNotify();
    try {
      final Object? decoded = jsonDecode(await manifestFile.readAsString());
      if (decoded is! Map) return false;
      final Map<String, dynamic> manifest = Map<String, dynamic>.from(decoded);
      manifest['enabled'] = enabled;
      await _writeFileAtomically(
        manifestFile,
        '${const JsonEncoder.withIndent('  ').convert(manifest)}\n',
      );
      refresh();
      return true;
    } on Object catch (e) {
      _errorMessage = '$e';
      _safeNotify();
      return false;
    } finally {
      _busyIds.remove(id);
      _safeNotify();
    }
  }

  /// Installs or updates an MV3 extension from a remote `manifest.json` URL.
  Future<String> installFromManifestUrl(
    Uri manifestUri, {
    String? overrideId,
  }) async {
    if (!_isSafeWebUri(manifestUri)) {
      throw const FormatException('Only http/https manifest URLs are supported');
    }
    _busy = true;
    _errorMessage = '';
    _statusMessage = 'Downloading manifest...';
    _safeNotify();

    try {
      final String manifestRaw = await _httpFetcher(manifestUri);
      if (utf8.encode(manifestRaw).length > maxAssetBytes) {
        throw const FormatException('Manifest exceeds size limit');
      }
      final Object? decoded = jsonDecode(manifestRaw);
      if (decoded is! Map) {
        throw const FormatException('Manifest must be a JSON object');
      }
      final Map<String, dynamic> manifest = Map<String, dynamic>.from(decoded);
      final String id = _resolveInstallId(
        overrideId: overrideId,
        manifest: manifest,
        manifestUri: manifestUri,
      );
      if (!isValidVenireExtensionId(id) || id.contains('..')) {
        throw FormatException('Invalid extension id: $id');
      }

      final Object? rawGroups = manifest['content_scripts'];
      if (rawGroups is! List || rawGroups.isEmpty) {
        throw const FormatException('Manifest is missing content_scripts');
      }

      final Set<String> assetPaths = <String>{};
      bool hasValidMatch = false;
      for (final Object? group in rawGroups) {
        if (group is! Map) continue;
        final Object? rawMatches = group['matches'];
        if (rawMatches is List) {
          for (final Object? m in rawMatches) {
            if (m is String && parseVenireExtensionMatchPattern(m) != null) {
              hasValidMatch = true;
            }
          }
        }
        for (final String field in const <String>['js', 'css']) {
          final Object? list = group[field];
          if (list is! List) continue;
          for (final Object? item in list) {
            if (item is String && _isSafeRelativePath(item)) {
              assetPaths.add(item);
            }
          }
        }
      }
      if (!hasValidMatch || assetPaths.isEmpty) {
        throw const FormatException(
          'Manifest must contain valid matches and at least one js/css asset',
        );
      }

      final Map<String, String> downloadedAssets = <String, String>{};
      for (final String rel in assetPaths) {
        _statusMessage = 'Downloading $rel...';
        _safeNotify();
        final Uri assetUri = manifestUri.resolve(rel);
        if (!_isSafeWebUri(assetUri)) {
          throw FormatException('Unsafe asset URL: $assetUri');
        }
        final String body = await _httpFetcher(assetUri);
        if (utf8.encode(body).length > maxAssetBytes) {
          throw FormatException('Asset exceeds size limit: $rel');
        }
        downloadedAssets[rel] = body;
      }

      // Preserve existing enabled state on update and record update_url.
      final VenireInstalledExtensionRecord? existing = _installed
          .where((r) => r.id == id)
          .firstOrNull;
      manifest['enabled'] = existing?.enabled ?? (manifest['enabled'] != false);
      if ((manifest['update_url'] as String?)?.trim().isEmpty ?? true) {
        manifest['update_url'] = manifestUri.toString();
      }

      await _writeBundleToDisk(
        id: id,
        manifest: manifest,
        files: downloadedAssets,
      );
      _knownUpdates.remove(id);
      refresh();
      return id;
    } on Object catch (e) {
      _errorMessage = '$e';
      rethrow;
    } finally {
      _busy = false;
      _statusMessage = '';
      _safeNotify();
    }
  }

  /// Creates or overwrites a local MV3 extension bundle directly from user input.
  Future<void> installManual({
    required String id,
    required String name,
    required List<String> matches,
    required String js,
    String css = '',
    String version = '1.0.0',
    String description = '',
    String? updateUrl,
    VenireExtensionRunAt runAt = VenireExtensionRunAt.documentIdle,
  }) async {
    final String cleanId = id.trim();
    if (!isValidVenireExtensionId(cleanId) || cleanId.contains('..')) {
      throw FormatException('Invalid extension id: $cleanId');
    }
    final List<String> validMatches = <String>[
      for (final String raw in matches)
        if (parseVenireExtensionMatchPattern(raw.trim()) != null) raw.trim(),
    ];
    if (validMatches.isEmpty) {
      throw const FormatException('At least one valid http/https match pattern is required');
    }
    if (js.trim().isEmpty && css.trim().isEmpty) {
      throw const FormatException('Script or CSS content cannot be empty');
    }

    _busy = true;
    _errorMessage = '';
    _statusMessage = 'Saving $cleanId...';
    _safeNotify();

    try {
      final Map<String, String> files = <String, String>{};
      final Map<String, Object?> group = <String, Object?>{
        'matches': validMatches,
        'run_at': runAt == VenireExtensionRunAt.documentStart
            ? 'document_start'
            : 'document_idle',
      };
      if (js.trim().isNotEmpty) {
        files['content.js'] = js;
        group['js'] = const <String>['content.js'];
      }
      if (css.trim().isNotEmpty) {
        files['style.css'] = css;
        group['css'] = const <String>['style.css'];
      }
      final String? cleanUpdateUrl =
          updateUrl != null && _isSafeWebUri(Uri.tryParse(updateUrl.trim()))
          ? updateUrl.trim()
          : null;
      final Map<String, dynamic> manifest = <String, dynamic>{
        'manifest_version': 3,
        'name': name.trim().isEmpty ? cleanId : name.trim(),
        'version': version.trim().isEmpty ? '1.0.0' : version.trim(),
        if (description.trim().isNotEmpty) 'description': description.trim(),
        if (cleanUpdateUrl != null) 'update_url': cleanUpdateUrl,
        'enabled': true,
        'content_scripts': <Object?>[group],
      };

      await _writeBundleToDisk(id: cleanId, manifest: manifest, files: files);
      _knownUpdates.remove(cleanId);
      refresh();
    } on Object catch (e) {
      _errorMessage = '$e';
      rethrow;
    } finally {
      _busy = false;
      _statusMessage = '';
      _safeNotify();
    }
  }

  /// Checks remote `update_url` for a single installed extension.
  /// Returns the newer version string if an update is available, else `null`.
  Future<String?> checkForUpdate(String id) async {
    final VenireInstalledExtensionRecord? record = _installed
        .where((r) => r.id == id)
        .firstOrNull;
    if (record == null || !record.hasUpdateUrl) return null;

    _busyIds.add(id);
    _errorMessage = '';
    _safeNotify();
    try {
      final Uri uri = Uri.parse(record.updateUrl!);
      final String raw = await _httpFetcher(uri);
      final Object? decoded = jsonDecode(raw);
      if (decoded is! Map) return null;
      final String remoteVersion =
          (decoded['version'] as String?)?.trim() ?? '';
      if (remoteVersion.isEmpty) return null;
      if (compareVenireExtensionVersions(remoteVersion, record.version) > 0) {
        _knownUpdates[id] = remoteVersion;
        refresh();
        return remoteVersion;
      }
      _knownUpdates.remove(id);
      refresh();
      return null;
    } on Object catch (e) {
      _errorMessage = '$e';
      _safeNotify();
      return null;
    } finally {
      _busyIds.remove(id);
      _safeNotify();
    }
  }

  /// Checks updates for all installed extensions that declare `update_url`.
  /// Returns the number of extensions with newer versions available.
  Future<int> checkAllUpdates() async {
    _busy = true;
    _errorMessage = '';
    _statusMessage = 'Checking updates...';
    _safeNotify();
    int found = 0;
    try {
      final List<VenireInstalledExtensionRecord> targets = _installed
          .where((r) => r.hasUpdateUrl)
          .toList();
      for (final VenireInstalledExtensionRecord rec in targets) {
        final String? newer = await checkForUpdate(rec.id);
        if (newer != null) found++;
      }
      return found;
    } finally {
      _busy = false;
      _statusMessage = '';
      _safeNotify();
    }
  }

  /// Downloads and installs the latest version from the extension's `update_url`.
  Future<bool> updateExtension(String id) async {
    final VenireInstalledExtensionRecord? record = _installed
        .where((r) => r.id == id)
        .firstOrNull;
    if (record == null || !record.hasUpdateUrl) return false;
    _busyIds.add(id);
    _safeNotify();
    try {
      await installFromManifestUrl(Uri.parse(record.updateUrl!), overrideId: id);
      return true;
    } finally {
      _busyIds.remove(id);
      _safeNotify();
    }
  }

  /// Deletes an extension's persisted Freya storage file.
  Future<void> clearStorage(String id) async {
    if (!isValidVenireExtensionId(id) || id.contains('..')) return;
    final String sep = Platform.pathSeparator;
    final File file = File('${storageDir.path}$sep$id.json');
    if (!_isSafeEntity(file)) return;
    try {
      if (await file.exists()) {
        await file.delete();
      }
    } on FileSystemException {
      // Ignore best-effort cleanup failure.
    }
  }

  /// Uninstalls an extension directory from Freya and clears its storage.
  Future<bool> uninstall(String id) async {
    if (!isValidVenireExtensionId(id) || id.contains('..')) return false;
    final String sep = Platform.pathSeparator;
    final Directory target = Directory('${extensionsDir.path}$sep$id');
    if (!_isSafeEntity(target)) return false;

    _busyIds.add(id);
    _errorMessage = '';
    _safeNotify();
    try {
      if (await target.exists()) {
        await target.delete(recursive: true);
      }
      await clearStorage(id);
      _knownUpdates.remove(id);
      refresh();
      return true;
    } on Object catch (e) {
      _errorMessage = '$e';
      _safeNotify();
      return false;
    } finally {
      _busyIds.remove(id);
      _safeNotify();
    }
  }

  Future<void> _writeBundleToDisk({
    required String id,
    required Map<String, dynamic> manifest,
    required Map<String, String> files,
  }) async {
    final String sep = Platform.pathSeparator;
    await extensionsDir.create(recursive: true);
    if (!_isSafeEntity(extensionsDir)) {
      throw const FileSystemException('Unsafe extensions directory');
    }
    final Directory extDir = Directory('${extensionsDir.path}$sep$id');
    if (!_isSafeEntity(extDir)) {
      throw const FileSystemException('Unsafe extension directory');
    }
    await extDir.create(recursive: true);

    for (final MapEntry<String, String> entry in files.entries) {
      if (!_isSafeRelativePath(entry.key)) continue;
      final List<String> segments = entry.key.replaceAll(r'\', '/').split('/');
      final File target = File(<String>[extDir.path, ...segments].join(sep));
      await target.parent.create(recursive: true);
      await _writeFileAtomically(target, entry.value);
    }

    final File manifestFile = File('${extDir.path}${sep}manifest.json');
    await _writeFileAtomically(
      manifestFile,
      '${const JsonEncoder.withIndent('  ').convert(manifest)}\n',
    );
  }

  Future<void> _writeFileAtomically(File target, String content) async {
    if (!_isSafeEntity(target)) {
      throw const FileSystemException('Refusing to write symlink target');
    }
    final File tmp = File('${target.path}.tmp');
    if (!_isSafeEntity(tmp)) {
      throw const FileSystemException('Refusing to write symlink temp file');
    }
    await tmp.writeAsString(content, flush: true);
    try {
      await tmp.rename(target.path);
    } on FileSystemException {
      await target.writeAsString(content, flush: true);
      try {
        if (await tmp.exists()) await tmp.delete();
      } on FileSystemException {
        // Ignore temp cleanup failure.
      }
    }
  }

  String _resolveInstallId({
    required String? overrideId,
    required Map<String, dynamic> manifest,
    required Uri manifestUri,
  }) {
    if (overrideId != null && overrideId.trim().isNotEmpty) {
      return overrideId.trim();
    }
    final String fromManifest = (manifest['id'] as String?)?.trim() ?? '';
    if (fromManifest.isNotEmpty) return fromManifest;
    final List<String> segs = manifestUri.pathSegments
        .where((s) => s.isNotEmpty)
        .toList();
    if (segs.length >= 2 && segs.last.toLowerCase() == 'manifest.json') {
      final String candidate = segs[segs.length - 2].replaceAll(
        RegExp(r'[^A-Za-z0-9._-]'),
        '_',
      );
      if (isValidVenireExtensionId(candidate)) return candidate;
    }
    final String nameFallback = (manifest['name'] as String? ?? 'ext')
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9._-]+'), '_')
        .replaceAll(RegExp(r'^_+|_+$'), '');
    return nameFallback.isEmpty ? 'site.custom' : nameFallback;
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}

Future<String> _defaultHttpFetch(Uri uri) async {
  if (!_isSafeWebUri(uri)) {
    throw FormatException('Unsupported URL: $uri');
  }
  final HttpClient client = HttpClient()
    ..connectionTimeout = const Duration(seconds: 12);
  try {
    final HttpClientRequest request = await client
        .getUrl(uri)
        .timeout(const Duration(seconds: 15));
    request.headers.set(HttpHeaders.acceptHeader, 'application/json, text/*');
    final HttpClientResponse response = await request.close().timeout(
      const Duration(seconds: 15),
    );
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw HttpException('HTTP ${response.statusCode}', uri: uri);
    }
    return await response
        .transform(utf8.decoder)
        .join()
        .timeout(const Duration(seconds: 15));
  } finally {
    client.close(force: true);
  }
}
