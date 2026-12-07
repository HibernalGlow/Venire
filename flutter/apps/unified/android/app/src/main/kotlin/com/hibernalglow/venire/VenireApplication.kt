package com.hibernalglow.venire

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.os.Build
import io.flutter.FlutterInjector
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.embedding.engine.FlutterEngineGroup
import io.flutter.embedding.engine.dart.DartExecutor
import io.flutter.plugin.common.MethodChannel
import java.lang.ref.WeakReference

/**
 * Venire Android 进程级多窗口与多任务宿主：
 * - 使用官方 [FlutterEngineGroup] 派生 Rossi / Ptilo 引擎（共享 GPU 上下文、字体度量与 Isolate 快照，增量约 180 KB）；
 * - 维护双独立 Task Activity 之间的轻量外观同步与跨模块媒体移交总线；
 * - 提供一键固定 Rossi / Ptilo 独立桌面启动快捷方式能力。
 */
class VenireApplication : Application() {
    lateinit var engineGroup: FlutterEngineGroup
        private set

    val ptiloBridgeHost: PtiloAndroidBridgeHost by lazy {
        PtiloAndroidBridgeHost(applicationContext)
    }

    val freyaStoreHost: FreyaStoreHost by lazy {
        FreyaStoreHost(applicationContext)
    }

    private data class PendingHandoff(
        val targetModuleId: String,
        val uri: String,
        val title: String?,
        val initialPage: Int,
    )

    private val activeChannels = mutableMapOf<String, MethodChannel>()
    private val activeActivities = mutableMapOf<String, WeakReference<Activity>>()
    private val pendingHandoffs = mutableMapOf<String, MutableList<PendingHandoff>>()

    override fun onCreate() {
        super.onCreate()
        engineGroup = FlutterEngineGroup(this)
    }

    fun createModuleEngine(
        context: Context,
        entryModuleId: String?,
    ): FlutterEngine {
        val dartEntrypoint = DartExecutor.DartEntrypoint(
            FlutterInjector.instance().flutterLoader().findAppBundlePath(),
            "main",
        )
        val options = FlutterEngineGroup.Options(context)
            .setDartEntrypoint(dartEntrypoint)
            // The embedded Rossi router also reads the engine's initial route.
            .setInitialRoute("/")
            .setDartEntrypointArgs(listOfNotNull(entryModuleId))
        return engineGroup.createAndRunEngine(options)
    }

    fun registerModuleWindow(
        moduleId: String,
        activity: Activity,
        channel: MethodChannel,
    ) {
        activeActivities[moduleId] = WeakReference(activity)
        activeChannels[moduleId] = channel
        flushPendingHandoffs(moduleId, channel)
    }

    fun unregisterModuleWindow(moduleId: String, activity: Activity) {
        if (activeActivities[moduleId]?.get() === activity) {
            activeActivities.remove(moduleId)
            activeChannels.remove(moduleId)
        }
    }

    /**
     * 以独立 Task 卡片形态打开或唤回指定模块（类似微信小程序独立后台卡片 + 系统小窗单元）。
     */
    fun openModuleTask(fromContext: Context, moduleId: String): Boolean {
        val targetClass = resolveActivityClass(moduleId) ?: return false
        val intent = Intent(fromContext, targetClass).apply {
            action = Intent.ACTION_VIEW
            addFlags(Intent.FLAG_ACTIVITY_NEW_DOCUMENT)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
        }
        fromContext.startActivity(intent)
        return true
    }

    fun closeModuleTask(moduleId: String) {
        val activity = activeActivities[moduleId]?.get() ?: return
        activity.finishAndRemoveTask()
    }

    fun broadcastAppearance(
        sourceModuleId: String,
        themeMode: String,
        preset: String,
    ) {
        val payload = mapOf(
            "themeMode" to themeMode,
            "preset" to preset,
        )
        for ((moduleId, channel) in activeChannels) {
            if (moduleId == sourceModuleId) continue
            channel.invokeMethod("onAppearanceChanged", payload)
        }
    }

    fun dispatchHandoff(
        fromContext: Context,
        targetModuleId: String,
        uri: String,
        title: String?,
        initialPage: Int,
    ): Boolean {
        val handoff = PendingHandoff(
            targetModuleId = targetModuleId,
            uri = uri,
            title = title,
            initialPage = initialPage,
        )
        val targetChannel = activeChannels[targetModuleId]
        if (targetChannel != null) {
            targetChannel.invokeMethod("onHandoffReceived", handoff.toMap())
        } else {
            pendingHandoffs.getOrPut(targetModuleId) { mutableListOf() }.add(handoff)
        }
        return openModuleTask(fromContext, targetModuleId)
    }

    /**
     * 请求系统在桌面固定 Rossi / Ptilo 独立启动快捷方式图标（Android 8.0+）。
     */
    fun requestPinModuleShortcut(context: Context, moduleId: String): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
        val shortcutManager = context.getSystemService(ShortcutManager::class.java) ?: return false
        if (!shortcutManager.isRequestPinShortcutSupported) return false

        val spec = resolveShortcutSpec(moduleId) ?: return false
        val launchIntent = Intent(context, spec.activityClass).apply {
            action = Intent.ACTION_VIEW
            addFlags(Intent.FLAG_ACTIVITY_NEW_DOCUMENT)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        val info = ShortcutInfo.Builder(context, "venire_shortcut_$moduleId")
            .setShortLabel(spec.shortLabel)
            .setLongLabel(spec.longLabel)
            .setIcon(Icon.createWithResource(context, spec.iconRes))
            .setIntent(launchIntent)
            .build()

        return shortcutManager.requestPinShortcut(info, null)
    }

    private fun flushPendingHandoffs(moduleId: String, channel: MethodChannel) {
        val queue = pendingHandoffs.remove(moduleId) ?: return
        for (item in queue) {
            channel.invokeMethod("onHandoffReceived", item.toMap())
        }
    }

    private fun PendingHandoff.toMap(): Map<String, Any?> = mapOf(
        "targetModuleId" to targetModuleId,
        "uri" to uri,
        "title" to title,
        "initialPage" to initialPage,
    )

    private data class ModuleShortcutSpec(
        val activityClass: Class<out Activity>,
        val shortLabel: String,
        val longLabel: String,
        val iconRes: Int,
    )

    private fun resolveActivityClass(moduleId: String): Class<out Activity>? =
        resolveShortcutSpec(moduleId)?.activityClass

    private fun resolveShortcutSpec(moduleId: String): ModuleShortcutSpec? =
        when (moduleId) {
            "rossi" -> ModuleShortcutSpec(
                activityClass = RossiActivity::class.java,
                shortLabel = "Rossi",
                longLabel = "Rossi 漫画独立窗口",
                iconRes = R.drawable.ic_shortcut_rossi,
            )
            "ptilo" -> ModuleShortcutSpec(
                activityClass = PtiloActivity::class.java,
                shortLabel = "Ptilo",
                longLabel = "Ptilo 浏览独立窗口",
                iconRes = R.drawable.ic_shortcut_ptilo,
            )
            else -> null
        }

    companion object {
        const val CHANNEL_NAME = "dev.venire/window_router"
    }
}
