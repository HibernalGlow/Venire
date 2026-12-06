package org.venire.ptilo.bridge

import dev.gestureengine.core.BuiltInGestureTemplates
import dev.gestureengine.core.GesturePoint
import dev.gestureengine.core.GestureRecognitionResult
import dev.gestureengine.core.GestureStroke
import dev.gestureengine.core.HybridGestureRecognizer
import kotlinx.serialization.KSerializer
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import org.ptilo.core.application.AuthUseCases
import org.ptilo.core.application.DownloadAndTaskUseCases
import org.ptilo.core.application.PixivUseCases
import org.ptilo.core.application.SettingsUseCases
import org.ptilo.core.application.addMuteTag
import org.ptilo.core.application.addMuteUser
import org.ptilo.core.application.addMuteWork
import org.ptilo.core.application.addToKeep
import org.ptilo.core.application.addWatchLater
import org.ptilo.core.application.getKeptArtworks
import org.ptilo.core.application.getMutedTags
import org.ptilo.core.application.getMutedUsers
import org.ptilo.core.application.getMutedWorks
import org.ptilo.core.application.isKept
import org.ptilo.core.application.listWatchLater
import org.ptilo.core.application.removeFromKeep
import org.ptilo.core.application.removeMuteTag
import org.ptilo.core.application.removeMuteUser
import org.ptilo.core.application.removeMuteWork
import org.ptilo.core.application.removeWatchLater
import org.ptilo.core.application.toggleKeep
import org.ptilo.core.contracts.ContentRating
import org.ptilo.core.contracts.PtiloResponse
import org.ptilo.core.domain.IllustContentType
import org.ptilo.core.domain.LocalRankingSecondaryFilter
import org.ptilo.core.domain.RatioPattern
import org.ptilo.core.domain.ResolutionBucket
import org.ptilo.core.domain.ShaftAiMode
import org.ptilo.core.domain.ShaftR18Mode
import org.ptilo.core.domain.ShaftSearchTarget
import org.ptilo.core.domain.ShaftSortType
import org.ptilo.core.domain.currentTimeMillis
import org.ptilo.core.domain.source.ArtworkMediaFilter
import org.ptilo.core.domain.source.LocalCollectionPool
import org.ptilo.core.domain.source.LocalCollectionPoolRepository
import org.ptilo.core.domain.source.LocalPoolQueryCompiler
import org.ptilo.core.domain.source.LocalPoolSort
import org.ptilo.core.domain.SettingsRepository
import org.ptilo.infrastructure.sync.PtiloSyncCoordinator
import org.ptilo.mcp.McpToolSpec
import org.ptilo.mcp.PtiloMcpToolRegistry

/**
 * 纯血 Kotlin Ptilo 业务分发器（ADR-0011）：
 * 100% 直连 Ptilo `:core:domain` / `:core:application` / `:gesture-engine:core` / `:infrastructure:sync` / `:mcp`，
 * 为 Flutter 前端与 Desktop 懒启动 Daemon 提供完整能力对齐，绝不在 Dart 侧重写业务规则。
 */
