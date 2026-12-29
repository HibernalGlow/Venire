---
id: NSH-75
title: 非 UI 平台原生服务补齐（相册保存、长时后台下载、SOCKS5 代理与设备信息）
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - nsh
  - platform-services
  - rust-first
  - android
  - desktop
  - p2
dependencies:
  - NSH-42
  - NSH-48
  - NSH-60
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
梳理 Rossi / Ptilo 原 Flutter 插件清单后，多数系统能力已可由 NSH 标准模块覆盖（`nsh/desktop` 窗口/显示器/托盘/openPath、`Notifications`、`Storage`、`Picker`、`nsh/i18n`、`fetch`/WebSocket），但仍有若干非 UI 平台服务存在明确缺口，需通过 Rust / 平台原生模块补齐（不伪装为 UI 组件）：

1. **保存到系统相册（`gal` 等价能力）**：NSH `Photos` 仅用于读取相册，需补齐 Android / iOS / macOS 将图片与视频写入系统相册的原生能力。
2. **长时后台下载与前景服务（`flutter_foreground_task` 等价能力）**：保障移动端批量下载、镜像同步与大归档处理在切后台时不被系统回收。
3. **自定义 SOCKS5 / 直连代理（`flutter_socks_proxy` 等价能力）**：统一沉淀到 Rust 网络层（复用既有 `ptilo-network` / `direct_*` 基础设施），不依赖浏览器默认网络栈。
4. **设备/电池/实时网络状态（`battery_plus`、`device_info_plus`、`connectivity_plus`）**：仅在下载限流、省电策略与诊断日志确实需要时，提供极薄平台查询接口。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 输出 Flutter 非 UI 插件 → NSH 标准模块/自研原生服务对照清单，确认 `window_manager` / `tray_manager` / `shared_preferences` / `file_selector` / `slang` 等已走 NSH 标准模块
- [ ] #2 实现系统相册保存原生接口，支持移动端与桌面端将单张/批量作品导出至系统图库
- [ ] #3 打通移动端长时后台下载保活机制（衔接 `NSH-48` 下载队列）并验证切后台不中断
- [ ] #4 统一 SOCKS5 / 直连代理配置到 Rust 网络层，并补齐按需设备/网络状态查询单测
<!-- AC:END -->
