# Tasks

## 1. Telegram 链接预览偏好

- [x] 1.1 在共享 Telegram UI 中落实正文链接与标准、紧凑、隐藏预览模式，运行 `flutter test test/telegram_link_navigation_test.dart` 验证点击与样式。
- [ ] 1.2 在 Ptilo Telegram 会话中读取并持久化 `telegram.linkStyle` 与 `telegram.linkPreviewStyle`，补齐设置恢复与回退测试，并运行对应的 Ptilo Telegram widget tests。**Unknown / Needs Verification**：重启后的真实偏好存储需设备运行验证。

## 2. Telegram 深链消息气泡

- [ ] 2.1 复用现有 Ptilo custom workspace 导航，按会话和消息 ID 打开独立 Telegram 消息气泡，并为公开用户名链接、私有频道链接与普通会话链接增加解析/路由测试。
- [ ] 2.2 让消息气泡从目标消息附近加载历史并默认显示消息页；覆盖目标缺失、历史失败和连续打开不同消息的情况，运行 Telegram profile bubble 测试。
- [x] 2.3 全局或会话搜索命中后自动创建或聚焦 Telegram 查询气泡；覆盖无结果不创建、作用范围恢复与气泡内查询不递归创建。`flutter test --no-pub test/sites-platforms/ptilo_telegram_search_bubbles_test.dart` 通过（9 项）。

## 3. 集成验收

- [x] 3.1 更新稳定 ID 注册表并验证 requirement 标题一致，运行 `openspec validate customize-ptilo-telegram-link-messages --strict` 与相关 Flutter 测试。
- [x] 3.2 检查 `venire.DESIGN` 组件和 token 漂移；已记录本轮未执行真实 Telegram 登录后的页面截图或设备视觉验证。

## Out of Scope

- 修改 Rust/tgcli、消息发送、普通网页导航策略或其他 capability。
