part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientTranslation {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);

  Future<({List<String?> texts, List<int?> providers})> translateTextPlan(
    Map<String, Object?> request,
  ) async {
    final response = await transport.invoke('translation.translate', request);
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    final data = _unwrapDataMap(response);
    final rawProviders = data['providers'];
    return (
      texts: List<String?>.from(data['texts'] as List),
      providers: rawProviders is List
          ? [for (final value in rawProviders) value is int ? value : null]
          : const <int?>[],
    );
  }

  /// Executes the shared Rust provider on the existing asynchronous FRB worker.
  Future<List<String>> translateTexts(Map<String, Object?> request) async {
    final response = await transport.invoke('translation.translate', request);
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return List<String>.from(_unwrapDataMap(response)['texts'] as List);
  }
}
