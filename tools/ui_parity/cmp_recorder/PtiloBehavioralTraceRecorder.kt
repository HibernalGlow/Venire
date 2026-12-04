// Venire Behavioral UI Parity (ADR-0012) — Compose Multiplatform (CMP) 虚拟时钟录制模板
// 在 vendor/ptilo (:shared:jvmTest) 的 runComposeUiTest 中复用，输出与 venire_ui_parity 完全一致的框架无关 JSON。
//
// 使用方式：
// 1. mainClock.autoAdvance = false
// 2. 执行点击 / 长按 / 拖动等输入事件
// 3. 按 0% / 25% / 50% / 75% / 100% 调用 mainClock.advanceTimeBy(stepMs) 并采集节点边界、语义与状态
// 4. 写出至 tools/ui_parity/baselines/ptilo_cmp/<scenario>.json，供 Flutter 侧 parity_diff 比对

package org.venire.parity.cmp

import androidx.compose.ui.test.ComposeUiTest
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onNodeWithTag
import java.io.File

data class CmpNodeSnapshot(
    val id: String,
    val visible: Boolean,
    val left: Double? = null,
    val top: Double? = null,
    val width: Double? = null,
    val height: Double? = null,
)

data class CmpCheckpoint(
    val timeMs: Long,
    val state: String,
    val progress: Double?,
    val overshootDetected: Boolean = false,
    val nodes: List<CmpNodeSnapshot> = emptyList(),
    val presentNodes: List<String> = emptyList(),
    val absentNodes: List<String> = emptyList(),
    val metrics: Map<String, Double> = emptyMap(),
)

@OptIn(ExperimentalTestApi::class)
class PtiloBehavioralTraceRecorder(
    private val uiTest: ComposeUiTest,
    private val scenario: String,
    private val viewportWidth: Double,
    private val viewportHeight: Double,
    private val exploratory: Boolean = false,
) {
    private val checkpoints = mutableListOf<CmpCheckpoint>()
    private var virtualTimeMs: Long = 0L

    fun sampleAnimationLifecycle(
        totalDurationMs: Long,
        stateForProgress: (Double) -> String,
        trackedTags: List<String>,
        sampleFractions: List<Double> = listOf(0.0, 0.25, 0.5, 0.75, 1.0),
    ) {
        uiTest.mainClock.autoAdvance = false
        var prev = 0.0
        for (fraction in sampleFractions) {
            val delta = ((fraction - prev) * totalDurationMs).toLong()
            if (delta > 0L) {
                uiTest.mainClock.advanceTimeBy(delta)
                virtualTimeMs += delta
            } else {
                uiTest.mainClock.advanceTimeByFrame()
            }
            prev = fraction
            captureCheckpoint(
                state = stateForProgress(fraction),
                progress = fraction,
                trackedTags = trackedTags,
            )
        }
    }

    fun captureCheckpoint(
        state: String,
        progress: Double? = null,
        trackedTags: List<String> = emptyList(),
        metrics: Map<String, Double> = emptyMap(),
    ) {
        val nodes = mutableListOf<CmpNodeSnapshot>()
        val present = mutableListOf<String>()
        val absent = mutableListOf<String>()
        for (tag in trackedTags) {
            val semanticsNode = runCatching {
                uiTest.onNodeWithTag(tag, useUnmergedTree = true).fetchSemanticsNode()
            }.getOrNull()
            if (semanticsNode == null) {
                absent += tag
                nodes += CmpNodeSnapshot(id = tag, visible = false)
            } else {
                present += tag
                val b = semanticsNode.boundsInRoot
                nodes += CmpNodeSnapshot(
                    id = tag,
                    visible = true,
                    left = b.left / viewportWidth,
                    top = b.top / viewportHeight,
                    width = b.width / viewportWidth,
                    height = b.height / viewportHeight,
                )
            }
        }
        checkpoints += CmpCheckpoint(
            timeMs = virtualTimeMs,
            state = state,
            progress = progress,
            nodes = nodes,
            presentNodes = present,
            absentNodes = absent,
            metrics = metrics,
        )
    }

    fun writeJson(outputFile: File) {
        outputFile.parentFile?.mkdirs()
        val cpJson = checkpoints.joinToString(",\n") { cp ->
            """    {
      "time_ms": ${cp.timeMs},
      "state": "${cp.state}",
      "progress": ${cp.progress ?: "null"},
      "present_nodes": [${cp.presentNodes.joinToString(", ") { "\"$it\"" }}],
      "absent_nodes": [${cp.absentNodes.joinToString(", ") { "\"$it\"" }}]
    }"""
        }
        outputFile.writeText(
            """{
  "schema_version": 1,
  "scenario": "$scenario",
  "framework": "cmp",
  "viewport": { "width": $viewportWidth, "height": $viewportHeight },
  "exploratory": $exploratory,
  "actions": [],
  "checkpoints": [
$cpJson
  ]
}
"""
        )
    }
}
