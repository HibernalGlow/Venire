import 'text_translation.dart';

typedef TranslationRpc = Future<List<String>> Function(Map<String, Object?>);

/// Adapts an app's generated Rust transport to the shared Flutter contract.
/// Hosts supply only the RPC invoker, not their own provider implementation.
final class RustTextTranslator {
  const RustTextTranslator(this._invoke);

  final TranslationRpc _invoke;

  Future<List<String>> google(TranslationRequest request) =>
      _invoke({...request.toJson(), 'provider': 'google'});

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
