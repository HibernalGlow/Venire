# gesture-engine 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/gesture-engine/compose/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [GestureActivationMode.kt](../../../../vendor/ptilo/gesture-engine/compose/src/commonMain/kotlin/dev/gestureengine/compose/GestureActivationMode.kt) | GestureActivationMode, SecondaryMouseDrag, TertiaryMouseDrag, AltPrimaryDrag, PrimaryDrag, LongPressThenDrag | — | 未建立映射 |
| [GestureCommandHost.kt](../../../../vendor/ptilo/gesture-engine/compose/src/commonMain/kotlin/dev/gestureengine/compose/GestureCommandHost.kt) | GestureHudSnapshot, GestureCommandHost, DefaultGestureHud, resolveTriggerMode, awaitGestureActivation, buildPreviewHud | onDispatchResult, LaunchedEffect, pointerInput, awaitPointerEvent, onLongPressActivated, onPrimaryContainer … | 未建立映射 |
| [GestureRecorderPad.kt](../../../../vendor/ptilo/gesture-engine/compose/src/commonMain/kotlin/dev/gestureengine/compose/GestureRecorderPad.kt) | GestureRecorderPad | onStrokeCaptured, pointerInput, awaitPointerEvent | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/gesture-engine/core/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [BuiltInGestureTemplates.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/BuiltInGestureTemplates.kt) | BuiltInGestureTemplates, circleStroke, polylineStroke | — | 未建立映射 |
| [GestureCommandRegistry.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/GestureCommandRegistry.kt) | GestureCommandBinding, GestureEngineConfig, GestureDispatchResult, Executed, UnboundGesture, NotRecognized | onDispatchAction | 未建立映射 |
| [GestureDirection.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/GestureDirection.kt) | StrokeDirection, DirectionChainExtractor, extract, quantize, rdpSimplify, perpendicularDistance | — | 未建立映射 |
| [GesturePoint.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/GesturePoint.kt) | GesturePoint, GestureBounds, GestureStroke, distanceTo, pathLength, bounds | — | 未建立映射 |
| [GestureTemplate.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/GestureTemplate.kt) | OrientationMode, Sensitive, Invariant, ClosureRequirement, GestureTemplate, GestureTemplateLibrary | — | 未建立映射 |
| [HybridGestureRecognizer.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/HybridGestureRecognizer.kt) | RecognitionChannel, RejectionReason, GestureRecognitionResult, Matched, NoMatch, GestureRecognizerConfig | — | 未建立映射 |
| [ProtractorRecognizer.kt](../../../../vendor/ptilo/gesture-engine/core/src/commonMain/kotlin/dev/gestureengine/core/ProtractorRecognizer.kt) | ProtractorMath, resample, vectorize, similarity | — | 未建立映射 |
