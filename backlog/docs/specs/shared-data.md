---
id: doc-12
title: "spec: shared-data"
---
# shared-data Specification

## Purpose
定义 Venire 的共享数据根（Freya）契约：数据位置、项目隔离与偏好数据后端。只描述跨模块的共享数据规则；具体业务数据的字段与读写逻辑归各模块规格。

## Requirements

### Requirement: Freya 共享数据根单一真源
系统 SHALL 使用一个名为 `.freya` 的共享数据根作为跨模块数据位置的单一真源，并在 `projects/` 下为 venire、rossi、ptilo 建立平级且彼此隔离的项目目录；SHALL NOT 把任一项目目录嵌套归属到另一项目之下。

#### Scenario: 解析宿主根目录
- **WHEN** 应用需要解析 Freya 宿主根目录
- **THEN** 系统 SHALL 按平台规则解析（Windows `%USERPROFILE%`、macOS/Linux `$HOME`、Android `/storage/emulated/0`、iOS App Group），并据数据布局版本定位 `.freya`

#### Scenario: 跨项目数据隔离
- **WHEN** venire、rossi、ptilo 各自读写数据
- **THEN** 三者 SHALL 位于 `projects/` 下的平级目录，各自拥有独立的 schema/data 版本，且彼此数据 SHALL NOT 嵌套或互相覆盖

#### Scenario: 共享模型与业务数据分离
- **WHEN** 存放跨模块共享的模型与下载数据
- **THEN** 系统 SHALL 将其放入共享区（shared_models / shared_downloads），与项目私有数据分离

### Requirement: 安装偏好数据后端与数据隔离
系统 SHALL 在启动阶段安装 Freya 偏好数据后端，并注册 Venire 自身；页面与组件 SHALL NOT 各自另建偏好存储。

#### Scenario: 应用启动安装偏好后端
- **WHEN** 统一外壳启动
- **THEN** 系统 SHALL 调用安装偏好后端（registerVenire: true），使各模块经同一后端读写偏好数据

#### Scenario: 偏好数据归属
- **WHEN** 一个模块读写偏好
- **THEN** 偏好 SHALL 经共享后端落盘到 Freya 对应项目目录，且 SHALL NOT 污染其他项目的数据域
