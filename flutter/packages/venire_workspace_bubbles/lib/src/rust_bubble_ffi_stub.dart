/// Web / 非 FFI 平台的空桩实现（自动回退至同构纯 Dart 引擎）。
final class RustBubbleEngineHandle {
  static RustBubbleEngineHandle? tryCreate(Map<String, Object?> initPayload) =>
      null;

  static bool get isLibraryAvailable => false;

  static Map<String, Object?>? resolvePlacement(Map<String, Object?> input) =>
      null;

  static int? estimateBytes(Map<String, Object?> input) => null;

  Map<String, Object?>? dispatch(Map<String, Object?> command) => null;

  Map<String, Object?>? snapshot() => null;

  void dispose() {}
}
