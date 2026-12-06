# plugin-system 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/plugin-system/api/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [PluginModels.kt](../../../../vendor/ptilo/plugin-system/api/src/commonMain/kotlin/org/ptilo/plugin/api/PluginModels.kt) | PluginPermission, PluginManifest, HostCapabilities, PluginLifecycleState, InstalledPluginRecord, PluginVersionCompat | — | 未建立映射 |
| [PluginServices.kt](../../../../vendor/ptilo/plugin-system/api/src/commonMain/kotlin/org/ptilo/plugin/api/PluginServices.kt) | PluginCoreService, PluginRuntimeInfo, PluginActivationResult, HostLogService, HostStorageService, HostHttpRequest | onActivate, onDeactivate | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/plugin-system/manager/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [GenericPluginManager.kt](../../../../vendor/ptilo/plugin-system/manager/src/androidJvmMain/kotlin/org/ptilo/plugin/manager/GenericPluginManager.kt) | PluginPackageDownloader, PluginSignatureVerifier, PluginHostEnvironment, PluginRegistryFile, GenericPluginManager, Quadruple | — | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/plugin-system/zipline/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [ZiplinePluginRuntime.kt](../../../../vendor/ptilo/plugin-system/zipline/src/androidJvmMain/kotlin/org/ptilo/plugin/zipline/ZiplinePluginRuntime.kt) | ZiplinePluginInstance, activate, getRuntimeInfo, takeTracked, trackService, runSafely | onActivate, onDeactivate, onFailure | 未建立映射 |
