part of 'ptilo_core_transport.dart';

PtiloBridgeResponse _invokeArtistIdentityLoopback(
  String id,
  String method,
  Map<String, Object?> params,
) {
  switch (method) {
    case 'artist.identities.get':
      return PtiloBridgeResponse(
        id: id,
        ok: true,
        result: {'ok': true, 'data': {'identity': null}},
      );
    case 'artist.identities.list':
      return PtiloBridgeResponse(
        id: id,
        ok: true,
        result: {
          'ok': true,
          'data': {'count': 0, 'items': const <Object?>[]},
        },
      );
    case 'artist.resolve':
    case 'artist.identities.upsert':
    case 'artist.link':
    case 'artist.unlink':
    default:
      final ws = '${params['workspaceId'] ?? params['artistId'] ?? ''}';
      return PtiloBridgeResponse(
        id: id,
        ok: true,
        result: {
          'ok': true,
          'data': {
            'identityId': ws,
            'displayName': '${params['displayName'] ?? ''}',
            'primary': ws,
            'handles': const <Object?>[],
            'platformIds': const <Object?>[],
          },
        },
      );
  }
}
