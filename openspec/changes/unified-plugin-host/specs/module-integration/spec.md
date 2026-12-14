# Spec Delta

## ADDED Requirements

### Requirement: 插件能力由根级宿主注册与分发
跨模块插件能力 SHALL 由 Venire 根级 Rust 宿主注册和分发；业务模块 SHALL 通过公开契约请求能力，且 SHALL NOT 直接依赖其他业务模块的插件实现。

#### Scenario: 应用装配插件能力
- **WHEN** 统一 App 装配一组内置插件
- **THEN** 根级宿主 SHALL 校验插件标识与能力声明、按依赖关系启动插件，并向获准的消费者提供已注册能力

#### Scenario: 插件依赖或启动失败
- **WHEN** 插件所需能力缺失或插件初始化失败
- **THEN** 宿主 SHALL 回滚该插件已登记的资源并隔离失败，其他无依赖关系的插件 SHALL 保持可用

#### Scenario: 业务模块调用宿主能力
- **WHEN** 一个业务模块需要调用已注册的插件能力
- **THEN** 模块 SHALL 经生成绑定或公共宿主契约访问，且 SHALL NOT import 另一个业务模块

### Requirement: 现有脚本与原生源接入保持边界
统一插件宿主 SHALL 与既有 QuickJS 脚本宿主及 NativeSource 能力共存；除显式迁移提案外， SHALL 保留其公开调用契约、凭据隔离和来源路由行为。

#### Scenario: 调用 QuickJS 站点插件
- **WHEN** 消费者调用现有 QuickJS 站点插件
- **THEN** 调用 SHALL 继续遵循 VenireQjsPluginHost 与既有 Breeze 插件 ABI，原生宿主凭据 SHALL NOT 自动暴露给脚本参数

#### Scenario: 调用原生来源驱动
- **WHEN** 消费者请求由 NativeSourceDriver 提供的来源能力
- **THEN** 系统 SHALL 保留现有来源契约和直连 Rust 调用路径，不得为接入统一插件宿主而强制经 QuickJS 或 Go Hub 转发
