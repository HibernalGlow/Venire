package com.hibernalglow.venire

import android.content.Context
import androidx.room3.Room
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.nsh07.pomodoro.data.ptilo.PtiloRoomDatabase
import org.nsh07.pomodoro.data.ptilo.RoomPtiloStorageProvider
import org.nsh07.pomodoro.data.ptilo.buildPtiloRoomDatabase
import org.nsh07.pomodoro.di.PtiloAndroidTls
import org.ptilo.core.application.AuthUseCases
import org.ptilo.core.application.DownloadAndTaskUseCases
import org.ptilo.core.application.PixivUseCases
import org.ptilo.core.application.RecommendationHistoryUseCase
import org.ptilo.core.application.SettingsUseCases
import org.ptilo.core.domain.AndroidPlatformPaths
import org.ptilo.infrastructure.network.OkHttpPixivAuthGateway
import org.ptilo.infrastructure.network.PixivAppApiClient
import org.ptilo.infrastructure.network.PixivDiagnosticsClient
import org.ptilo.infrastructure.network.PixivDownloadClient
import org.ptilo.infrastructure.sync.PtiloSyncCoordinator
import org.ptilo.mcp.PtiloMcpToolRegistry
import org.ptilo.plugins.host.PtiloPluginHost
import org.venire.ptilo.bridge.BridgeError
import org.venire.ptilo.bridge.BridgeRequest
import org.venire.ptilo.bridge.BridgeResponse
import org.venire.ptilo.bridge.PtiloBridgeDispatcher
import org.venire.ptilo.bridge.PtiloBridgeImageCache
import org.venire.ptilo.bridge.PtiloBridgeJson
import java.io.File

/**
 * Venire Android Ptilo 宿主：MethodChannel 负责 FRB 启动与独立的 Kotlin 回退。
 * 默认的 Rust 业务 RPC 走 Dart FRB，不通过此 channel。
 */
