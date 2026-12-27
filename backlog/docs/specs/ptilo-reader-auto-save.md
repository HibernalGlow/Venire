---
id: doc-10
title: "spec: ptilo-reader-auto-save"
---
# ptilo-reader-auto-save Specification

## Purpose
定义 Ptilo Reader 的站点级边看边存行为及其下载恢复路径。

## Requirements

### Requirement: Reader 成功接管后按站点设置自动保存
Ptilo SHALL 在 Reader 成功接管作品后读取该作品 source ID 对应的边看边存开关。开关开启时，作品 SHALL 加入现有持久化下载队列；开关关闭或 Reader 移交失败时 SHALL 不触发自动保存。

#### Scenario: X 或 Telegram 开启边看边存
- **WHEN** 用户将 X 或 Telegram 作品成功移交给 Reader，且对应 source ID 的开关已开启
- **THEN** 作品 SHALL 加入下载中心管理的持久化下载任务，同时 Reader 保持可立即阅读

#### Scenario: 其他已注册站点开启边看边存
- **WHEN** 用户将任一已注册站点作品成功移交给 Reader，且该站点开关已开启
- **THEN** 系统 SHALL 使用该作品的 source ID 读取开关并加入下载任务，不依赖 X 或 Telegram 专属判断

#### Scenario: Reader 移交失败或开关关闭
- **WHEN** Reader 未成功接管作品，或对应站点开关关闭
- **THEN** 系统 SHALL 不因本次移交新增自动下载任务

### Requirement: Reader 优先读取已下载媒体
Ptilo SHALL 在在线加载媒体前查询该来源作品的已下载文件；若存在可用文件 SHALL 直接使用本地文件。无可用文件时 SHALL 保留在线阅读路径。

#### Scenario: 媒体已有下载文件
- **WHEN** Reader 请求的来源媒体存在有效下载文件
- **THEN** Reader SHALL 使用该本地文件

#### Scenario: 媒体尚未下载
- **WHEN** Reader 请求的媒体没有有效下载文件
- **THEN** Reader SHALL 继续在线加载，且边看边存开启时下载可在后台执行

### Requirement: 未完成下载任务可恢复并集中管理
自动保存任务 SHALL 进入现有下载中心。应用启动后，未完成任务 SHALL 从持久化队列恢复执行，用户 SHALL 可在下载中心查看和控制任务。

#### Scenario: 应用重启后存在未完成任务
- **WHEN** 启动时下载中心载入 queued 或 downloading 任务
- **THEN** 系统 SHALL 使用来源已有的重试或续传路径恢复任务

#### Scenario: 管理跨站点任务
- **WHEN** 用户打开下载中心
- **THEN** X 与 Telegram 自动保存任务 SHALL 与其他 Ptilo 下载任务一起显示并可暂停、恢复、重试或取消
