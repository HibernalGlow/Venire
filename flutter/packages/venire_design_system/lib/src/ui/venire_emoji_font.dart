import 'dart:async';
import 'dart:io' show Directory, File, Platform;

import 'package:flutter/foundation.dart'
    show ValueListenable, ValueNotifier, kIsWeb, visibleForTesting;
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show ByteData, FontLoader;

/// Shared Twitter Emoji (Twemoji) renderer backed by Freya's canonical shared
/// resources directory (`<freya_root>/shared/resources/fonts/`):
/// - Prefers pre-rendered Twemoji PNG glyphs in `.../fonts/twemoji/<hex>.png`
///   so macOS/iOS Impeller + CoreText (which render dynamic COLR/CPAL TTFs
///   as blank glyphs) display crisp full-color Twitter Emoji identically on
///   every platform.
/// - Falls back to `Twemoji.Mozilla.ttf` on non-Apple platforms when PNGs are
///   absent, and always falls back to the system emoji font if neither is
///   available (never blank).
abstract final class VenireEmojiFont {
  static const String twemojiFamily = 'VenireTwemoji';
  static const String twemojiFileName = 'Twemoji.Mozilla.ttf';
  static const String twemojiPngDirName = 'twemoji';

  static final ValueNotifier<bool> _loaded = ValueNotifier<bool>(false);
  static Future<bool>? _inFlight;
  static bool _attempted = false;

  static String? _cachedPngDir;
  static bool _pngDirChecked = false;
  static final Map<String, String?> _pngPathCache = <String, String?>{};

  static ValueListenable<bool> get listenable => _loaded;
  static bool get isLoaded => _loaded.value;

  static bool get _isApplePlatform =>
      !kIsWeb && (Platform.isMacOS || Platform.isIOS);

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
    final root = _resolveFreyaRoot(env, freyaRootOverride: freyaRootOverride);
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

  /// Resolves an existing local Twemoji PNG path for [glyph], or `null` if
  /// not present in Freya's shared directory. Results are cached in memory.
  static String? resolveGlyphPngPath(
    String glyph, {
    String? overrideDir,
  }) {
    if (kIsWeb) return null;
    final trimmed = glyph.trim();
    if (trimmed.isEmpty) return null;

    final dir = (overrideDir?.trim().isNotEmpty ?? false)
        ? overrideDir!.trim()
        : _getVerifiedPngDir();
    if (dir == null) return null;

    final cacheKey = '$dir::$trimmed';
    if (_pngPathCache.containsKey(cacheKey)) {
      return _pngPathCache[cacheKey];
    }

    final sep = Platform.isWindows ? r'\' : '/';
    final primaryKey = toTwemojiCodePointKey(trimmed);
    if (primaryKey.isNotEmpty) {
      final candidate = '$dir$sep$primaryKey.png';
      if (File(candidate).existsSync()) {
        _pngPathCache[cacheKey] = candidate;
        return candidate;
      }
    }
    final secondaryKey = toTwemojiCodePointKey(
      trimmed,
      keepVariationSelector: true,
    );
    if (secondaryKey.isNotEmpty && secondaryKey != primaryKey) {
      final candidate = '$dir$sep$secondaryKey.png';
      if (File(candidate).existsSync()) {
        _pngPathCache[cacheKey] = candidate;
        return candidate;
      }
    }
    _pngPathCache[cacheKey] = null;
    return null;
  }

  static String? _getVerifiedPngDir() {
    if (_pngDirChecked) return _cachedPngDir;
    _pngDirChecked = true;
    final dirPath = resolveSharedTwemojiDir();
    if (dirPath != null && Directory(dirPath).existsSync()) {
      _cachedPngDir = dirPath;
    }
    return _cachedPngDir;
  }

  /// Lazily initializes Twemoji resources from Freya's shared directory once
  /// per process. On Apple platforms (macOS/iOS), skips loading COLR/CPAL TTF
  /// via [FontLoader] because CoreText renders COLR-only glyphs as invisible,
  /// relying on the shared Twemoji PNG cache instead.
  static Future<bool> ensureLoaded({String? overridePath}) {
    if (_loaded.value) return Future<bool>.value(true);
    if (_inFlight != null) return _inFlight!;
    if (kIsWeb) return Future<bool>.value(false);

    _attempted = true;
    final future = _loadInternal(overridePath: overridePath);
    _inFlight = future;
    return future;
  }

  static Future<bool> _loadInternal({String? overridePath}) async {
    try {
      final pngDir = _getVerifiedPngDir();
      if (pngDir != null) {
        _loaded.value = true;
        return true;
      }
      if (_isApplePlatform) {
        return false;
      }
      final path = (overridePath?.trim().isNotEmpty ?? false)
          ? overridePath!.trim()
          : resolveSharedFontPath();
      if (path == null || path.isEmpty) return false;
      final file = File(path);
      if (!await file.exists()) return false;
      final bytes = await file.readAsBytes();
      if (bytes.isEmpty) return false;
      final loader = FontLoader(twemojiFamily)
        ..addFont(Future<ByteData>.value(ByteData.sublistView(bytes)));
      await loader.load();
      _loaded.value = true;
      return true;
    } catch (_) {
      return false;
    } finally {
      _inFlight = null;
    }
  }

  /// Returns a [TextStyle] for text-based emoji fallback. Never assigns the
  /// COLR TTF family on Apple platforms where CoreText renders it blank.
  static TextStyle textStyle({
    required double fontSize,
    bool useTwitterEmojiFont = true,
    double? height,
  }) {
    if (!useTwitterEmojiFont || _isApplePlatform) {
      return TextStyle(fontSize: fontSize, height: height);
    }
    if (!_attempted && !_loaded.value && !kIsWeb) {
      unawaited(ensureLoaded());
    }
    return TextStyle(
      fontSize: fontSize,
      height: height,
      fontFamily: _loaded.value ? twemojiFamily : null,
      fontFamilyFallback: const <String>[twemojiFamily],
    );
  }

  @visibleForTesting
  static void resetForTest() {
    _loaded.value = false;
    _inFlight = null;
    _attempted = false;
    _cachedPngDir = null;
    _pngDirChecked = false;
    _pngPathCache.clear();
  }
}

/// Cross-platform Emoji glyph renderer that displays Freya's shared Twitter
/// Emoji (Twemoji) graphics when [useTwitterEmojiFont] is true, and falls back
/// cleanly to the system emoji font (never blank).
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

  @override
  Widget build(BuildContext context) {
    final text = glyph.isEmpty ? '✨' : glyph;
    if (!useTwitterEmojiFont) {
      return Text(
        text,
        style: TextStyle(fontSize: size, height: height),
      );
    }

    final pngPath = VenireEmojiFont.resolveGlyphPngPath(text);
    if (pngPath != null) {
      return Image.file(
        File(pngPath),
        width: size,
        height: size,
        fit: BoxFit.contain,
        filterQuality: FilterQuality.medium,
        errorBuilder: (_, _, _) => Text(
          text,
          style: TextStyle(fontSize: size, height: height),
        ),
      );
    }

    return ValueListenableBuilder<bool>(
      valueListenable: VenireEmojiFont.listenable,
      builder: (context, _, _) => Text(
        text,
        style: VenireEmojiFont.textStyle(
          fontSize: size,
          height: height,
          useTwitterEmojiFont: true,
        ),
      ),
    );
  }
}
