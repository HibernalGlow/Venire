import java.util.Properties
import java.io.File
import java.net.URI
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.MessageDigest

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
// 签名只用来校验「同包名的更新」。所以这里与 vendor/rossi 共用一把 key，
// 好处是 CI 只需注入一份签名材料，两个 app 的发布签名天然同源。
//
// 查找顺序：本 app 自己的 android/key.properties 优先（允许单独换 key），
// 没有就回退到 vendor/rossi/android/key.properties。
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
        rootProject.file("../../../../vendor/rossi/android/key.properties") to listOf("", "app"),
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
val ptiloRustJniLibsDir = layout.buildDirectory.dir("generated/ptiloRustJniLibs")

fun flutterPlatformToAbi(platform: String): String = when (platform) {
    "android-arm" -> "armeabi-v7a"
    "android-arm64" -> "arm64-v8a"
    "android-x64" -> "x86_64"
    else -> throw GradleException("未知的 Flutter target-platform：$platform")
}

// Flutter Gradle Plugin 在 apply 阶段会把 defaultConfig.ndk.abiFilters 重置为
// 全量 ABI，导致 --target-platform=android-arm64 仍打进 armeabi-v7a/x86_64 的
// 第三方 .so。这里按同一个 target-platform 参数重建 abiFilters（本文件在插件
// apply 之后执行，能覆盖默认值），APK 只含被请求的 ABI。
// cargokit 无法解析 AGP 9 的 minor API level 编译 SDK，见该文件注释。
apply(from = "cargokit_compile_sdk_compat.gradle")
val ptiloRequestedAbis: List<String> = (project.findProperty("target-platform") as String?)
    ?.split(',')
    ?.map { it.trim() }
    ?.filter { it.isNotEmpty() }
    ?.map(::flutterPlatformToAbi)
    .orEmpty()

android {
    namespace = "com.hibernalglow.venire"
    // 保持既有 37.2 构建矩阵不变（不再由 ptilo KMP AAR metadata 约束）。
    compileSdk {
        version = release(37) {
            minorApiLevel = 2
        }
    }
    ndkVersion = "29.0.14206865"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
        // flutter_local_notifications 要求开启核心库脱糖（与 vendor/rossi 一致）。
        isCoreLibraryDesugaringEnabled = true
    }

    defaultConfig {
        // 与 vendor/rossi 共用 com.hibernalglow 前缀：这是实际控制的域名。
        // 包名一旦上架即永久不可改，不要用脚手架默认的 dev.venire。
        applicationId = "com.hibernalglow.venire"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        // 保持 minSdk 26 作为已发布产物的兼容下限（不再由 ptilo KMP 模块约束）。
        minSdk = maxOf(flutter.minSdkVersion, 26)
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
        if (ptiloRequestedAbis.isNotEmpty()) {
            ndk {
                abiFilters.clear()
                abiFilters.addAll(ptiloRequestedAbis)
            }
        }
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
            proguardFiles("proguard-ptilo-rust.pro")
        }
    }

    val libcppJniLibsDir = layout.buildDirectory.dir("generated/libcppJniLibs")
    val ptiloAndroidBindingsDir = layout.buildDirectory.dir("generated/ptiloAndroidBindings")
    val ptiloUniffiGenerated = project.file("../../../../../vendor/ptilo/rust/bindings/ptilo-uniffi/generated")
    val ptiloUniffiBindingSources = listOf(
        ptiloUniffiGenerated.resolve("commonMain/kotlin"),
        ptiloUniffiGenerated.resolve("jvmMain/kotlin"),
    )
    val preparePtiloAndroidBindings = tasks.register("preparePtiloAndroidBindings") {
        inputs.files(ptiloUniffiBindingSources.map { project.fileTree(it) })
        outputs.dir(ptiloAndroidBindingsDir)
        doLast {
            val destination = ptiloAndroidBindingsDir.get().asFile
            destination.deleteRecursively()
            for (source in ptiloUniffiBindingSources) {
                source.copyRecursively(destination, overwrite = true)
            }
            destination.walkTopDown().filter { it.isFile && it.extension == "kt" }.forEach { file ->
                val text = file.readText()
                    .replace("public actual ", "public ")
                    .lines()
                    // 单平台 Android 编译没有 expect 声明，保留 jvmMain 的实现即可。
                    .filterNot { it.trimStart().startsWith("public expect ") }
                    .joinToString("\n")
                file.writeText(text)
            }
        }
    }

    sourceSets {
        if (providers.environmentVariable("VENIRE_NSH_DEBUG").orNull == "1") {
            getByName("debug") {
                kotlin.srcDir(rootProject.file("../../../packages/nsh_flutter_embed/native/android"))
                assets.srcDir(rootProject.file("../../../../build/nsh/assets"))
            }
        }
        getByName("main") {
            // UniFFI 生成的 Rust 绑定（非 CMP 业务代码）：供平台薄壳 PtiloAndroidTls 初始化 TLS/SQLite。
            kotlin.srcDir(ptiloAndroidBindingsDir.get().asFile)
            tasks.configureEach {
                if (name == "compileReleaseKotlin" || name == "compileDebugKotlin") {
                    dependsOn(preparePtiloAndroidBindings)
                }
            }
            jniLibs.srcDir(libcppJniLibsDir.get().asFile)
            jniLibs.srcDir(ptiloRustJniLibsDir.get().asFile)
        }
    }

    packaging {
        jniLibs {
            // ADR-0031: keep stale Go libraries out of incremental APKs as well.
            excludes += setOf("**/libvenire_xsh.so", "**/libvenire_go_hub.so")
            pickFirsts += "**/libc++_shared.so"
            // venire_media_ai：Shaft ncnn CLI 以 lib*_ncnn.so 形式随包分发，需解压到 nativeLibraryDir 才能 exec。
            useLegacyPackaging = true
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_21
    }
}

