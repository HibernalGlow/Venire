import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'text_translation.dart';

/// Google ML Kit offline translation installed by the unified Android host
/// (`MlKitTranslationHost`). Same contract as [AppleSystemTranslator]; unlike
/// Apple, language packs (~30 MB each) can be downloaded in-app via [download].
final class AndroidMlKitTranslator {
  const AndroidMlKitTranslator();

  static const channel = MethodChannel('venire/mlkit_translation');

  static bool get isHostSupported =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  Map<String, String> _languages(TranslationRequest request) {
    final source = request.source;
    if (source == null || source.isEmpty) {
      throw const TranslationException(TranslationFailure.unsupported);
    }
    return {'source': source, 'target': request.target};
  }

  /// `installed` / `supported` (pack missing) / `unsupported` / `unavailable`.
  Future<String> status(TranslationRequest request) async {
    if (!isHostSupported) return 'unavailable';
    try {
      final state = await channel.invokeMapMethod<String, Object?>(
        'status',
        _languages(request),
      );
      return state?['status'] as String? ?? 'unavailable';
    } on MissingPluginException {
      return 'unavailable';
    }
  }

  Future<void> download(TranslationRequest request) async {
    if (!isHostSupported) {
      throw const TranslationException(TranslationFailure.unavailable);
    }
    try {
      await channel.invokeMethod<bool>('download', _languages(request));
    } on MissingPluginException {
      throw const TranslationException(TranslationFailure.unavailable);
    } on PlatformException {
      throw const TranslationException(TranslationFailure.unavailable);
    }
  }

  Future<List<String>> call(TranslationRequest request) async {
    if (!isHostSupported) {
      throw const TranslationException(TranslationFailure.unavailable);
    }
    final languages = _languages(request);
    try {
      final response = await channel.invokeMapMethod<String, Object?>(
        'translate',
        {...languages, 'texts': request.texts},
      );
      final texts = response?['texts'];
      if (texts is! List || texts.any((text) => text is! String)) {
        throw const TranslationException(TranslationFailure.invalidResponse);
      }
      return List<String>.from(texts);
    } on MissingPluginException {
      throw const TranslationException(TranslationFailure.unavailable);
    } on PlatformException catch (e) {
      throw TranslationException(switch (e.code) {
        'needsLanguagePack' => TranslationFailure.needsLanguagePack,
        'unsupported' => TranslationFailure.unsupported,
        _ => TranslationFailure.unavailable,
      });
    }
  }
}
