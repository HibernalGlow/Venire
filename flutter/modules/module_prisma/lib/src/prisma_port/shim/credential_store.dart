// Venire port shim: CredentialStore backed by venire_secure_store.
import 'dart:convert';

import 'package:venire_secure_store/venire_secure_store.dart';

class CredentialStore {
  CredentialStore([VenireSecureStore? store])
      : _store = store ?? FlutterVenireSecureStore();

  static const _keyPrefix = 'prisma.provider.';
  final VenireSecureStore _store;

  Future<Map<String, String>> read(String providerId) async {
    try {
      final raw = await _store.read('$_keyPrefix$providerId');
      if (raw == null || raw.isEmpty) return const {};
      return Map<String, String>.from(jsonDecode(raw) as Map);
    } catch (_) {
      return const {};
    }
  }

  Future<bool> write(String providerId, Map<String, String> secrets) async {
    try {
      final key = '$_keyPrefix$providerId';
      if (secrets.isEmpty) {
        await _store.delete(key);
      } else {
        await _store.write(key, jsonEncode(secrets));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<bool> delete(String providerId) => write(providerId, const {});
}
