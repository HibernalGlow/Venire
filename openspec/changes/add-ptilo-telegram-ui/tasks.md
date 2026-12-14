# Tasks

## 1. 页面与导航

- [x] 1.1 接入中英登录、授权检查、退出与错误恢复。运行 `flutter test --no-pub test/ptilo_telegram_page_test.dart`。Needs Verification 为真实账号。
- [x] 1.2 接入查找、历史、翻页和单次发送，覆盖窄宽屏与返回位置。运行 `flutter test --no-pub test/ptilo_telegram_page_test.dart`。Needs Verification 为服务端权限。
- [x] 1.3 注册独立消息站点，验证切站、选中、冷启动和 Pawchive 快捷入口。运行 `flutter test --no-pub test/ptilo_telegram_navigation_test.dart`。Needs Verification 为双宿主实机。

## 2. 集成

- [x] 2.1 核对 `cargo test --offline -p ptilo-engine telegram::tests`、带原生库的 `flutter test --no-pub test/ptilo_telegram_frb_test.dart` 与 `openspec validate add-ptilo-telegram-ui --strict`。Unknown 为线上响应。
- [ ] 2.2 核对双宿主实机入口及截图，运行 `task verify:migration`。Needs Verification 为实机与登录后视觉证据。

## 3. 图片预览

- [x] 3.1 验证纯图片、图文、放大、失败重试、剧透与切换会话。运行 `flutter test --no-pub test/ptilo_telegram_image_test.dart`，4/4 通过。离线合成图的渲染结果见 [消息列表](../../../docs/parity/screenshots/telegram/synthetic-thread.png) 和 [大图](../../../docs/parity/screenshots/telegram/synthetic-full.png)。真实频道和设备显示待核。

## Out of Scope

不使用私人账号发信，不批量更新迁移账本。
