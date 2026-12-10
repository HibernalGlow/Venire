import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';
import 'venire_state_store.dart';

/// M1 bridge extension connecting `PtiloCoreClient` (FRB / Kotlin / dart:ffi)
/// to `venire_state_core` via `state.*` RPCs without breaking existing callers.
extension PtiloCoreClientStateExt on PtiloCoreClient {
  Future<Map<String, Object?>> _invokeStateDataMap(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final resp = await transport.invoke(method, params);
    if (!resp.ok) {
      throw PtiloBridgeError(
        code: resp.error?.code ?? 'RUST_STATE_RPC_ERROR',
        message: resp.error?.message ?? 'Rust state RPC failed: $method',
      );
    }
    final result = resp.result;
    if (result is Map<String, Object?>) {
      final data = result['data'];
      if (data is Map<String, Object?>) return data;
      return result;
    }
    return const {};
  }

  Future<VenireStateSnapshot> stateView() async {
    final res = await _invokeStateDataMap('state.view');
    if (res.isNotEmpty) {
      return VenireStateSnapshot.fromJson(res);
    }
    return const VenireStateSnapshot();
  }

  Future<VenireStateSnapshot> stateDispatchEvent(
    Map<String, Object?> event,
  ) async {
    final res = await _invokeStateDataMap('state.dispatch', {'event': event});
    final snapshot = res['snapshot'];
    if (snapshot is Map<String, Object?>) {
      return VenireStateSnapshot.fromJson(snapshot);
    }
    return stateView();
  }

  Future<bool> stateIsArtworkMuted({
    required String source,
    required String workId,
    String? userId,
    List<String> tags = const [],
  }) async {
    final res = await _invokeStateDataMap('state.is_artwork_muted', {
      'source': source,
      'workId': workId,
      if (userId != null) 'userId': userId,
      'tags': tags,
    });
    final muted = res['muted'];
    return muted is bool ? muted : false;
  }

  VenireStateStore createVenireStateStore({Stream<String>? pushJsonStream}) {
    return VenireStateStore(
      dispatchEventFn: stateDispatchEvent,
      fetchViewFn: stateView,
      pushJsonStream: pushJsonStream,
    );
  }
}
