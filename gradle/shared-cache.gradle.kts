// 共享 Gradle 缓存与内聚 core_jvm/ptilo 复合构建（Composite Build）模板。
// 在 flutter/apps/*/android/settings.gradle.kts 中应用即可共享 APFS 本地 Gradle Build Cache
// 并按需挂载 Venire 仓库内自维护的 core_jvm/ptilo 核心模块。

buildCache {
    local {
        isEnabled = true
        // 与 Ptilo 共用本机 APFS 下的 Gradle Build Cache，切勿指向 /Volumes/BOX macfuse
        directory = file("${System.getProperty("user.home")}/.gradle/caches/build-cache-1")
    }
}

val ptiloCoreDir = file("${rootDir}/../../../../core_jvm/ptilo")
if (ptiloCoreDir.resolve("settings.gradle.kts").isFile &&
    providers.gradleProperty("venire.includePtiloCore").orNull == "true"
) {
    includeBuild(ptiloCoreDir)
}
