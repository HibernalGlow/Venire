package com.venire.media_ai

import android.content.Context
import android.os.Handler
import android.os.Looper
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import java.io.File

/**
 * Shaft ncnn CLI 的平台薄壳：`venire/media_ai`。
 * 只负责定位 APK 解包后的 nativeLibraryDir 与各 CLI 是否可执行；
 * 进程调度、参数协议、进度解析与模型目录全部在 Dart 侧（venire_media_ai）。
 * 不承载业务逻辑，不新增 JNI 业务绑定。
 */
class VenireMediaAiPlugin : FlutterPlugin, MethodChannel.MethodCallHandler {
    companion object {
        const val CHANNEL = "venire/media_ai"
        val TOOLS = listOf("realcugan", "realsr", "rife", "rembg")
    }

    private var channel: MethodChannel? = null
    private var context: Context? = null
    private val main = Handler(Looper.getMainLooper())

    override fun onAttachedToEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        context = binding.applicationContext
        channel = MethodChannel(binding.binaryMessenger, CHANNEL).also { it.setMethodCallHandler(this) }
    }

    override fun onDetachedFromEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        channel?.setMethodCallHandler(null)
        channel = null
        context = null
    }

    override fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
        val ctx = context ?: return result.error("unavailable", "plugin detached", null)
        when (call.method) {
            "runtime" -> Thread {
                try {
                    val dir = File(ctx.applicationInfo.nativeLibraryDir)
                    val tools = TOOLS.associateWith { name ->
                        val f = File(dir, "lib${name}_ncnn.so")
                        f.isFile && f.canExecute()
                    }
                    main.post { result.success(mapOf("nativeLibraryDir" to dir.absolutePath, "tools" to tools)) }
                } catch (e: Exception) {
                    main.post { result.error("runtime", e.message, null) }
                }
            }.start()
            else -> result.notImplemented()
        }
    }
}
