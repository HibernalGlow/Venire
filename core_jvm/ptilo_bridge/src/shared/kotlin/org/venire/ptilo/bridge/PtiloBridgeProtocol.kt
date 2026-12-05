package org.venire.ptilo.bridge

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/**
 * Venire ↔ Ptilo 纯血 Kotlin NDJSON JSON-RPC 协议定义（ADR-0011）。
 * Desktop 端通过 stdio NDJSON 懒启动通信，Android 端通过 MethodChannel/EventChannel 复用同一契约。
 */
object PtiloBridgeJson {
    val instance: Json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        explicitNulls = false
    }
}

@Serializable
data class BridgeRequest(
    val id: String,
    val method: String,
    val params: JsonObject = JsonObject(emptyMap()),
)

@Serializable
data class BridgeError(
    val code: String,
    val message: String,
    val retryable: Boolean = false,
)

@Serializable
data class BridgeResponse(
    val id: String,
    val ok: Boolean,
    val result: JsonElement? = null,
    val error: BridgeError? = null,
    val backend: String = "kotlin-cmp-core",
    val type: String = "response",
)

@Serializable
data class BridgeEvent(
    val seq: Long,
    val timestampMs: Long,
    val topic: String,
    val payload: JsonObject,
    val type: String = "event",
)

@Serializable
data class BridgeCapabilitiesDto(
    val protocolVersion: String = "1.1",
    val backendEngine: String = "ptilo-pure-kotlin-cmp",
    val supportedMethods: List<String>,
    val mcpToolCount: Int,
    val gestureTemplateCount: Int,
)

@Serializable
data class GesturePointDto(
    val x: Float,
    val y: Float,
    val timestampMs: Long = 0L,
)

@Serializable
data class GestureTemplateSummaryDto(
    val id: String,
    val displayName: String,
    val symbol: String,
    val isBuiltIn: Boolean,
)

@Serializable
data class GestureRecognitionDto(
    val matched: Boolean,
    val templateId: String? = null,
    val displayName: String? = null,
    val symbol: String? = null,
    val score: Float = 0f,
    val channel: String? = null,
    val rejectionReason: String? = null,
    val directionChain: List<String> = emptyList(),
)
