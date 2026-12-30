# V29-R182-HEL-PORT-GESTURE-A 回执

## 产物
- `nsh/workbench/src/flutter_parity/venire_gesture_commands/gesture_models.ts`（模型/枚举/后端契约，<=600 行）
- `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts`（全量 re-export `./gesture_models` + `VenireGestureStrings` + `VenireGestureCommandStore` + 重采样/归一化/相似度匹配算法，<=600 行）

## 精读真源
- `flutter/packages/venire_gesture_commands/lib/src/gesture_models.dart`
- `flutter/packages/venire_gesture_commands/lib/src/gesture_backend.dart`
- `flutter/packages/venire_gesture_commands/lib/src/gesture_command_store.dart`

## 已复刻 Flutter 同名符号（导出自 `models_and_store.ts`）
- 常量/函数：`kVenireGestureScopeGlobal`、`VenireBuiltInGestureIds`、`gestureDirectionSymbol`
- 数据模型：`VenireGesturePoint`、`VenireGestureStroke`、`VenireGestureOrientationMode`、`VenireGestureClosureRequirement`、`venireGestureClosureRequirementFromWire`、`VenireGestureTemplate`、`VenireGestureCommandBinding`、`VenireGestureEngineConfig`、`VenireGestureActionDef`
- 激活模式：`VenireGestureActivationMode`、`SecondaryMouseDragActivation`、`TertiaryMouseDragActivation`、`AltPrimaryDragActivation`、`PrimaryDragActivation`、`LongPressThenDragActivation`、`CombinedGestureActivation`、`VenireGestureActivationModeCrossPlatformDefault`、`VenireGestureActivationPreset`、`venireGestureActivationPresetToMode`、`venireGestureActivationPresetFromWire`
- 偏好/结果/HUD：`VenireGesturePreferences`、`VenireGestureRecognitionResult`、`VenireGesturePreviewResult`、`VenireGestureDispatchOutcome`、`VenireGestureDispatchResult`、`VenireGestureHudSnapshot`、`VenireGestureOverlayStyle`
- 后端/文案/Store：`VenireGestureBackend`、`VenireGestureStrings`（含 `zh`/`en`/`forLocale`/`presetTitle`/`presetSubtitle`）、`VenireGestureCommandStore`（含 `hydrate`/`rebindGesture`/`saveCustomTemplate`/`deleteCustomTemplate`/`resetDefaults`/`exportJson`/`importJson`/`previewStroke`/`recognizeAndDispatch`/`allTemplates`/`bindingSummaryBySymbol`/`addListener`/`addRecognitionListener`/`dispose`）

## 新增真实算法（Protractor / $1 Unistroke）
- `computeGesturePathLength`、`computeGestureCentroid`、`computeGestureIndicativeAngle`、`rotateGesturePointsBy`、`scaleGesturePointsToSquare`、`translateGesturePointsToOrigin`
- `resampleGesturePoints`（等弧长重采样）
- `normalizeGestureStroke`（重采样 → 可选旋转归零 → 等比缩放 → 质心归原点）
- `computeGestureClosureRatio`、`computeGestureDirectionChain`（8 方向链）
- `computeGestureCosineSimilarity`（带角度夹紧的最优余弦相似度）
- `matchGestureStroke`（闭合度过滤 + 方向敏感/无关双路径评分 → `VenireGestureRecognitionResult`）

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`；未动 `vendor/`、共享热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 编译、测试、提交由宿主机 AGY 兜底。
