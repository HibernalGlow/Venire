import 'dart:async';
import 'dart:io' show File, Platform;

import 'package:flutter/foundation.dart'
    show ValueListenable, ValueNotifier, kIsWeb, visibleForTesting;
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show ByteData, FontLoader;

/// Shared Twitter Emoji (Twemoji COLR) font loader backed by Freya's canonical
/// shared resources directory (`<freya_root>/shared/resources/fonts/Twemoji.Mozilla.ttf`).
abstract final class VenireEmojiFont {
  static const String twemojiFamily = 'VenireTwemoji';
  static const String twemojiFileName = 'Twemoji.Mozilla.ttf';

  static final ValueNotifier<bool> _loaded = ValueNotifier<bool>(false);
  static Future<bool>? _inFlight;
  static bool _attempted = false;

  static ValueListenable<bool> get listenable => _loaded;
  static bool get isLoaded => _loaded.value;

  /// Resolves the canonical Freya shared Twemoji TTF file path (ADR-0023).
  static String? resolveSharedFontPath({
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
    return '$trimmed${sep}shared${sep}resources${sep}fonts$sep$twemojiFileName';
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

  /// Lazily loads `Twemoji.Mozilla.ttf` from Freya's shared directory into
  /// Flutter's [FontLoader] once per process. Safe to call repeatedly.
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

  /// Returns a [TextStyle] using the loaded Twemoji font when
  /// [useTwitterEmojiFont] is true, falling back cleanly to system emoji.
  static TextStyle textStyle({
    required double fontSize,
    bool useTwitterEmojiFont = true,
    double? height,
  }) {
    if (!useTwitterEmojiFont) {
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
  }
}

/// Reactive Emoji glyph renderer that switches seamlessly between Freya's
/// shared Twitter Emoji font (`Twemoji.Mozilla.ttf`) and the system emoji font.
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
        style: VenireEmojiFont.textStyle(
          fontSize: size,
          height: height,
          useTwitterEmojiFont: false,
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
