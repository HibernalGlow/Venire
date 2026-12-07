/// 非原生平台（如 Web）FRB 初始化空实现：自动回退至同构内存状态机。
Future<bool> ensureVenireBubblesRustInitialized({String? libraryPath}) async =>
    false;

/// 非 FFI 平台（如 Web）占位句柄：自动回退至同构内存状态机。
final class RustBubbleEngineHandle {
  static bool get isLibraryAvailable => false;

  static Future<bool> ensureInitialized({String? libraryPath}) async => false;

  static RustBubbleEngineHandle? tryCreate(Map<String, Object?> initPayload) =>
      null;

  static Map<String, Object?>? resolvePlacement(Map<String, Object?> input) =>
      null;

  static int? estimateBytes(Map<String, Object?> input) => null;

  Map<String, Object?>? dispatch(Map<String, Object?> command) => null;

  Map<String, Object?>? snapshot() => null;

  void dispose() {}
}
