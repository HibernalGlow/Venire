# cli 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/cli/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [AiCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/AiCommands.kt) | 内存图像缓冲构建 (64x64 RGBA), 超分辨率保边增强流水线 (64x64 -> 128x128), 右上方第1格, 左上方第2格, 右下方第3格, 漫画气泡拓扑与日漫阅读顺序排序, Comic-Text-Detector (ONNX 94MB 模型实跑), Manga-OCR (ONNX 118MB 视觉文本识别实跑) | — | 未建立映射 |
| [AuthCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/AuthCommands.kt) | AuthCommand, AuthStatusCommand, AuthLoginCommand, AuthCopyTokenCommand, AuthListCommand, AuthSwitchCommand | — | 未建立映射 |
| [BookmarkFavoriteTagSyncCommand.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/BookmarkFavoriteTagSyncCommand.kt) | BookmarksTagSyncFavoritesCommand, loadDesktopFavoriteTags, help, run | — | 未建立映射 |
| [BookmarksCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/BookmarksCommands.kt) | BookmarksCommand, BookmarksListCommand, BookmarksTagsCommand, BookmarksTagCommand, BookmarksTagRenameCommand, BookmarksTagDeleteCommand | — | 未建立映射 |
| [CliRuntime.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/CliRuntime.kt) | CliRuntime, ScopedAccountRepository, emit, getActiveAccount | — | 未建立映射 |
| [DirectTestCommand.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/DirectTestCommand.kt) | CliDirectTestResult, SettingsDirectTestCommand, help, run, formatDirectTestHuman, appendReport | — | 未建立映射 |
| [DownloadCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/DownloadCommands.kt) | DownloadCommand, DownloadIllustrationCommand, DownloadCaptionCommand, DownloadUserCommand, DownloadNovelCommand, help | — | 未建立映射 |
| [FeedCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/FeedCommands.kt) | FeedCommand, FeedHomeCommand, FeedFollowingCommand, FeedFollowingUsersCommand, FeedHistoryCommand, FeedNewCommand | — | 未建立映射 |
| [IllustrationCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/IllustrationCommands.kt) | IllustrationCommand, IllustrationInfoCommand, IllustrationRelatedCommand, IllustrationCommentsCommand, IllustrationCommentAddCommand, help | — | 未建立映射 |
| [KeepCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/KeepCommands.kt) | KeepCommand, KeepListCommand, KeepAddCommand, KeepRemoveCommand, KeepToggleCommand, KeepStatusCommand | — | 未建立映射 |
| [LocalPoolCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/LocalPoolCommands.kt) | PoolCommand, PoolListCommand, PoolCreateCommand, PoolDeleteResult, PoolDeleteCommand, PoolCollectSummary | — | 未建立映射 |
| [Main.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/Main.kt) | PtiloRootCommand, help, run, buildPtiloCli, main | — | 未建立映射 |
| [McpCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/McpCommands.kt) | McpCommand, McpToolsCommand, help, run | — | 未建立映射 |
| [MuteCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/MuteCommands.kt) | MuteListResultDto, MuteCommand, MuteListCommand, MuteAddCommand, MuteRemoveCommand, help | — | 未建立映射 |
| [NovelCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/NovelCommands.kt) | NovelCommand, NovelReadCommand, NovelExportCommand, NovelRecommendedCommand, NovelNewCommand, NovelRankingCommand | — | 未建立映射 |
| [PluginCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/PluginCommands.kt) | CliPluginItem, CliPluginCommandItem, PluginCommand, PluginListCommand, PluginInstallCommand, PluginEnableCommand | onSuccess, onFailure | 未建立映射 |
| [PresetCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/PresetCommands.kt) | CliPresetCollection, CliPresetSummary, CliPresetListResult, CliPresetRun, CliPresetResult, CliPresetRankItem | onFail | 未建立映射 |
| [SearchCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/SearchCommands.kt) | SearchCommand, SearchIllustrationsCommand, SearchNovelsCommand, SearchUsersCommand, SearchTrendingCommand, help | — | 未建立映射 |
| [SettingsCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/SettingsCommands.kt) | SettingsCommand, SettingsGetCommand, SettingsSetCommand, SettingsExportCommand, SettingsImportCommand, SettingsDiagnosticsCommand | — | 未建立映射 |
| [SyncCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/SyncCommands.kt) | CliSyncResult, SyncCommand, help, run, emit, fail | onSuccess, onFailure | 未建立映射 |
| [TasksCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/TasksCommands.kt) | TasksCommand, TasksListCommand, TasksStatusCommand, TasksCancelCommand, TasksRetryCommand, help | — | 未建立映射 |
| [UgoiraCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/UgoiraCommands.kt) | detail_type, frame_files, decode_frames, timeline_scheduler | — | 未建立映射 |
| [UserCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/UserCommands.kt) | UserCommand, UserInfoCommand, UserWorksCommand, UserBookmarksCommand, UserFollowCommand, UserUnfollowCommand | — | 未建立映射 |
| [WatchLaterCommands.kt](../../../../vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/WatchLaterCommands.kt) | WatchLaterCommand, WatchLaterListCommand, WatchLaterAddCommand, WatchLaterRemoveCommand, help, run | — | 未建立映射 |
