# Spec Delta

## Purpose

为 Ptilo 外部内容站点提供按站点隔离的网络传输配置，使用户可以独立选择直连、系统代理或站点代理，并主动测速后应用优选方案。未配置站点保持既有网络行为。

## ADDED Requirements

### Requirement: 站点网络配置隔离与持久化
系统 SHALL 按规范化后的外部站点 ID（Pixiv 除外）单独保存网络策略；修改一个站点的策略 SHALL NOT 改变其他站点的策略。未配置站点 SHALL 保持既有路由行为。Pixiv SHALL 继续使用既有目标级网络路由。

#### Scenario: 分别读取两个站点的策略
- **WHEN** 两个站点分别配置不同的传输模式、DoH 地址或代理
- **THEN** 每个站点的后端请求 SHALL 只读取自身站点 ID 对应的策略，且重启后配置仍可读取

#### Scenario: 站点没有单独配置
- **WHEN** 某站点没有保存站点级网络策略
- **THEN** 系统 SHALL 沿用该站点当前的默认网络行为，不得套用 Pixiv 的域名、DNS 覆盖或传输模式

#### Scenario: Pixiv 保留既有网络路由
- **WHEN** 外站策略被读取或应用
- **THEN** Pixiv API、OAuth、网页与图片请求 SHALL 继续由既有目标级传输配置处理，且 SHALL NOT 读取 `network.sitePolicies.pixiv`

### Requirement: 站点直连与代理路由
系统 SHALL 按请求所属站点选择直连、系统代理或站点自定义代理，并将 DoH 与域名 IP 覆盖限制在该站点策略内。

#### Scenario: 站点选择绕过代理直连
- **WHEN** 某站点启用 Rust 直连并要求绕过系统代理
- **THEN** 该站点的请求 SHALL 不使用系统与环境代理，并按该站点策略解析或覆盖目标域名；其他站点路由 SHALL 保持不变

#### Scenario: 站点选择自定义代理
- **WHEN** 某站点配置有效的自定义代理
- **THEN** 该站点的请求 SHALL 使用指定代理，且不得把代理地址应用到其他站点

#### Scenario: 通用直连保持 TLS 校验
- **WHEN** 站点策略使用 DoH、静态域名 IP 覆盖或 SNI 绕过
- **THEN** 请求 SHALL 保留原始站点域名用于主机校验，并验证 TLS 证书；Pixiv 已有目标级 ECH 与兼容策略 SHALL 继续有效

### Requirement: 站点网络设置编辑
系统 SHALL 在 Ptilo 网络设置中提供对已注册站点网络策略的独立编辑入口，并在保存后立即用于该站点后续请求。

#### Scenario: 编辑并保存站点策略
- **WHEN** 用户选中一个已注册站点并修改连接模式、DoH 或代理配置
- **THEN** 系统 SHALL 将策略保存到该站点 ID，并在重新打开设置时恢复该站点的值

#### Scenario: Pixiv 不进入通用设置编辑器
- **WHEN** 用户选择可编辑站点网络策略的站点
- **THEN** Pixiv SHALL NOT 出现在通用站点网络策略编辑器中，既有 Pixiv API、OAuth、网页和图片目标设置 SHALL 保持有效

#### Scenario: 从站点管理打开指定站点策略
- **WHEN** 用户在站点管理列表中打开某个支持站点的网络策略
- **THEN** 系统 SHALL 打开该站点对应的策略编辑器并隐藏跨站点选择控件，保存 SHALL 只影响该站点

#### Scenario: 从站点切换卡片打开指定站点策略
- **WHEN** 用户在站点切换面板中点击支持站点卡片上的网络编辑按钮
- **THEN** 系统 SHALL 打开锁定到该站点的策略编辑器，且 SHALL NOT 切换当前站点；Pixiv 卡片 SHALL NOT 显示通用网络编辑按钮

### Requirement: 站点网络主动测速与优选
系统 SHALL 为每个支持站点网络策略的站点提供主动测速操作，使用该站点的实际访问地址和统一网络策略客户端测试直连、系统代理及已配置的站点代理，并比较可用的 DoH 与 SNI 组合。探测 SHALL 使用轻量 HEAD 请求，任意 HTTP 响应状态均表示连接成功，延迟记录到收到响应头为止。

#### Scenario: 测速应用最快可用方案
- **WHEN** 用户对某站点启动主动测速且至少一个候选收到 HTTP 响应
- **THEN** 系统 SHALL 选择成功候选中的最低延迟方案；若直连延迟不超过最低延迟加 `max(50 ms, 最低延迟的 10%)`，系统 SHALL 优先直连，并将选中策略保存到该站点配置

#### Scenario: 候选测速失败
- **WHEN** 某个连接组合无法建立请求
- **THEN** 该组合 SHALL 显示失败并排除在选择之外；其他成功组合仍可参与优选

#### Scenario: 全部候选测速失败
- **WHEN** 所有候选都未收到 HTTP 响应
- **THEN** 系统 SHALL 保留原站点配置并说明测速失败

#### Scenario: 站点测速结果真实反映运行策略
- **WHEN** 测速选择的网络策略已保存
- **THEN** 后续 Rust 外站 API 与该站点 QuickJS 插件 HTTP 请求 SHALL 使用该站点策略，且 SHALL NOT 改变其他站点运行时策略
