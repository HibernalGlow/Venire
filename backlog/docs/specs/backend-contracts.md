---
id: doc-1
title: "spec: backend-contracts"
---
# backend-contracts Specification

## Purpose
定义 Flutter 与 Rust/Kotlin 后端之间的调用约定：Rust 优先路由、过渡回退边界与站点适配器注册。只描述契约与边界，不描述具体 RPC 的字段实现。

## Requirements

### Requirement: Ptilo 后端 Rust 优先路由与 Kotlin 回退
系统 SHALL 对划定的能力前缀经生成的 FRB 绑定优先路由到 Rust 后端；未划定的能力 SHALL 保留在 Kotlin 回退路径上；Rust 能力 SHALL NOT 在失败后静默重试到 Kotlin 数据库。

#### Scenario: 路由一个已划定的能力
- **WHEN** 调用一个前缀属于 Rust 能力集合的方法（如 search / bookmark / settings / sync / workspace / pawchive）
- **THEN** 系统 SHALL 经 FRB 2.12.0 生成绑定把该调用派发到 Rust 后端

#### Scenario: Rust 调用失败
- **WHEN** 一个 Rust 优先能力的调用在 Rust 后端失败
- **THEN** 系统 SHALL NOT 静默回退到 Kotlin 重放同一写入；配置为 Rust-only 的能力 SHALL 直接向上报告失败

#### Scenario: 未划定的能力
- **WHEN** 调用一个不属于 Rust 能力集合前缀的方法
- **THEN** 系统 SHALL 通过 Kotlin 兼容桥接处理该调用，作为迁移期过渡路径

### Requirement: 站点适配器集中注册
系统 SHALL 在启动阶段把全部站点适配器集中注册到共享协议中心，使站点能力经统一后端契约被消费，而非各页面各自接入。

#### Scenario: 启动注册站点适配器
- **WHEN** 应用启动
- **THEN** 系统 SHALL 把所有站点适配器注册到共享协议中心，之后页面 SHALL 经统一契约访问站点能力
