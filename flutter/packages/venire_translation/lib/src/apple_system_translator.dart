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
    final sourceTag = _systemLanguageTag(source);
    final target = _systemLanguageTag(request.target);
    if (sourceTag.toLowerCase() == target.toLowerCase()) return request.texts;
    final arguments = {
      'source': sourceTag,
      'target': target,
      'texts': request.texts,
    };
    try {
      // The availability snapshot can lag behind the installed resources.
      // Only an actual installed-source session can tell us whether it works.
      final response = await _translate(arguments);
      final texts = response?['texts'];
      if (texts is! List || texts.any((text) => text is! String)) {
        throw const TranslationException(TranslationFailure.invalidResponse);
      }
      return List<String>.from(texts);
    } on MissingPluginException {
      throw const TranslationException(TranslationFailure.unavailable);
    } on PlatformException catch (error) {
      final reason = switch (error.code) {
        'unavailable' => TranslationFailure.unavailable,
        'notInstalled' => TranslationFailure.needsLanguagePack,
        'unsupported' => TranslationFailure.unsupported,
        _ => null,
      };
      if (reason != null) throw TranslationException(reason);
      rethrow;
    }
  }

  static Future<Map<String, Object?>?> _translate(
    Map<String, Object?> arguments,
  ) async {
    try {
      return await channel.invokeMapMethod<String, Object?>(
        'translate',
        arguments,
      );
    } on PlatformException catch (error) {
      if (error.code != 'notInstalled') rethrow;
      // Give newly installed resources one chance to become visible to a new
      // native session. This never downloads a model or switches providers.
      await Future<void>.delayed(const Duration(milliseconds: 300));
      return channel.invokeMapMethod<String, Object?>('translate', arguments);
    }
  }

  static String _systemLanguageTag(String raw) {
    final tag = raw.trim().replaceAll('_', '-');
    return switch (tag.toLowerCase()) {
      'zh-cn' || 'zh-sg' || 'zh-hans-cn' || 'zh-hans-sg' => 'zh-Hans',
      'zh-tw' ||
      'zh-hk' ||
      'zh-mo' ||
      'zh-hant-tw' ||
      'zh-hant-hk' ||
      'zh-hant-mo' => 'zh-Hant',
      _ => tag,
    };
  }
}
