# androidApp 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/androidApp/build.gradle.kts) | 见文件 | — | 未建立映射 |
| [FossDI.kt](../../../../vendor/ptilo/androidApp/src/foss/java/org/nsh07/pomodoro/FossDI.kt) | 见文件 | — | 未建立映射 |
| [FossBillingManager.kt](../../../../vendor/ptilo/androidApp/src/foss/java/org/nsh07/pomodoro/billing/FossBillingManager.kt) | FossBillingManager | — | 未建立映射 |
| [TomatoPlusPaywallDialog.kt](../../../../vendor/ptilo/androidApp/src/foss/java/org/nsh07/pomodoro/billing/TomatoPlusPaywallDialog.kt) | TomatoPlusPaywallDialog | onDismiss, BackHandler, onSurface, onClick | 未建立映射 |
| [initializePurchases.kt](../../../../vendor/ptilo/androidApp/src/foss/java/org/nsh07/pomodoro/billing/initializePurchases.kt) | initializePurchases | — | 未建立映射 |
| [AboutButtons.kt](../../../../vendor/ptilo/androidApp/src/foss/java/org/nsh07/pomodoro/ui/settingsScreen/components/AboutButtons.kt) | TopButton, BottomButton | onClick | 未建立映射 |
| [MainActivity.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/MainActivity.kt) | MainActivity, onCreate, onNewIntent, dispatchOAuthCallback | onCreate, onExitApp, onThemeChange, onSeedColorChange, onBlackThemeChange, onLanguageChange … | 未建立映射 |
| [PtiloAndroidCrashGuard.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/PtiloAndroidCrashGuard.kt) | PtiloAndroidCrashGuard, install, restoreRecentFatalQuarantine, restorePersistedLogDetails, writeSentinel, persistFault | onPersistFault | 未建立映射 |
| [TomatoApplication.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/TomatoApplication.kt) | TomatoApplication, onCreate | onCreate | 未建立映射 |
| [androidModules.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/di/androidModules.kt) | single, createAppInfo, createNotificationManager, createNotificationCompatBuilder | — | 未建立映射 |
| [PtiloLegacyAutoMigrator.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/migration/PtiloLegacyAutoMigrator.kt) | PtiloLegacyAutoMigrator, migrateIfNeeded, pullDatabase, pullSyncPrefs, pullPrivateFilesBundle, isTargetDbEffectivelyEmpty | onFailure | 未建立映射 |
| [PtiloLegacyMigrationProvider.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/migration/PtiloLegacyMigrationProvider.kt) | PtiloLegacyMigrationProvider, onCreate, openFile, verifyAuthorizedCaller, signingSha256HexList, prepareCheckpointedDbCopy | onCreate, onFailure | 未建立映射 |
| [TomatoQSTileService.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/qsTile/TomatoQSTileService.kt) | TomatoQSTileService, onTileAdded, onStartListening, onClick, updateTile | onTileAdded, onStartListening, onClick, onAction | 未建立映射 |
| [AndroidTimerHelper.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/AndroidTimerHelper.kt) | AndroidTimerHelper, onAction | onAction | 未建立映射 |
| [ExpiryAlarmScheduler.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/ExpiryAlarmScheduler.kt) | ExpiryAlarmScheduler, set, setInexactAlarm, canScheduleExactAlarms | — | 未建立映射 |
| [NotificationUtils.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/NotificationUtils.kt) | addTimerActions, addStopAlarmAction | — | 未建立映射 |
| [PtiloDownloadForegroundService.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/PtiloDownloadForegroundService.kt) | PtiloDownloadNotificationItem, PtiloDownloadProgressBus, PtiloDownloadForegroundService, reportProgress, removeTask, clearAll | onCancelAllRequested, onBind, onCreate, onStartCommand, onFailure | 未建立映射 |
| [PtiloPresetCollectionWorker.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/PtiloPresetCollectionWorker.kt) | PtiloPresetCollectionWorker, AndroidPresetCollectionHost, doWork, install, refreshPeriodic, trigger | onAvailable | 未建立映射 |
| [PtiloSyncWorker.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/PtiloSyncWorker.kt) | PtiloSyncWorker, AndroidWorkManagerSyncScheduler, doWork, scheduleDebouncedSync, schedulePeriodicSync, cancelPeriodicSync | onMutesApplied | 未建立映射 |
| [PtiloTtsPlaybackService.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/PtiloTtsPlaybackService.kt) | PtiloTtsPlaybackState, PtiloTtsPlaybackService, onReceive, onBind, onCreate, onStartCommand | onReceive, onBind, onCreate, onStartCommand, onDestroy, onStart … | 未建立映射 |
| [SharedPreferencesTimerStateStore.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/SharedPreferencesTimerStateStore.kt) | SharedPreferencesTimerStateStore, load, save, bootInstant | — | 未建立映射 |
| [TimerService.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/service/TimerService.kt) | TimerService, Actions, onBind, onCreate, onDestroy, onStartCommand | onBind, onCreate, onDestroy, onStartCommand, onStart, onCompletion … | 未建立映射 |
| [HistoryAppWidget.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/HistoryAppWidget.kt) | HistoryAppWidget, provideGlance, Content, ContentPreview | clickable | 未建立映射 |
| [HistoryWidgetReceiver.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/HistoryWidgetReceiver.kt) | HistoryWidgetReceiver | — | 未建立映射 |
| [StartServiceAction.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/StartServiceAction.kt) | StartServiceAction, onAction | onAction | 未建立映射 |
| [TimerAppWidget.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/TimerAppWidget.kt) | TimerAppWidget, provideGlance, Content, ContentPreview | collectAsState, onSecondaryButtonColor, onPrimary, clickable, onClick, onTertiary | 未建立映射 |
| [TimerWidgetReceiver.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/TimerWidgetReceiver.kt) | TimerWidgetReceiver | — | 未建立映射 |
| [TodayAppWidget.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/TodayAppWidget.kt) | TodayAppWidget, provideGlance, Content, ContentPreview | clickable | 未建立映射 |
| [TodayWidgetReceiver.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/TodayWidgetReceiver.kt) | TodayWidgetReceiver | — | 未建立映射 |
| [TomatoWidgetSize.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/TomatoWidgetSize.kt) | TomatoWidgetSize | — | 未建立映射 |
| [GlanceText.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/components/GlanceText.kt) | createCustomFontBitmap, GlanceText | — | 未建立映射 |
| [HorizontalStackedBarGlance.kt](../../../../vendor/ptilo/androidApp/src/main/java/org/nsh07/pomodoro/widget/components/HorizontalStackedBarGlance.kt) | HorizontalStackedBarGlance | — | 未建立映射 |
| [PlayDI.kt](../../../../vendor/ptilo/androidApp/src/play/java/org/nsh07/pomodoro/PlayDI.kt) | 见文件 | — | 未建立映射 |
| [PlayBillingManager.kt](../../../../vendor/ptilo/androidApp/src/play/java/org/nsh07/pomodoro/billing/PlayBillingManager.kt) | PlayBillingManager | onSuccess, onError | 未建立映射 |
| [TomatoPlusPaywallDialog.kt](../../../../vendor/ptilo/androidApp/src/play/java/org/nsh07/pomodoro/billing/TomatoPlusPaywallDialog.kt) | TomatoPlusPaywallDialog | onDismiss, onClick | 未建立映射 |
| [initializePurchases.kt](../../../../vendor/ptilo/androidApp/src/play/java/org/nsh07/pomodoro/billing/initializePurchases.kt) | initializePurchases | — | 未建立映射 |
| [AboutButtons.kt](../../../../vendor/ptilo/androidApp/src/play/java/org/nsh07/pomodoro/ui/settingsScreen/components/AboutButtons.kt) | TopButton, BottomButton | onClick | 未建立映射 |
