pluginManagement {
    val flutterSdkPath =
        run {
            val properties = java.util.Properties()
            file("local.properties").inputStream().use { properties.load(it) }
            val flutterSdkPath = properties.getProperty("flutter.sdk")
            require(flutterSdkPath != null) { "flutter.sdk not set in local.properties" }
            flutterSdkPath
        }

    includeBuild("$flutterSdkPath/packages/flutter_tools/gradle")

    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    id("dev.flutter.flutter-plugin-loader") version "1.0.0"
    id("com.android.application") version "9.4.0" apply false
    id("org.jetbrains.kotlin.android") version "2.4.20" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.4.20" apply false
}

include(":app")

// ADR-0011: Android 侧直接通过 Gradle Composite Build 内嵌 vendor/ptilo 纯血 Kotlin KMP 核心
includeBuild("../../../../vendor/ptilo") {
    dependencySubstitution {
        substitute(module("org.ptilo:core-contracts")).using(project(":core:contracts"))
        substitute(module("org.ptilo:core-domain")).using(project(":core:domain"))
        substitute(module("org.ptilo:core-application")).using(project(":core:application"))
        substitute(module("org.ptilo:infra-config")).using(project(":infrastructure:config"))
        substitute(module("org.ptilo:infra-storage")).using(project(":infrastructure:storage"))
        substitute(module("org.ptilo:infra-pixiv-network")).using(project(":infrastructure:pixiv-network"))
        substitute(module("org.ptilo:infra-booru-network")).using(project(":infrastructure:booru-network"))
        substitute(module("org.ptilo:infra-sync")).using(project(":infrastructure:sync"))
        substitute(module("org.ptilo:gesture-engine-core")).using(project(":gesture-engine:core"))
        substitute(module("org.ptilo:plugins-ptilo-host")).using(project(":plugins:ptilo-host"))
        substitute(module("org.ptilo:mcp")).using(project(":mcp"))
    }
}
