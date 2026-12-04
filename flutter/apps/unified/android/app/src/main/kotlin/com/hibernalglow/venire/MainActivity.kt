package com.hibernalglow.venire

/**
 * Venire 默认主入口 Activity（兼容 `flutter run` 与主桌面图标启动），
 * 同样挂载共享 [io.flutter.embedding.engine.FlutterEngineGroup] 与跨窗口路由通道。
 */
class MainActivity : VenireModuleActivity() {
    override val moduleId: String
        get() = intent?.getStringExtra(VenireApplication.EXTRA_MODULE_ID)
            ?.takeIf { it.isNotBlank() }
            ?: "rossi"

    override val moduleTitle: String = "Venire"
    override val moduleIconRes: Int = R.mipmap.ic_launcher
    override val moduleTaskColor: Int = 0xFF5D7A44.toInt()
}
