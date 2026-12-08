/// Venire 通用单笔手势命令包（领域无关，供 Ptilo / Rossi / Unified 共享）。
///
/// 架构边界：
/// - 手势识别算法（方向链 + Protractor + 闭合约束）统一落在 Rust core (`ptilo-gesture`)；
/// - 本包提供框架无关契约 (`VenireGestureBackend`)、响应式配置 Store、无冲突跨平台触发宿主
///   (`VenireGestureCommandHost`)、实时测试/自定义录制画板 (`VenireGestureRecorderPad`) 与
///   通用设置面板 (`VenireGestureSettingsPane`)。
library venire_gesture_commands;

export 'src/gesture_backend.dart';
export 'src/gesture_command_host.dart';
export 'src/gesture_command_store.dart';
export 'src/gesture_models.dart';
export 'src/gesture_recorder_pad.dart';
export 'src/gesture_settings_pane.dart';
