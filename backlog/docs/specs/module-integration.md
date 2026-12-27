---
id: doc-5
title: "spec: module-integration"
---
# module-integration Specification

## Purpose
定义 Venire 作为聚合宿主的模块边界、装配规则与能力分发契约。只描述跨模块集成行为；各模块内部功能与 UI 规格归模块自身维护，不在本 capability 复制。

## Requirements

### Requirement: 四层隔离与模块禁横向依赖
系统 SHALL 保持 apps（薄分发壳）→ packages（领域无关公共包）→ modules（隔离业务模块）→ core 与 vendor（核心与子模块）的物理分层，且任一业务模块 SHALL NOT 直接 import 另一业务模块。

#### Scenario: 业务模块需要另一模块的能力
- **WHEN** 一个业务模块（如 module_ptilo）需要使用另一模块的能力（如 Rossi 阅读器）
- **THEN** 该能力 SHALL 通过公共包契约（venire_contracts / venire_shell_ui 的 embedded provider）或宿主装配获得，而非模块间直接 import

#### Scenario: 校验模块边界
- **WHEN** 检查 flutter/modules/ 下任意两个模块的源码依赖
- **THEN** 二者之间 SHALL NOT 存在横向 import；公共能力 SHALL 只存在于 flutter/packages/

### Requirement: 模块能力注册与按需分发
系统 SHALL 通过统一注册表登记模块能力，并在有消费者请求某能力时按需懒初始化具备该能力的模块；顶层工作区 SHALL 仅为 Rossi 与 Ptilo，其他模块以嵌入式能力或站点适配器形式接入。

#### Scenario: 分发一个已注册能力
- **WHEN** 请求一个已声明的能力（如 mangaReader / illustDiscovery / novelReader）
- **THEN** 注册表 SHALL 找到第一个具备该能力的模块、幂等地初始化它，并隔离初始化异常使其不影响其他模块

#### Scenario: 装配顶层工作区
- **WHEN** 统一外壳启动并装配模块
- **THEN** 顶层工作区 SHALL 只包含 Rossi 与 Ptilo；Novel/Fushi SHALL 作为嵌入式能力、Prisma SHALL 作为站点适配器注册进 Ptilo 工作区，而不占顶级导航位

#### Scenario: 模块初始化失败
- **WHEN** 某模块初始化抛出异常
- **THEN** 注册表 SHALL 将该模块标记为 failed 并隔离异常，其他模块 SHALL 继续可用
