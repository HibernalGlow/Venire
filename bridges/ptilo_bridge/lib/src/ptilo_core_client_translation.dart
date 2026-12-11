part of 'ptilo_core_client.dart';

mixin _PtiloCoreClientTranslation {
  PtiloCoreTransport get transport;
  void _ensureOk(PtiloBridgeResponse response);
  void _ensureEnvelopeOk(PtiloBridgeResponse response);
  Map<String, Object?> _unwrapDataMap(PtiloBridgeResponse response);

  Future<List<String?>> translateTextPlan(Map<String, Object?> request) async {
    final response = await transport.invoke('translation.translate', request);
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return List<String?>.from(_unwrapDataMap(response)['texts'] as List);
  }

  /// Executes the shared Rust provider on the existing asynchronous FRB worker.
  Future<List<String>> translateTexts(Map<String, Object?> request) async {
    final response = await transport.invoke('translation.translate', request);
    _ensureOk(response);
    _ensureEnvelopeOk(response);
    return List<String>.from(_unwrapDataMap(response)['texts'] as List);
  }
}
