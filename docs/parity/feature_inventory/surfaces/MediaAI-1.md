# MediaAI 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-comic/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [BubbleAreaFinder.kt](../../../../vendor/ptilo/MediaAI/mediaai-comic/src/commonMain/kotlin/org/ptilo/mediaai/comic/BubbleAreaFinder.kt) | BubbleAreaFinder, matchBoxesToBubbles, mangaReadingOrder, computeIoU | — | 未建立映射 |
| [MangaPageTranslatePipeline.kt](../../../../vendor/ptilo/MediaAI/mediaai-comic/src/commonMain/kotlin/org/ptilo/mediaai/comic/MangaPageTranslatePipeline.kt) | PageTranslationResult, MangaPageTranslatePipeline, translatePage | onProgress | 未建立映射 |
| [TextEraser.kt](../../../../vendor/ptilo/MediaAI/mediaai-comic/src/commonMain/kotlin/org/ptilo/mediaai/comic/TextEraser.kt) | TextEraser, eraseText, eraseRegionByMask, eraseRegionByThreshold, sampleBackgroundColor, regionAabb | — | 未建立映射 |
| [TextRenderer.kt](../../../../vendor/ptilo/MediaAI/mediaai-comic/src/commonMain/kotlin/org/ptilo/mediaai/comic/TextRenderer.kt) | TextRenderBlock, TextRenderer, FitResult, layoutTranslations, fitFontSizeAndLines, wrapLines | — | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-core/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [ComicRegion.kt](../../../../vendor/ptilo/MediaAI/mediaai-core/src/commonMain/kotlin/org/ptilo/mediaai/core/comic/ComicRegion.kt) | OcrTextRegion, DetectionBox, TextMask, MangaBubbleTranslation, scaledBy, isText | — | 未建立映射 |
| [DeviceCapability.kt](../../../../vendor/ptilo/MediaAI/mediaai-core/src/commonMain/kotlin/org/ptilo/mediaai/core/device/DeviceCapability.kt) | HardwareAccelerator, PlatformType, DeviceCapability, DeviceDetector, detect | — | 未建立映射 |
| [MediaImageBuffer.kt](../../../../vendor/ptilo/MediaAI/mediaai-core/src/commonMain/kotlin/org/ptilo/mediaai/core/image/MediaImageBuffer.kt) | MediaPixelFormat, ColorRgb, MediaImageBuffer, SimpleMediaImageBuffer, toArgbInt, fromArgbInt | — | 未建立映射 |
| [AITask.kt](../../../../vendor/ptilo/MediaAI/mediaai-core/src/commonMain/kotlin/org/ptilo/mediaai/core/task/AITask.kt) | TaskState, TaskProgress, AITask, execute | onProgress | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-models/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [ModelArtifact.kt](../../../../vendor/ptilo/MediaAI/mediaai-models/src/commonMain/kotlin/org/ptilo/mediaai/models/ModelArtifact.kt) | ModelFormat, ModelPrecision, DownloadableModel, ModelArtifact | — | 未建立映射 |
| [ShaftModelCatalog.kt](../../../../vendor/ptilo/MediaAI/mediaai-models/src/commonMain/kotlin/org/ptilo/mediaai/models/ShaftModelCatalog.kt) | realesrgan_anime, realcugan_pro, rembg_u2netp, rembg_isnet_anime, rife_v4_6, ctd_base, manga_ocr_base, opus_mt_ja_zh | — | 未建立映射 |
| [ModelDownloadManager.kt](../../../../vendor/ptilo/MediaAI/mediaai-models/src/commonMain/kotlin/org/ptilo/mediaai/models/download/ModelDownloadManager.kt) | ModelDownloadManager, getDefaultModelDir, isModelReady, getModelDir, getInstalledSizeBytes, deleteModel | onProgress, onBytes | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cli/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [BinaryResolver.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cli/src/commonMain/kotlin/org/ptilo/mediaai/runtime/cli/BinaryResolver.kt) | BinaryResolver, resolveNcnnExecutable | — | 未建立映射 |
| [CliProcessRunner.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cli/src/commonMain/kotlin/org/ptilo/mediaai/runtime/cli/CliProcessRunner.kt) | CliProcessRunner, execute | onProgress | 未建立映射 |
| [NcnnProgressParser.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cli/src/commonMain/kotlin/org/ptilo/mediaai/runtime/cli/NcnnProgressParser.kt) | NcnnProgressParser, parseLine | onProgress | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cloud/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [GoogleWebTranslator.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cloud/src/androidJvmMain/kotlin/org/ptilo/mediaai/runtime/cloud/GoogleWebTranslator.kt) | GoogleWebTranslator, translateSingle, translateBatch | onProgress | 未建立映射 |
| [OpenAiCompatTranslator.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cloud/src/androidJvmMain/kotlin/org/ptilo/mediaai/runtime/cloud/OpenAiCompatTranslator.kt) | OpenAiCompatTranslator, translateText | — | 未建立映射 |
| [VlmPageTranslator.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cloud/src/androidJvmMain/kotlin/org/ptilo/mediaai/runtime/cloud/VlmPageTranslator.kt) | VlmPageTranslator, translateMangaPage | — | 未建立映射 |
| [CloudTranslatorConfig.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-cloud/src/commonMain/kotlin/org/ptilo/mediaai/runtime/cloud/CloudTranslatorConfig.kt) | CloudEngineType, CloudTranslatorConfig | — | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-runtime-llama/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [LlamaLocalTranslator.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-llama/src/commonMain/kotlin/org/ptilo/mediaai/runtime/llama/LlamaLocalTranslator.kt) | LlamaModelConfig, LlamaLocalEngine, LlamaLocalTranslator, generate, translateJapaneseToChinese, buildIndexTranslatePrompt | onToken | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [OnnxEngineProvider.android.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/androidMain/kotlin/org/ptilo/mediaai/runtime/onnx/OnnxEngineProvider.android.kt) | AndroidOrtSessionHandle, AndroidOnnxEngine, OnnxEngineProvider, run, close, loadSession | — | 未建立映射 |
| [ComicTextDetectorRunner.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/commonMain/kotlin/org/ptilo/mediaai/runtime/onnx/ComicTextDetectorRunner.kt) | DetectionResult, ComicTextDetectorRunner, detect, nms, computeIoU | — | 未建立映射 |
| [MangaModelSessionManager.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/commonMain/kotlin/org/ptilo/mediaai/runtime/onnx/MangaModelSessionManager.kt) | MangaModelSessionManager, ensureCtdLoaded, ensureOcrLoaded, ensureOpusMtLoaded, release | — | 未建立映射 |
| [MangaOcrRunner.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/commonMain/kotlin/org/ptilo/mediaai/runtime/onnx/MangaOcrRunner.kt) | MangaOcrResult, MangaOcrRunner, recognize, preprocessImage, decodeTokenIds | — | 未建立映射 |
| [OnnxEngine.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/commonMain/kotlin/org/ptilo/mediaai/runtime/onnx/OnnxEngine.kt) | OnnxTensorData, OnnxSessionHandle, OnnxEngine, OnnxEngineProvider, run, loadSession | — | 未建立映射 |
| [OpusMtRunner.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/commonMain/kotlin/org/ptilo/mediaai/runtime/onnx/OpusMtRunner.kt) | OpusMtConfig, OpusMtRunner, OpusMtSessionCache, translate, translateBatch, tokenize | — | 未建立映射 |
| [OnnxEngineProvider.jvm.kt](../../../../vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/jvmMain/kotlin/org/ptilo/mediaai/runtime/onnx/OnnxEngineProvider.jvm.kt) | JvmOrtSessionHandle, JvmOnnxEngine, OnnxEngineProvider, run, close, loadSession | — | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/MediaAI/mediaai-vision/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [MattingTask.kt](../../../../vendor/ptilo/MediaAI/mediaai-vision/src/commonMain/kotlin/org/ptilo/mediaai/vision/MattingTask.kt) | MattingTask, execute | onProgress | 未建立映射 |
| [RifeInterpolateTask.kt](../../../../vendor/ptilo/MediaAI/mediaai-vision/src/commonMain/kotlin/org/ptilo/mediaai/vision/RifeInterpolateTask.kt) | RifeInterpolateTask, execute | onProgress | 未建立映射 |
| [UpscaleTask.kt](../../../../vendor/ptilo/MediaAI/mediaai-vision/src/commonMain/kotlin/org/ptilo/mediaai/vision/UpscaleTask.kt) | UpscaleTask, md5, execute | onProgress | 未建立映射 |
| [VisionTaskPool.kt](../../../../vendor/ptilo/MediaAI/mediaai-vision/src/commonMain/kotlin/org/ptilo/mediaai/vision/VisionTaskPool.kt) | VisionTaskPool, runTask | onProgress | 未建立映射 |
| [settings.gradle.kts](../../../../vendor/ptilo/MediaAI/settings.gradle.kts) | 见文件 | — | 未建立映射 |