// The global Gradle mirror can skip the vendor's custom Maven repository.
// Fetch the upstream AAR by immutable revision, verify it, then expose it as a file dependency.
val ptiloVerifierVersion = "0.2.0"
val ptiloVerifierRevision = "1aa691352a5e0c215210dfc9a3c2f2078639dc91"
val ptiloVerifierSha = "aa021794230fbc2f0be355999e2cf67398dd563de066a2e17001ffbd0b69101b"
val ptiloVerifierName = "rustls-platform-verifier-$ptiloVerifierVersion.aar"
val ptiloVerifierUrl = "https://raw.githubusercontent.com/rustls/rustls-platform-verifier/" +
    "$ptiloVerifierRevision/android-release-support/maven/org/rustls/rustls-platform-verifier/" +
    "$ptiloVerifierVersion/$ptiloVerifierName"
val ptiloVerifierAar = layout.buildDirectory.file("generated/ptiloVerifier/$ptiloVerifierName")
val preparePtiloVerifier = tasks.register("preparePtiloVerifier") {
    inputs.property("url", ptiloVerifierUrl)
    inputs.property("sha256", ptiloVerifierSha)
    outputs.file(ptiloVerifierAar)
    doLast {
        val destination = ptiloVerifierAar.get().asFile.toPath()
        Files.createDirectories(destination.parent)
        val download = Files.createTempFile(destination.parent, "verifier-", ".aar")
        try {
            val connection = URI.create(ptiloVerifierUrl).toURL().openConnection().apply {
                connectTimeout = 15_000
                readTimeout = 30_000
            }
            connection.getInputStream().use {
                Files.copy(it, download, StandardCopyOption.REPLACE_EXISTING)
            }
            val sha = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(download))
                .joinToString("") { "%02x".format(it) }
            check(sha == ptiloVerifierSha) { "Unexpected SHA-256 for $ptiloVerifierName: $sha" }
            Files.move(download, destination, StandardCopyOption.REPLACE_EXISTING)
        } finally {
            Files.deleteIfExists(download)
        }
    }
}

dependencies {
    if (providers.environmentVariable("VENIRE_NSH_DEBUG").orNull == "1") {
        debugImplementation(files(rootProject.file("../../../../build/nsh/nsh-embed-android/venire-nsh.aar")))
    }
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")

    // UniFFI 生成的 Rust 绑定（Rust fat 核心导出，非 Kotlin CMP）：
    // commonMain/androidMain 已作为 kotlin.srcDir 加入，JNA 用于加载 libptilo_uniffi.so
    // 版本与 vendor/ptilo 原 core/application 一致。
    implementation("net.java.dev.jna:jna:5.18.1@aar")

    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.11.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")
    implementation("org.jetbrains.kotlinx:atomicfu:0.26.1")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
    // Android 离线翻译（ML Kit）：语言包按需下载，不随 APK 打包
    implementation("com.google.mlkit:translate:17.0.3")
    implementation(files(ptiloVerifierAar).builtBy(preparePtiloVerifier))
}

flutter {
    source = "../.."
}

