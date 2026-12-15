import 'dart:async';
import 'dart:collection';
import 'dart:io' show Directory, File, HttpClient, Platform;

import 'package:flutter/foundation.dart'
    show ValueListenable, ValueNotifier, kIsWeb, visibleForTesting;
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

/// Shared Twitter Emoji (Twemoji) renderer backed by Freya's canonical shared
/// resources directory (`<freya_root>/shared/resources/fonts/twemoji/`).
///
/// Cross-platform strategy (macOS / iOS / Android / Windows / Linux):
/// - Looks up pre-cached 72x72 Twemoji PNGs in Freya's shared directory by
///   canonical lowercase hex codepoint (`<codepoint>.png`).
/// - On cache miss, renders the system emoji immediately as a placeholder while
///   fetching the missing 2–4 KB PNG on demand from official Twemoji CDNs
///   (jsDelivr primary, cdnjs fallback) and atomically persisting it into
///   Freya's shared directory for permanent offline reuse across apps.
/// - Avoids dynamic COLR/CPAL TTF loading (which renders blank on macOS/iOS
///   CoreText/Impeller) so every platform gets identical full-color Twemoji.
abstract final class VenireEmojiFont {
  static const String twemojiFamily = 'VenireTwemoji';
  static const String twemojiFileName = 'Twemoji.Mozilla.ttf';
  static const String twemojiPngDirName = 'twemoji';

  /// Official community-maintained Twemoji (`jdecked/twemoji`) CDN mirrors,
  /// tried in order on cache miss.
  static const List<String> defaultCdnBaseUrls = <String>[
    'https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.1/assets/',
    'https://cdnjs.cloudflare.com/ajax/libs/twemoji/15.1.0/72x72/',
  ];

  static const Duration _failureCooldown = Duration(minutes: 5);
  static const Duration _connectTimeout = Duration(seconds: 6);
  static const Duration _requestTimeout = Duration(seconds: 8);
  static const int _maxConcurrentDownloads = 6;
  static const List<int> _pngMagicHeader = <int>[
    0x89,
    0x50,
    0x4E,
    0x47,
    0x0D,
    0x0A,
    0x1A,
    0x0A,
  ];

  static final ValueNotifier<bool> _loaded = ValueNotifier<bool>(false);
  static final ValueNotifier<int> _revision = ValueNotifier<int>(0);

  static String? _writableCacheDir;
  static final Map<String, String> _pngPathCache = <String, String>{};
  static final Map<String, Future<String?>> _inFlightDownloads =
      <String, Future<String?>>{};
  static final Map<String, DateTime> _failedUntil = <String, DateTime>{};

  static int _activeDownloads = 0;
  static final Queue<Completer<void>> _downloadWaiters =
      Queue<Completer<void>>();

  /// Optional test hook replacing HTTP fetches in unit tests.
  @visibleForTesting
  static Future<List<int>?> Function(Uri uri)? debugHttpFetcher;

  /// Optional override for the shared Freya root directory in unit tests.
  @visibleForTesting
  static String? debugFreyaRootOverride;

  /// Optional toggle to disable network fetches (e.g. offline test mode).
  @visibleForTesting
  static bool debugDisableNetworkFetch = false;

  static ValueListenable<bool> get listenable => _loaded;
  static ValueListenable<int> get revisionListenable => _revision;
  static bool get isLoaded => _loaded.value;

  /// Resolves the canonical Freya shared Twemoji TTF file path (ADR-0023).
  static String? resolveSharedFontPath({
    Map<String, String>? envOverride,
    String? freyaRootOverride,
  }) {
    final fontsDir = _resolveSharedFontsDir(
      envOverride: envOverride,
      freyaRootOverride: freyaRootOverride,
    );
    if (fontsDir == null) return null;
    final sep = Platform.isWindows ? r'\' : '/';
    return '$fontsDir$sep$twemojiFileName';
  }

