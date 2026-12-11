import 'text_translation.dart';

/// Supported wire IDs from the shared Rust provider (Parfait protocol reference).
enum IndexTranslationModel {
  twoB('Index-Translate-2B'),
  nineB('Index-Translate-9B'),
  thirtyFiveBA3B('Index-Translate-35B-A3B');

  const IndexTranslationModel(this.id);
  final String id;
}

typedef TranslationRpc = Future<List<String>> Function(Map<String, Object?>);

/// Adapts an app's generated Rust transport to the shared Flutter contract.
/// Hosts supply only the RPC invoker, not their own provider implementation.
final class RustTextTranslator {
  const RustTextTranslator(this._invoke);

  final TranslationRpc _invoke;

  Future<List<String>> google(TranslationRequest request) =>
      _invoke({...request.toJson(), 'provider': 'google'});

  TranslationBackend baidu({required String appId, required String secret}) =>
      (request) => _invoke({
        ...request.toJson(),
        'provider': 'baidu',
        'appId': appId,
        'secret': secret,
      });

  TranslationBackend indexTranslate({
    String? model,
    bool enableThinking = false,
  }) =>
      (request) => _invoke({
        ...request.toJson(),
        'provider': 'index_translate',
        if (model != null) 'model': model,
        'enableThinking': enableThinking,
      });

  TranslationBackend microsoft({required String key, String? region}) =>
      (request) => _invoke({
        ...request.toJson(),
        'provider': 'microsoft',
        'key': key,
        if (region != null && region.isNotEmpty) 'region': region,
      });

  TranslationBackend localModel({
    required String baseUrl,
    required String model,
  }) =>
      (request) => _invoke({
        ...request.toJson(),
        'provider': 'local_model',
        'baseUrl': baseUrl,
        'model': model,
      });

  /// In-process GGUF model from `.freya/shared/models`. [modelsDir] must be the
  /// host-resolved shared models dir (freya_core), never derived here.
  TranslationBackend gguf({
    required String modelsDir,
    required String modelId,
  }) =>
      (request) => _invoke({
        ...request.toJson(),
        'provider': 'gguf',
        'modelsDir': modelsDir,
        'modelId': modelId,
      });
}
