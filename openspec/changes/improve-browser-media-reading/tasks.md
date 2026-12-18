# Tasks

## 1. 浏览器操作

- [x] 1.1 修复更多菜单及正文进入、退出和失败反馈，执行 Otoban 与 venire_browser 的 flutter test --no-pub。Needs Verification 真实平台视图。
- [x] 1.2 三态分类、批量选取与发送时下载意图，执行 Otoban 的 flutter test --no-pub。Needs Verification 非语义网页。

## 2. 下载接入

- [ ] 2.1 接入 Rossi Reader 顶栏、发送下载、重复防护及凭据隔离，执行 Rossi 的 flutter test --no-pub 定向用例。Needs Verification 实际站点授权。
- [ ] 2.2 接入 Ptilo 选择与 Reader 下载，执行 Ptilo 的 flutter test --no-pub test/media-reader/ptilo_web_media_*test.dart。Needs Verification 真实窗口并存。

## 3. 集成

- [ ] 3.1 运行双宿主 flutter test --no-pub test/otoban_dual_host_browser_test.dart、openspec validate improve-browser-media-reading --strict 并记录正文提取器对照结果。Needs Verification 移动端真机与视觉对照。
