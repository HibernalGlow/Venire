/// Venire 公共安全凭据存储。
///
/// 业务模块只依赖 [VenireSecureStore] 接口；生产用 [FlutterVenireSecureStore]
/// （flutter_secure_storage：macOS/iOS 钥匙串、Android Keystore），测试用
/// [MemoryVenireSecureStore]。key 需带模块命名空间，如 `ptilo.pawchive.cookie.<id>`。
library;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract interface class VenireSecureStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

final class FlutterVenireSecureStore implements VenireSecureStore {
  FlutterVenireSecureStore({FlutterSecureStorage? storage})
    : _s = storage ?? const FlutterSecureStorage(),
      _allowMacOsFallback = false;

  /// Ad-hoc signed macOS hosts can use the login keychain without a team
  /// entitlement for the data protection keychain. Other platforms keep their
  /// default secure storage.
  FlutterVenireSecureStore.withMacOsLoginKeychainFallback()
    : _s = const FlutterSecureStorage(),
      _allowMacOsFallback =
          !kIsWeb && defaultTargetPlatform == TargetPlatform.macOS;

  final FlutterSecureStorage _s;
  final bool _allowMacOsFallback;
  static const _loginKeychain = MacOsOptions(usesDataProtectionKeychain: false);

  // errSecMissingEntitlement, returned in details by flutter_secure_storage.
  bool _isMissingEntitlement(PlatformException error) =>
      _allowMacOsFallback && error.details == -34018;

  @override
  Future<String?> read(String key) async {
    try {
      final value = await _s.read(key: key);
      if (value != null || !_allowMacOsFallback) return value;
    } on PlatformException catch (error) {
      if (!_isMissingEntitlement(error)) rethrow;
    }
    return _s.read(key: key, mOptions: _loginKeychain);
  }

  @override
  Future<void> write(String key, String value) async {
    try {
      await _s.write(key: key, value: value);
    } on PlatformException catch (error) {
      if (!_isMissingEntitlement(error)) rethrow;
      await _s.write(key: key, value: value, mOptions: _loginKeychain);
    }
  }

  @override
  Future<void> delete(String key) async {
    try {
      await _s.delete(key: key);
    } on PlatformException catch (error) {
      if (!_isMissingEntitlement(error)) rethrow;
    }
    if (_allowMacOsFallback)
      await _s.delete(key: key, mOptions: _loginKeychain);
  }
}

final class MemoryVenireSecureStore implements VenireSecureStore {
  final Map<String, String> values = {};

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async => values[key] = value;

  @override
  Future<void> delete(String key) async => values.remove(key);
}
