# Spec Delta

<!-- 范围外（out of scope）包括变更站点业务、插件包格式、数据归属或重新划定后端能力前缀。 -->

## MODIFIED Requirements

### Requirement: Ptilo 后端 Rust 优先路由与 Kotlin 回退
系统 SHALL 对划定的能力前缀优先路由到同一 Rust 后端，Flutter 调用沿用生成的 FRB 绑定；未划定的能力 SHALL 保留在 Kotlin 回退路径上；Rust 能力 SHALL NOT 在失败后静默重试到 Kotlin 数据库。

#### Scenario: 路由一个已划定的能力
- **WHEN** 调用一个前缀属于 Rust 能力集合的方法（如 search / bookmark / settings / sync / workspace / pawchive / telegram）
- **THEN** Flutter SHALL 经 FRB 2.12.0 生成绑定把该调用派发到 Rust 后端，其他受支持的页面入口 SHALL 通过同一能力契约访问相同服务。Telegram 网络操作 SHALL 经异步绑定执行

#### Scenario: Rust 调用失败
- **WHEN** 一个 Rust 优先能力的调用在 Rust 后端失败
- **THEN** 系统 SHALL NOT 静默回退到 Kotlin 重放同一写入；配置为 Rust-only 的能力 SHALL 直接向上报告失败

#### Scenario: 未划定的能力
- **WHEN** 调用一个不属于 Rust 能力集合前缀的方法
- **THEN** 系统 SHALL 通过 Kotlin 兼容桥接处理该调用，作为迁移期过渡路径

#### Scenario: 相同来源由不同页面访问
- **WHEN** 用户从保留页面和迁移页面访问同一账号下的媒体、收藏、留存、进度或下载
- **THEN** 系统 SHALL 遵循相同的路由、权限、错误与数据归属。任一入口确认的更改在另一入口可见，不新增独立数据库或重复调度下载

#### Scenario: 页面关闭或重挂时有在途请求
- **WHEN** 用户取消读取或离开当前页面后，旧请求返回或一个已提交操作的回执丢失
- **THEN** 系统 SHALL 只取消对应页面不再使用的请求，丢弃过期结果，保留其他会话与仍有效的后台任务。已提交操作按原标识查询结果，无法确认时显示待核对状态，不自动再次执行
