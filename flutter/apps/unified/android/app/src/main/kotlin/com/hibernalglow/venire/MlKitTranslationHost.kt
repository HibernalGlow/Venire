package com.hibernalglow.venire

import android.content.Context
import android.util.Log
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.common.sdkinternal.MlKitContext
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.Translator
import com.google.mlkit.nl.translate.TranslatorOptions
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Android 离线翻译（Google ML Kit）的平台薄壳：`venire/mlkit_translation`。
 * 协议与 macOS `rossi/apple_translation` 对齐（status / translate），另加 download：
 * ML Kit 可在应用内下载语言包（单语约 30 MB），Apple 不行。
 * 不承载业务逻辑；状态枚举与 Dart 侧 AndroidMlKitTranslator 一一对应。
 */
class MlKitTranslationHost(
    private val appContext: Context,
) {
    companion object {
        const val CHANNEL = "venire/mlkit_translation"
        private const val TAG = "MlKitTranslationHost"
    }

    private fun ensureMlKitInitialized() {
        try {
            MlKitContext.initializeIfNeeded(appContext)
        } catch (t: Throwable) {
            Log.w(TAG, "MlKitContext.initializeIfNeeded failed: ${formatThrowable(t)}", t)
        }
    }

    // ML Kit 在无 Google Play 服务 / MlKitContext 未初始化的设备上 getInstance()
    // 会抛异常；按需获取并记录完整异常，既不拖垮宿主 Activity 启动，也不吞掉根因。
    private fun remoteModelManager(): Result<RemoteModelManager> = try {
        ensureMlKitInitialized()
        Result.success(RemoteModelManager.getInstance())
    } catch (t: Throwable) {
        Log.e(TAG, "RemoteModelManager.getInstance() failed", t)
        Result.failure(t)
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
                "status" -> checkInstalled(src, dst) { ok, installedLanguages, err ->
                    val payload = mutableMapOf<String, Any>(
                        "status" to if (ok) "installed" else "supported",
                    )
                    if (installedLanguages != null) {
                        payload["installedLanguages"] = installedLanguages
                    }
                    if (err != null) {
                        payload["error"] = formatThrowable(err)
                    }
                    result.success(payload)
                }
                "download" -> {
                    val t = createTranslator(src, dst).getOrElse { err ->
                        result.error(
                            "unsupported",
                            "ML Kit translator unavailable (download $src->$dst): ${formatThrowable(err)}",
                            Log.getStackTraceString(err),
                        )
                        return@setMethodCallHandler
                    }
                    t.downloadModelIfNeeded(DownloadConditions.Builder().build())
                        .addOnSuccessListener { t.close(); result.success(true) }
                        .addOnFailureListener { err ->
                            Log.e(TAG, "downloadModelIfNeeded($src->$dst) failed", err)
                            t.close()
                            result.error(
                                "download",
                                "ML Kit download failed ($src->$dst): ${formatThrowable(err)}",
                                Log.getStackTraceString(err),
                            )
                        }
                }
                "translate" -> {
                    val texts = call.argument<List<String>>("texts")
                    if (texts == null) {
                        result.error("args", "translate requires texts", null)
                        return@setMethodCallHandler
                    }
                    checkInstalled(src, dst) { ok, _, err ->
                        if (!ok) {
                            val detail = err?.let { ": ${formatThrowable(it)}" }.orEmpty()
                            result.error(
                                "needsLanguagePack",
                                "language pack not downloaded ($src->$dst)$detail",
                                err?.let(Log::getStackTraceString),
                            )
                        } else {
                            translateAll(src, dst, texts, result)
                        }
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

    private fun createTranslator(src: String, dst: String): Result<Translator> = try {
        ensureMlKitInitialized()
        Result.success(
            Translation.getClient(
                TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage(dst).build(),
            ),
        )
    } catch (t: Throwable) {
        Log.e(TAG, "Translation.getClient($src->$dst) failed", t)
        Result.failure(t)
    }

    private fun checkInstalled(
        src: String,
        dst: String,
        done: (installed: Boolean, installedLanguages: List<String>?, error: Throwable?) -> Unit,
    ) {
        val need = setOf(src, dst).filter { it != TranslateLanguage.ENGLISH }
        if (need.isEmpty()) {
            done(true, emptyList(), null)
            return
        }
        val manager = remoteModelManager().getOrElse { err ->
            done(false, null, err)
            return
        }
        manager.getDownloadedModels(TranslateRemoteModel::class.java)
            .addOnSuccessListener { have ->
                val languages = have.map { it.language }.sorted()
                done(need.all { l -> have.any { it.language == l } }, languages, null)
            }
            .addOnFailureListener { err ->
                Log.e(TAG, "getDownloadedModels($src->$dst) failed", err)
                done(false, null, err)
            }
    }

    // 逐条串行翻译并保持顺序；条数必须与输入等长（Dart 侧有硬校验）。
    private fun translateAll(src: String, dst: String, texts: List<String>, result: MethodChannel.Result) {
        val t = createTranslator(src, dst).getOrElse { err ->
            result.error(
                "unsupported",
                "ML Kit translator unavailable (translate $src->$dst): ${formatThrowable(err)}",
                Log.getStackTraceString(err),
            )
            return
        }
        val out = ArrayList<String>(texts.size)
        fun next(i: Int) {
            if (i == texts.size) { t.close(); result.success(mapOf("texts" to out)); return }
            if (texts[i].isBlank()) { out.add(texts[i]); next(i + 1); return }
            t.translate(texts[i])
                .addOnSuccessListener { out.add(it); next(i + 1) }
                .addOnFailureListener { err ->
                    Log.e(TAG, "translate($src->$dst, index=$i/${texts.size}) failed", err)
                    t.close()
                    result.error(
                        "translate",
                        "ML Kit translate failed ($src->$dst, block ${i + 1}/${texts.size}): ${formatThrowable(err)}",
                        Log.getStackTraceString(err),
                    )
                }
        }
        next(0)
    }

    private fun formatThrowable(t: Throwable): String {
        val parts = mutableListOf<String>()
        var cur: Throwable? = t
        var depth = 0
        while (cur != null && depth < 4) {
            val msg = cur.message?.takeIf { it.isNotBlank() } ?: "(no message)"
            parts.add("${cur.javaClass.name}: $msg")
            cur = cur.cause
            depth++
        }
        return parts.joinToString(" <- ")
    }
}
