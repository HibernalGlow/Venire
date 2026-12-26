package com.hibernalglow.venire

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * Venire 独立模块 Task Activity 基类：
 * - 通过 [VenireApplication.createModuleEngine] 从共享 [io.flutter.embedding.engine.FlutterEngineGroup]
 *   通过 Dart 入口参数指定工作区，页面路由保留为 `/`；
 * - 设置独立的 Recents [ActivityManager.TaskDescription]（标题与图标），在系统最近任务与小窗里完全独立显示；
 * - 接入 `dev.venire/window_router` 通道支持跨窗口拉起、关闭、外观同步、媒体移交与固定桌面快捷方式。
 */
abstract class VenireModuleActivity : FlutterActivity() {
    abstract val moduleId: String
    abstract val moduleTitle: String
    abstract val moduleIconRes: Int
    abstract val moduleTaskColor: Int

    private val venireApp: VenireApplication
        get() = application as VenireApplication

    protected open val entryModuleId: String? get() = moduleId

    private val rossiFilePicker by lazy { RossiFilePickerHost(this) }
    private val freyaStorageBridge by lazy { FreyaStorageBridge(this) }
    private var ptiloRefreshRateHost: PtiloRefreshRateHost? = null

    override fun provideFlutterEngine(context: Context): FlutterEngine {
        val engine = venireApp.createModuleEngine(context, entryModuleId)
        // FlutterEngineGroup starts the Dart entrypoint before FlutterActivity calls
        // configureFlutterEngine. Install storage methods as soon as the engine is
        // returned so startup-time calls cannot race host configuration.
        freyaStorageBridge.attachTo(engine)
        return engine
    }

    override fun shouldDestroyEngineWithHost(): Boolean = true

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        super.setTaskDescription(venireTaskDescription)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        ptiloRefreshRateHost = PtiloRefreshRateHost(this, flutterEngine.dartExecutor.binaryMessenger)
        venireApp.ptiloBridgeHost.attachTo(flutterEngine)
        rossiFilePicker.attachTo(flutterEngine)
        PtiloFileOpenHost(this).attachTo(flutterEngine)
        MlKitTranslationHost(applicationContext).attachTo(flutterEngine)
        venireApp.freyaStoreHost.attachTo(flutterEngine)
        val channel = MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            VenireApplication.CHANNEL_NAME,
        )
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "openModuleTask" -> {
                    val target = call.argument<String>("moduleId")
                    if (target.isNullOrBlank()) {
                        result.success(false)
                    } else {
                        result.success(venireApp.openModuleTask(this, target))
                    }
                }
                "closeModuleTask" -> {
                    val target = call.argument<String>("moduleId") ?: moduleId
                    venireApp.closeModuleTask(target)
                    result.success(true)
                }
                "syncAppearance" -> {
                    val mode = call.argument<String>("themeMode")
                    val preset = call.argument<String>("preset")
                    if (mode != null && preset != null) {
                        venireApp.broadcastAppearance(moduleId, mode, preset)
                    }
                    result.success(true)
                }
                "dispatchHandoff" -> {
                    val target = call.argument<String>("targetModuleId")
                    val uri = call.argument<String>("uri")
                    val title = call.argument<String>("title")
                    val page = call.argument<Int>("initialPage") ?: 0
                    if (target.isNullOrBlank() || uri.isNullOrBlank()) {
                        result.success(false)
                    } else {
                        result.success(
                            venireApp.dispatchHandoff(this, target, uri, title, page),
                        )
                    }
                }
                "requestPinShortcut" -> {
                    val target = call.argument<String>("moduleId") ?: moduleId
                    result.success(venireApp.requestPinModuleShortcut(this, target))
                }
                else -> result.notImplemented()
            }
        }
        venireApp.registerModuleWindow(moduleId, this, channel)
        // Reassert after every other host registration so this channel remains
        // owned by FreyaStorageBridge on the engine used by this Activity.
        freyaStorageBridge.attachTo(flutterEngine)
    }

    @Deprecated("Flutter embedding still routes picker results through onActivityResult")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: android.content.Intent?) {
        if (rossiFilePicker.onActivityResult(requestCode, resultCode, data)) return
        if (freyaStorageBridge.onActivityResult(requestCode, resultCode, data)) return
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
    }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        ptiloRefreshRateHost?.detach()
        ptiloRefreshRateHost = null
        super.cleanUpFlutterEngine(flutterEngine)
    }

    override fun onDestroy() {
        venireApp.unregisterModuleWindow(moduleId, this)
        super.onDestroy()
    }

    // A nested Flutter MaterialApp can publish its own title after onCreate.
    // The activity (not the module currently rendered) owns the Recents card.
    override fun setTaskDescription(taskDescription: ActivityManager.TaskDescription) {
        super.setTaskDescription(venireTaskDescription)
    }

    @Suppress("DEPRECATION")
    private val venireTaskDescription by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ActivityManager.TaskDescription.Builder()
                .setLabel(moduleTitle)
                .setIcon(moduleIconRes)
                .setPrimaryColor(moduleTaskColor)
                .build()
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ActivityManager.TaskDescription(moduleTitle, moduleIconRes, moduleTaskColor)
        } else {
            ActivityManager.TaskDescription(moduleTitle)
        }
    }
}
