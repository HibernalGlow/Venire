package org.venire.ptilo.bridge

import dev.gestureengine.core.BuiltInGestureTemplates
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.ptilo.core.application.AuthUseCases
import org.ptilo.core.application.DownloadAndTaskUseCases
import org.ptilo.core.application.PixivUseCases
import org.ptilo.core.application.SettingsUseCases
import org.ptilo.infrastructure.network.OkHttpPixivAuthGateway
import org.ptilo.infrastructure.network.PixivAppApiClient
import org.ptilo.infrastructure.network.PixivDiagnosticsClient
import org.ptilo.infrastructure.network.PixivDownloadClient
import org.ptilo.infrastructure.storage.JvmPtiloStorageProvider
import org.ptilo.mcp.PtiloMcpToolRegistry
import java.nio.file.Files

class PtiloBridgeDispatcherTest {

    private fun createIsolatedDispatcher(): Pair<PtiloBridgeDispatcher, () -> Unit> {
        val tempDir = Files.createTempDirectory("venire-ptilo-bridge-test").toFile()
        val storage = JvmPtiloStorageProvider(directory = tempDir)
        val authGateway = OkHttpPixivAuthGateway()
        val apiGateway = PixivAppApiClient(storage.accountRepository, authGateway)
        val downloadGateway = PixivDownloadClient()
        val diagnosticsGateway = PixivDiagnosticsClient()

        val authUseCases = AuthUseCases(authGateway, storage.accountRepository, storage.settingsRepository)
        val pixivUseCases = PixivUseCases(
            pixivGateway = apiGateway,
            accountRepository = storage.accountRepository,
            settingsRepository = storage.settingsRepository,
            historyRepository = storage.historyRepository,
            muteRepository = storage.muteRepository,
            watchLaterRepository = storage.watchLaterRepository,
            keepRepository = storage.keepRepository,
            downloadGateway = downloadGateway,
        )
        val downloadUseCases = DownloadAndTaskUseCases(
            apiGateway,
            downloadGateway,
            storage.taskRepository,
            storage.settingsRepository,
        )
        val settingsUseCases = SettingsUseCases(
            storage.settingsRepository,
            diagnosticsGateway,
            storage.accountRepository,
        )
        val mcpRegistry = PtiloMcpToolRegistry(
            authUseCases = authUseCases,
            pixivUseCases = pixivUseCases,
            downloadAndTaskUseCases = downloadUseCases,
            settingsUseCases = settingsUseCases,
            localPoolRepository = storage.localCollectionPoolRepository,
        )
        val dispatcher = PtiloBridgeDispatcher(
            authUseCases = authUseCases,
            pixivUseCases = pixivUseCases,
            downloadUseCases = downloadUseCases,
            settingsUseCases = settingsUseCases,
            mcpRegistry = mcpRegistry,
            localPoolRepository = storage.localCollectionPoolRepository,
        )
        return dispatcher to {
            if (storage is AutoCloseable) storage.close()
            tempDir.deleteRecursively()
        }
    }

    @Test
    fun capabilitiesAndMcpToolsAreExposedFromPureKotlinCore() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            val capResp = dispatcher.dispatch(BridgeRequest(id = "1", method = "system.capabilities"))
            assertTrue(capResp.ok)
            val cap = PtiloBridgeJson.instance.decodeFromJsonElement<BridgeCapabilitiesDto>(capResp.result!!)
            assertEquals("ptilo-pure-kotlin-cmp", cap.backendEngine)
            assertTrue(cap.mcpToolCount >= 25)
            assertTrue(cap.gestureTemplateCount >= 14)

