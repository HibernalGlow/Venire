import 'package:flutter/foundation.dart';

/// Injection timing for a site extension content script.
enum VenireExtensionRunAt {
  /// Runs immediately inside the `AT_DOCUMENT_START` user script.
  documentStart,

  /// Runs once `DOMContentLoaded` has fired (or immediately if already ready).
  documentIdle,
}

final RegExp _kValidExtensionId = RegExp(r'^[A-Za-z0-9._-]{1,64}$');
final RegExp _kMatchPattern = RegExp(r'^(\*|https?)://([^/]+)(/.*)$');

/// Whether [id] is a safe identifier for namespacing storage and JS bridges.
bool isValidVenireExtensionId(String id) => _kValidExtensionId.hasMatch(id);

/// Parses a match pattern such as `*://*.example.com/gallery/*` into its
/// normalized scheme, lowercase host pattern, and path pattern.
///
/// Only `*`, `http`, and `https` schemes are accepted. Returns `null` for
/// malformed or non-web patterns (e.g. `file:///`, `javascript:`, `<all_urls>`).
({String scheme, String host, String path})? parseVenireExtensionMatchPattern(
  String pattern,
) {
  final RegExpMatch? match = _kMatchPattern.firstMatch(pattern.trim());
  if (match == null) return null;
  final String scheme = match.group(1)!.toLowerCase();
  final String host = match.group(2)!.toLowerCase().replaceAll(RegExp(r'\.$'), '');
  final String path = match.group(3)!;
  if (host.isEmpty || host.contains('@') || host.contains(':')) return null;
  if (host != '*' && host.contains('*') && !host.startsWith('*.')) return null;
  if (host.startsWith('*.') &&
      (host.length <= 2 || host.substring(2).contains('*'))) {
    return null;
  }
  return (scheme: scheme, host: host, path: path);
}

/// Extracts the normalized host pattern from [pattern], mirroring Fushi's
/// `webBrowserExtensionMatchHost` helper.
String? venireExtensionMatchHost(String pattern) =>
    parseVenireExtensionMatchPattern(pattern)?.host;

bool _isWebUri(Uri uri) =>
    (uri.scheme == 'http' || uri.scheme == 'https') &&
    uri.host.isNotEmpty &&
    uri.userInfo.isEmpty;

bool _hostMatches(String hostPattern, String hostname) {
  if (hostPattern == '*') return true;
  if (hostPattern.startsWith('*.')) {
    final String base = hostPattern.substring(2);
    return hostname == base || hostname.endsWith('.$base');
  }
  return hostname == hostPattern;
}

bool _pathMatches(String pathPattern, String actualPath) {
  if (pathPattern == '/*' || pathPattern == '*') return true;
  final String escaped = pathPattern
      .split('*')
      .map(RegExp.escape)
      .join('.*');
  return RegExp('^$escaped\$').hasMatch(actualPath);
}

/// Returns true when [uri] is a valid `http`/`https` address without userInfo
/// and matches at least one pattern in [patterns].
bool venireExtensionMatchesUri(Iterable<String> patterns, Uri uri) {
  if (!_isWebUri(uri)) return false;
  final String scheme = uri.scheme.toLowerCase();
  final String host = uri.host.toLowerCase().replaceAll(RegExp(r'\.$'), '');
  final String path = uri.path.isEmpty ? '/' : uri.path;
  for (final String raw in patterns) {
    final parsed = parseVenireExtensionMatchPattern(raw);
    if (parsed == null) continue;
    if (parsed.scheme != '*' && parsed.scheme != scheme) continue;
    if (!_hostMatches(parsed.host, host)) continue;
    if (!_pathMatches(parsed.path, path)) continue;
    return true;
  }
  return false;
}

/// A lightweight site-adapter extension package (MV3 `content_scripts` subset)
/// hosted inside [VenireBrowserExtensionHostFeature].
@immutable
class VenireBrowserExtension {
  VenireBrowserExtension({
    required this.id,
    required this.name,
    this.version = '1.0.0',
    required List<String> matches,
    List<String> js = const <String>[],
    this.css = '',
    this.runAt = VenireExtensionRunAt.documentIdle,
    this.enabled = true,
  }) : assert(
         isValidVenireExtensionId(id),
         'Invalid VenireBrowserExtension id: "$id"',
       ),
       matches = List<String>.unmodifiable(matches),
       js = List<String>.unmodifiable(js);

  final String id;
  final String name;
  final String version;
  final List<String> matches;
  final List<String> js;
  final String css;
  final VenireExtensionRunAt runAt;
  final bool enabled;

  /// Parses an MV3-style `manifest.json` (`content_scripts`) together with a
  /// map of relative asset path -> file text into one or more extensions.
  static List<VenireBrowserExtension> fromManifestJson(
    Map<String, dynamic> manifest, {
    required String id,
    required Map<String, String> files,
    bool enabled = true,
  }) {
    if (!isValidVenireExtensionId(id)) {
      throw ArgumentError.value(id, 'id', 'Invalid extension id');
    }
    final String name = (manifest['name'] as String?)?.trim().isNotEmpty == true
        ? (manifest['name'] as String).trim()
        : id;
    final String version =
        (manifest['version'] as String?)?.trim().isNotEmpty == true
        ? (manifest['version'] as String).trim()
        : '1.0.0';
    final Object? rawGroups = manifest['content_scripts'];
    if (rawGroups is! List<dynamic> || rawGroups.isEmpty) {
      return const <VenireBrowserExtension>[];
    }

    final List<VenireBrowserExtension> result = <VenireBrowserExtension>[];
    for (int i = 0; i < rawGroups.length; i++) {
      final Object? group = rawGroups[i];
      if (group is! Map) continue;
      final Object? rawMatches = group['matches'];
      if (rawMatches is! List<dynamic>) continue;
      final List<String> validMatches = <String>[
        for (final Object? m in rawMatches)
          if (m is String && parseVenireExtensionMatchPattern(m) != null) m,
      ];
      if (validMatches.isEmpty) continue;

      final List<String> jsSources = <String>[];
      final Object? rawJs = group['js'];
      if (rawJs is List<dynamic>) {
        for (final Object? path in rawJs) {
          if (path is String && files.containsKey(path)) {
            jsSources.add(files[path]!);
          }
        }
      }

      final StringBuffer cssBuffer = StringBuffer();
      final Object? rawCss = group['css'];
      if (rawCss is List<dynamic>) {
        for (final Object? path in rawCss) {
          if (path is String && files.containsKey(path)) {
            cssBuffer.writeln(files[path]!);
          }
        }
      }

      if (jsSources.isEmpty && cssBuffer.isEmpty) continue;

      final VenireExtensionRunAt runAt = group['run_at'] == 'document_start'
          ? VenireExtensionRunAt.documentStart
          : VenireExtensionRunAt.documentIdle;
      final String groupId = rawGroups.length == 1 ? id : '$id.g$i';
      result.add(
        VenireBrowserExtension(
          id: groupId,
          name: name,
          version: version,
          matches: validMatches,
          js: jsSources,
          css: cssBuffer.toString().trim(),
          runAt: runAt,
          enabled: enabled,
        ),
      );
    }
    return result;
  }
}
