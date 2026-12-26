package com.hibernalglow.venire

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Log
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.io.FileInputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * `com.hibernalglow.freya/storage` 通道：
 * - SAF `ACTION_OPEN_DOCUMENT_TREE` 选择自定义目录并持久化读写授权
 * - SAF 授权健康检查 (`checkSafPermission`)
 * - Android 10+ MediaStore 原子发布（`IS_PENDING = 1 -> copy -> 0`），零旧存储权限直写
 *   `Pictures/Freya/<app>`、`Movies/Freya/<app>`、`Download/Freya/<app>`
 * - SAF 目录原子写入 (`publishToSafTree`)
 * - `.nomedia` 或下载变更后触发 `MediaScannerConnection.scanFile` 刷新系统相册
 */
class FreyaStorageBridge(private val activity: Activity) {
    companion object {
        const val CHANNEL = "com.hibernalglow.freya/storage"
        const val REQUEST_CODE_PICK_SAF_TREE = 1042
        private const val TAG = "FreyaStorageBridge"
        private const val COPY_BUFFER_SIZE = 256 * 1024
        private val ioExecutor = Executors.newCachedThreadPool { r ->
            Thread(r, "freya-storage-io").apply { isDaemon = true }
        }
    }

    private var pendingSafPickResult: MethodChannel.Result? = null

