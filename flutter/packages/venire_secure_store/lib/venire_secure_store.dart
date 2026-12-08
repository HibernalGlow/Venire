/// Venire 公共安全凭据存储。
///
/// 业务模块只依赖 [VenireSecureStore] 接口；生产用 [FlutterVenireSecureStore]
/// （flutter_secure_storage：macOS/iOS 钥匙串、Android Keystore），测试用
/// [MemoryVenireSecureStore]。key 需带模块命名空间，如 `ptilo.pawchive.cookie.<id>`。
library;

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract interface class VenireSecureStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

final class FlutterVenireSecureStore implements VenireSecureStore {
  FlutterVenireSecureStore({FlutterSecureStorage? storage})
    : _s = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _s;

  @override
  Future<String?> read(String key) => _s.read(key: key);

  @override
  Future<void> write(String key, String value) =>
      _s.write(key: key, value: value);

  @override
  Future<void> delete(String key) => _s.delete(key: key);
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
