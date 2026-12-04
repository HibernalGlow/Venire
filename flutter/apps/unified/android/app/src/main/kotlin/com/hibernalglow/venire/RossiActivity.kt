package com.hibernalglow.venire

/**
 * Rossi 独立后台任务窗口 Activity：
 * 在 Android 最近任务里显示独立 "Rossi" 卡片，支持系统独立小窗与分屏。
 */
class RossiActivity : VenireModuleActivity() {
    override val moduleId: String = "rossi"
    override val moduleTitle: String = "Rossi"
    override val moduleIconRes: Int = R.drawable.ic_shortcut_rossi
    override val moduleTaskColor: Int = 0xFF3949AB.toInt()
}