            val mcpResp = dispatcher.dispatch(BridgeRequest(id = "2", method = "mcp.list_tools"))
            assertTrue(mcpResp.ok)
            assertTrue(mcpResp.result!!.jsonArray.size >= 25)
        } finally {
            cleanup()
        }
    }

    @Test
    fun keepWatchLaterAndMuteRoundTripAgainstRealSqliteStorage() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            // 1. Keep 独立本地留存
            val keepAdd = dispatcher.dispatch(
                BridgeRequest("k1", "keep.add", JsonObject(mapOf("artworkId" to JsonPrimitive(120001L)))),
            )
            assertTrue(keepAdd.ok)
            val keepStatus = dispatcher.dispatch(
                BridgeRequest("k2", "keep.status", JsonObject(mapOf("artworkId" to JsonPrimitive(120001L)))),
            )
            assertTrue(keepStatus.result!!.jsonObject["data"]!!.jsonObject["kept"]!!.jsonPrimitive.boolean)

            val keepToggle = dispatcher.dispatch(
                BridgeRequest("k3", "keep.toggle", JsonObject(mapOf("artworkId" to JsonPrimitive(120001L)))),
            )
            assertFalse(keepToggle.result!!.jsonObject["data"]!!.jsonObject["kept"]!!.jsonPrimitive.boolean)

            // 2. Watch Later 稍后再看
            val wlAdd = dispatcher.dispatch(
                BridgeRequest(
                    "w1",
                    "watch_later.add",
                    JsonObject(
                        mapOf(
                            "workId" to JsonPrimitive(120002L),
                            "title" to JsonPrimitive("雨夜霓虹站台"),
                            "authorName" to JsonPrimitive("夜轨"),
                        ),
                    ),
                ),
            )
            assertTrue(wlAdd.ok)
            val wlList = dispatcher.dispatch(BridgeRequest("w2", "watch_later.list"))
            assertEquals(1, wlList.result!!.jsonObject["data"]!!.jsonArray.size)

            // 3. Mute 屏蔽标签与画师
            val muteAdd = dispatcher.dispatch(
                BridgeRequest("m1", "mute.tag.add", JsonObject(mapOf("tag" to JsonPrimitive("R-18G")))),
            )
            assertTrue(muteAdd.ok)
            val muteList = dispatcher.dispatch(BridgeRequest("m2", "mute.list"))
            assertEquals(
                1,
                muteList.result!!.jsonObject["tags"]!!.jsonObject["data"]!!.jsonArray.size,
            )
        } finally {
            cleanup()
        }
    }

    @Test
    fun settingsSetRoundTripsThroughPureKotlinStorage() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            // 1. 写一个真实存在的键，读回来必须是新值
            val setResp = dispatcher.dispatch(
                BridgeRequest(
                    "s1",
                    "settings.set",
                    JsonObject(
                        mapOf(
                            "key" to JsonPrimitive("download.concurrent"),
                            "value" to JsonPrimitive("5"),
                        ),
                    ),
                ),
            )
            assertTrue("settings.set 应成功: ${setResp.error}", setResp.ok)

            val getResp = dispatcher.dispatch(
                BridgeRequest("s2", "settings.get", JsonObject(mapOf("key" to JsonPrimitive("download.concurrent")))),
            )
            assertTrue(getResp.ok)
            assertEquals(
                "5",
                getResp.result!!.jsonObject["data"]!!.jsonObject["value"]!!.jsonPrimitive.content,
            )

            // 2. 空串是合法值（清空 proxyhost），不能被 requireString 拒掉
            val clearProxy = dispatcher.dispatch(
                BridgeRequest(
                    "s3",
                    "settings.set",
                    JsonObject(
                        mapOf(
                            "key" to JsonPrimitive("network.proxyhost"),
                            "value" to JsonPrimitive(""),
                        ),
                    ),
                ),
            )
            assertTrue("空串应被接受: ${clearProxy.error}", clearProxy.ok)

            // 3. 未知键必须失败，不能静默吞掉（业务失败在 result.ok，不是传输层 BridgeResponse.ok）
            val unknown = dispatcher.dispatch(
                BridgeRequest(
                    "s4",
                    "settings.set",
                    JsonObject(
                        mapOf(
                            "key" to JsonPrimitive("venire.notARealKey"),
                            "value" to JsonPrimitive("x"),
                        ),
                    ),
                ),
            )
            assertTrue("传输层应成功", unknown.ok)
            assertFalse(
                "未知键应在业务层失败",
                unknown.result!!.jsonObject["ok"]!!.jsonPrimitive.boolean,
            )
        } finally {
            cleanup()
        }
    }

    @Test
    fun localPoolCreateAndBooleanQueryCompilerWorkThroughPureKotlinBridge() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            val createResp = dispatcher.dispatch(
                BridgeRequest(
                    "p1",
                    "pool.create",
                    JsonObject(
                        mapOf(
                            "poolId" to JsonPrimitive("pool_ptilopsis"),
                            "name" to JsonPrimitive("白面鸮精选池"),
                            "sourceId" to JsonPrimitive("danbooru"),
                            "seedQuery" to JsonPrimitive("ptilopsis_(arknights)"),
                        ),
                    ),
                ),
            )
            assertTrue(createResp.ok)

            val queryResp = dispatcher.dispatch(
                BridgeRequest(
                    "p2",
                    "pool.query",
                    JsonObject(
                        mapOf(
                            "poolId" to JsonPrimitive("pool_ptilopsis"),
                            "query" to JsonPrimitive("ptilopsis -monochrome score:>=50 rating:safe"),
                            "deduplicateByMd5" to JsonPrimitive(true),
                            "sort" to JsonPrimitive("growth"),
                        ),
                    ),
                ),
            )
            assertTrue(queryResp.ok)
            val compiled = queryResp.result!!.jsonObject["compiled"]!!.jsonObject
            assertEquals("pool_ptilopsis", compiled["poolId"]!!.jsonPrimitive.content)
            assertEquals("SCORE_GROWTH_DESC", compiled["sort"]!!.jsonPrimitive.content)
            assertTrue(compiled["deduplicateByMd5"]!!.jsonPrimitive.boolean)
            assertTrue(compiled["includeTags"]!!.jsonArray.any { it.jsonPrimitive.content == "ptilopsis" })
            assertTrue(compiled["excludeTags"]!!.jsonArray.any { it.jsonPrimitive.content == "monochrome" })
        } finally {
            cleanup()
        }
    }

    @Test
    fun pureKotlinHybridGestureRecognizerMatchesBuiltInCommands() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            val circlePoints = BuiltInGestureTemplates.all
                .first { it.id == BuiltInGestureTemplates.ID_CIRCLE_CW }
                .stroke.points
                .map { pt -> PtiloBridgeJson.instance.encodeToJsonElement(GesturePointDto(pt.x, pt.y)) }

            val recResp = dispatcher.dispatch(
                BridgeRequest(
                    "g1",
                    "gesture.recognize",
                    JsonObject(mapOf("points" to JsonArray(circlePoints))),
                ),
            )
            assertTrue(recResp.ok)
            val rec = PtiloBridgeJson.instance.decodeFromJsonElement<GestureRecognitionDto>(recResp.result!!)
            assertTrue(rec.matched)
            assertEquals(BuiltInGestureTemplates.ID_CIRCLE_CW, rec.templateId)
            assertEquals("○", rec.symbol)
        } finally {
            cleanup()
        }
    }

    @Test
    fun secondaryFilterCompileSupportsNativeUgoiraAndAiModes() = runBlocking {
        val (dispatcher, cleanup) = createIsolatedDispatcher()
        try {
            val resp = dispatcher.dispatch(
                BridgeRequest(
                    "f1",
                    "ranking.secondary_filter_compile",
                    JsonObject(
                        mapOf(
                            "keyword" to JsonPrimitive("白面鸮"),
                            "contentType" to JsonPrimitive("ugoira"),
                            "aiMode" to JsonPrimitive("hide_ai"),
                            "minBookmarks" to JsonPrimitive(500),
                            "hideBookmarked" to JsonPrimitive(true),
                        ),
                    ),
                ),
            )
            assertTrue(resp.ok)
            assertTrue(resp.result!!.jsonObject["isActive"]!!.jsonPrimitive.boolean)
            assertEquals(5, resp.result!!.jsonObject["activeCount"]!!.jsonPrimitive.content.toInt())
        } finally {
            cleanup()
        }
    }
}
