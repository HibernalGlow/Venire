# Proposal

## Why

下载中心的统一落盘操作缺少可见结果，Android SAF 选择后也没有可靠的成功或失败反馈，用户难以确认目录是否生效。下载中心的布局动作藏在手机端的更多菜单中，独立视图与其他作品页的操作不一致。

## What Changes

- 修复 Android SAF 授权完成、取消和失败后的状态反馈，并在确认读写持久授权后注册目录。
- 开启统一落盘时自动准备 `Download/Freya/ptilo`，检查写入和改名能力，复用或注册可迁移的文件系统路径，保留用户已选的活动目录。
- 在 Android 共享存储不支持文件锁时提供跨进程互斥，确保下载根和统一落盘设置可持久化。
- 缺少可用目标时，迁移向导先检查公共目录。无法直接访问时说明权限要求，预检失败或没有文件时禁用执行按钮。
- 下载中心把现有布局按钮放入顶部工作区，直接复用留存页的瀑布流和信息流，移除下载专用的三态切换和重复卡片。
- 优化移动端下载设置的操作反馈与布局。

## Capabilities

### New Capabilities
- `ptilo-download-center-feed`: 下载中心在顶部工作区切换标准瀑布流和信息流。
- `ptilo-download-storage-controls`: Android 下载设置反馈 SAF 授权结果并支持创建公共统一下载目录。

### Modified Capabilities
- None.

## Impact

涉及 `core/freya_download_core/`、`vendor/ptilo/flutter/lib/features/downloads/`、`flutter/packages/venire_settings_kit/`、Android `FreyaStorageBridge.kt`、统一应用 Gradle 依赖追踪及相关测试。变更分类为 `FEATURE`、`BEHAVIOR`、`VISUAL`、`BUGFIX`。

## Out of Scope

不改变 Rust 下载任务调度、文件命名模板、下载迁移语义或其他模块的下载中心。
