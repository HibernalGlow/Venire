# Proposal

## Why

阅读器移交后，用户希望立即阅读，同时在后台持久化下载。若应用退出或网络中断，任务应留在下载中心并在下次启动时恢复。X 与 Telegram 是本次重点接入站点。

## What Changes

- 增加按 source ID 配置的边看边存开关，已注册站点可动态显示开关。
- Reader 成功接管媒体后，按站点开关将作品加入现有下载队列。
- 已下载媒体优先从本地文件阅读，未下载媒体保持在线阅读并由下载队列保存。
- 启动时恢复未完成任务，并在下载中心统一管理。

## Capabilities

### New Capabilities
- `ptilo-reader-auto-save`: Ptilo Reader 的按站点自动保存、下载队列恢复和本地文件优先读取。

### Modified Capabilities
- None.

## Impact

影响 Ptilo Reader handoff、下载任务路由、下载设置与恢复测试。沿用现有 Ptilo 持久化下载队列与下载中心。

## Out of Scope

本变更不调整其他 Reader 引擎，不改变站点下载格式，也不批量生成其他 capability。
