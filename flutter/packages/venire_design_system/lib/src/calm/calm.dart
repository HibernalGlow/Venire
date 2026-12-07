/// CalmUI 组件层（Venire 修改版）。
///
/// 来源：Rossi `vendor/rossi/lib/ui/components/calm_*.dart` + `lib/ui/theme/calm_theme.dart`
/// （Rossi 自研，非 FlClash 移植）。相对上游的改动：
/// - 形状：内联 `BorderRadius.circular`（圆弧）→ 继承 [VenireShapes] 超椭圆令牌；
/// - 动效：内联 `Duration` / `Curves.easeOutCubic` → 继承 [VenireMotion] 临界阻尼弹簧（零过冲）；
/// - 进度与加载：`LinearProgressIndicator` / `CircularProgressIndicator` → `M3EProgressIndicator` /
///   `M3ELoadingIndicator`（Material 3 Expressive）；
/// - i18n：全部中文默认值改为 `null` + [VenireUiStringsScope] 注入回退（公共包无翻译表）；
/// - 拆分：`calm_feedback.dart`(1586) 按职责拆成 `calm_feedback` / `calm_feedback_states` /
///   `calm_feedback_loading` / `calm_dialog`（单文件 1000 行上限）。
///
/// Calm API 兼容为 opportunistic：不冻结签名，Venire 侧独立演进。
library;

export 'calm_button.dart';
export 'calm_chips.dart';
export 'calm_controls.dart';
export 'calm_dialog.dart';
export 'calm_display.dart';
export 'calm_feedback.dart';
export 'calm_feedback_loading.dart';
export 'calm_feedback_states.dart';
export 'calm_layout.dart';
export 'calm_multi_choice_dialog.dart';
export 'calm_navigation.dart';
export 'calm_overlay_actions.dart';
export 'calm_selection.dart';
export 'calm_surface.dart';
export 'calm_text_fields.dart';
export 'theme/calm_colors.dart';
export 'theme/calm_metrics.dart';
export 'theme/calm_theme.dart';
