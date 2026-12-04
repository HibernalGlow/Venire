import java.util.Properties
import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.serialization")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// ---------------------------------------------------------------------------
// 签名：debug / profile / release 共用 rossi 那把发布密钥（Breeze-key.keystore）。
//
// 同一把 key 签多个包名不同的应用没有功能冲突：Android 认的是 applicationId，
// 签名只用来校验「同包名的更新」。所以这里与 rossi_standalone 共用一把 key，
// 好处是 CI 只需注入一份签名材料，两个 app 的发布签名天然同源。
//
// 查找顺序：本 app 自己的 android/key.properties 优先（允许单独换 key），
// 没有就回退到 rossi_standalone/android/key.properties。
//
// 三个 buildType 的 applicationId 完全相同（文件末尾的 afterEvaluate 门禁
// 会拦住任何加 applicationIdSuffix 的改动）。包名相同而签名不同就是「同名
// 不同人」：debug 包装不到已装的 release 包上，唯一出路是卸载重装，而卸载会
// 连 /data/user/0/com.hibernalglow.venire 整个删掉。包名一致就必须签名一致。
// ---------------------------------------------------------------------------
fun loadKeystoreProperties(): Pair<Properties, File?>? {
    // rossi 的 key.properties 里 storeFile=../Breeze-key.keystore 是相对
    // android/app 写的，所以基准目录要按各自的约定分别处理。
    val candidates = listOf(
        rootProject.file("key.properties") to listOf("", "app"),
        rootProject.file("../../rossi_standalone/android/key.properties") to listOf("", "app"),
    )
    for ((propsFile, bases) in candidates) {
        if (!propsFile.isFile) continue
        val props = Properties()
        propsFile.inputStream().use { props.load(it) }
        val declared = props.getProperty("storeFile") ?: continue
        // storeFile 的基准目录不统一：有的写法相对 key.properties 自身所在目录，
        // 有的相对 :app 的 projectDir。都试，找到哪个算哪个。
        val store = bases.asSequence()
            .map { base ->
                if (base.isEmpty()) File(propsFile.parentFile, declared)
                else File(File(propsFile.parentFile, base), declared)
            }
            .plus(project.file(declared))
            .firstOrNull { it.isFile } ?: continue
        return props to store
    }
    return null
}

val keystore = loadKeystoreProperties()

android {
    namespace = "com.hibernalglow.venire"
    // 必须带上 minor API level：内嵌的 vendor/ptilo 13 个 KMP 模块全部用
    // compileSdk { version = release(37) { minorApiLevel = 2 } } 编译，AAR metadata
    // 会要求依赖方也编译到 37.2。只写 compileSdk = 37 等于 37.0，
    // :app:checkReleaseAarMetadata 直接红（13 issues were found）。
    compileSdk {
        version = release(37) {
            minorApiLevel = 2
        }
    }
    ndkVersion = "29.0.14206865"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
        // flutter_local_notifications 要求开启核心库脱糖（与 rossi_standalone 一致）。
        isCoreLibraryDesugaringEnabled = true
    }

    defaultConfig {
        // 与 rossi_standalone 共用 com.hibernalglow 前缀：这是实际控制的域名。
        // 包名一旦上架即永久不可改，不要用脚手架默认的 dev.venire。
        applicationId = "com.hibernalglow.venire"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        // vendor/ptilo KMP Android 模块要求 minSdk >= 26
        minSdk = maxOf(flutter.minSdkVersion, 26)
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    // release 签名可用性：找不到 key.properties / keystore 时三个 buildType
    // 一起回退 debug 签名 —— 仍然是「三者一致」，只是这种包覆盖不了正式签名的
    // 安装。宁可整体降级，也不要出现三个 buildType 各签各的。
    val releaseSigningAvailable = keystore != null

    signingConfigs {
        create("release") {
            if (keystore != null) {
                val (props, storeFile) = keystore
                keyAlias = props.getProperty("keyAlias")
                keyPassword = props.getProperty("keyPassword")
                this.storeFile = storeFile
                storePassword = props.getProperty("storePassword")
            }
        }
    }

    val sharedSigning = if (releaseSigningAvailable) {
        signingConfigs["release"]
    } else {
        logger.lifecycle(
            "release signing unavailable (key.properties missing or keystore not found); " +
                "debug/profile/release all fall back to the debug key",
        )
        signingConfigs.getByName("debug")
    }

    buildTypes {
        getByName("debug").signingConfig = sharedSigning
        // profile 由 Flutter Gradle 插件在 apply 阶段创建（initWith(debug)），
        // 必须显式覆盖签名，否则它继承 debug 的签名而与 release 分叉。
        getByName("profile").signingConfig = sharedSigning
        getByName("release") {
            signingConfig = sharedSigning
        }
    }

    sourceSets {
        getByName("main") {
            kotlin.srcDir("../../../../../core_jvm/ptilo_bridge/src/shared/kotlin")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_21
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")

    // ADR-0011: Android 内嵌纯血 Kotlin Ptilo 核心（直连 vendor/ptilo KMP，零 Dart 业务重写）
    implementation("org.ptilo:core-contracts:0.0.0")
    implementation("org.ptilo:core-domain:0.0.0")
    implementation("org.ptilo:core-application:0.0.0")
    implementation("org.ptilo:infra-config:0.0.0")
    implementation("org.ptilo:infra-storage:0.0.0")
    implementation("org.ptilo:infra-pixiv-network:0.0.0")
    implementation("org.ptilo:infra-booru-network:0.0.0")
    implementation("org.ptilo:gesture-engine-core:0.0.0")
    implementation("org.ptilo:plugins-ptilo-host:0.0.0")
    implementation("org.ptilo:mcp:0.0.0")

    implementation("androidx.room3:room3-runtime:3.0.3")
    implementation("androidx.sqlite:sqlite-bundled:2.7.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.11.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
    implementation("com.squareup.okhttp3:okhttp:5.3.2")
}

flutter {
    source = "../.."
}

// 门禁：debug / profile / release 必须共用同一个 applicationId。
//
// 「debug 和正式版并存」的老习惯是给 debug 加 applicationIdSuffix —— 那会让
// 同一台设备上出现两套 /data/user/0/<包名>，用户以为在同一个 app 里，实际数据
// 分裂成两份。本仓明确不采用：要并存就分发成两个不同的应用，而不是同一个应用
// 的两副皮。这条门禁和上面的「三个 buildType 共用一把签名」是一对，缺一个就
// 会重新长出数据不一致。
afterEvaluate {
    // 用 extensions 取 ApplicationExtension，而不是 Project.android 访问器：
    // AGP 9 已把后者标为 deprecated（AGP 10 移除），而本工程 gradle.properties
    // 里还是 android.newDsl=false 的旧 DSL。
    val app = extensions.getByType(com.android.build.api.dsl.ApplicationExtension::class.java)
    val mainApplicationId = app.defaultConfig.applicationId
    app.buildTypes.forEach { buildType ->
        check(buildType.applicationIdSuffix == null) {
            "buildType '${buildType.name}' 设置了 applicationIdSuffix=" +
                "'${buildType.applicationIdSuffix}'；debug / profile / release 必须共用包名 " +
                "$mainApplicationId，否则同一台设备上会分裂成两套数据目录。"
        }
    }
}
