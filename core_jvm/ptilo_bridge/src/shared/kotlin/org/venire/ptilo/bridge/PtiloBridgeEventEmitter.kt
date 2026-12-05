package org.venire.ptilo.bridge

import kotlinx.serialization.json.JsonObject
import org.ptilo.core.domain.currentTimeMillis
import java.util.concurrent.atomic.AtomicLong

/** Creates process-ordered events and throttles repeated download progress snapshots per task. */
class PtiloBridgeEventEmitter(
    private val onEvent: (BridgeEvent) -> Unit,
) {
    private val sequence = AtomicLong()
    private val lastDownloadState = mutableMapOf<String, DownloadSnapshot>()

    @Synchronized
    fun emit(topic: String, payload: JsonObject, terminal: Boolean = false) {
        if (topic == "download.progress") {
            val taskId = payload["taskId"]?.toString()?.trim('"') ?: return
            val progress = payload["progress"]?.toString()?.toDoubleOrNull() ?: 0.0
            val status = payload["status"]?.toString()?.trim('"') ?: ""
            val now = currentTimeMillis()
            val previous = lastDownloadState[taskId]
            val stateChanged = previous?.status != status
            val progressedEnough = previous == null || progress - previous.progress >= 0.02
            val intervalElapsed = previous == null || now - previous.timestampMs >= 150
            if (!terminal && !stateChanged && !progressedEnough && !intervalElapsed) return
            lastDownloadState[taskId] = DownloadSnapshot(status, progress, now)
            if (terminal) lastDownloadState.remove(taskId)
        }
        onEvent(BridgeEvent(sequence.incrementAndGet(), currentTimeMillis(), topic, payload))
    }

    private data class DownloadSnapshot(
        val status: String,
        val progress: Double,
        val timestampMs: Long,
    )
}