  /// Resolves the canonical Freya shared Twemoji PNG directory path (ADR-0023).
  static String? resolveSharedTwemojiDir({
    Map<String, String>? envOverride,
    String? freyaRootOverride,
  }) {
    final fontsDir = _resolveSharedFontsDir(
      envOverride: envOverride,
      freyaRootOverride: freyaRootOverride,
    );
    if (fontsDir == null) return null;
    final sep = Platform.isWindows ? r'\' : '/';
    return '$fontsDir$sep$twemojiPngDirName';
  }

  static String? _resolveSharedFontsDir({
    Map<String, String>? envOverride,
    String? freyaRootOverride,
  }) {
    if (kIsWeb) return null;
    final env = envOverride ?? Platform.environment;
    final root = _resolveFreyaRoot(
      env,
      freyaRootOverride: freyaRootOverride ?? debugFreyaRootOverride,
    );
    if (root == null || root.isEmpty) return null;
    final sep = Platform.isWindows ? r'\' : '/';
    final trimmed = root.endsWith('/') || root.endsWith(r'\')
        ? root.substring(0, root.length - 1)
        : root;
    return '$trimmed${sep}shared${sep}resources${sep}fonts';
  }

  static String? _resolveFreyaRoot(
    Map<String, String> env, {
    String? freyaRootOverride,
  }) {
    final override = freyaRootOverride?.trim() ?? '';
    if (override.isNotEmpty) return override;
    final envRoot = env['FREYA_ROOT']?.trim() ?? '';
    if (envRoot.isNotEmpty) return envRoot;
    if (Platform.isAndroid) {
      return '/storage/emulated/0/.freya';
    }
    if (Platform.isWindows) {
      final profile = env['USERPROFILE']?.trim() ?? '';
      if (profile.isEmpty) return null;
      return '$profile\\.freya';
    }
    final home = env['HOME']?.trim() ?? '';
    if (home.isEmpty) return null;
    return '$home/.freya';
  }

  /// Converts a Unicode emoji sequence to Twemoji's canonical lowercase hex
  /// filename stem (e.g. `❤️` -> `2764`, `🔥` -> `1f525`).
  static String toTwemojiCodePointKey(
    String glyph, {
    bool keepVariationSelector = false,
  }) {
    final runes = glyph.trim().runes.toList(growable: false);
    if (runes.isEmpty) return '';
    final hasZwj = runes.contains(0x200d);
    final parts = <String>[];
    for (final r in runes) {
      if (r == 0xfe0f && !hasZwj && !keepVariationSelector) continue;
      parts.add(r.toRadixString(16));
    }
    return parts.join('-');
  }

  static List<String> _candidateKeys(String glyph) {
    final primary = toTwemojiCodePointKey(glyph);
    if (primary.isEmpty) return const <String>[];
    final secondary = toTwemojiCodePointKey(
      glyph,
      keepVariationSelector: true,
    );
    if (secondary.isNotEmpty && secondary != primary) {
      return <String>[primary, secondary];
    }
    return <String>[primary];
  }

  /// Resolves the download URI for [codePointKey] against a CDN [baseUrl].
  /// Supports both root asset bases (`.../assets/`) and direct `.../72x72/`
  /// folder bases.
  static Uri? resolveCdnPngUri(String baseUrl, String codePointKey) {
    final normalized = baseUrl.endsWith('/') ? baseUrl : '$baseUrl/';
    final baseUri = Uri.tryParse(normalized);
    if (baseUri == null) return null;
    final relative = normalized.endsWith('/72x72/')
        ? '$codePointKey.png'
        : '72x72/$codePointKey.png';
    return baseUri.resolve(relative);
  }

  /// Resolves an existing local Twemoji PNG path for [glyph], or `null` if
  /// not yet cached on disk. Cached hits are served in O(1) from memory.
  static String? resolveGlyphPngPath(
    String glyph, {
    String? overrideDir,
  }) {
    if (kIsWeb) return null;
    final trimmed = glyph.trim();
    if (trimmed.isEmpty) return null;

    final hasOverride = overrideDir?.trim().isNotEmpty ?? false;
    final primaryDir = hasOverride
        ? overrideDir!.trim()
        : resolveSharedTwemojiDir();
    final dirs = <String>[
      if (primaryDir != null && primaryDir.isNotEmpty) primaryDir,
      if (!hasOverride &&
          _writableCacheDir != null &&
          _writableCacheDir != primaryDir)
        _writableCacheDir!,
    ];
    if (dirs.isEmpty) return null;

    final cacheKey = '${dirs.first}::$trimmed';
    final cached = _pngPathCache[cacheKey];
    if (cached != null) return cached;

    final sep = Platform.isWindows ? r'\' : '/';
    final keys = _candidateKeys(trimmed);
    for (final dir in dirs) {
      for (final key in keys) {
        final candidate = '$dir$sep$key.png';
        if (File(candidate).existsSync()) {
          _pngPathCache[cacheKey] = candidate;
          if (!_loaded.value) _loaded.value = true;
          return candidate;
        }
      }
    }
    return null;
  }

  /// Ensures the Twemoji PNG for [glyph] is cached in Freya's shared directory,
  /// downloading it on demand from official CDNs (with automatic fallback) on
  /// cache miss. Deduplicates concurrent requests and backs off on failure.
  static Future<String?> ensureGlyphCached(
    String glyph, {
    String? overrideDir,
    List<String>? cdnBaseUrls,
  }) {
    if (kIsWeb || debugDisableNetworkFetch) {
      return Future<String?>.value(null);
    }
    final trimmed = glyph.trim();
    if (trimmed.isEmpty) return Future<String?>.value(null);

    final existing = resolveGlyphPngPath(trimmed, overrideDir: overrideDir);
    if (existing != null) return Future<String?>.value(existing);

    final keys = _candidateKeys(trimmed);
    if (keys.isEmpty) return Future<String?>.value(null);
    final dedupKey = '${overrideDir ?? ''}::${keys.first}';

    final failedUntil = _failedUntil[dedupKey];
    if (failedUntil != null && DateTime.now().isBefore(failedUntil)) {
      return Future<String?>.value(null);
    }

    final inFlight = _inFlightDownloads[dedupKey];
    if (inFlight != null) return inFlight;

    final future = _downloadAndCacheGlyph(
      trimmed,
      keys: keys,
      dedupKey: dedupKey,
      overrideDir: overrideDir,
      cdnBaseUrls: cdnBaseUrls ?? defaultCdnBaseUrls,
    );
    _inFlightDownloads[dedupKey] = future;
    return future;
  }

  /// Pre-warms Freya's shared Twemoji cache for a batch of [glyphs] in the
  /// background (respecting the internal concurrency cap).
  static Future<void> prefetchGlyphs(
    Iterable<String> glyphs, {
    String? overrideDir,
    List<String>? cdnBaseUrls,
  }) async {
    if (kIsWeb || debugDisableNetworkFetch) return;
    final unique = <String>{
      for (final g in glyphs)
        if (g.trim().isNotEmpty) g.trim(),
    };
    if (unique.isEmpty) return;
    await Future.wait<String?>(
      unique.map(
        (g) => ensureGlyphCached(
          g,
          overrideDir: overrideDir,
          cdnBaseUrls: cdnBaseUrls,
        ),
      ),
    );
  }

  /// Checks whether Freya's shared Twemoji cache directory exists and prepares
  /// it for on-demand caching.
  static Future<bool> ensureLoaded({String? overridePath}) async {
    if (kIsWeb) return false;
    final dirPath = resolveSharedTwemojiDir();
    if (dirPath != null && Directory(dirPath).existsSync()) {
      _loaded.value = true;
      return true;
    }
    return false;
  }

  /// Returns a system-safe [TextStyle] used as placeholder while a Twemoji PNG
  /// is being fetched or when Twitter Emoji rendering is disabled.
  static TextStyle textStyle({
    required double fontSize,
    bool useTwitterEmojiFont = true,
    double? height,
  }) => TextStyle(fontSize: fontSize, height: height);

  static Future<String?> _downloadAndCacheGlyph(
    String glyph, {
    required List<String> keys,
    required String dedupKey,
    required String? overrideDir,
    required List<String> cdnBaseUrls,
  }) async {
    await _acquireDownloadSlot();
    try {
      final targetDir = await _ensureWritableCacheDir(overrideDir: overrideDir);
      if (targetDir == null) {
        _failedUntil[dedupKey] = DateTime.now().add(_failureCooldown);
        return null;
      }

      for (final base in cdnBaseUrls) {
        for (final key in keys) {
          final uri = resolveCdnPngUri(base, key);
          if (uri == null) continue;
          final bytes = await _fetchPngBytes(uri);
          if (bytes == null || !_isValidPng(bytes)) continue;

          final savedPath = await _writeAtomically(
            targetDir,
            '$key.png',
            bytes,
          );
          if (savedPath == null) continue;

          final primaryDir = (overrideDir?.trim().isNotEmpty ?? false)
              ? overrideDir!.trim()
              : (resolveSharedTwemojiDir() ?? targetDir);
          _pngPathCache['$primaryDir::$glyph'] = savedPath;
          _failedUntil.remove(dedupKey);
          if (!_loaded.value) _loaded.value = true;
          _revision.value = _revision.value + 1;
          return savedPath;
        }
      }

      _failedUntil[dedupKey] = DateTime.now().add(_failureCooldown);
      return null;
    } catch (_) {
      _failedUntil[dedupKey] = DateTime.now().add(_failureCooldown);
      return null;
    } finally {
      _inFlightDownloads.remove(dedupKey);
      _releaseDownloadSlot();
    }
  }

  static Future<void> _acquireDownloadSlot() async {
    if (_activeDownloads < _maxConcurrentDownloads) {
      _activeDownloads++;
      return;
    }
    final completer = Completer<void>();
    _downloadWaiters.add(completer);
    await completer.future;
  }

  static void _releaseDownloadSlot() {
    if (_downloadWaiters.isNotEmpty) {
      final next = _downloadWaiters.removeFirst();
      if (!next.isCompleted) next.complete();
      return;
    }
    if (_activeDownloads > 0) _activeDownloads--;
  }

  static Future<String?> _ensureWritableCacheDir({String? overrideDir}) async {
    final sep = Platform.isWindows ? r'\' : '/';
    if (overrideDir != null && overrideDir.trim().isNotEmpty) {
      try {
        final dir = Directory(overrideDir.trim());
        if (!await dir.exists()) await dir.create(recursive: true);
        return dir.path;
      } catch (_) {
        return null;
      }
    }

    if (_writableCacheDir != null) return _writableCacheDir;

    final primary = resolveSharedTwemojiDir();
    if (primary != null && primary.isNotEmpty) {
      try {
        final dir = Directory(primary);
        if (!await dir.exists()) await dir.create(recursive: true);
        _writableCacheDir = dir.path;
        return _writableCacheDir;
      } catch (_) {
        // Fall through to sandbox temp cache on restricted mobile storage.
      }
    }

    try {
      final fallback = Directory(
        '${Directory.systemTemp.path}${sep}freya_twemoji_cache',
      );
      if (!await fallback.exists()) await fallback.create(recursive: true);
      _writableCacheDir = fallback.path;
      return _writableCacheDir;
    } catch (_) {
      return null;
    }
  }

  static Future<List<int>?> _fetchPngBytes(Uri uri) async {
    final testFetcher = debugHttpFetcher;
    if (testFetcher != null) {
      try {
        return await testFetcher(uri);
      } catch (_) {
        return null;
      }
    }

    final client = HttpClient()..connectionTimeout = _connectTimeout;
    try {
      final request = await client.getUrl(uri).timeout(_requestTimeout);
      request.headers.set('Accept', 'image/png,*/*;q=0.8');
      final response = await request.close().timeout(_requestTimeout);
      if (response.statusCode != 200) {
        await response.drain<void>();
        return null;
      }
      final chunks = <int>[];
      await for (final chunk in response.timeout(_requestTimeout)) {
        chunks.addAll(chunk);
        // Guard against unexpected huge payloads (Twemoji 72x72 PNGs are <20KB).
        if (chunks.length > 256 * 1024) return null;
      }
      return chunks;
    } catch (_) {
      return null;
    } finally {
      client.close(force: true);
    }
  }

  static bool _isValidPng(List<int> bytes) {
    if (bytes.length < _pngMagicHeader.length) return false;
    for (var i = 0; i < _pngMagicHeader.length; i++) {
      if (bytes[i] != _pngMagicHeader[i]) return false;
    }
    return true;
  }

  static Future<String?> _writeAtomically(
    String dirPath,
    String fileName,
    List<int> bytes,
  ) async {
    final sep = Platform.isWindows ? r'\' : '/';
    final targetPath = '$dirPath$sep$fileName';
    final tmpPath = '$targetPath.tmp.${DateTime.now().microsecondsSinceEpoch}';
    final tmpFile = File(tmpPath);
    try {
      await tmpFile.writeAsBytes(bytes, flush: true);
      try {
        await tmpFile.rename(targetPath);
      } catch (_) {
        await File(targetPath).writeAsBytes(bytes, flush: true);
        if (await tmpFile.exists()) {
          await tmpFile.delete();
        }
      }
      return targetPath;
    } catch (_) {
      try {
        if (await tmpFile.exists()) await tmpFile.delete();
      } catch (_) {}
      return null;
    }
  }

  @visibleForTesting
  static void resetForTest() {
    _loaded.value = false;
    _revision.value = 0;
    _writableCacheDir = null;
    _pngPathCache.clear();
    _inFlightDownloads.clear();
    _failedUntil.clear();
    _activeDownloads = 0;
    _downloadWaiters.clear();
    debugHttpFetcher = null;
    debugFreyaRootOverride = null;
    debugDisableNetworkFetch = false;
  }
}

/// Cross-platform Emoji glyph renderer that displays Freya's shared Twitter
/// Emoji (Twemoji) PNG cache when [useTwitterEmojiFont] is true, lazily
/// fetching missing glyphs from official CDNs on demand, and falling back
/// cleanly to the system emoji font while fetching or offline (never blank).
class VenireEmojiGlyph extends StatelessWidget {
  const VenireEmojiGlyph(
    this.glyph, {
    super.key,
    this.size = 16,
    this.height = 1,
    this.useTwitterEmojiFont = true,
  });

