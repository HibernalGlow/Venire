# Tasks

## 1. Ptilo 浏览器入口与 launcher 适配

- [x] 1.1 为 Ptilo 定义可编译的网页浏览器 launcher、媒体 DTO 和适配器边界，接收 initialUrl 与媒体选择回调；外部 URL 路由打开该入口，Otoban 尚不可用时显示明确状态。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_browser_launcher_test.dart` 与 `flutter analyze lib/features/search lib/features/web_media`。Unknown/Needs Verification：Otoban 实际 package/widget 绑定和设备 WebView 生命周期。

- [x] 1.2 将图片、动画图片、可交付视频和不可交付原因映射为稳定、可测试的 Ptilo 媒体 DTO，并覆盖 `blob:`、DRM 与 MSE-only 拒绝提示。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_source_test.dart`。Unknown/Needs Verification：复杂 SPA 页面报告的媒体完整度。

## 2. 合成网页媒体详情

- [x] 2.1 将浏览器选中项按原顺序映射为临时 `webpage` 混合媒体作品，保留页面标题/URL、poster、Referer 与安全的非 Cookie 元数据；为该来源短路 Rust/QJS 外站详情与 Pixiv/ugoira 路径。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_work_test.dart`。Unknown/Needs Verification：实际页面的图片缩略图加载行为。

- [x] 2.2 在现有详情页面呈现混合图片/视频并逐项反馈不可交付原因，且不把拒绝项加入 Reader 集合。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_detail_test.dart`。Unknown/Needs Verification：Android 与 macOS 实际窗口中的密度与可访问性表现。

## 3. Rossi Reader handoff 与凭据生命周期

- [x] 3.1 建立仅内存的网页媒体 Reader 会话，按媒体 URI 保存可用 headers 与域 Cookie；图片和视频请求只消费目标媒体自己的凭据，不把 Cookie 放入作品模型、收藏、下载记录、偏好或日志。详情/Reader 关闭时清空会话。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_credentials_test.dart`，并通过敏感字段持久化/日志断言。Unknown/Needs Verification：各平台 Cookie store 对 CDN 子域策略的真实行为。

- [x] 3.2 将网页来源详情接入现有 `OpenMediaRequest` 和图片/视频 handoff，确保媒体顺序、Referer 与会话关闭委托正确传递。验证 `flutter test --no-pub test/media-reader/ptilo_web_media_reader_handoff_test.dart test/media-reader/ptilo_reader_handoff_test.dart test/media-reader/ptilo_external_video_test.dart`。Unknown/Needs Verification：真实网页视频在 Rossi Reader 中的跨平台播放表现；完整静态/单测验证通过，设备端视频仍待实机。

## 4. 集成验收

- [x] 4.1 对变更文件执行格式、静态分析、定向 Flutter 测试、`openspec validate add-webpage-media-reader-handoff --strict` 与 `git diff --check`；确认 OpenSpec tasks 与稳定 ID 对齐，且所有 Cookie 生命周期断言通过。Unknown/Needs Verification：完整 Otoban → Ptilo → Rossi 实机链路、iOS 实机浏览及 WebView Cookie 路径策略。

## Out of Scope

- 本变更不修改 Otoban、共享播放器实现或 Reader 引擎；允许扩展 `venire_contracts` Reader 请求字段与 Rossi 宿主 adapter。
- 不提交或推送。归档须待集成验收和 Otoban/Reader 实机验证完成后另行执行。