class PtiloAndroidBridgeHost(private val appContext: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val json = PtiloBridgeJson.instance

    private val frbInitLock = Any()

    @Volatile
    private var frbTlsInitialized = false

    @Volatile
    private var frbStorageInitialized = false

    @Volatile
    private var preparedFrbImageCachePath: String? = null

    private fun ensureFrbHostPrepared(): String {
        preparedFrbImageCachePath?.let { return it }
        synchronized(frbInitLock) {
            preparedFrbImageCachePath?.let { return it }
            if (!frbTlsInitialized) {
                PtiloAndroidTls.initialize(appContext)
                frbTlsInitialized = true
            }
            if (!frbStorageInitialized) {
                val database = appContext.getDatabasePath("ptilo_rust.db")
                database.parentFile?.mkdirs()
                val legacyRoom = appContext.getDatabasePath("ptilo_room.db")
                val freyaRoot = FreyaStoreHost.resolveFreyaRoot()
                val hasPerm = FreyaStoreHost.hasAllFilesAccess(appContext)
                val appPrivate = appContext.filesDir.parentFile?.absolutePath ?: appContext.filesDir.absolutePath
                val spec = JSONObject().apply {
                    put("platformOverrideRoot", freyaRoot.absolutePath)
                    put("appPrivateRoot", appPrivate)
                    put("fallbackDbPath", database.absolutePath)
                    put("legacyDbPaths", JSONArray().apply {
                        put(database.absolutePath)
                        put(legacyRoom.absolutePath)
                    })
                    put("hasStoragePermission", hasPerm)
                    put("registerVenire", true)
                }
                PtiloAndroidTls.initializeStorageSpec("freya-init:$spec")
                frbStorageInitialized = true
            }
            val cacheDir = File(appContext.cacheDir, "ptilo-frb-images").apply { mkdirs() }
            return cacheDir.absolutePath.also { preparedFrbImageCachePath = it }
        }
    }

    private val dispatcher: PtiloBridgeDispatcher by lazy {
        AndroidPlatformPaths.init(appContext)
        val database = buildPtiloRoomDatabase(
            Room.databaseBuilder(
                appContext.applicationContext,
                PtiloRoomDatabase::class.java,
                "ptilo_room.db",
            ),
        )
        val storage = RoomPtiloStorageProvider(database)
        val accountRepo = storage.accountRepository
        val settingsRepo = storage.settingsRepository
        val authGateway = OkHttpPixivAuthGateway()
        val apiGateway = PixivAppApiClient(accountRepo, authGateway)
        val downloadGateway = PixivDownloadClient()
        val diagnosticsGateway = PixivDiagnosticsClient()

        val authUseCases = AuthUseCases(authGateway, accountRepo, settingsRepo)
        val pixivUseCases = PixivUseCases(
            pixivGateway = apiGateway,
            accountRepository = accountRepo,
            settingsRepository = settingsRepo,
            historyRepository = storage.historyRepository,
            muteRepository = storage.muteRepository,
            watchLaterRepository = storage.watchLaterRepository,
            keepRepository = storage.keepRepository,
            downloadGateway = downloadGateway,
            recommendationHistory = RecommendationHistoryUseCase(
                storage.recommendationHistoryRepository,
                accountRepo,
                settingsRepo,
            ),
        )
        val downloadUseCases = DownloadAndTaskUseCases(
            apiGateway,
            downloadGateway,
            storage.taskRepository,
            settingsRepo,
        )
        val settingsUseCases = SettingsUseCases(settingsRepo, diagnosticsGateway, accountRepo)
        val pluginHost = PtiloPluginHost(
            pixivUseCases = pixivUseCases,
            platformName = "venire-android",
        )
        val mcpRegistry = PtiloMcpToolRegistry(
            authUseCases = authUseCases,
            pixivUseCases = pixivUseCases,
            downloadAndTaskUseCases = downloadUseCases,
            settingsUseCases = settingsUseCases,
            pluginHost = pluginHost,
            localPoolRepository = storage.localCollectionPoolRepository,
        )
        val imageCache = PtiloBridgeImageCache(
            settingsRepository = settingsRepo,
            cacheDir = File(appContext.cacheDir, "ptilo-venire-images"),
        )
        val syncCoordinator = PtiloSyncCoordinator(
            settingsRepository = settingsRepo,
            historyRepository = storage.historyRepository,
            watchLaterRepository = storage.watchLaterRepository,
            muteRepository = storage.muteRepository,
            accountRepository = accountRepo,
            presetCollectionRepository = storage.presetCollectionRepository as? org.ptilo.core.domain.PresetCollectionSyncRepository,
        )

        PtiloBridgeDispatcher(
            authUseCases = authUseCases,
            pixivUseCases = pixivUseCases,
            downloadUseCases = downloadUseCases,
            settingsUseCases = settingsUseCases,
            mcpRegistry = mcpRegistry,
            localPoolRepository = storage.localCollectionPoolRepository,
            imageCache = imageCache,
            settingsRepository = settingsRepo,
            syncCoordinator = syncCoordinator,
        )
    }

    fun attachTo(flutterEngine: FlutterEngine) {
        val channel = MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            CHANNEL_NAME,
        )
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "ping" -> result.success(true)
                "prepareFrbHost" -> scope.launch {
                    val prepared = runCatching { ensureFrbHostPrepared() }
                    withContext(Dispatchers.Main) {
                        prepared.fold(
                            onSuccess = { result.success(it) },
                            onFailure = { result.error("FRB_HOST_INIT", it.message ?: it::class.simpleName, null) },
                        )
                    }
                }
                "invoke" -> {
                    val requestJson = call.argument<String>("requestJson")
                    if (requestJson.isNullOrBlank()) {
                        result.error("BAD_ARGUMENT", "缺少 requestJson", null)
                        return@setMethodCallHandler
                    }
                    scope.launch {
                        val responseJson = handleRequestJson(requestJson)
                        withContext(Dispatchers.Main) {
                            result.success(responseJson)
                        }
                    }
                }
                else -> result.notImplemented()
            }
        }
    }

    private suspend fun handleRequestJson(raw: String): String {
        val req = try {
            json.decodeFromString(BridgeRequest.serializer(), raw)
        } catch (e: Throwable) {
            return json.encodeToString(
                BridgeResponse.serializer(),
                BridgeResponse(
                    id = "decode-error",
                    ok = false,
                    error = BridgeError(
                        code = "BAD_JSON",
                        message = e.message ?: "JSON 解析失败",
                    ),
                ),
            )
        }
        val response = try {
            dispatcher.dispatch(req)
        } catch (e: Throwable) {
            BridgeResponse(
                id = req.id,
                ok = false,
                error = BridgeError(
                    code = "INTERNAL_ERROR",
                    message = e.message ?: e::class.simpleName.orEmpty(),
                    retryable = true,
                ),
            )
        }
        return json.encodeToString(BridgeResponse.serializer(), response)
    }

    companion object {
        const val CHANNEL_NAME = "org.venire.ptilo/bridge"
    }
}
