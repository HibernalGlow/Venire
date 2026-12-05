package org.venire.ptilo.bridge

import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import org.ptilo.core.domain.SettingsRepository
import org.ptilo.core.domain.SyncConflictPolicy
import org.ptilo.core.domain.SyncProviderType
import org.ptilo.infrastructure.config.WidgetBoardJsonCodec
import org.ptilo.infrastructure.sync.PtiloSyncCoordinator
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 纯血 Kotlin 云同步与 ZIP 备份桥接处理器：
 * 100% 复用 `vendor/ptilo:infrastructure:sync` 的 [PtiloSyncCoordinator]（WebDAV / GitHub 双向三路合并 + ZIP 打包恢复）
 * 与 [WidgetBoardJsonCodec]，桌面与 Android 端零分叉共享。
 */
internal class PtiloBridgeSyncHandlers(
    private val settingsRepository: SettingsRepository,
    private val coordinator: PtiloSyncCoordinator,
) {
    fun handleStatus(): JsonElement {
        val settings = settingsRepository.load()
        val creds = coordinator.credentialStore.load()
        return buildJsonObject {
            put("ok", true)
            put("data", buildJsonObject {
                put("provider", settings.syncProvider.name)
                put("webDavUrl", settings.syncWebDavUrl)
                put("webDavRemotePath", settings.syncWebDavRemotePath)
                put("webDavUsername", creds.webDavUsername)
                put("hasWebDavPassword", creds.webDavPassword.isNotBlank())
                put("githubRepo", settings.syncGithubRepo)
                put("githubBranch", settings.syncGithubBranch)
                put("githubFilePath", settings.syncGithubFilePath)
                put("hasGithubToken", creds.githubToken.isNotBlank())
                put("conflictPolicy", settings.syncConflictPolicy.name)
                put("autoEnabled", settings.syncAutoEnabled)
                put("intervalMinutes", settings.syncIntervalMinutes)
                put("includeDownloadsInZip", settings.syncIncludeDownloadsInZip)
                put("includeAccount", settings.syncIncludeAccount)
                put("includeWidgetLayouts", settings.syncIncludeWidgetLayouts)
                put("lastTimestamp", settings.syncLastTimestamp)
                put("lastSummary", settings.syncLastSummary)
                put("widgetBoardCount", settings.ptiloExtensions.widgetBoards.size)
            })
        }
    }

    fun handleSaveConfig(params: JsonObject): JsonElement {
        val current = settingsRepository.load()
        val provider = params.optStr("provider")?.let { raw ->
            SyncProviderType.entries.firstOrNull { it.name.equals(raw, ignoreCase = true) }
        } ?: current.syncProvider
        val conflictPolicy = params.optStr("conflictPolicy")?.let { raw ->
            SyncConflictPolicy.entries.firstOrNull { it.name.equals(raw, ignoreCase = true) }
        } ?: current.syncConflictPolicy

        val nextSettings = current.copy(
            sync = current.sync.copy(
                syncProvider = provider,
                syncWebDavUrl = params.optStr("webDavUrl")?.trim() ?: current.syncWebDavUrl,
                syncWebDavRemotePath = params.optStr("webDavRemotePath")?.trim()
                    ?.ifBlank { "/Ptilo/ptilo-sync.json" }
                    ?: current.syncWebDavRemotePath,
                syncGithubRepo = params.optStr("githubRepo")?.trim() ?: current.syncGithubRepo,
                syncGithubBranch = params.optStr("githubBranch")?.trim()
                    ?.ifBlank { "main" }
                    ?: current.syncGithubBranch,
                syncGithubFilePath = params.optStr("githubFilePath")?.trim()
                    ?.ifBlank { "ptilo-sync.json" }
                    ?: current.syncGithubFilePath,
                syncConflictPolicy = conflictPolicy,
                syncAutoEnabled = params.optBool("autoEnabled") ?: current.syncAutoEnabled,
                syncIntervalMinutes = (params.optInt("intervalMinutes") ?: current.syncIntervalMinutes)
                    .coerceIn(15, 360),
                syncIncludeDownloadsInZip = params.optBool("includeDownloadsInZip")
                    ?: current.syncIncludeDownloadsInZip,
                syncIncludeAccount = params.optBool("includeAccount") ?: current.syncIncludeAccount,
                syncIncludeWidgetLayouts = params.optBool("includeWidgetLayouts")
                    ?: current.syncIncludeWidgetLayouts,
            ),
        )
        settingsRepository.save(nextSettings)

        val currentCreds = coordinator.credentialStore.load()
        val nextCreds = currentCreds.copy(
            webDavUsername = params.optStr("webDavUsername")?.trim() ?: currentCreds.webDavUsername,
            webDavPassword = params.optStr("webDavPassword")?.takeIf { it.isNotEmpty() }
                ?: if (params.optBool("clearWebDavPassword") == true) "" else currentCreds.webDavPassword,
            githubToken = params.optStr("githubToken")?.trim()?.takeIf { it.isNotEmpty() }
                ?: if (params.optBool("clearGithubToken") == true) "" else currentCreds.githubToken,
        )
        coordinator.credentialStore.save(nextCreds)

        return handleStatus()
    }

    suspend fun handleTestConnection(): JsonElement {
        val settings = settingsRepository.load()
        val res = coordinator.testConnection(settings)
        return buildJsonObject {
            put("ok", res.isSuccess)
            put("data", buildJsonObject {
                put("ok", res.isSuccess)
                put("message", res.getOrElse { it.message ?: "连接测试失败" })
            })
        }
    }

    suspend fun handleSyncNow(params: JsonObject): JsonElement {
        val settings = settingsRepository.load()
        val overridePolicy = params.optStr("conflictPolicy")?.let { raw ->
            SyncConflictPolicy.entries.firstOrNull { it.name.equals(raw, ignoreCase = true) }
        }
        val (result, updated) = coordinator.syncNow(settings, overridePolicy)
        return buildJsonObject {
            put("ok", result.ok)
            put("data", buildJsonObject {
                put("ok", result.ok)
                put("direction", result.direction.name)
                put("message", result.message)
                put("timestamp", result.timestamp)
                put("lastTimestamp", updated.syncLastTimestamp)
                put("lastSummary", updated.syncLastSummary)
            })
        }
    }

    suspend fun handleCreateGithubRepo(params: JsonObject): JsonElement {
        val settings = settingsRepository.load()
        val repoName = params.optStr("repoName")?.trim()?.ifBlank { "ptilo-sync-backup" }
            ?: settings.syncGithubRepo.ifBlank { "ptilo-sync-backup" }
        val res = coordinator.createPrivateGithubRepo(repoName)
        if (res.isSuccess) {
            val fullName = res.getOrThrow()
            settingsRepository.save(
                settings.copy(sync = settings.sync.copy(syncGithubRepo = fullName)),
            )
            return buildJsonObject {
                put("ok", true)
                put("data", buildJsonObject {
                    put("fullName", fullName)
                    put("message", "已创建私有仓库：$fullName")
                })
            }
        }
        return buildJsonObject {
            put("ok", false)
            put("error", buildJsonObject {
                put("code", "GITHUB_CREATE_FAILED")
                put("message", res.exceptionOrNull()?.message ?: "创建 GitHub 私有仓库失败")
            })
        }
    }

    suspend fun handleExportZip(params: JsonObject): JsonElement {
        val settings = settingsRepository.load()
        val destPath = params.optStr("destPath")?.trim()
        val destFile = if (!destPath.isNullOrEmpty()) {
            File(destPath)
        } else {
            val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
            val outDir = File(System.getProperty("user.home"), "Downloads").also { it.mkdirs() }
            File(outDir, "ptilo-backup-$stamp.zip")
        }
        val res = coordinator.exportZip(destFile, settings)
        if (res.isSuccess) {
            val f = res.getOrThrow()
            return buildJsonObject {
                put("ok", true)
                put("data", buildJsonObject {
                    put("path", f.absolutePath)
                    put("sizeBytes", f.length())
                    put("widgetBoardCount", settings.ptiloExtensions.widgetBoards.size)
                })
            }
        }
        return buildJsonObject {
            put("ok", false)
            put("error", buildJsonObject {
                put("code", "ZIP_EXPORT_FAILED")
                put("message", res.exceptionOrNull()?.message ?: "ZIP 导出失败")
            })
        }
    }

    suspend fun handleImportZip(params: JsonObject): JsonElement {
        val sourcePath = params.optStr("sourcePath")?.trim()
            ?: throw IllegalArgumentException("缺少必需参数: sourcePath")
        val file = File(sourcePath)
        if (!file.exists() || !file.isFile) {
            return buildJsonObject {
                put("ok", false)
                put("error", buildJsonObject {
                    put("code", "FILE_NOT_FOUND")
                    put("message", "ZIP 文件不存在：${file.absolutePath}")
                })
            }
        }
        val settings = settingsRepository.load()
        val res = coordinator.importZip(file, settings)
        if (res.isSuccess) {
            val restored = res.getOrThrow()
            return buildJsonObject {
                put("ok", true)
                put("data", buildJsonObject {
                    put("message", "已成功从 ZIP 恢复设置与元数据")
                    put("widgetBoardCount", restored.ptiloExtensions.widgetBoards.size)
                })
            }
        }
        return buildJsonObject {
            put("ok", false)
            put("error", buildJsonObject {
                put("code", "ZIP_IMPORT_FAILED")
                put("message", res.exceptionOrNull()?.message ?: "ZIP 导入失败")
            })
        }
    }

    fun handleExportWidgetBoards(params: JsonObject): JsonElement {
        val settings = settingsRepository.load()
        val jsonText = WidgetBoardJsonCodec.exportToJson(settings.ptiloExtensions.widgetBoards)
        val destPath = params.optStr("destPath")?.trim()
        var savedPath = ""
        if (destPath != null) {
            val target = if (destPath.isNotEmpty()) {
                File(destPath)
            } else {
                val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
                val outDir = File(System.getProperty("user.home"), "Downloads").also { it.mkdirs() }
                File(outDir, "ptilo-widget-boards-$stamp.json")
            }
            target.parentFile?.mkdirs()
            target.writeText(jsonText)
            savedPath = target.absolutePath
        }
        return buildJsonObject {
            put("ok", true)
            put("data", buildJsonObject {
                put("json", jsonText)
                put("path", savedPath)
                put("widgetBoardCount", settings.ptiloExtensions.widgetBoards.size)
            })
        }
    }

    fun handleImportWidgetBoards(params: JsonObject): JsonElement {
        val rawJson = params.optStr("json")?.takeIf { it.isNotBlank() }
            ?: params.optStr("sourcePath")?.trim()?.let { path ->
                val f = File(path)
                require(f.exists() && f.isFile) { "文件不存在：${f.absolutePath}" }
                f.readText()
            }
            ?: throw IllegalArgumentException("缺少 json 或 sourcePath 参数")

        val parsed = WidgetBoardJsonCodec.importFromJson(rawJson)
            ?: return buildJsonObject {
                put("ok", false)
                put("error", buildJsonObject {
                    put("code", "INVALID_WIDGET_JSON")
                    put("message", "未在 JSON 中找到有效的小组件布局 (widgetBoards)")
                })
            }
        val current = settingsRepository.load()
        settingsRepository.save(
            current.copy(ptiloExtensions = current.ptiloExtensions.copy(widgetBoards = parsed)),
        )
        return buildJsonObject {
            put("ok", true)
            put("data", buildJsonObject {
                put("widgetBoardCount", parsed.size)
                put("message", "已恢复 ${parsed.size} 个小组件面板布局")
            })
        }
    }

    private fun JsonObject.optStr(key: String): String? {
        val elem = this[key] as? JsonPrimitive ?: return null
        if (!elem.isString && elem.content == "null") return null
        return elem.content
    }

    private fun JsonObject.optBool(key: String): Boolean? =
        this[key]?.jsonPrimitive?.booleanOrNull

    private fun JsonObject.optInt(key: String): Int? =
        this[key]?.jsonPrimitive?.intOrNull
}
