# Changelog

## [1.4.0](https://github.com/HibernalGlow/Venire/compare/venire-v1.3.0...venire-v1.4.0) (2026-12-23)


### Features

* **assets:** 新增 venire_assets 共享资源包并统一三壳接线 ([1af1171](https://github.com/HibernalGlow/Venire/commit/1af1171ab3301139886b040d50d3c3d1fadf8dc7))
* **browser:** 新增 venire_browser 共享包与本地 Otoban 工具 ([5afdbe1](https://github.com/HibernalGlow/Venire/commit/5afdbe18c15a837028afacd697545633e64fd10c))
* **design-system:** 工作空间切换器与创作者资料工作区 ([b521206](https://github.com/HibernalGlow/Venire/commit/b52120633cbb888ba25d229132f80551bfef821b))
* **freya:** 新增可见下载双域存储、多根目录注册表、迁移引擎与 .nomedia 管理 ([4c51eb9](https://github.com/HibernalGlow/Venire/commit/4c51eb9d3d90ccb465349fc397ffd76523979265))
* **macos:** 共用 IOSurface 纹理池并按可见性提交 Skwir 帧 ([072a971](https://github.com/HibernalGlow/Venire/commit/072a97189de28ba5afb599671b717c0e52032fbb))
* **media-ai:** 集成端侧媒体 AI 到 unified 宿主 ([a391239](https://github.com/HibernalGlow/Venire/commit/a3912397864e07d4fb8f5ab5782a4c9766bf1492))
* **media-player:** add WebView fallback, Fushi desktop open and media_kit init ([0986bf4](https://github.com/HibernalGlow/Venire/commit/0986bf44b8ecc33f7af7b1417c686ba5fb0fc0a9))
* **native-drag-drop:** 共享包与 macOS 插件注册 ([6a6a735](https://github.com/HibernalGlow/Venire/commit/6a6a735ac9e80fab74997ae5d9b55a7ce2ac842b))
* **reader:** 新增缩略图预解析契约并拆分 macOS Metal GPU 呈现器 ([0f28630](https://github.com/HibernalGlow/Venire/commit/0f28630b7c4d63e1127b45393cd5ec9e6a3ae33b))
* **shell:** install macOS semantics binding before plugins ([42aba60](https://github.com/HibernalGlow/Venire/commit/42aba60a33839084e74db2b8cf5c28a405d873d5))
* **translation:** Android ML Kit 离线翻译宿主 + Dart GGUF/ML Kit 后端 ([7455578](https://github.com/HibernalGlow/Venire/commit/7455578c4b6ba2ac808d743228631e74973fc2e7))
* **unified-macos:** 增加调试热重载与热重启菜单 ([eb0ff3a](https://github.com/HibernalGlow/Venire/commit/eb0ff3a2bf83d92c00065f1442735cf07c2ac6ed))
* **unified:** macOS 多窗口工作区管理 ([c78ddf8](https://github.com/HibernalGlow/Venire/commit/c78ddf83df531f27634b06b7c357fbff63e6457d))
* **unified:** read saved appearance from settings store ([8738cfe](https://github.com/HibernalGlow/Venire/commit/8738cfe474379cfdbdefd76cd3d2214c9c3220dc))
* **window-chrome:** runtime title bar styles and multi-window host ([cd5bd3a](https://github.com/HibernalGlow/Venire/commit/cd5bd3a1841d82e49da041e75512bcef3aa751d6))


### Bug Fixes

* **android:** 打包 Ptilo UniFFI 公共绑定 ([362f894](https://github.com/HibernalGlow/Venire/commit/362f894dc2030ab4a7e3d5f58b99344e3d7862ec))
* **unified-macos:** preserve HMR menu across rebuilds ([7a70d2e](https://github.com/HibernalGlow/Venire/commit/7a70d2e014c4fb7f8d77ee7e4e8c5cc716e1fccf))
* **unified:** 增强翻译桥可用性与错误分类 ([21938c3](https://github.com/HibernalGlow/Venire/commit/21938c3d78df18148d099654b78ed0793f677f98))


### Code Refactoring

* **unified/android:** Android 移除 Kotlin KMP 核心改用 UniFFI Rust 绑定 ([102531f](https://github.com/HibernalGlow/Venire/commit/102531fde78ab896e4efece2043cd86114f08b07))
* **unified:** 统一权限与设置界面组件 ([eb01bcd](https://github.com/HibernalGlow/Venire/commit/eb01bcdf89bade859ad0e68e21dd9db37d3f0b3d))

## [1.3.0](https://github.com/HibernalGlow/Venire/compare/venire-v1.2.0...venire-v1.3.0) (2026-12-18)


### Features

* **android:** 新增 file_open 平台薄壳打开下载目录 ([2c8243a](https://github.com/HibernalGlow/Venire/commit/2c8243ab29adf7a6d1b75cb90deb5d25b7ce351f))
* **assets:** 新增 venire_assets 共享资源包并统一三壳接线 ([1af1171](https://github.com/HibernalGlow/Venire/commit/1af1171ab3301139886b040d50d3c3d1fadf8dc7))
* **browser:** 新增 venire_browser 共享包与本地 Otoban 工具 ([5afdbe1](https://github.com/HibernalGlow/Venire/commit/5afdbe18c15a837028afacd697545633e64fd10c))
* **design-system:** 工作空间切换器与创作者资料工作区 ([b521206](https://github.com/HibernalGlow/Venire/commit/b52120633cbb888ba25d229132f80551bfef821b))
* **media-ai:** 集成端侧媒体 AI 到 unified 宿主 ([a391239](https://github.com/HibernalGlow/Venire/commit/a3912397864e07d4fb8f5ab5782a4c9766bf1492))
* **media-player:** add WebView fallback, Fushi desktop open and media_kit init ([0986bf4](https://github.com/HibernalGlow/Venire/commit/0986bf44b8ecc33f7af7b1417c686ba5fb0fc0a9))
* **native-drag-drop:** 共享包与 macOS 插件注册 ([6a6a735](https://github.com/HibernalGlow/Venire/commit/6a6a735ac9e80fab74997ae5d9b55a7ce2ac842b))
* **notifications:** 新增 venire_notifications 统一通知公共包 ([9637ce3](https://github.com/HibernalGlow/Venire/commit/9637ce3930af6fa6b0224f985426dd70a69c481c))
* **shell:** install macOS semantics binding before plugins ([42aba60](https://github.com/HibernalGlow/Venire/commit/42aba60a33839084e74db2b8cf5c28a405d873d5))
* **translation:** Android ML Kit 离线翻译宿主 + Dart GGUF/ML Kit 后端 ([7455578](https://github.com/HibernalGlow/Venire/commit/7455578c4b6ba2ac808d743228631e74973fc2e7))
* **unified-macos:** 增加调试热重载与热重启菜单 ([eb0ff3a](https://github.com/HibernalGlow/Venire/commit/eb0ff3a2bf83d92c00065f1442735cf07c2ac6ed))
* **unified:** macOS 多窗口工作区管理 ([c78ddf8](https://github.com/HibernalGlow/Venire/commit/c78ddf83df531f27634b06b7c357fbff63e6457d))
* **unified:** read saved appearance from settings store ([8738cfe](https://github.com/HibernalGlow/Venire/commit/8738cfe474379cfdbdefd76cd3d2214c9c3220dc))
* **window-chrome:** runtime title bar styles and multi-window host ([cd5bd3a](https://github.com/HibernalGlow/Venire/commit/cd5bd3a1841d82e49da041e75512bcef3aa751d6))


### Bug Fixes

* **android:** 打包 Ptilo UniFFI 公共绑定 ([362f894](https://github.com/HibernalGlow/Venire/commit/362f894dc2030ab4a7e3d5f58b99344e3d7862ec))
* **unified-macos:** preserve HMR menu across rebuilds ([7a70d2e](https://github.com/HibernalGlow/Venire/commit/7a70d2e014c4fb7f8d77ee7e4e8c5cc716e1fccf))
* **unified:** 增强翻译桥可用性与错误分类 ([21938c3](https://github.com/HibernalGlow/Venire/commit/21938c3d78df18148d099654b78ed0793f677f98))


### Code Refactoring

* **unified/android:** Android 移除 Kotlin KMP 核心改用 UniFFI Rust 绑定 ([102531f](https://github.com/HibernalGlow/Venire/commit/102531fde78ab896e4efece2043cd86114f08b07))
* **unified:** 统一权限与设置界面组件 ([eb01bcd](https://github.com/HibernalGlow/Venire/commit/eb01bcdf89bade859ad0e68e21dd9db37d3f0b3d))

## [1.2.0](https://github.com/HibernalGlow/Venire/compare/venire-v1.1.2...venire-v1.2.0) (2026-12-18)


### Features

* **android:** 新增 file_open 平台薄壳打开下载目录 ([2c8243a](https://github.com/HibernalGlow/Venire/commit/2c8243ab29adf7a6d1b75cb90deb5d25b7ce351f))
* **assets:** 新增 venire_assets 共享资源包并统一三壳接线 ([1af1171](https://github.com/HibernalGlow/Venire/commit/1af1171ab3301139886b040d50d3c3d1fadf8dc7))
* **browser:** 新增 venire_browser 共享包与本地 Otoban 工具 ([5afdbe1](https://github.com/HibernalGlow/Venire/commit/5afdbe18c15a837028afacd697545633e64fd10c))
* **design-system:** 工作空间切换器与创作者资料工作区 ([b521206](https://github.com/HibernalGlow/Venire/commit/b52120633cbb888ba25d229132f80551bfef821b))
* **media-ai:** 集成端侧媒体 AI 到 unified 宿主 ([a391239](https://github.com/HibernalGlow/Venire/commit/a3912397864e07d4fb8f5ab5782a4c9766bf1492))
* **media-player:** add WebView fallback, Fushi desktop open and media_kit init ([0986bf4](https://github.com/HibernalGlow/Venire/commit/0986bf44b8ecc33f7af7b1417c686ba5fb0fc0a9))
* **native-drag-drop:** 共享包与 macOS 插件注册 ([6a6a735](https://github.com/HibernalGlow/Venire/commit/6a6a735ac9e80fab74997ae5d9b55a7ce2ac842b))
* **notifications:** 新增 venire_notifications 统一通知公共包 ([9637ce3](https://github.com/HibernalGlow/Venire/commit/9637ce3930af6fa6b0224f985426dd70a69c481c))
* **shell:** install macOS semantics binding before plugins ([42aba60](https://github.com/HibernalGlow/Venire/commit/42aba60a33839084e74db2b8cf5c28a405d873d5))
* **translation:** Android ML Kit 离线翻译宿主 + Dart GGUF/ML Kit 后端 ([7455578](https://github.com/HibernalGlow/Venire/commit/7455578c4b6ba2ac808d743228631e74973fc2e7))
* **unified-macos:** 增加调试热重载与热重启菜单 ([eb0ff3a](https://github.com/HibernalGlow/Venire/commit/eb0ff3a2bf83d92c00065f1442735cf07c2ac6ed))
* **unified:** macOS 多窗口工作区管理 ([c78ddf8](https://github.com/HibernalGlow/Venire/commit/c78ddf83df531f27634b06b7c357fbff63e6457d))
* **unified:** read saved appearance from settings store ([8738cfe](https://github.com/HibernalGlow/Venire/commit/8738cfe474379cfdbdefd76cd3d2214c9c3220dc))
* **window-chrome:** runtime title bar styles and multi-window host ([cd5bd3a](https://github.com/HibernalGlow/Venire/commit/cd5bd3a1841d82e49da041e75512bcef3aa751d6))


### Bug Fixes

* **android:** 打包 Ptilo UniFFI 公共绑定 ([362f894](https://github.com/HibernalGlow/Venire/commit/362f894dc2030ab4a7e3d5f58b99344e3d7862ec))
* **unified-macos:** preserve HMR menu across rebuilds ([7a70d2e](https://github.com/HibernalGlow/Venire/commit/7a70d2e014c4fb7f8d77ee7e4e8c5cc716e1fccf))
* **unified:** 增强翻译桥可用性与错误分类 ([21938c3](https://github.com/HibernalGlow/Venire/commit/21938c3d78df18148d099654b78ed0793f677f98))


### Code Refactoring

* **unified/android:** Android 移除 Kotlin KMP 核心改用 UniFFI Rust 绑定 ([102531f](https://github.com/HibernalGlow/Venire/commit/102531fde78ab896e4efece2043cd86114f08b07))
* **unified:** 统一权限与设置界面组件 ([eb01bcd](https://github.com/HibernalGlow/Venire/commit/eb01bcdf89bade859ad0e68e21dd9db37d3f0b3d))

## [1.1.2](https://github.com/HibernalGlow/Venire/compare/venire-v1.1.1...venire-v1.1.2) (2026-12-18)


### Features

* **android:** 新增 file_open 平台薄壳打开下载目录 ([2c8243a](https://github.com/HibernalGlow/Venire/commit/2c8243ab29adf7a6d1b75cb90deb5d25b7ce351f))
* **assets:** 新增 venire_assets 共享资源包并统一三壳接线 ([1af1171](https://github.com/HibernalGlow/Venire/commit/1af1171ab3301139886b040d50d3c3d1fadf8dc7))
* **browser:** 新增 venire_browser 共享包与本地 Otoban 工具 ([5afdbe1](https://github.com/HibernalGlow/Venire/commit/5afdbe18c15a837028afacd697545633e64fd10c))
* **design-system:** 工作空间切换器与创作者资料工作区 ([b521206](https://github.com/HibernalGlow/Venire/commit/b52120633cbb888ba25d229132f80551bfef821b))
* **media-ai:** 集成端侧媒体 AI 到 unified 宿主 ([a391239](https://github.com/HibernalGlow/Venire/commit/a3912397864e07d4fb8f5ab5782a4c9766bf1492))
* **media-player:** add WebView fallback, Fushi desktop open and media_kit init ([0986bf4](https://github.com/HibernalGlow/Venire/commit/0986bf44b8ecc33f7af7b1417c686ba5fb0fc0a9))
* **native-drag-drop:** 共享包与 macOS 插件注册 ([6a6a735](https://github.com/HibernalGlow/Venire/commit/6a6a735ac9e80fab74997ae5d9b55a7ce2ac842b))
* **notifications:** 新增 venire_notifications 统一通知公共包 ([9637ce3](https://github.com/HibernalGlow/Venire/commit/9637ce3930af6fa6b0224f985426dd70a69c481c))
* **shell:** install macOS semantics binding before plugins ([42aba60](https://github.com/HibernalGlow/Venire/commit/42aba60a33839084e74db2b8cf5c28a405d873d5))
* **translation:** Android ML Kit 离线翻译宿主 + Dart GGUF/ML Kit 后端 ([7455578](https://github.com/HibernalGlow/Venire/commit/7455578c4b6ba2ac808d743228631e74973fc2e7))
* **unified-macos:** 增加调试热重载与热重启菜单 ([eb0ff3a](https://github.com/HibernalGlow/Venire/commit/eb0ff3a2bf83d92c00065f1442735cf07c2ac6ed))
* **unified:** macOS 多窗口工作区管理 ([c78ddf8](https://github.com/HibernalGlow/Venire/commit/c78ddf83df531f27634b06b7c357fbff63e6457d))
* **unified:** read saved appearance from settings store ([8738cfe](https://github.com/HibernalGlow/Venire/commit/8738cfe474379cfdbdefd76cd3d2214c9c3220dc))
* **window-chrome:** runtime title bar styles and multi-window host ([cd5bd3a](https://github.com/HibernalGlow/Venire/commit/cd5bd3a1841d82e49da041e75512bcef3aa751d6))


### Bug Fixes

* **android:** 打包 Ptilo UniFFI 公共绑定 ([362f894](https://github.com/HibernalGlow/Venire/commit/362f894dc2030ab4a7e3d5f58b99344e3d7862ec))
* **unified-macos:** preserve HMR menu across rebuilds ([7a70d2e](https://github.com/HibernalGlow/Venire/commit/7a70d2e014c4fb7f8d77ee7e4e8c5cc716e1fccf))
* **unified:** 增强翻译桥可用性与错误分类 ([21938c3](https://github.com/HibernalGlow/Venire/commit/21938c3d78df18148d099654b78ed0793f677f98))


### Code Refactoring

* **unified/android:** Android 移除 Kotlin KMP 核心改用 UniFFI Rust 绑定 ([102531f](https://github.com/HibernalGlow/Venire/commit/102531fde78ab896e4efece2043cd86114f08b07))
* **unified:** 统一权限与设置界面组件 ([eb01bcd](https://github.com/HibernalGlow/Venire/commit/eb01bcdf89bade859ad0e68e21dd9db37d3f0b3d))

## [1.1.1](https://github.com/HibernalGlow/Venire/compare/venire-v1.1.0...venire-v1.1.1) (2026-12-17)


### Bug Fixes

* **android:** 打包 Ptilo UniFFI 公共绑定 ([362f894](https://github.com/HibernalGlow/Venire/commit/362f894dc2030ab4a7e3d5f58b99344e3d7862ec))

## 1.1.0 (2026-12-17)

- **网页与阅读器**　Rossi 和 Ptilo 支持从选中文本打开内嵌浏览器。Ptilo 可将网页扫描到的媒体交给 Rossi 阅读器打开。
- **播放与导航**　Rossi 增加宽页分段、跳转历史和导航去重。Ptilo 支持多个 Telegram 视频同时播放，并可移交给阅读器。
- **同步与存储**　Ptilo 增加手动云同步结果提示。Rossi 修复旧数据库缺少搜索订阅表的问题。
- **小说阅读**　Night Reader 改进嵌入模式下的朗读提示和翻章回调。

本次为 Venire 首个公开版本。以下列出各仓库近期提交，完整记录见各节链接。

### Venire

[完整提交记录](https://github.com/HibernalGlow/Venire/commits/018bf21b6da67ea410f703433196a311c85443fc)

- fix(venire_browser): 固定 Otoban Git 版本并忽略本机覆盖 ([b362991e](https://github.com/HibernalGlow/Venire/commit/b362991e7b6c784b0360a0aa5af919a7d820d6bc))
- fix(ci): generate Rossi Dart sources in unified and persistence workflows ([664dca95](https://github.com/HibernalGlow/Venire/commit/664dca9567ce4d88701e6516987804f63d205d61))
- ci(release): configure release-please manifest for unified and standalone releases ([e704115a](https://github.com/HibernalGlow/Venire/commit/e704115afcaf884f5d5cd2174baa9372700efbb8))
- docs(openspec): 登记网页媒体、共享浏览器与阅读器增强规格 ([665b5b84](https://github.com/HibernalGlow/Venire/commit/665b5b8433dc422ae0e43ac13378a3d377bb8609))
- refactor(window_chrome): 标题栏被动双击与零延迟穿透 ([fd67dbbd](https://github.com/HibernalGlow/Venire/commit/fd67dbbdddbe39ac1b3dfaa049d92441cf91b4b1))
- fix(bridge): 提取 Rust transport 响应中的错误详情 ([da9bc9ad](https://github.com/HibernalGlow/Venire/commit/da9bc9ad38277ea169dfef92118ba3d3ff129f96))
- fix(sync): 展开 WebDAV 请求错误链 ([4f5f0484](https://github.com/HibernalGlow/Venire/commit/4f5f04843c95b03eaba159f866a4e5dd6412e0ed))
- feat(browser): 新增 venire_browser 共享包与本地 Otoban 工具 ([5afdbe18](https://github.com/HibernalGlow/Venire/commit/5afdbe18c15a837028afacd697545633e64fd10c))
- feat(media): 定义可领取的 Reader 播放 surface 与交接契约 ([b9851ad0](https://github.com/HibernalGlow/Venire/commit/b9851ad080f85fcd6ff362765ca2c01f813ced62))
- fix(ci): limit Rossi codegen to Flutter sources ([56615481](https://github.com/HibernalGlow/Venire/commit/5661548179af8da9542b4be2039920876f6350d3))
- fix(ci): generate Rossi Flutter sources before APK build ([6628c503](https://github.com/HibernalGlow/Venire/commit/6628c5038a2c693d0c8229858b0e53486766139d))
- chore(rossi): advance Android build integration ([dd77e707](https://github.com/HibernalGlow/Venire/commit/dd77e707fec18f4ba70951166740b83c26fa2ca9))

### Rossi

[完整提交记录](https://github.com/HibernalGlow/rossi/compare/1f3f4cde60570bf53c8237d3a4c0f22137f59166...a6511e1bf0c242e8777552603f5c3054b7a1cfb4)

- fix(deps): 移除 Otoban 本机覆盖并锁定 Git 来源 ([a6511e1b](https://github.com/HibernalGlow/rossi/commit/a6511e1bf0c242e8777552603f5c3054b7a1cfb4))
- chore(deps): 更新 Rossi 依赖锁文件 ([c27a2e09](https://github.com/HibernalGlow/rossi/commit/c27a2e09404235126388d2b9271b8a5ba175e3cb))
- refactor(chrome): 标题栏双击交由共享被动识别处理 ([be7296a3](https://github.com/HibernalGlow/rossi/commit/be7296a32983a18acd1a14e93e5ce9e4f5440887))
- feat(reader): 外站媒体接入播放 surface 与 Reader 复用 ([93a3ad75](https://github.com/HibernalGlow/rossi/commit/93a3ad75738f974d40b96e4c387f0253f3e1963e))
- feat(browser): Rossi 接入嵌入式浏览器泳道与选区菜单 ([7de24159](https://github.com/HibernalGlow/rossi/commit/7de24159e4dc8484c4259197cc1c31cc9b30f80a))
- feat(reader): 移植 Fushi 宽页分段、跳转历史与导航去重 ([9ddb0e4b](https://github.com/HibernalGlow/rossi/commit/9ddb0e4b22b5165374b879d370f144d3ee3f2899))
- fix(db): 幂等修复旧库缺失的 SearchSubscription 表 ([037c3de9](https://github.com/HibernalGlow/rossi/commit/037c3de9dad7d694c6ef70ba790bf545dfbf809b))
- fix(android): resolve rustls verifier from Maven archive ([9beb8ee9](https://github.com/HibernalGlow/rossi/commit/9beb8ee9f373152155e7268e2d07cdbe16f6dea1))
- feat(rossi): 外站媒体按 URI 解析 per-media 请求头并接入 Reader 与下载 ([11d10cff](https://github.com/HibernalGlow/rossi/commit/11d10cffbca8f64696629c77703f0b79762ec989))
- feat(picture): 虚拟视频端点标记直通阅读器管线，避免图片/超分误处理 ([d6df4c7d](https://github.com/HibernalGlow/rossi/commit/d6df4c7d142bf6f776255bad8e0c0ae6461e1cf6))
- fix(reader): 外站媒体会话租赁 Owner 管理与生命周期测试 ([4d6ed8c5](https://github.com/HibernalGlow/rossi/commit/4d6ed8c52ff72898b90c7fa01a1265143a5c61e7))
- fix(workspace): 泳道宽度配置边界钳制与菜单范围展示 ([1b5f1a2d](https://github.com/HibernalGlow/rossi/commit/1b5f1a2d1ff8d8651b91d8636e5b3d815249fa45))

### Ptilo

[完整提交记录](https://github.com/HibernalGlow/Ptilo/compare/d6739be42dbd4da5ea2548ca4bdd4bd190cf4b59...3d9a904a341e9fa5fc28ceae6bbc1c1753a4ddcb)

- fix(rust): 放行词典同步进度与更新检查 RPC ([3d9a904a](https://github.com/HibernalGlow/Ptilo/commit/3d9a904a341e9fa5fc28ceae6bbc1c1753a4ddcb))
- chore(i18n): 重新生成 Ptilo 本地化代码 ([b86e71eb](https://github.com/HibernalGlow/Ptilo/commit/b86e71ebcce955f219790ae84de36c17ebb3a852))
- feat(sync): 手动云同步结果提示通知 ([0cfb8028](https://github.com/HibernalGlow/Ptilo/commit/0cfb802831430b4469723b90e53b231de31e3eb8))
- feat(ui): Ptilo 详情标签自动打包、关注按钮与发现页交互增强 ([cbd80d6f](https://github.com/HibernalGlow/Ptilo/commit/cbd80d6fe494b90af17a6f636d710e195968869c))
- fix(telegram): 释放无 ID 视频 surface 并补并发字节测试 ([3c23ce99](https://github.com/HibernalGlow/Ptilo/commit/3c23ce9945da1b9f9bb2f17a9a3fbf2c85e7f6fb))
- test(web_media): 补充网页媒体映射与凭据会话测试 ([94a5a729](https://github.com/HibernalGlow/Ptilo/commit/94a5a7294f88435a0d74c23ab53bd3e3cf3155bc))
- feat(browser): Ptilo 接入共享浏览器气泡与选区入口 ([6e84bcc9](https://github.com/HibernalGlow/Ptilo/commit/6e84bcc92bb65bc9db0da3c3c99ac79b9e388a9a))
- feat(web_media): 网页媒体扫描映射并移交 Rossi Reader ([ce3fc8f3](https://github.com/HibernalGlow/Ptilo/commit/ce3fc8f3fbb953474cc86abe85ea06708f14fd44))
- feat(telegram): 视频播放多路并存并交接 Reader surface ([be8f13af](https://github.com/HibernalGlow/Ptilo/commit/be8f13af6544252682603345a6ba8bd66a855a24))
- chore(ptilo): update tgcli embedded API ([0371d430](https://github.com/HibernalGlow/Ptilo/commit/0371d43021c6b172b6ed298cc48206209bb78a3f))
- feat(app): 主题同步、设置面板、站点目录与外壳入口调整 ([c117c680](https://github.com/HibernalGlow/Ptilo/commit/c117c680a360d9bffb4cdc29d9b05cda0cfd7930))
- feat(workspace): 工作区控制器、帧布局、下载入队与站点交互完善 ([d0543e2f](https://github.com/HibernalGlow/Ptilo/commit/d0543e2f414d7b7bd828c4ed26ed499bc7000c24))

### Night-Reader

[完整提交记录](https://github.com/HibernalGlow/Night-Reader/compare/47e21c2f62b5f20140b12fffd4a4f96e9afd7214...49a8c39b73f891e8b6f3a0dec2946bf80da70182)

- fix(tts): surface embedded user notices and avoid blocking speak on system playback ([49a8c39b](https://github.com/HibernalGlow/Night-Reader/commit/49a8c39b73f891e8b6f3a0dec2946bf80da70182))
- fix(reader): 嵌入模式补齐 getIt DAO 注册 ([5bdeacff](https://github.com/HibernalGlow/Night-Reader/commit/5bdeacffb5ead43b701fa676a68b0dfb6c872c3b))
- chore(ios): 接入 CocoaPods（Podfile 与 xcconfig include） ([7879245a](https://github.com/HibernalGlow/Night-Reader/commit/7879245a6565ea89805a481283374b325995e6a5))
- feat(reader): 嵌入模式也建立 TTS 控制器 ([bb2c3cb7](https://github.com/HibernalGlow/Night-Reader/commit/bb2c3cb7b2521c1ab68deff0240353f0ff687a13))
- feat(reader): support non-animated page jumps and embedded turn/chapter callbacks ([0a5b9cdd](https://github.com/HibernalGlow/Night-Reader/commit/0a5b9cddcde8d558ba422f0a65cf2c748cc2ff08))
- fix(reader): add atomic setClickActions and disable disk persistence in embedded mode ([be7e7972](https://github.com/HibernalGlow/Night-Reader/commit/be7e7972b599dc5618654ca51668da31d32e1389))
- fix(reader): persist embedded bookmarks and highlights ([63c92077](https://github.com/HibernalGlow/Night-Reader/commit/63c920779772124867e651ab752744e8ab609128))
- feat(reader): bridge onToggleTts callback for embedded tap-zone actions ([58695948](https://github.com/HibernalGlow/Night-Reader/commit/58695948b7394650bd7f556bcc949268ad09df49))
- feat(reader): support embedded ReaderPage with custom shellBuilder ([7d40ad8e](https://github.com/HibernalGlow/Night-Reader/commit/7d40ad8e3a676712b91cf4a3213cf1bad461e648))
- feat(reader): support embedded content, configurable scrolling, and shared layout ([ffdabd63](https://github.com/HibernalGlow/Night-Reader/commit/ffdabd63d97c10de8a5dacc3a8ccf80c9b43a51c))
- refactor(kernel): 导出 Night Reader 阅读视口与手势内核组件（DocumentIndex/BlockSliver/ReaderScrollView/ReaderScrollController/ReaderPointerTapLayer/ReaderDimOverlay ([f9467315](https://github.com/HibernalGlow/Night-Reader/commit/f94673157b34293c4fb3e661771aba7add24c15a))
- refactor(kernel): NightReaderPunct 标点字体随 night_reader_kernel 打包（packages/night_reader_kernel/NightReaderPunct），应用不再单独声明 ([5ceb5785](https://github.com/HibernalGlow/Night-Reader/commit/5ceb5785cdb3f8f49c5500032ea5598845f8506e))
