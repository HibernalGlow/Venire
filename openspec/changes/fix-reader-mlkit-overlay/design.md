## Decisions

behavior.module_integration.reader_translation 沿用模块公共阅读器入口和 venire/mlkit_translation。遵守 venire.DESIGN 的 policy.reuse 与 voice.errors，复用原有台词绘制、浅底和页变换。未引入样式令牌。范围外（out of scope）为更改 locked 决策、翻译引擎选择及其他工作区的面板改版。

## Android 宿主

以下路径相对 flutter/apps/unified/android/app/。

- build.gradle.kts 的 release.proguardFiles 加载 proguard-mlkit.pro，保留 Firebase ComponentRegistrar 的无参构造器。
- src/main/kotlin/com/hibernalglow/venire/VenireModuleActivity.kt 的 configureFlutterEngine 将应用上下文交给 MlKitTranslationHost。
- 同目录 MlKitTranslationHost.kt 的 ensureMlKitInitialized、remoteModelManager、createTranslator、checkInstalled、attachTo、translateAll、formatThrowable 处理初始化、状态、下载和逐条翻译的异常。

## Rossi 补丁清单

Rossi 仓库同名 change 的 design.md 登记函数，reader-overlay.patch 只含 venire 分支上本次阅读器改动。基线 31cf22f0d2c1f74129f6a1386a477d57b0555abb。该分支已包含实现，不重复应用。专属仓库 main 缺少整章控制器等前置实现，保留补丁供合并，不覆盖 main 源码。

- vendor/rossi/lib/reader/ 的 translated_page_overlay.dart（_TranslatedPageOverlayState）、translated_page_controller.dart（ensureShown）、chapter_pre_translate_controller.dart（start、reset、_drainLoop）。
- vendor/rossi/lib/service/ocr/ 的 translated_page_cache.dart（hasLayer、stageStatus）、translated_page_builder.dart（build）、ocr_translate_engine.dart（MlKitTranslateBackend.statusDetails、status、translate）。
- vendor/rossi/lib/page/comic_read/widgets/ 的 modes/read_mode_image_builder.dart（buildReadModeImage）和 chrome/top/ 的 reader_translate_detail_popover.dart（ExpressiveTranslateToolbarChip.build、ReaderTranslateDetailPopover、_refreshTelemetry、_buildQueueControls）、reader_online_translated_page_chip.dart、reader_translated_page_chip.dart（各自 _build）。

补丁另含 vendor/rossi/test/ 下 ocr/chapter_pre_translate_and_stages_test.dart、ocr/ocr_translate_engine_test.dart、reader/online_translated_page_track_test.dart 和 reader/translated_page_overlay_reactivity_test.dart 的 main 回归用例。

私有页布局、通知和缓存判断均由 Rossi 持有，宿主扩展点不能替代这些生命周期。Rossi ADR-0018 早期桌面限定与现行移动端实现存在差异，按 ADR-0025 的免擦字流程验证，待真机验收。
