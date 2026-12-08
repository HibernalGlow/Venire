import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'text_translation.dart';

/// Reuses the native channel installed by Rossi, Ptilo and the unified macOS shell.
final class AppleSystemTranslator {
  const AppleSystemTranslator();

  static const channel = MethodChannel('rossi/apple_translation');

  static bool get isHostSupported =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.macOS;

  Future<List<String>> call(TranslationRequest request) async {
    if (!isHostSupported) {
      throw const TranslationException(TranslationFailure.unavailable);
    }
    final source = request.source;
    if (source == null || source.isEmpty) {
      throw const TranslationException(TranslationFailure.unsupported);
    }
    final target = switch (request.target.toLowerCase()) {
      'zh-cn' || 'zh-sg' => 'zh-Hans',
      'zh-tw' || 'zh-hk' || 'zh-mo' => 'zh-Hant',
      _ => request.target,
    };
    if (source.toLowerCase() == target.toLowerCase()) return request.texts;
    final languages = {'source': source, 'target': target};
    try {
      final state = await channel.invokeMapMethod<String, Object?>(
        'status',
        languages,
      );
      switch (state?['status']) {
        case 'installed':
          break;
        case 'supported':
          throw const TranslationException(
            TranslationFailure.needsLanguagePack,
          );
        case 'unsupported':
          throw const TranslationException(TranslationFailure.unsupported);
        default:
          throw const TranslationException(TranslationFailure.unavailable);
      }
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
      if (e.code == 'unavailable') {
        throw const TranslationException(TranslationFailure.unavailable);
      }
      rethrow;
    }
  }
}
