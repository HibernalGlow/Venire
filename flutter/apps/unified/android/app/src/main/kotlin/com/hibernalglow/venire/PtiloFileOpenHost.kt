package com.hibernalglow.venire

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.DocumentsContract
import androidx.core.content.FileProvider
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

/**
 * `com.hibernalglow.ptilo/file_open` 平台薄壳：负责打开目录与 Android 应用选择器打开文件。
 * 默认打开单个文件由 Dart 侧 open_filex 处理，这里不承载业务逻辑。
 */
class PtiloFileOpenHost(private val activity: Activity) {
    companion object {
        const val CHANNEL = "com.hibernalglow.ptilo/file_open"
        private const val EXTERNAL_AUTHORITY = "com.android.externalstorage.documents"
    }

    fun attachTo(engine: FlutterEngine) {
        MethodChannel(engine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler { call, result ->
            when (call.method) {
                "openDirectory" -> {
                    val path = call.argument<String>("path")?.trim().orEmpty()
                    result.success(path.isNotEmpty() && openDirectory(path))
                }
                "openFileWithChooser" -> {
                    val path = call.argument<String>("path")?.trim().orEmpty()
                    val mimeType = call.argument<String>("mimeType")?.trim().orEmpty().ifEmpty { "text/plain" }
                    result.success(path.isNotEmpty() && openFileWithChooser(path, mimeType))
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun openFileWithChooser(path: String, mimeType: String): Boolean {
        val file = File(path)
        if (!file.exists() || !file.isFile) return false
        val uri = resolveShareableUri(file) ?: return false
        val baseIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val chooser = Intent.createChooser(baseIntent, "选择打开程序").apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return tryStart(chooser)
    }

    private fun resolveShareableUri(file: File): Uri? {
        val authorities = listOf(
            "${activity.packageName}.fileProvider.com.crazecoder.openfile",
            "${activity.packageName}.fileprovider",
        )
        for (authority in authorities) {
            try {
                return FileProvider.getUriForFile(activity, authority, file)
            } catch (_: IllegalArgumentException) {
                // 尝试下一个已声明的 FileProvider authority
            } catch (_: Exception) {
                // 忽略并继续回退
            }
        }
        return null
    }

    private fun openDirectory(path: String): Boolean {
        val dir = File(path).let { if (it.isFile) it.parentFile ?: it else it }
        documentUriFor(dir)?.let { uri ->
            if (tryStart(Intent(Intent.ACTION_VIEW).setDataAndType(uri, DocumentsContract.Document.MIME_TYPE_DIR))) return true
        }
        if (tryStart(Intent(Intent.ACTION_VIEW).setDataAndType(Uri.fromFile(dir), "resource/folder"))) return true
        val root = DocumentsContract.buildRootUri(EXTERNAL_AUTHORITY, "primary")
        return tryStart(Intent(Intent.ACTION_VIEW).setDataAndType(root, DocumentsContract.Root.MIME_TYPE_ITEM))
    }

    private fun documentUriFor(dir: File): Uri? {
        val base = Environment.getExternalStorageDirectory().absolutePath.trimEnd('/')
        val abs = dir.absolutePath
        if (abs != base && !abs.startsWith("$base/")) return null
        val rel = abs.removePrefix(base).trimStart('/')
        return DocumentsContract.buildDocumentUri(EXTERNAL_AUTHORITY, "primary:$rel")
    }

    private fun tryStart(intent: Intent): Boolean {
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            activity.startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            false
        } catch (_: SecurityException) {
            false
        } catch (_: Exception) {
            false
        }
    }
}
