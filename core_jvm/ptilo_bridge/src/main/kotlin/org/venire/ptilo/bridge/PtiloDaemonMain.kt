package org.venire.ptilo.bridge

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.ptilo.core.application.AuthUseCases
import org.ptilo.core.application.DownloadAndTaskUseCases
import org.ptilo.core.application.PixivUseCases
import org.ptilo.core.application.RecommendationHistoryUseCase
import org.ptilo.core.application.SettingsUseCases
import org.ptilo.infrastructure.network.OkHttpPixivAuthGateway
import org.ptilo.infrastructure.network.PixivAppApiClient
import org.ptilo.infrastructure.network.PixivDiagnosticsClient
import org.ptilo.infrastructure.network.PixivDownloadClient
import org.ptilo.infrastructure.storage.JvmPtiloStorageProvider
import org.ptilo.infrastructure.sync.PtiloSyncCoordinator
import org.ptilo.mcp.PtiloMcpToolRegistry
import org.ptilo.plugins.host.PtiloPluginHost
import java.io.BufferedReader
import java.io.InputStreamReader
import kotlin.system.exitProcess

/**
 * Venire Desktop 懒启动纯血 Kotlin NDJSON JSON-RPC 守护进程入口（ADR-0002 / ADR-0011）。
 * 从 stdin 逐行读取 [BridgeRequest] JSON，并发分发至 Ptilo 纯 Kotlin Core，向 stdout 线程安全写出单行 [BridgeResponse]。
 */
fun main() {
    val storage = JvmPtiloStorageProvider()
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
    val pluginHost = PtiloPluginHost(pixivUseCases = pixivUseCases, platformName = "venire-daemon")
    val mcpRegistry = PtiloMcpToolRegistry(
        authUseCases = authUseCases,
        pixivUseCases = pixivUseCases,
        downloadAndTaskUseCases = downloadUseCases,
        settingsUseCases = settingsUseCases,
        pluginHost = pluginHost,
        localPoolRepository = storage.localCollectionPoolRepository,
    )
    val imageCache = PtiloBridgeImageCache(settingsRepository = settingsRepo)
    val syncCoordinator = PtiloSyncCoordinator(
        settingsRepository = settingsRepo,
        historyRepository = storage.historyRepository,
        watchLaterRepository = storage.watchLaterRepository,
        muteRepository = storage.muteRepository,
        accountRepository = accountRepo,
        presetCollectionRepository = storage.presetCollectionRepository as? org.ptilo.core.domain.PresetCollectionSyncRepository,
    )

    val dispatcher = PtiloBridgeDispatcher(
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

    val json = PtiloBridgeJson.instance
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val stdoutLock = Any()
    val reader = BufferedReader(InputStreamReader(System.`in`, Charsets.UTF_8))

    fun writeResponse(response: BridgeResponse) {
        val line = json.encodeToString(BridgeResponse.serializer(), response)
        synchronized(stdoutLock) {
            println(line)
            System.out.flush()
        }
    }

    try {
        while (true) {
            val line = reader.readLine() ?: break
            val trimmed = line.trim()
            if (trimmed.isEmpty()) continue
            val req = try {
                json.decodeFromString(BridgeRequest.serializer(), trimmed)
            } catch (e: Throwable) {
                writeResponse(
                    BridgeResponse(
                        id = "decode-error",
                        ok = false,
                        error = BridgeError(code = "BAD_JSON", message = e.message ?: "JSON 解析失败"),
                    ),
                )
                continue
            }
            scope.launch {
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
                writeResponse(response)
            }
        }
    } finally {
        runBlocking {
            scope.coroutineContext[Job]?.children?.forEach { it.join() }
        }
        scope.cancel()
        storage.close()
        exitProcess(0)
    }
}