class PtiloBridgeDispatcher(
    private val authUseCases: AuthUseCases,
    private val pixivUseCases: PixivUseCases,
    private val downloadUseCases: DownloadAndTaskUseCases,
    private val settingsUseCases: SettingsUseCases,
    private val mcpRegistry: PtiloMcpToolRegistry,
    private val localPoolRepository: LocalCollectionPoolRepository? = null,
    private val gestureRecognizer: HybridGestureRecognizer = HybridGestureRecognizer(),
    private val imageCache: PtiloBridgeImageCache? = null,
    private val settingsRepository: SettingsRepository? = null,
    private val syncCoordinator: PtiloSyncCoordinator? = null,
) {
    private val json = PtiloBridgeJson.instance
    private val syncHandlers: PtiloBridgeSyncHandlers? = if (settingsRepository != null && syncCoordinator != null) {
        PtiloBridgeSyncHandlers(settingsRepository, syncCoordinator)
    } else {
        null
    }

    val supportedMethods: List<String> = listOf(
        "system.ping",
        "system.capabilities",
        "system.diagnostics",
        "auth.status",
        "auth.list",
        "auth.switch",
        "auth.remove",
        "auth.login_refresh_token",
        "auth.login_start",
        "auth.login_complete",
        "feed.home",
        "feed.new_illusts",
        "feed.following",
        "ranking.feed",
        "spotlight.articles",
        "search.illustrations",
        "search.novels",
        "search.users",
        "search.trending_tags",
        "search.autocomplete",
        "illustration.detail",
        "illustration.related",
        "illustration.comments",
        "illustration.comment.add",
        "bookmark.list",
        "bookmark.add",
        "bookmark.remove",
        "user.detail",
        "user.illustrations",
        "user.manga",
        "user.novels",
        "user.bookmarks",
        "user.follow",
        "user.unfollow",
        "novel.recommended",
        "novel.following",
        "novel.read",
        "history.list",
        "history.clear",
        "download.illust",
        "media.fetch_image",
        "keep.list",
        "keep.add",
        "keep.remove",
        "keep.toggle",
        "keep.status",
        "watch_later.list",
        "watch_later.add",
        "watch_later.remove",
        "mute.list",
        "mute.tag.add",
        "mute.tag.remove",
        "mute.user.add",
        "mute.user.remove",
        "mute.work.add",
        "mute.work.remove",
        "pool.list",
        "pool.create",
        "pool.delete",
        "pool.query",
        "pool.stats",
        "ranking.secondary_filter_compile",
        "tasks.list",
        "tasks.status",
        "tasks.cancel",
        "settings.get",
        "settings.set",
        "settings.export",
        "settings.import",
        "sync.status",
        "sync.config.save",
        "sync.test",
        "sync.now",
        "sync.github.create_repo",
        "sync.export_zip",
        "sync.import_zip",
        "sync.widget_boards.export",
        "sync.widget_boards.import",
        "gesture.templates",
        "gesture.recognize",
        "mcp.list_tools",
    )

    suspend fun dispatch(request: BridgeRequest): BridgeResponse {
        return try {
            val result: JsonElement = when (request.method) {
                "system.ping" -> json.encodeToJsonElement(
                    mapOf("pong" to "true", "engine" to "ptilo-pure-kotlin-cmp"),
                )
                "system.capabilities" -> json.encodeToJsonElement(
                    BridgeCapabilitiesDto(
                        supportedMethods = supportedMethods,
                        mcpToolCount = mcpRegistry.listBuiltInToolSpecs().size,
                        gestureTemplateCount = gestureRecognizer.templates().size,
                    ),
                )
                "system.diagnostics" -> encodePtiloResponse(settingsUseCases.runDiagnostics())

                // ── Auth ──
                "auth.status" -> encodePtiloResponse(authUseCases.status())
                "auth.list" -> encodePtiloResponse(authUseCases.listAccounts())
                "auth.switch" -> encodePtiloResponse(
                    authUseCases.switchAccount(request.params.requireLong("userId")),
                )
                "auth.remove" -> encodePtiloResponse(
                    authUseCases.removeAccount(request.params.requireLong("userId")),
                )
                "auth.login_refresh_token" -> encodePtiloResponse(
                    authUseCases.loginWithRefreshToken(request.params.requireString("refreshToken")),
                )
                "auth.login_start" -> encodePtiloResponse(authUseCases.startPkceLogin())
                "auth.login_complete" -> encodePtiloResponse(
                    authUseCases.completePkceLogin(
                        codeOrCallbackUrl = request.params.requireString("codeOrCallbackUrl"),
                        codeVerifier = request.params.requireString("codeVerifier"),
                    ),
                )

                // ── Feeds, Ranking & Spotlight ──
                "feed.home" -> encodePtiloResponse(
                    pixivUseCases.getHomeFeed(
                        mode = request.params.optString("mode") ?: "recommended",
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                        date = request.params.optString("date"),
                        filterMuted = request.params.optBool("filterMuted") ?: true,
                    ),
                )
                "feed.new_illusts" -> encodePtiloResponse(
                    pixivUseCases.getNewIllusts(
                        contentType = request.params.optString("contentType") ?: "illust",
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "feed.following" -> encodePtiloResponse(
                    pixivUseCases.getFollowingFeed(
                        restrict = request.params.optString("restrict") ?: "all",
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "ranking.feed" -> encodePtiloResponse(
                    pixivUseCases.getRankingFeed(
                        mode = request.params.optString("mode") ?: "day",
                        date = request.params.optString("date"),
                        limit = request.params.optInt("limit") ?: 30,
                        offset = request.params.optInt("offset") ?: 0,
                        cursor = request.params.optString("cursor"),
                        filterMuted = request.params.optBool("filterMuted") ?: true,
                    ),
                )
                "spotlight.articles" -> encodePtiloResponse(
                    pixivUseCases.getSpotlightArticles(
                        category = request.params.optString("category") ?: "all",
                        limit = request.params.optInt("limit") ?: 12,
                        cursor = request.params.optString("cursor"),
                    ),
                )

                // ── Search V3 (Pure Kotlin ShaftSearchFilterV3) ──
                "search.illustrations" -> handleSearchIllustrations(request.params)
                "search.novels" -> encodePtiloResponse(
                    pixivUseCases.searchNovels(
                        query = request.params.requireString("query"),
                        limit = request.params.optInt("limit") ?: 20,
                        offset = request.params.optInt("offset") ?: 0,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "search.users" -> encodePtiloResponse(
                    pixivUseCases.searchUsers(
                        query = request.params.requireString("query"),
                        limit = request.params.optInt("limit") ?: 20,
                        offset = request.params.optInt("offset") ?: 0,
                    ),
                )
                "search.trending_tags" -> encodePtiloResponse(pixivUseCases.getTrendingTags())
                "search.autocomplete" -> encodePtiloResponse(
                    pixivUseCases.searchAutocomplete(request.params.requireString("word")),
                )

                // ── Artwork Detail, Related, Comments, Bookmarks ──
                "illustration.detail" -> encodePtiloResponse(
                    pixivUseCases.getIllustrationDetail(request.params.requireLong("illustId")),
                )
                "illustration.related" -> encodePtiloResponse(
                    pixivUseCases.getRelatedIllustrations(
                        illustId = request.params.requireLong("illustId"),
                        limit = request.params.optInt("limit") ?: 18,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "illustration.comments" -> encodePtiloResponse(
                    pixivUseCases.getIllustComments(request.params.requireLong("illustId")),
                )
                "illustration.comment.add" -> encodePtiloResponse(
                    pixivUseCases.postIllustComment(
                        illustId = request.params.requireLong("illustId"),
                        comment = request.params.requireString("comment"),
                    ),
                )
                "bookmark.list" -> encodePtiloResponse(
                    pixivUseCases.listBookmarks(
                        limit = request.params.optInt("limit") ?: 30,
                        maxBookmarkId = request.params.optLong("maxBookmarkId"),
                    ),
                )
                "bookmark.add" -> encodePtiloResponse(
                    pixivUseCases.addBookmark(
                        illustId = request.params.requireLong("illustId"),
                        restrict = request.params.optString("restrict") ?: "public",
                    ),
                )
                "bookmark.remove" -> encodePtiloResponse(
                    pixivUseCases.removeBookmark(request.params.requireLong("illustId")),
                )

                // ── User / Artist ──
                "user.detail" -> encodePtiloResponse(
                    pixivUseCases.getUserProfile(request.params.requireLong("userId")),
                )
                "user.illustrations" -> encodePtiloResponse(
                    pixivUseCases.getUserIllustrations(
                        userId = request.params.requireLong("userId"),
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "user.manga" -> encodePtiloResponse(
                    pixivUseCases.getUserManga(
                        userId = request.params.requireLong("userId"),
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "user.novels" -> encodePtiloResponse(
                    pixivUseCases.getUserNovels(
                        userId = request.params.requireLong("userId"),
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "user.bookmarks" -> encodePtiloResponse(
                    pixivUseCases.getUserBookmarks(
                        userId = request.params.requireLong("userId"),
                        limit = request.params.optInt("limit") ?: 30,
                        maxBookmarkId = request.params.optLong("maxBookmarkId"),
                    ),
                )
                "user.follow" -> encodePtiloResponse(
                    pixivUseCases.followUser(
                        userId = request.params.requireLong("userId"),
                        restrict = request.params.optString("restrict") ?: "public",
                    ),
                )
                "user.unfollow" -> encodePtiloResponse(
                    pixivUseCases.unfollowUser(request.params.requireLong("userId")),
                )

                // ── Novels ──
                "novel.recommended" -> encodePtiloResponse(
                    pixivUseCases.getRecommendedNovels(
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "novel.following" -> encodePtiloResponse(
                    pixivUseCases.getFollowingNovels(
                        restrict = request.params.optString("restrict") ?: "all",
                        limit = request.params.optInt("limit") ?: 30,
                        cursor = request.params.optString("cursor"),
                    ),
                )
                "novel.read" -> encodePtiloResponse(
                    pixivUseCases.readNovel(request.params.requireLong("novelId")),
                )

                // ── History, Download & Media Cache ──
                "history.list" -> encodePtiloResponse(
                    pixivUseCases.getBrowseHistory(limit = request.params.optInt("limit") ?: 60),
                )
                "history.clear" -> encodePtiloResponse(pixivUseCases.clearBrowseHistory())
                "download.illust" -> encodePtiloResponse(
                    downloadUseCases.downloadIllustration(
                        illustId = request.params.requireLong("illustId"),
                        outputDir = request.params.optString("outputDir"),
                    ),
                )
                "media.fetch_image" -> {
                    val cache = imageCache
                        ?: throw IllegalArgumentException("未配置图片直连缓存代理")
                    json.encodeToJsonElement(cache.fetchToCache(request.params.requireString("url")))
                }

                // ── Keep (独立本地留存) ──
                "keep.list" -> encodePtiloResponse(
                    pixivUseCases.getKeptArtworks(
                        limit = request.params.optInt("limit") ?: 100,
                        offset = request.params.optInt("offset") ?: 0,
                        ascending = request.params.optBool("ascending") ?: false,
                    ),
                )
                "keep.add" -> encodePtiloResponse(
                    pixivUseCases.addToKeep(request.params.requireLong("artworkId")),
                )
                "keep.remove" -> encodePtiloResponse(
                    pixivUseCases.removeFromKeep(request.params.requireLong("artworkId")),
                )
                "keep.toggle" -> encodePtiloResponse(
                    pixivUseCases.toggleKeep(request.params.requireLong("artworkId")),
                )
                "keep.status" -> encodePtiloResponse(
                    pixivUseCases.isKept(request.params.requireLong("artworkId")),
                )

                // ── Watch Later (稍后再看) ──
                "watch_later.list" -> encodePtiloResponse(
                    pixivUseCases.listWatchLater(
                        limit = request.params.optInt("limit") ?: 100,
                        offset = request.params.optInt("offset") ?: 0,
                    ),
                )
                "watch_later.add" -> encodePtiloResponse(
                    pixivUseCases.addWatchLater(
                        workId = request.params.requireLong("workId"),
                        workType = request.params.optString("workType") ?: "illust",
                        title = request.params.optString("title") ?: "",
                        authorName = request.params.optString("authorName") ?: "",
                        coverUrl = request.params.optString("coverUrl") ?: "",
                    ),
                )
                "watch_later.remove" -> encodePtiloResponse(
                    pixivUseCases.removeWatchLater(
                        workId = request.params.requireLong("workId"),
                        workType = request.params.optString("workType") ?: "illust",
                    ),
                )

                // ── Mute (屏蔽规则：标签 / 画师 / 作品) ──
                "mute.list" -> json.encodeToJsonElement(
                    mapOf(
                        "tags" to encodePtiloResponse(pixivUseCases.getMutedTags()),
                        "users" to encodePtiloResponse(pixivUseCases.getMutedUsers()),
                        "works" to encodePtiloResponse(pixivUseCases.getMutedWorks()),
                    ),
                )
                "mute.tag.add" -> encodePtiloResponse(
                    pixivUseCases.addMuteTag(request.params.requireString("tag")),
                )
                "mute.tag.remove" -> encodePtiloResponse(
                    pixivUseCases.removeMuteTag(request.params.requireString("tag")),
                )
                "mute.user.add" -> encodePtiloResponse(
                    pixivUseCases.addMuteUser(
                        userId = request.params.requireLong("userId"),
                        userName = request.params.optString("userName") ?: "",
                    ),
                )
                "mute.user.remove" -> encodePtiloResponse(
                    pixivUseCases.removeMuteUser(request.params.requireLong("userId")),
                )
                "mute.work.add" -> encodePtiloResponse(
                    pixivUseCases.addMuteWork(
                        workId = request.params.requireLong("workId"),
                        workType = request.params.optString("workType") ?: "illust",
                        title = request.params.optString("title") ?: "",
                    ),
                )
                "mute.work.remove" -> encodePtiloResponse(
                    pixivUseCases.removeMuteWork(
                        workId = request.params.requireLong("workId"),
                        workType = request.params.optString("workType") ?: "illust",
                    ),
                )

                // ── Local Collection Pool (按需标签池小库 5 表) ──
                "pool.list" -> encodePtiloResponse(
                    mcpRegistry.listLocalPools(request.params.optString("sourceId")),
                )
                "pool.create" -> handlePoolCreate(request.params)
                "pool.delete" -> handlePoolDelete(request.params)
                "pool.query" -> handlePoolQuery(request.params)
                "pool.stats" -> handlePoolStats(request.params)

                // ── Ranking Secondary Filter (本地热度榜无损二次筛选) ──
                "ranking.secondary_filter_compile" -> handleSecondaryFilterCompile(request.params)

                // ── Downloads & Tasks ──
                "tasks.list" -> encodePtiloResponse(downloadUseCases.listTasks())
                "tasks.status" -> encodePtiloResponse(
                    downloadUseCases.getTaskStatus(request.params.requireString("taskId")),
                )
                "tasks.cancel" -> encodePtiloResponse(
                    downloadUseCases.cancelTask(request.params.requireString("taskId")),
                )

                // ── Settings ──
                "settings.get" -> encodePtiloResponse(
                    settingsUseCases.get(request.params.requireString("key")),
                )
                "settings.set" -> encodePtiloResponse(
                    settingsUseCases.set(
                        request.params.requireString("key"),
                        // value 允许空串：清空 proxyhost / customImageHost 是合法操作
                        request.params.optString("value") ?: "",
                    ),
                )
                "settings.export" -> encodePtiloResponse(settingsUseCases.exportJson())
                "settings.import" -> encodePtiloResponse(
                    settingsUseCases.importJson(request.params.requireString("json")),
                )

                // ── Cloud Sync & ZIP Backup (WebDAV / GitHub / ZIP / WidgetBoards) ──
                "sync.status" -> requireSyncHandlers().handleStatus()
                "sync.config.save" -> requireSyncHandlers().handleSaveConfig(request.params)
                "sync.test" -> requireSyncHandlers().handleTestConnection()
                "sync.now" -> requireSyncHandlers().handleSyncNow(request.params)
                "sync.github.create_repo" -> requireSyncHandlers().handleCreateGithubRepo(request.params)
                "sync.export_zip" -> requireSyncHandlers().handleExportZip(request.params)
                "sync.import_zip" -> requireSyncHandlers().handleImportZip(request.params)
                "sync.widget_boards.export" -> requireSyncHandlers().handleExportWidgetBoards(request.params)
                "sync.widget_boards.import" -> requireSyncHandlers().handleImportWidgetBoards(request.params)

                // ── Gesture Engine (纯血 Kotlin :gesture-engine:core) ──
                "gesture.templates" -> json.encodeToJsonElement(
                    gestureRecognizer.templates().map { tpl ->
                        GestureTemplateSummaryDto(
                            id = tpl.id,
                            displayName = tpl.displayName,
                            symbol = tpl.symbol,
                            isBuiltIn = tpl.isBuiltIn,
                        )
                    },
                )
                "gesture.recognize" -> handleGestureRecognize(request.params)

                // ── MCP Tools Catalog ──
                "mcp.list_tools" -> json.encodeToJsonElement(
                    mcpRegistry.listBuiltInToolSpecs().map { spec: McpToolSpec ->
                        mapOf(
                            "name" to spec.name,
                            "cliEquivalent" to spec.cliEquivalent,
                            "description" to spec.description,
                        )
                    },
                )

                else -> return BridgeResponse(
                    id = request.id,
                    ok = false,
                    error = BridgeError(
                        code = "METHOD_NOT_FOUND",
                        message = "未知桥接方法: ${request.method}",
                    ),
                )
            }
            BridgeResponse(id = request.id, ok = true, result = result)
        } catch (e: IllegalArgumentException) {
            BridgeResponse(
                id = request.id,
                ok = false,
                error = BridgeError(code = "INVALID_ARGUMENT", message = e.message ?: "参数错误"),
            )
        } catch (e: Throwable) {
            BridgeResponse(
                id = request.id,
                ok = false,
                error = BridgeError(
                    code = "INTERNAL_ERROR",
                    message = e.message ?: e::class.simpleName.orEmpty(),
                    retryable = true,
                ),
            )
        }
    }

    private suspend fun handleSearchIllustrations(params: JsonObject): JsonElement {
        val query = params.requireString("query")
        val contentType = when (params.optString("contentType")?.lowercase()) {
            "illust_and_ugoira" -> IllustContentType.IllustAndUgoira
            "illust" -> IllustContentType.Illust
            "ugoira" -> IllustContentType.Ugoira
            "manga" -> IllustContentType.Manga
            else -> IllustContentType.IllustAndMangaAndUgoira
        }
        val target = when (params.optString("searchTarget")?.lowercase()) {
            "exact" -> ShaftSearchTarget.ExactMatchForTags
            "title" -> ShaftSearchTarget.TitleAndCaption
            else -> ShaftSearchTarget.PartialMatchForTags
        }
        val aiMode = when (params.optString("aiMode")?.lowercase()) {
            "hide_ai", "exclude_ai" -> ShaftAiMode.ExcludeAi
            "only_ai" -> ShaftAiMode.OnlyAi
            else -> ShaftAiMode.All
        }
        val r18Mode = when (params.optString("r18Mode")?.lowercase()) {
            "safe" -> ShaftR18Mode.SafeOnly
            "r18" -> ShaftR18Mode.R18Only
            else -> ShaftR18Mode.All
        }
        val ratio = params.optString("ratioPattern")?.let { raw ->
            RatioPattern.entries.firstOrNull { it.name.equals(raw, ignoreCase = true) }
        }
        val resolution = params.optString("resolutionBucket")?.let { raw ->
            ResolutionBucket.entries.firstOrNull { it.name.equals(raw, ignoreCase = true) }
        }
        val resp = mcpRegistry.searchIllustrations(
            query = query,
            contentType = contentType,
            searchTarget = target,
            sort = params.optString("sort") ?: ShaftSortType.POPULAR_DESC,
            aiMode = aiMode,
            r18Mode = r18Mode,
            ratioPattern = ratio,
            resolutionBucket = resolution,
            minBookmarks = params.optInt("minBookmarks"),
            maxBookmarks = params.optInt("maxBookmarks"),
            startDate = params.optString("startDate"),
            endDate = params.optString("endDate"),
            hideBookmarked = params.optBool("hideBookmarked") ?: false,
            limit = params.optInt("limit") ?: 20,
            offset = params.optInt("offset") ?: 0,
            cursor = params.optString("cursor"),
        )
        return encodePtiloResponse(resp)
    }

    private suspend fun handlePoolCreate(params: JsonObject): JsonElement {
        val repo = localPoolRepository
            ?: throw IllegalArgumentException("未配置本地采集池存储")
        val now = currentTimeMillis()
        val sourceId = params.requireString("sourceId")
        val seedQuery = params.requireString("seedQuery")
        val poolId = params.optString("poolId") ?: "pool_${sourceId}_$now"
        val name = params.optString("name") ?: seedQuery
        val maxRating = ContentRating.fromBooruCode(params.optString("maxRating") ?: "sensitive")
        val pool = LocalCollectionPool(
            poolId = poolId,
            name = name,
            sourceId = sourceId,
            seedQuery = seedQuery,
            maxRating = maxRating,
            maxPagesPerRun = params.optInt("maxPagesPerRun") ?: 20,
            maxArtworks = params.optInt("maxArtworks") ?: 5_000,
            createdAt = now,
            updatedAt = now,
        )
        repo.upsertPool(pool)
        return json.encodeToJsonElement(pool)
    }

    private suspend fun handlePoolDelete(params: JsonObject): JsonElement {
        val repo = localPoolRepository
            ?: throw IllegalArgumentException("未配置本地采集池存储")
        val poolId = params.requireString("poolId")
        val deleted = repo.deletePool(poolId, pruneOrphans = params.optBool("pruneOrphans") ?: true)
        return json.encodeToJsonElement(mapOf("poolId" to poolId, "deleted" to deleted.toString()))
    }

    private suspend fun handlePoolQuery(params: JsonObject): JsonElement {
        val sort = when (params.optString("sort")?.lowercase()) {
            "score", "score_desc" -> LocalPoolSort.SCORE_DESC
            "growth", "score_growth_desc" -> LocalPoolSort.SCORE_GROWTH_DESC
            "favorites", "favorites_desc" -> LocalPoolSort.FAVORITES_DESC
            "collected_at_desc" -> LocalPoolSort.COLLECTED_AT_DESC
            else -> LocalPoolSort.LATEST
        }
        val media = when (params.optString("mediaFilter")?.lowercase()) {
            "image" -> ArtworkMediaFilter.IMAGE
            "video" -> ArtworkMediaFilter.VIDEO
            "ugoira", "gif", "animated_gif" -> ArtworkMediaFilter.ANIMATED_GIF
            else -> ArtworkMediaFilter.ALL
        }
        val rawQuery = params.optString("query") ?: ""
        val compiled = LocalPoolQueryCompiler.compile(
            rawQuery = rawQuery,
            poolId = params.optString("poolId"),
            mediaFilter = media,
            minScore = params.optInt("minScore"),
            deduplicateByMd5 = params.optBool("deduplicateByMd5") ?: false,
            sort = sort,
            limit = params.optInt("limit") ?: 50,
            offset = params.optInt("offset") ?: 0,
        )
        val repo = localPoolRepository
        val records = repo?.queryArtworks(compiled) ?: emptyList()
        return json.encodeToJsonElement(
            mapOf(
                "compiled" to json.encodeToJsonElement(compiled),
                "items" to json.encodeToJsonElement(records),
            ),
        )
    }

    private suspend fun handlePoolStats(params: JsonObject): JsonElement {
        val repo = localPoolRepository
            ?: throw IllegalArgumentException("未配置本地采集池存储")
        val stats = repo.poolStats(params.requireString("poolId"))
        return json.encodeToJsonElement(stats)
    }

    private fun handleSecondaryFilterCompile(params: JsonObject): JsonElement {
        val contentType = when (params.optString("contentType")?.lowercase()) {
            "illust_and_ugoira" -> IllustContentType.IllustAndUgoira
            "illust" -> IllustContentType.Illust
            "ugoira" -> IllustContentType.Ugoira
            "manga" -> IllustContentType.Manga
            else -> IllustContentType.IllustAndMangaAndUgoira
        }
        val aiMode = when (params.optString("aiMode")?.lowercase()) {
            "hide_ai", "exclude_ai" -> ShaftAiMode.ExcludeAi
            "only_ai" -> ShaftAiMode.OnlyAi
            else -> ShaftAiMode.All
        }
        val r18Mode = when (params.optString("r18Mode")?.lowercase()) {
            "safe" -> ShaftR18Mode.SafeOnly
            "r18" -> ShaftR18Mode.R18Only
            else -> ShaftR18Mode.All
        }
        val filter = LocalRankingSecondaryFilter(
            keyword = params.optString("keyword") ?: "",
            contentType = contentType,
            aiMode = aiMode,
            r18Mode = r18Mode,
            minBookmarks = params.optInt("minBookmarks"),
            maxBookmarks = params.optInt("maxBookmarks"),
            hideBookmarked = params.optBool("hideBookmarked") ?: false,
        )
        return json.encodeToJsonElement(
            mapOf(
                "activeCount" to json.encodeToJsonElement(filter.activeCount),
                "isActive" to json.encodeToJsonElement(filter.isActive),
                "filter" to json.encodeToJsonElement(filter),
            ),
        )
    }

    private fun handleGestureRecognize(params: JsonObject): JsonElement {
        val rawPoints = params["points"]?.jsonArray
            ?: throw IllegalArgumentException("缺少 points 数组")
        val points = rawPoints.map { elem ->
            val dto = json.decodeFromJsonElement<GesturePointDto>(elem)
            GesturePoint(dto.x, dto.y, dto.timestampMs)
        }
        val stroke = GestureStroke(points)
        val preview = params.optBool("preview") ?: false
        val result = if (preview) gestureRecognizer.preview(stroke) else gestureRecognizer.recognize(stroke)
        val dto = when (result) {
            is GestureRecognitionResult.Matched -> GestureRecognitionDto(
                matched = true,
                templateId = result.templateId,
                displayName = result.displayName,
                symbol = result.symbol,
                score = result.score,
                channel = result.channel.name,
                directionChain = result.directionChain.map { it.name },
            )
            is GestureRecognitionResult.NoMatch -> GestureRecognitionDto(
                matched = false,
                score = result.bestScore,
                templateId = result.bestCandidateId,
                rejectionReason = result.reason.name,
                directionChain = result.directionChain.map { it.name },
            )
        }
        return json.encodeToJsonElement(dto)
    }

    private fun requireSyncHandlers(): PtiloBridgeSyncHandlers =
        syncHandlers ?: throw IllegalArgumentException("当前运行环境未装配 PtiloSyncCoordinator 云同步协调器")

    private inline fun <reified T> encodePtiloResponse(response: PtiloResponse<T>): JsonElement =
        json.encodeToJsonElement(response)

    private fun JsonObject.requireString(key: String): String =
        optString(key)?.takeIf { it.isNotBlank() }
            ?: throw IllegalArgumentException("缺少必需字符串参数: $key")

    private fun JsonObject.requireLong(key: String): Long =
        this[key]?.jsonPrimitive?.longOrNull
            ?: throw IllegalArgumentException("缺少必需长整型参数: $key")

    private fun JsonObject.optString(key: String): String? =
        this[key]?.jsonPrimitive?.content?.takeIf { it != "null" }

    private fun JsonObject.optInt(key: String): Int? =
        this[key]?.jsonPrimitive?.intOrNull

    private fun JsonObject.optLong(key: String): Long? =
        this[key]?.jsonPrimitive?.longOrNull

    private fun JsonObject.optBool(key: String): Boolean? =
        this[key]?.jsonPrimitive?.booleanOrNull

    @Suppress("unused")
    private fun JsonObject.optDouble(key: String): Double? =
        this[key]?.jsonPrimitive?.doubleOrNull
}
