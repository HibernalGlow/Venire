---
id: doc-3
title: "spec: design-integration"
---
# design-integration Specification

## Purpose
定义视觉契约的单一真源、模块覆盖规则，以及跨框架迁移时必须满足的完整性检查标准。视觉数值本身在 venire.DESIGN，不在本 capability 复制。

## Requirements

### Requirement: 视觉契约单一真源与模块覆盖规则
系统 SHALL 以仓库根 `venire.DESIGN` 作为视觉契约的唯一权威来源；业务模块 SHALL NOT 另建平行设计系统；模块如需差异化视觉，SHALL 在与自身代码同一 git 仓库内建立模块级 `.design`，通过 `extends` 继承根契约且只做增量覆盖。

#### Scenario: 实现一个 UI 组件
- **WHEN** 任意模块实现一个 UI 组件
- **THEN** 该组件 SHALL 复用 venire_design_system 等公共包组件，并引用 venire.DESIGN 的 token 点路径，而非在业务侧手搓等价控件或硬编码视觉数值

#### Scenario: 模块需要视觉覆盖
- **WHEN** 一个模块需要不同于根契约的视觉表达
- **THEN** 模块级 `.design` SHALL 与代码同仓、以 `extends` 继承根契约、只覆盖必要的 token/component；SHALL NOT 跨 submodule 边界依赖根文件路径

#### Scenario: 视觉契约变更
- **WHEN** 一次变更被归类为 VISUAL
- **THEN** Agent SHALL 先用 design skill 的 VERIFY 报告差异，仅在用户明确要求时才更新 `.design`，并遵守 locked 路径与 SemVer

### Requirement: 跨框架迁移完整性检查标准
跨框架迁移 SHALL 以规格与证据为准，不以旧框架组件树为目标；对任一主要页面，规格 SHALL 能独立回答内容、布局、状态、进出条件、操作、结果、动画、形状变化、尺寸适配与验证方式；缺失项 SHALL 显式标为未知，不得默认删除。

#### Scenario: 迁移一个页面
- **WHEN** 另一个 Agent 在没有旧框架源码的情况下迁移一个页面
- **THEN** 该 Agent SHALL 仅凭 OpenSpec Requirement、稳定 ID（openspec/ids.yaml）与 venire.DESIGN 点路径即可重建该页面的行为与视觉；若仍需阅读旧框架源码才能确定关键行为，该页面规格 SHALL 被标记为不完整

#### Scenario: 迁移验收
- **WHEN** 一次迁移完成并申报验收
- **THEN** 系统 SHALL 同时满足行为规格、桥接契约与 UI/比例门禁三层验证（ADR-0006），并具备成对真实截图证据；仅有静态外观 SHALL NOT 通过验收

#### Scenario: 遇到无法确认的行为
- **WHEN** 规格无法确认某关键行为
- **THEN** Agent SHALL 明确报告该未知项并保留原有约束，不得因迁移而静默删除该功能或行为
