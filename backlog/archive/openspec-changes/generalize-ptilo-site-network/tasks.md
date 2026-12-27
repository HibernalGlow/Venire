# Tasks

## 1. Rust 网络策略与设置解析

- [x] 1.1 扩展 `ptilo-network::SourceNetworkPolicy` 以支持站点域名 IP 覆盖、规范化 `sourceId` 与兼容的 JSON 默认值；新增 crate 单测并运行 `cd vendor/ptilo/rust && cargo test -p ptilo-network`。Unknown/Needs Verification：真实站点 DNS 行为。
- [ ] 1.2 在 Rust 有效网络配置中读取 `network.sitePolicies`，按站点隔离并为未配置站点沿用旧默认；覆盖损坏条目、Pixiv 旧键与多站点隔离的测试，运行 `cargo test -p ptilo-engine direct_config`。Unknown/Needs Verification：跨平台环境代理差异。
- [ ] 1.3 将三个 Requirement 标题登记到 `openspec/ids.yaml`，保留现有未提交 ID 变更，并验证稳定 ID 与规格标题一致。

## 2. 后端请求路由

- [ ] 2.1 将站点策略应用到 Rust 外站 API 与 QuickJS 插件 HTTP 请求，按运行时隔离代理、DoH、IP 覆盖、SNI 和超时；用本地 Mock HTTP/代理验证站点隔离与 TLS 行为，并运行相关测试。
- [ ] 2.2 接通 FRB Rust 调用中的站点凭据与有效策略，确认设置写入后后续请求使用新值；新增桥接闭环测试并运行 `cd bridges/ptilo_bridge && flutter test test/site_network_policy_frb_test.dart`。Unknown/Needs Verification：外网真实站点连通性。
- [ ] 2.3 确认 Pixiv API、OAuth、网页和图片旧目标路由不变；运行 Rust direct-network 回归测试及相关桥接测试。

## 3. Flutter 设置与验证

- [x] 3.1 在网络设置中保留跨站点编辑器，并从站点管理列表为每个支持站点提供直达其策略编辑器的入口；展示连接模式、DoH、代理与主动测速结果，并按站点保存。使用 slang 中英双语文案和既有设置组件，添加 Widget 测试并运行 `cd vendor/ptilo/flutter && flutter test test/settings/ptilo_site_network_settings_test.dart`。
- [x] 3.2 在站点切换卡片的选择箭头旁为支持通用网络策略的站点提供编辑按钮；Pixiv 不显示该按钮，点击编辑不得切换站点。覆盖桌面与移动切换面板 Widget 测试，并验证 `booru.` 前缀站点 ID 打开编辑弹窗后控件可见且保存到原站点 ID。
- [ ] 3.3 运行 `openspec validate --specs --strict`、定向 Rust / Flutter / Bridge 测试及源码单文件行数检查；保留网络设置迁移账本的现有状态，未取得 CMP 与 Flutter 实机截图前标记截图对账为 Unknown/Needs Verification。

## Out of Scope

- 不更新已生成的全量迁移账本或把网络设置条目标记为 `VERIFIED`。
- 不新增站点适配器、站点目录、外部依赖或并行 Dart 网络策略。
