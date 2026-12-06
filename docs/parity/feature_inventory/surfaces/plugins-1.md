# plugins 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/plugins/ptilo-api/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [PtiloArtworkSourceContracts.kt](../../../../vendor/ptilo/plugins/ptilo-api/src/commonMain/kotlin/org/ptilo/plugins/api/PtiloArtworkSourceContracts.kt) | PluginArtworkSourceDescriptor, PluginArtworkTag, PluginUnifiedArtwork, PluginArtworkPage, PluginTagSuggestion, PtiloArtworkSourceService | — | 未建立映射 |
| [PtiloPluginContracts.kt](../../../../vendor/ptilo/plugins/ptilo-api/src/commonMain/kotlin/org/ptilo/plugins/api/PtiloPluginContracts.kt) | PluginIllustWork, PluginUserProfile, PluginBridgeResult, PtiloHostBridgeService, PluginCommandSpec, PluginCommandResult | onEvent | 未建立映射 |
| [build.gradle.kts](../../../../vendor/ptilo/plugins/ptilo-host/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [PtiloArtworkSourcePluginBridge.kt](../../../../vendor/ptilo/plugins/ptilo-host/src/androidJvmMain/kotlin/org/ptilo/plugins/host/PtiloArtworkSourcePluginBridge.kt) | ContributedArtworkSource, ZiplinePluginArtworkSourceAdapter, listArtworkSourcePlugins, asArtworkSource, search, getDetail | onFailure | 未建立映射 |
| [PtiloPluginHost.kt](../../../../vendor/ptilo/plugins/ptilo-host/src/androidJvmMain/kotlin/org/ptilo/plugins/host/PtiloPluginHost.kt) | ContributedCommand, ContributedSearchProvider, ContributedFilter, ContributedSorter, ContributedWorkAction, ContributedMcpTool | onEvent | 未建立映射 |
