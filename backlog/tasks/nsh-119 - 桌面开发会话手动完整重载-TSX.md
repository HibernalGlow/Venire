---
id: NSH-119
title: 桌面开发会话手动完整重载 TSX
status: In Progress
assignee: []
created_date: '2026-12-31T20:29:31Z'
updated_date: '2026-12-31T20:44:25Z'
field_updated_at:
  content: '2026-12-31T20:44:25.913Z'
labels: []
dependencies: []
ordinal: 118000
workflow_history:
  - at: '2026-12-31T20:29:31Z'
    status: In Progress
  - at: '2026-12-31T20:44:25Z'
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
开发时显示更新后仍可能保留旧闭包或旧模块。用户需要在调试设置主动从磁盘加载最新界面。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 桌面开发设置可搜索重载，操作前说明临时状态影响，发布版隐藏。
- [x] #2 仅在当前启动器确认请求后重开同一入口，普通退出及启动错误不重试。
- [ ] #3 无界面验证启动器及按钮分支，隔离桌面验证真实更新。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
开发工具功能。task nsh 的桌面启动器为每次会话创建独立目录，DevLauncher 只在当前目录创建一次重开请求。设置中的「重新加载 TSX」和 ⇧⌘R / Ctrl+Shift+R 共用确认流程。退出后沿用原目标和入口，自定义 GPUI 复用已编译二进制。普通退出、失败或取消都不重开。直接 nsh dev 沿用宿主的普通重载键。
无界面验证通过。venire-state-nshm 的 18 项 Rust 单测，tools/nsh/dev_reload.test.ts 的 4 项 Bun 测试，tools/nsh/test_target.sh 的启动器替身回归。临时项目用真实 nsh build 连续打两包，中途只改被导入的 TSX，第二包不含旧文本，字节码已变化。设置入口 SettingsBentoCapture.tsx 打包通过，工作台类型诊断在移除本次改动前后逐行一致。App.tsx 初次打包成功，随后并行新增的 Rossi 设置引用了 nsh-m3 未导出的图标，整包复测受阻。未运行 GUI，尚待隔离桌面核对快捷键、确认框、重开和结果。
<!-- SECTION:NOTES:END -->
