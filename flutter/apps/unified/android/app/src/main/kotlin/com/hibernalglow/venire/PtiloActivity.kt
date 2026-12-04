package com.hibernalglow.venire

/**
 * Ptilo 独立后台任务窗口 Activity：
 * 在 Android 最近任务里显示独立 "Ptilo" 卡片，支持系统独立小窗与分屏。
 */
class PtiloActivity : VenireModuleActivity() {
    override val moduleId: String = "ptilo"
    override val moduleTitle: String = "Ptilo"
    override val moduleIconRes: Int = R.drawable.ic_shortcut_ptilo
    override val moduleTaskColor: Int = 0xFF5D7A44.toInt()
}
