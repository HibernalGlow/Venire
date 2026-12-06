# reader 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/reader/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [AdaptiveImageGrid.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/AdaptiveImageGrid.kt) | AdaptiveImageGrid | onOpen, semantics, clickable, onClickLabel | 未建立映射 |
| [EngineImageStrip.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/EngineImageStrip.kt) | EngineImageStrip, reportActivePage | onOpen, onCurrentPageChange, onFrame, clickable, onClickLabel | 未建立映射 |
| [PagedImageStrip.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/PagedImageStrip.kt) | PagedImageStrip, PageDots | onOpen, onCurrentPageChange, onLongClick, semantics, combinedClickable, onClickLabel … | 未建立映射 |
| [PtiloReader.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/PtiloReader.kt) | ReaderTokens, PtiloReader | onOpenPage, onCurrentPageChange, onCommand, onLongClick, onOpen | 未建立映射 |
| [ReaderLayout.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/ReaderLayout.kt) | PlacedPage, ReaderLayoutResult, ReaderLayout, arrange, estimateColumns | — | 未建立映射 |
| [ReaderMode.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/ReaderMode.kt) | ReaderMode | — | 未建立映射 |
| [ReaderPage.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/ReaderPage.kt) | ReaderPage | — | 未建立映射 |
| [ReaderPreviews.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/ReaderPreviews.kt) | 图 ${index + 1} | onOpenPage | 未建立映射 |
| [ReaderState.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/ReaderState.kt) | ReaderDefaults, ReaderState, setMode, focus, setGap, rememberReaderState | — | 未建立映射 |
| [SceneCanvas.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/SceneCanvas.kt) | SceneCanvas | onFrame, LaunchedEffect, semantics | 未建立映射 |
| [SceneCanvasGestures.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/SceneCanvasGestures.kt) | SceneScrollState, maxOrigin, updateDuringDrag, animateTo, animateToAsync, snapTo | pointerInput, detectDragGestures, onDragStart, onDrag, onDragEnd | 未建立映射 |
| [RadialMenuOverlay.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/RadialMenuOverlay.kt) | RadialMenuContent, RadialMenuOverlay | onHighlight, onSelect, onDismiss, onSurface, onPrimary, LaunchedEffect … | 未建立映射 |
| [ReaderActionDispatcher.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderActionDispatcher.kt) | ReaderCommand, NextPage, PreviousPage, FirstPage, LastPage, NextBook | — | 未建立映射 |
| [ReaderActionLabels.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderActionLabels.kt) | readerActionLabel | — | 未建立映射 |
| [ReaderActions.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderActions.kt) | ReaderActions, ReadingDirection, PageTurn, toggled, fromReadMode, resolvePageTurn | — | 未建立映射 |
| [ReaderBindingDefaults.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderBindingDefaults.kt) | ReaderContexts, ReaderBindingDefaults, ReaderBindingPreset, wheelOrKeyRows, tapRows, config | — | 未建立映射 |
| [ReaderEngine.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderEngine.kt) | ReaderEngine, specs, config, resolveSlots, buildPagedScene, activePageIndex | — | 未建立映射 |
| [ReaderInput.kt](../../../../vendor/ptilo/reader/src/commonMain/kotlin/org/ptilo/reader/bindings/ReaderInput.kt) | toInputDescriptor, toBindingCode, readerKeyInput, tapGridArea | onCommand, onKeyEvent | 未建立映射 |
