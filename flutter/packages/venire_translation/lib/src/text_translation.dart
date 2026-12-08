final class TranslationRequest {
  TranslationRequest({
    required Iterable<String> texts,
    this.source,
    required this.target,
  }) : texts = List.unmodifiable(texts);

  final List<String> texts;
  final String? source;
  final String target;

  Map<String, Object?> toJson() => {
    'texts': texts,
    if (source != null) 'source': source,
    'target': target,
  };
}

typedef TranslationBackend = Future<List<String>> Function(TranslationRequest);

enum TranslationFailure {
  unavailable,
  needsLanguagePack,
  unsupported,
  invalidResponse,
}

final class TranslationException implements Exception {
  const TranslationException(this.reason);
  final TranslationFailure reason;
}

/// One ordered translation per source position, irrespective of backend.
/// Neither this contract nor its Apple adapter falls back to another provider.
Future<List<String>> translateTextBatch(
  TranslationBackend backend,
  TranslationRequest request,
) async {
  if (request.texts.isEmpty) return const [];
  final translations = await backend(request);
  if (translations.length != request.texts.length ||
      Iterable<int>.generate(translations.length).any(
        (index) =>
            request.texts[index].trim().isNotEmpty &&
            translations[index].trim().isEmpty,
      )) {
    throw const TranslationException(TranslationFailure.invalidResponse);
  }
  return List.unmodifiable(translations);
}
