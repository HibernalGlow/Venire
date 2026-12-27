# Spec Delta

## Purpose

让用户把 Telegram 全局消息查询或频道、论坛会话内消息查询保留为工作区气泡，并可在之后重新打开同一搜索范围。气泡只保存重新发起搜索所需的条件。

## ADDED Requirements

### Requirement: Telegram 搜索可保存为气泡

系统 SHALL 允许用户将非空的全局消息搜索或频道、论坛会话内消息搜索保存为独立工作区气泡。相同作用范围和查询条件 SHALL 聚焦已有气泡，避免重复创建。

#### Scenario: 保存全局消息搜索
- **WHEN** 用户在全局消息搜索中保存非空查询
- **THEN** 系统 SHALL 创建或聚焦一个记录该查询的 Telegram 搜索气泡

#### Scenario: 保存频道内搜索
- **WHEN** 用户在频道内搜索中保存非空查询
- **THEN** 系统 SHALL 创建或聚焦一个同时记录查询与频道标识的 Telegram 搜索气泡

#### Scenario: 保存论坛会话内搜索
- **WHEN** 用户在论坛会话内搜索中保存非空查询
- **THEN** 系统 SHALL 创建或聚焦一个同时记录查询与论坛会话标识的 Telegram 搜索气泡

### Requirement: Telegram 搜索气泡恢复

系统 SHALL 在打开搜索气泡时，按其保存的作用范围和查询条件重新向 Telegram 发起搜索，并使用现有授权与错误处理流程。气泡持久化数据 SHALL NOT 包含消息正文、媒体内容或 Telegram 凭据。

#### Scenario: 重新打开全局搜索
- **WHEN** 用户打开一个全局 Telegram 搜索气泡
- **THEN** 系统 SHALL 在全局消息范围重新查询保存的搜索词并显示结果

#### Scenario: 重新打开频道搜索
- **WHEN** 用户打开一个频道 Telegram 搜索气泡
- **THEN** 系统 SHALL 定位保存的频道并在该频道内重新查询保存的搜索词

#### Scenario: 重新打开论坛会话搜索
- **WHEN** 用户打开一个论坛会话 Telegram 搜索气泡
- **THEN** 系统 SHALL 定位保存的论坛会话并在其中重新查询保存的搜索词

#### Scenario: 气泡恢复时授权不可用
- **WHEN** 用户打开搜索气泡且 Telegram 授权已失效
- **THEN** 系统 SHALL 显示现有重新授权流程，授权成功后 SHALL 恢复该气泡保存的搜索范围和查询
