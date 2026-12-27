# Tasks

## 1. 页面与导航

- [x] 1.1 接入中英登录、授权检查、退出与错误恢复。运行 `flutter test --no-pub test/ptilo_telegram_page_test.dart`。Needs Verification 为真实账号。
- [x] 1.2 接入查找、历史、翻页和单次发送，覆盖窄宽屏与返回位置。运行 `flutter test --no-pub test/ptilo_telegram_page_test.dart`。Needs Verification 为服务端权限。
- [x] 1.3 注册独立消息站点，验证切站、选中、冷启动和 Pawchive 快捷入口。运行 `flutter test --no-pub test/ptilo_telegram_navigation_test.dart`。Needs Verification 为双宿主实机。

## 2. 集成

- [x] 2.1 核对 `cargo test --offline -p ptilo-engine telegram::tests`、带原生库的 `flutter test --no-pub test/ptilo_telegram_frb_test.dart` 与 `openspec validate add-ptilo-telegram-ui --strict`。授权读取验证见 4.1。
- [ ] 2.2 核对双宿主实机入口及截图，运行 `task verify:migration`。Needs Verification 为实机与登录后视觉证据。

## 3. 图片预览

- [x] 3.1 验证纯图片、图文、放大、失败重试、剧透与切换会话。运行 `flutter test --no-pub test/ptilo_telegram_image_test.dart`，4/4 通过。离线合成图的渲染结果见 [消息列表](../../../docs/parity/screenshots/telegram/synthetic-thread.png) 和 [大图](../../../docs/parity/screenshots/telegram/synthetic-full.png)。更新后的详情和真实频道读取见 4.1。

## 4. 作品详情

- [x] 4.1 验证收藏与频道消息、详情侧栏、视频播放入口、文本、标签、返回与失效清理。`flutter test --no-pub test/ptilo_telegram*test.dart` 22/22。合成数据渲染的[收藏预览](../../../docs/parity/screenshots/telegram/synthetic-saved.png)和[作品侧栏](../../../docs/parity/screenshots/telegram/synthetic-work.png)仅用于说明交互。
- [x] 4.2 在已授权的 macOS 账号下运行 `flutter test --no-pub tool/telegram_media_live_test.dart`。设置 `PTILO_TELEGRAM_CHECK_DB` 为本机项目数据库，`PTILO_RUST_LIB` 指向调试应用内嵌库，`LIBMPV_LIBRARY_PATH` 指向其 Mpv.framework 的可执行文件，`DYLD_FRAMEWORK_PATH` 为应用 Frameworks 目录。收藏和一个频道各 100 条作品通过 FRB 解析，各解码一张预览、一张大图与一个视频封面，并以共享播放器静音播放超过 500 毫秒。未保存真实账号画面。

## 5. 独立包与 Pingogram MD3E 复刻

- [x] 5.1 将可复用的 Pingogram M3E 原语提升至 `venire_design_system`（`VenireContentSheet`、`VenireSegmentedListTile`、`VenireExpressiveAvatar`、`VenireMessageBubble`、`VenireFloatingComposer`）。
- [x] 5.2 创建独立 Flutter 包 `flutter/packages/venire_telegram_ui`（抽象 `TelegramUiClient`、中英双语文案、聊天列表/群聊与频道会话/全局搜索/平板双栏/登录页），并在 `vendor/ptilo/flutter/lib/features/telegram` 接入适配层与侧栏作品详情。
- [x] 5.3 生成并对比 Pingogram 基准截图（聊天列表、会话消息流、平板双栏、深色模式与作品侧栏）且全部 Telegram 组件测试通过。

## Out of Scope

不使用私人账号发信，不批量更新迁移账本。