  final String glyph;
  final double size;
  final double? height;
  final bool useTwitterEmojiFont;

  Widget _buildFallbackText(String text) => Text(
    text,
    style: TextStyle(fontSize: size, height: height),
  );

  Widget _buildPngImage(String path, String fallbackText) => Image.file(
    File(path),
    width: size,
    height: size,
    fit: BoxFit.contain,
    filterQuality: FilterQuality.medium,
    errorBuilder: (_, _, _) => _buildFallbackText(fallbackText),
  );

  @override
  Widget build(BuildContext context) {
    final text = glyph.isEmpty ? '✨' : glyph;
    if (!useTwitterEmojiFont || kIsWeb) {
      return _buildFallbackText(text);
    }

    // Fast path: already cached in Freya's shared directory (O(1) memory hit).
    final cachedPath = VenireEmojiFont.resolveGlyphPngPath(text);
    if (cachedPath != null) {
      return _buildPngImage(cachedPath, text);
    }

    // Slow path: render system emoji immediately while downloading the PNG
    // into Freya's shared cache in the background, then swap once persisted.
    return ValueListenableBuilder<int>(
      valueListenable: VenireEmojiFont.revisionListenable,
      builder: (context, _, _) {
        final resolvedPath = VenireEmojiFont.resolveGlyphPngPath(text);
        if (resolvedPath != null) {
          return _buildPngImage(resolvedPath, text);
        }
        unawaited(VenireEmojiFont.ensureGlyphCached(text));
        return _buildFallbackText(text);
      },
    );
  }
}