// libwindcore.so 动态依赖 NDK 的 libc++_shared.so，但 Flutter native-assets 不会自动打包它。
// 直接从当前 Gradle 绑定的 NDK 复制到构建期 jniLibs，确保本地与 CI 产出的 unified APK 都自带
// libc++_shared.so（覆盖 arm64-v8a / x86_64 / armeabi-v7a），杜绝 dlopen 找不到 libc++_shared.so。
val prepareLibcppShared = tasks.register("prepareLibcppShared") {
    val outDir = layout.buildDirectory.dir("generated/libcppJniLibs")
    val appExt = project.extensions.getByType(com.android.build.api.dsl.ApplicationExtension::class.java)
    val configuredNdkVersion = appExt.ndkVersion
    val configuredNdkDir = androidComponents.sdkComponents.ndkDirectory
    outputs.dir(outDir)
    doLast {
        val ndkDir = sequenceOf(
            configuredNdkDir.orNull?.asFile,
            System.getenv("ANDROID_NDK_HOME")?.let(::File),
            System.getenv("ANDROID_NDK_ROOT")?.let(::File),
            System.getenv("ANDROID_HOME")?.let { File(it, "ndk/$configuredNdkVersion") },
            System.getenv("ANDROID_SDK_ROOT")?.let { File(it, "ndk/$configuredNdkVersion") },
        ).firstOrNull { it != null && it.isDirectory }
            ?: error("找不到 Android NDK ($configuredNdkVersion)，无法为 libwindcore.so 打包 libc++_shared.so")

        val prebuiltDir = File(ndkDir, "toolchains/llvm/prebuilt")
            .listFiles()
            ?.firstOrNull { it.isDirectory }
            ?: error("NDK 目录下找不到 toolchains/llvm/prebuilt/*：$ndkDir")

        val abiToTriple = mapOf(
            "arm64-v8a" to "aarch64-linux-android",
            "x86_64" to "x86_64-linux-android",
            "armeabi-v7a" to "arm-linux-androideabi",
        )
        var copied = 0
        for ((abi, triple) in abiToTriple) {
            val src = File(prebuiltDir, "sysroot/usr/lib/$triple/libc++_shared.so")
            if (!src.isFile) continue
            val dst = File(outDir.get().asFile, "$abi/libc++_shared.so")
            dst.parentFile.mkdirs()
            src.copyTo(dst, overwrite = true)
            copied++
        }
        check(copied > 0) {
            "在 $prebuiltDir/sysroot/usr/lib 下未找到任何 libc++_shared.so"
        }
    }
}

val ptiloRepo = rootProject.layout.projectDirectory.dir("../../../..")
val ptiloPlatforms = providers.gradleProperty("target-platform")
    .orElse("android-arm,android-arm64,android-x64")
val androidApp = extensions.getByType(com.android.build.api.dsl.ApplicationExtension::class.java)
val ptiloNdk = androidComponents.sdkComponents.ndkDirectory
val ptiloMinSdk = checkNotNull(androidApp.defaultConfig.minSdk)
val buildPtiloRust = tasks.register<Exec>("buildPtiloRust") {
    val script = ptiloRepo.file("tools/ptilo_native/build_android.sh").asFile
    inputs.file(script)
    // xsh is suspended. The Rust build has no Go inputs (ADR-0031).
    inputs.files(fileTree(ptiloRepo.dir("core/venire_social_core")) {
        include("**/*.rs", "Cargo.toml")
    })
    inputs.files(fileTree(ptiloRepo.dir("vendor/ptilo/rust")) {
        include("**/*.rs", "**/Cargo.toml", "Cargo.lock", "**/*.sql")
        exclude("target/**")
    })
    inputs.files(fileTree(ptiloRepo.dir("vendor/ptilo/upstream/pixiv-api")) {
        include("Cargo.toml", "src/**")
    })
    inputs.property("targetPlatforms", ptiloPlatforms)
    inputs.property("minSdk", ptiloMinSdk)
    inputs.property("ndk", ptiloNdk.map { it.asFile.absolutePath })
    outputs.dir(ptiloRustJniLibsDir)
    val platforms = ptiloPlatforms.get().split(',').filter { it.isNotBlank() }
    commandLine(
        listOf("bash", script.absolutePath, ptiloNdk.get().asFile.absolutePath, ptiloMinSdk.toString(),
            ptiloRustJniLibsDir.get().asFile.absolutePath) + platforms,
    )
}

tasks.matching { it.name == "preBuild" || (it.name.startsWith("merge") && it.name.endsWith("JniLibFolders")) }
    .configureEach {
        dependsOn(prepareLibcppShared, buildPtiloRust)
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
