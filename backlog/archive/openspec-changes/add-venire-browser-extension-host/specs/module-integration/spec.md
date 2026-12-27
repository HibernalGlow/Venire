## ADDED Requirements

### Requirement: 嵌入式浏览器站点脚本扩展宿主
共享浏览器组件 SHALL 通过 `OtobanBrowserFeature` 提供精简版站点脚本扩展宿主，支持按站点匹配注入脚本、按扩展隔离存储与双向消息，并将站点脚本提取的媒体交由既有会话凭据管道分发。

#### Scenario: 站点匹配与脚本注入
- **WHEN** `VenireBrowser` 挂载并配置了启用的站点扩展脚本（含 MV3 风格 `content_scripts` 清单或直接脚本定义）
- **THEN** 扩展宿主 SHALL 仅在顶层 `http`/`https` 文档按主机与路径规则匹配并幂等注入对应 JS/CSS，忽略禁用扩展与非 web 协议地址

#### Scenario: 扩展存储隔离与无痕保护
- **WHEN** 站点脚本通过扩展桥读写本地存储
- **THEN** 宿主 SHALL 按扩展标识隔离存储空间并施加容量上限，校验会话密钥与已注册扩展身份，并在无痕标签页拒绝持久化写入

#### Scenario: 站点脚本媒体上报与凭据边界
- **WHEN** 站点脚本通过扩展桥上报提取到的媒体集合
- **THEN** 宿主 SHALL 拒绝非 `http`/`https` 或含 `userInfo` 的地址，剥离页面传入的 `Cookie` 请求头，并交由当前 `VenireBrowser` 实例的既有递交管道解析会话凭据与分发，关闭实例后拒绝迟到回调

#### Scenario: 多实例隔离与清理
- **WHEN** 同时挂载多个 `VenireBrowser` 实例并各自启用扩展宿主，随后关闭其中一个实例
- **THEN** 各实例 SHALL 持有独立的扩展宿主与会话密钥，关闭实例时取消其挂起请求并释放监听，不影响其他存活实例

<!-- Out of scope: Chrome 扩展商店、Tampermonkey 完整 API 兼容、扩展管理设置界面与 QuickJS 桥接。 -->
