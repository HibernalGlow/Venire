# Changelog

## [1.1.0](https://github.com/HibernalGlow/Venire/compare/venire-v1.0.0...venire-v1.1.0) (2026-12-17)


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
* **unified:** read saved appearance from settings store ([8738cfe](https://github.com/HibernalGlow/Venire/commit/8738cfe474379cfdbdefd76cd3d2214c9c3220dc))
* **window-chrome:** runtime title bar styles and multi-window host ([cd5bd3a](https://github.com/HibernalGlow/Venire/commit/cd5bd3a1841d82e49da041e75512bcef3aa751d6))


### Bug Fixes

* **unified-macos:** preserve HMR menu across rebuilds ([7a70d2e](https://github.com/HibernalGlow/Venire/commit/7a70d2e014c4fb7f8d77ee7e4e8c5cc716e1fccf))
* **unified:** 增强翻译桥可用性与错误分类 ([21938c3](https://github.com/HibernalGlow/Venire/commit/21938c3d78df18148d099654b78ed0793f677f98))


### Code Refactoring

* **unified/android:** Android 移除 Kotlin KMP 核心改用 UniFFI Rust 绑定 ([102531f](https://github.com/HibernalGlow/Venire/commit/102531fde78ab896e4efece2043cd86114f08b07))
* **unified:** 统一权限与设置界面组件 ([eb01bcd](https://github.com/HibernalGlow/Venire/commit/eb01bcdf89bade859ad0e68e21dd9db37d3f0b3d))
