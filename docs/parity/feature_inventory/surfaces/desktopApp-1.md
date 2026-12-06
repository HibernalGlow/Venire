# desktopApp 原版文件入口

| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |
|---|---|---|---|
| [build.gradle.kts](../../../../vendor/ptilo/desktopApp/build.gradle.kts) | getNativePackageVersion | — | 未建立映射 |
| [DesktopPresetCollectionHost.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/DesktopPresetCollectionHost.kt) | hostDesktopPresetCollection, desktopNetworkAvailable | — | 未建立映射 |
| [Main.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/Main.kt) | main | LaunchedEffect, onCloseRequest, onExitApp, onThemeChange, onSeedColorChange, onBlackThemeChange … | 未建立映射 |
| [PtiloDesktopCrashGuard.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/PtiloDesktopCrashGuard.kt) | PtiloDesktopCrashGuard, install, dispatchEvent, persistFault | onPersistFault | 未建立映射 |
| [PtiloCoreModule.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/di/PtiloCoreModule.kt) | 见文件 | — | 未建立映射 |
| [PtiloBooruEmbeddedVerifyBrowser.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/ui/PtiloBooruEmbeddedVerifyBrowser.kt) | 完成人机验证或登录后点击右上角「提取 Cookie 并保存」 | onExtracted, onError, onFailure | 未建立映射 |
| [PtiloEmbeddedLoginBrowser.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/ui/PtiloEmbeddedLoginBrowser.kt) | 已复制当前链接, 已捕获 Pixiv 回调，正在完成登录..., 请在页面中完成 Pixiv 账号登录, 页面提示: ${msg.take(80)} | onCallbackCaptured, onError, onFailure | 未建立映射 |
| [PtiloOAuthCallbackBus.kt](../../../../vendor/ptilo/desktopApp/src/main/kotlin/org/nsh07/pomodoro/ui/PtiloOAuthCallbackBus.kt) | installDesktopUriHandler, readClipboardText | — | 未建立映射 |
