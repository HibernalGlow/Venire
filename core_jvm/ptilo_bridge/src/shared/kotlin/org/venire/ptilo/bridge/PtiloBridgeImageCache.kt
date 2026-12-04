package org.venire.ptilo.bridge

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import okhttp3.OkHttpClient
import okhttp3.Request
import org.ptilo.core.domain.SettingsRepository
import org.ptilo.infrastructure.network.PixivNetworkFactory
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap

@Serializable
data class CachedImageDto(
    val url: String,
    val path: String,
    val sizeBytes: Long,
    val cached: Boolean,
)

/**
 * 纯血 Kotlin 图片缓存代理（ADR-0011）：
 * 直接复用 Ptilo `PixivNetworkFactory.createImageClient(settings)`（含 ECH / DirectSocket /
 * Referer / ImageHost 改写 / 完整性校验），将远程图片原子落盘缓存，供 Flutter 通过 `Image.file` 零延迟渲染。
 */
class PtiloBridgeImageCache(
    private val settingsRepository: SettingsRepository,
    private val cacheDir: File = defaultCacheDir(),
) {
    private val inFlight = ConcurrentHashMap<String, CompletableDeferred<CachedImageDto>>()

    @Volatile
    private var cachedClientKey: Int = 0

    @Volatile
    private var cachedClient: OkHttpClient? = null

    private fun imageClient(): OkHttpClient {
        val settings = settingsRepository.load()
        val key = listOf(
            settings.directConnect,
            settings.useSecureDns,
            settings.desktopProxyType,
            settings.desktopProxyHost,
            settings.desktopProxyPort,
            settings.imageHostMode,
            settings.customImageHost,
            settings.imageReadTimeoutSeconds,
        ).hashCode()
        val existing = cachedClient
        if (existing != null && cachedClientKey == key) return existing
        val created = PixivNetworkFactory.createImageClient(settings)
        cachedClientKey = key
        cachedClient = created
        return created
    }

    suspend fun fetchToCache(url: String): CachedImageDto {
        val trimmed = url.trim()
        require(trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            "仅支持 http/https 图片地址: $trimmed"
        }
        val target = cacheFileFor(trimmed)
        if (target.isFile && target.length() > 0L) {
            return CachedImageDto(
                url = trimmed,
                path = target.absolutePath,
                sizeBytes = target.length(),
                cached = true,
            )
        }

        val created = CompletableDeferred<CachedImageDto>()
        val existing = inFlight.putIfAbsent(trimmed, created)
        if (existing != null) {
            return existing.await()
        }

        return try {
            val result = withContext(Dispatchers.IO) {
                downloadToFile(trimmed, target)
            }
            created.complete(result)
            result
        } catch (e: Throwable) {
            created.completeExceptionally(e)
            throw e
        } finally {
            inFlight.remove(trimmed, created)
        }
    }

    private fun downloadToFile(url: String, target: File): CachedImageDto {
        if (!cacheDir.exists()) {
            cacheDir.mkdirs()
        }
        val req = Request.Builder()
            .url(url)
            .header("Referer", "https://app-api.pixiv.net/")
            .build()
        imageClient().newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                throw IllegalStateException("图片拉取失败 HTTP ${resp.code}: $url")
            }
            val body = resp.body ?: throw IllegalStateException("图片响应体为空: $url")
            val bytes = body.bytes()
            if (bytes.isEmpty()) {
                throw IllegalStateException("图片内容为空: $url")
            }
            val tmp = File(cacheDir, "${target.name}.${System.nanoTime()}.tmp")
            tmp.writeBytes(bytes)
            if (!tmp.renameTo(target)) {
                tmp.copyTo(target, overwrite = true)
                tmp.delete()
            }
            return CachedImageDto(
                url = url,
                path = target.absolutePath,
                sizeBytes = target.length(),
                cached = false,
            )
        }
    }

    private fun cacheFileFor(url: String): File {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(url.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }
        val ext = url.substringBefore('?').substringAfterLast('.', "").lowercase()
            .takeIf { it in setOf("jpg", "jpeg", "png", "webp", "gif") }
            ?: "img"
        return File(cacheDir, "$digest.$ext")
    }

    companion object {
        fun defaultCacheDir(): File {
            val home = System.getProperty("user.home").orEmpty()
            return if (home.isNotBlank()) {
                File(home, ".cache/ptilo/venire-images")
            } else {
                File(System.getProperty("java.io.tmpdir"), "ptilo-venire-images")
            }
        }
    }
}