    fun attachTo(flutterEngine: FlutterEngine) {
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "pickSafTree" -> handlePickSafTree(result)
                    "checkSafPermission" -> {
                        val treeUri = call.argument<String>("treeUri")
                        if (treeUri.isNullOrBlank()) {
                            result.success(false)
                        } else {
                            result.success(hasPersistedSafPermission(treeUri))
                        }
                    }
                    "ensureMediaStoreDirectory" -> {
                        val relativePath = call.argument<String>("relativePath") ?: "Download/Freya/ptilo"
                        ioExecutor.execute {
                            try {
                                val resultMap = ensureMediaStoreDirectory(relativePath)
                                activity.runOnUiThread { result.success(resultMap) }
                            } catch (t: Throwable) {
                                Log.e(TAG, "ensureMediaStoreDirectory failed", t)
                                activity.runOnUiThread {
                                    result.error("MEDIASTORE_DIRECTORY_ERROR", t.message ?: t::class.simpleName, null)
                                }
                            }
                        }
                    }
                    "publishToMediaStore" -> {
                        val stagedPath = call.argument<String>("stagedPath")
                        val collection = call.argument<String>("collection") ?: "downloads"
                        val relativePath = call.argument<String>("relativePath") ?: "Download/Freya"
                        val fileName = call.argument<String>("fileName")
                        val mimeType = call.argument<String>("mimeType") ?: "application/octet-stream"
                        if (stagedPath.isNullOrBlank() || fileName.isNullOrBlank()) {
                            result.error("INVALID_ARGS", "stagedPath and fileName are required", null)
                            return@setMethodCallHandler
                        }
                        ioExecutor.execute {
                            try {
                                val out = publishToMediaStore(
                                    stagedFile = File(stagedPath),
                                    collection = collection,
                                    relativePath = relativePath,
                                    fileName = fileName,
                                    mimeType = mimeType,
                                )
                                activity.runOnUiThread { result.success(out) }
                            } catch (t: Throwable) {
                                Log.e(TAG, "publishToMediaStore failed", t)
                                activity.runOnUiThread {
                                    result.error("MEDIASTORE_ERROR", t.message ?: t::class.simpleName, null)
                                }
                            }
                        }
                    }
                    "publishToSafTree" -> {
                        val stagedPath = call.argument<String>("stagedPath")
                        val treeUri = call.argument<String>("treeUri")
                        val relativePath = call.argument<String>("relativePath") ?: ""
                        val fileName = call.argument<String>("fileName")
                        val mimeType = call.argument<String>("mimeType") ?: "application/octet-stream"
                        if (stagedPath.isNullOrBlank() || treeUri.isNullOrBlank() || fileName.isNullOrBlank()) {
                            result.error("INVALID_ARGS", "stagedPath, treeUri, and fileName are required", null)
                            return@setMethodCallHandler
                        }
                        ioExecutor.execute {
                            try {
                                val out = publishToSafTree(
                                    stagedFile = File(stagedPath),
                                    treeUriString = treeUri,
                                    relativePath = relativePath,
                                    fileName = fileName,
                                    mimeType = mimeType,
                                )
                                activity.runOnUiThread { result.success(out) }
                            } catch (t: Throwable) {
                                Log.e(TAG, "publishToSafTree failed", t)
                                activity.runOnUiThread {
                                    result.error("SAF_WRITE_ERROR", t.message ?: t::class.simpleName, null)
                                }
                            }
                        }
                    }
                    "rescanMediaPaths" -> {
                        val paths = call.argument<List<String>>("paths").orEmpty()
                            .map { it.trim() }
                            .filter { it.isNotEmpty() }
                        if (paths.isEmpty()) {
                            result.success(mapOf("scannedCount" to 0))
                            return@setMethodCallHandler
                        }
                        ioExecutor.execute {
                            val scanned = rescanMediaPaths(paths)
                            activity.runOnUiThread { result.success(mapOf("scannedCount" to scanned)) }
                        }
                    }
                    else -> result.notImplemented()
                }
            }
    }

    @Suppress("DEPRECATION")
    private fun handlePickSafTree(result: MethodChannel.Result) {
        if (pendingSafPickResult != null) {
            result.error("PICKER_BUSY", "Another SAF directory picker is already active", null)
            return
        }
        pendingSafPickResult = result
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or
                    Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                    Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                    Intent.FLAG_GRANT_PREFIX_URI_PERMISSION,
            )
        }
        try {
            activity.startActivityForResult(intent, REQUEST_CODE_PICK_SAF_TREE)
        } catch (t: Throwable) {
            pendingSafPickResult = null
            result.error("PICKER_ERROR", t.message ?: t::class.simpleName, null)
        }
    }

    fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?): Boolean {
        if (requestCode != REQUEST_CODE_PICK_SAF_TREE) return false
        val result = pendingSafPickResult
        pendingSafPickResult = null
        val treeUri = data?.data
        if (resultCode != Activity.RESULT_OK || treeUri == null) {
            result?.success(null)
            return true
        }
        val takeFlags = (data.flags and (
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )).let { masked ->
            if (masked == 0) {
                Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            } else {
                masked
            }
        }
        try {
            activity.contentResolver.takePersistableUriPermission(treeUri, takeFlags)
        } catch (err: SecurityException) {
            Log.e(TAG, "takePersistableUriPermission failed for $treeUri", err)
            result?.error("SAF_PERSIST_PERMISSION_FAILED", err.message, treeUri.toString())
            return true
        }
        val docId = runCatching { DocumentsContract.getTreeDocumentId(treeUri) }.getOrNull()
        val displayName = docId?.let { id ->
            val docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, id)
            queryDisplayName(docUri)
        } ?: docId?.substringAfterLast(':')?.substringAfterLast('/') ?: treeUri.lastPathSegment ?: "Freya"
        result?.success(
            mapOf(
                "treeUri" to treeUri.toString(),
                "displayName" to displayName,
                "permissionOk" to hasPersistedSafPermission(treeUri.toString()),
            ),
        )
        return true
    }

    private fun hasPersistedSafPermission(treeUriString: String): Boolean {
        val target = runCatching { Uri.parse(treeUriString) }.getOrNull() ?: return false
        return activity.contentResolver.persistedUriPermissions.any { perm ->
            perm.uri == target && perm.isReadPermission && perm.isWritePermission
        }
    }

    private fun publishToMediaStore(
        stagedFile: File,
        collection: String,
        relativePath: String,
        fileName: String,
        mimeType: String,
    ): Map<String, Any?> {
        require(stagedFile.isFile && stagedFile.length() > 0) {
            "Staged file is missing or empty: ${stagedFile.absolutePath}"
        }
        val normalizedRel = relativePath.trim().trim('/').let { if (it.isEmpty()) "Download/Freya" else "$it/" }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = activity.contentResolver
            val targetCollectionUri = when (collection.trim().lowercase()) {
                "pictures", "images" -> MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                "movies", "video" -> MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                else -> MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            }
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                put(MediaStore.MediaColumns.RELATIVE_PATH, normalizedRel)
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val itemUri = resolver.insert(targetCollectionUri, values)
                ?: throw IllegalStateException("MediaStore.insert returned null for $normalizedRel$fileName")
            var written = 0L
            try {
                resolver.openOutputStream(itemUri, "w")?.use { out ->
                    FileInputStream(stagedFile).use { input ->
                        val buffer = ByteArray(COPY_BUFFER_SIZE)
                        while (true) {
                            val read = input.read(buffer)
                            if (read <= 0) break
                            out.write(buffer, 0, read)
                            written += read
                        }
                        out.flush()
                    }
                } ?: throw IllegalStateException("Cannot open OutputStream for $itemUri")
                val publishValues = ContentValues().apply {
                    put(MediaStore.MediaColumns.IS_PENDING, 0)
                }
                resolver.update(itemUri, publishValues, null, null)
            } catch (t: Throwable) {
                runCatching { resolver.delete(itemUri, null, null) }
                throw t
            }
            return mapOf(
                "contentUri" to itemUri.toString(),
                "bytesWritten" to written,
                "relativePath" to normalizedRel,
            )
        }

        // API < 29 fallback: direct write to external storage + MediaScannerConnection
        @Suppress("DEPRECATION")
        val extRoot = Environment.getExternalStorageDirectory()
        val destDir = File(extRoot, normalizedRel)
        destDir.mkdirs()
        val destFile = File(destDir, fileName)
        val tmpFile = File(destDir, ".$fileName.part")
        var written = 0L
        FileInputStream(stagedFile).use { input ->
            tmpFile.outputStream().use { out ->
                val buffer = ByteArray(COPY_BUFFER_SIZE)
                while (true) {
                    val read = input.read(buffer)
                    if (read <= 0) break
                    out.write(buffer, 0, read)
                    written += read
                }
                out.flush()
            }
        }
        if (destFile.exists()) destFile.delete()
        if (!tmpFile.renameTo(destFile)) {
            tmpFile.copyTo(destFile, overwrite = true)
            tmpFile.delete()
        }
        rescanMediaPaths(listOf(destFile.absolutePath))
        return mapOf(
            "contentUri" to Uri.fromFile(destFile).toString(),
            "path" to destFile.absolutePath,
            "bytesWritten" to written,
            "relativePath" to normalizedRel,
        )
    }

    private fun ensureMediaStoreDirectory(relativePath: String): Map<String, Any?> {
        val normalized = relativePath.trim().trim('/').split('/')
            .filter { it.isNotBlank() && it != "." && it != ".." }
            .joinToString("/")
        require(normalized.startsWith("Download/")) { "Only the public Download directory is supported" }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            @Suppress("DEPRECATION")
            val directory = File(Environment.getExternalStorageDirectory(), normalized)
            if (!directory.exists() && !directory.mkdirs()) {
                throw IllegalStateException("Cannot create ${directory.absolutePath}")
            }
            if (!directory.isDirectory) throw IllegalStateException("${directory.absolutePath} is not a directory")
            return directoryResult(normalized)
        }
        val resolver = activity.contentResolver
        val collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, ".freya-directory-check")
            put(MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream")
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$normalized/")
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val probe = resolver.insert(collection, values)
            ?: throw IllegalStateException("MediaStore could not create $normalized")
        resolver.delete(probe, null, null)
        return directoryResult(normalized)
    }

    // A successful MediaStore insert does not imply permission to copy by path.
    // Only expose a migration target after a direct write and rename succeeded.
    @Suppress("DEPRECATION")
    private fun directoryResult(relativePath: String): Map<String, Any?> {
        val directory = File(Environment.getExternalStorageDirectory(), relativePath)
        val path = try {
            val probe = File.createTempFile(".freya-migration-", ".tmp", directory)
            val renamed = File(directory, probe.name + ".ready")
            var moved = false
            try {
                probe.writeBytes(byteArrayOf(1))
                moved = probe.renameTo(renamed)
                if (moved && renamed.length() == 1L) directory.absolutePath else null
            } finally {
                (if (moved) renamed else probe).delete()
            }
        } catch (_: java.io.IOException) {
            null
        } catch (_: SecurityException) {
            null
        }
        return mapOf("relativePath" to relativePath, "created" to true, "writablePath" to path)
    }

    private fun publishToSafTree(
        stagedFile: File,
        treeUriString: String,
        relativePath: String,
        fileName: String,
        mimeType: String,
    ): Map<String, Any?> {
        require(stagedFile.isFile && stagedFile.length() > 0) {
            "Staged file is missing or empty: ${stagedFile.absolutePath}"
        }
        val treeUri = Uri.parse(treeUriString)
        val resolver = activity.contentResolver
        var currentDocId = DocumentsContract.getTreeDocumentId(treeUri)
        val segments = relativePath.split('/').map { it.trim() }.filter { it.isNotEmpty() && it != "." && it != ".." }
        for (segment in segments) {
            val existing = findChildDocumentId(treeUri, currentDocId, segment, wantDir = true)
            currentDocId = if (existing != null) {
                existing
            } else {
                val parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, currentDocId)
                val created = DocumentsContract.createDocument(
                    resolver,
                    parentUri,
                    DocumentsContract.Document.MIME_TYPE_DIR,
                    segment,
                ) ?: throw IllegalStateException("Failed to create SAF directory: $segment")
                DocumentsContract.getDocumentId(created)
            }
        }
        // Replace existing target document if present to avoid duplicate "(1)" files.
        findChildDocumentId(treeUri, currentDocId, fileName, wantDir = false)?.let { existingId ->
            val existingUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, existingId)
            runCatching { DocumentsContract.deleteDocument(resolver, existingUri) }
        }
        val parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, currentDocId)
        val docUri = DocumentsContract.createDocument(resolver, parentUri, mimeType, fileName)
            ?: throw IllegalStateException("Failed to create SAF document: $fileName")
        var written = 0L
        try {
            resolver.openOutputStream(docUri, "w")?.use { out ->
                FileInputStream(stagedFile).use { input ->
                    val buffer = ByteArray(COPY_BUFFER_SIZE)
                    while (true) {
                        val read = input.read(buffer)
                        if (read <= 0) break
                        out.write(buffer, 0, read)
                        written += read
                    }
                    out.flush()
                }
            } ?: throw IllegalStateException("Cannot open OutputStream for $docUri")
        } catch (t: Throwable) {
            runCatching { DocumentsContract.deleteDocument(resolver, docUri) }
            throw t
        }
        return mapOf(
            "documentUri" to docUri.toString(),
            "bytesWritten" to written,
        )
    }

    private fun findChildDocumentId(
        treeUri: Uri,
        parentDocId: String,
        displayName: String,
        wantDir: Boolean,
    ): String? {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
        )
        activity.contentResolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) {
                val id = cursor.getString(0) ?: continue
                val name = cursor.getString(1) ?: continue
                val mime = cursor.getString(2) ?: ""
                val isDir = mime == DocumentsContract.Document.MIME_TYPE_DIR
                if (name == displayName && isDir == wantDir) {
                    return id
                }
            }
        }
        return null
    }

    private fun rescanMediaPaths(paths: List<String>): Int {
        val latch = CountDownLatch(paths.size)
        var scanned = 0
        MediaScannerConnection.scanFile(
            activity.applicationContext,
            paths.toTypedArray(),
            null,
        ) { _, _ ->
            synchronized(this) { scanned += 1 }
            latch.countDown()
        }
        latch.await(10, TimeUnit.SECONDS)
        return scanned
    }

    private fun queryDisplayName(uri: Uri): String? {
        activity.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst()) return c.getString(0)
        }
        return null
    }
}
