pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.PREFER_PROJECT)
    repositories {
        google()
        mavenCentral()
        maven("https://jitpack.io") {
            content { includeGroupByRegex("com\\.github\\..*") }
        }
    }
}

rootProject.name = "ptilo_bridge"

// ADR-0011: 通过 Gradle Composite Build 零拷贝直连 Ptilo 纯血 Kotlin 核心，100% 保持 CMP 兼容
includeBuild("../../../Ptilo") {
    dependencySubstitution {
        substitute(module("org.ptilo:core-contracts")).using(project(":core:contracts"))
        substitute(module("org.ptilo:core-domain")).using(project(":core:domain"))
        substitute(module("org.ptilo:core-application")).using(project(":core:application"))
        substitute(module("org.ptilo:infra-config")).using(project(":infrastructure:config"))
        substitute(module("org.ptilo:infra-storage")).using(project(":infrastructure:storage"))
        substitute(module("org.ptilo:infra-sync")).using(project(":infrastructure:sync"))
        substitute(module("org.ptilo:infra-pixiv-network")).using(project(":infrastructure:pixiv-network"))
        substitute(module("org.ptilo:infra-booru-network")).using(project(":infrastructure:booru-network"))
        substitute(module("org.ptilo:gesture-engine-core")).using(project(":gesture-engine:core"))
        substitute(module("org.ptilo:plugins-ptilo-host")).using(project(":plugins:ptilo-host"))
        substitute(module("org.ptilo:mcp")).using(project(":mcp"))
    }
}
