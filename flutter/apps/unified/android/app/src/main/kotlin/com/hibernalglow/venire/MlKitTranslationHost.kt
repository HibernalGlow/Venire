package com.hibernalglow.venire

import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Android 离线翻译（Google ML Kit）的平台薄壳：`venire/mlkit_translation`。
 * 协议与 macOS `rossi/apple_translation` 对齐（status / translate），另加 download：
 * ML Kit 可在应用内下载语言包（单语约 30 MB），Apple 不行。
 * 不承载业务逻辑；状态枚举与 Dart 侧 AndroidMlKitTranslator 一一对应。
 */
class MlKitTranslationHost {
    companion object {
        const val CHANNEL = "venire/mlkit_translation"
    }

    // ML Kit 在无 Google Play 服务 / Firebase 未初始化的设备上 getInstance()
    // 会抛异常；翻译是不可用即降级的旁路能力，不能拖垮宿主 Activity 启动。
    private val models: RemoteModelManager? = try {
        RemoteModelManager.getInstance()
    } catch (t: Throwable) {
        null
    }

    fun attachTo(engine: FlutterEngine) {
        MethodChannel(engine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler { call, result ->
            val src = call.argument<String>("source")?.let(::language)
            val dst = call.argument<String>("target")?.let(::language)
            if (src == null || dst == null) {
                if (call.method == "status") result.success(mapOf("status" to "unsupported"))
                else result.error("unsupported", "language pair not supported by ML Kit", null)
                return@setMethodCallHandler
            }
            when (call.method) {
                "status" -> installed(src, dst) { ok ->
                    result.success(mapOf("status" to if (ok) "installed" else "supported"))
                }
                "download" -> {
                    val t = translator(src, dst)
                    if (t == null) {
                        result.error("unsupported", "ML Kit translator unavailable", null)
                        return@setMethodCallHandler
                    }
                    t.downloadModelIfNeeded(DownloadConditions.Builder().build())
                        .addOnSuccessListener { t.close(); result.success(true) }
                        .addOnFailureListener { t.close(); result.error("download", it.message, null) }
                }
                "translate" -> {
                    val texts = call.argument<List<String>>("texts")
                    if (texts == null) {
                        result.error("args", "translate requires texts", null)
                        return@setMethodCallHandler
                    }
                    installed(src, dst) { ok ->
                        if (!ok) result.error("needsLanguagePack", "language pack not downloaded", null)
                        else translateAll(src, dst, texts, result)
                    }
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun language(tag: String): String? {
        val base = tag.lowercase().let { if (it.startsWith("zh")) "zh" else it.substringBefore('-') }
        return TranslateLanguage.fromLanguageTag(base)
    }

    private fun translator(src: String, dst: String) = try {
        Translation.getClient(
            TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage(dst).build(),
        )
    } catch (t: Throwable) {
        null
    }

    private fun installed(src: String, dst: String, done: (Boolean) -> Unit) {
        val need = setOf(src, dst).filter { it != TranslateLanguage.ENGLISH }
        if (need.isEmpty()) { done(true); return }
        val manager = models
        if (manager == null) { done(false); return }
        manager.getDownloadedModels(TranslateRemoteModel::class.java)
            .addOnSuccessListener { have -> done(need.all { l -> have.any { it.language == l } }) }
            .addOnFailureListener { done(false) }
    }

    // 逐条串行翻译并保持顺序；条数必须与输入等长（Dart 侧有硬校验）。
    private fun translateAll(src: String, dst: String, texts: List<String>, result: MethodChannel.Result) {
        val t = translator(src, dst)
        if (t == null) {
            result.error("unsupported", "ML Kit translator unavailable", null)
            return
        }
        val out = ArrayList<String>(texts.size)
        fun next(i: Int) {
            if (i == texts.size) { t.close(); result.success(mapOf("texts" to out)); return }
            if (texts[i].isBlank()) { out.add(texts[i]); next(i + 1); return }
            t.translate(texts[i])
                .addOnSuccessListener { out.add(it); next(i + 1) }
                .addOnFailureListener { t.close(); result.error("translate", it.message, null) }
        }
        next(0)
    }
}
