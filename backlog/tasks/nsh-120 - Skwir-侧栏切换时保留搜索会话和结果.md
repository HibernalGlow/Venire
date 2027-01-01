---
id: NSH-120
title: Skwir 侧栏切换时保留搜索会话和结果
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-31T21:08:40Z'
updated_date: '2026-12-31T21:15:52Z'
field_updated_at:
  content: '2026-12-31T21:15:52.097Z'
labels: []
dependencies: []
type: bug
ordinal: 119000
workflow_history:
  - at: '2026-12-31T21:08:40Z'
    status: In Progress
  - at: '2026-12-31T21:15:52Z'
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
遵循 navigation 顶层工作区保活。Rossi 侧栏离开 Skwir 后再返回时复用同一浏览器，保留进行中搜索、已完成结果与目录，不重复导航。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 侧栏和工作区往返不重建 Skwir，停用时释放实例
- [x] #2 隐藏期间隔离输入和页面操作，原生目录事件及备用浏览器初始化不覆盖搜索
- [ ] #3 隔离图形环境验证原生搜索中切走、结果返回和键盘焦点
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2027-01-01 · AppWorkspacePages 将 Skwir 放到按首次访问挂载的独立分支。离开侧栏时保留浏览器及后台请求，挂起原生视图并屏蔽输入、阅读器和页面滚动事件。仅在进入备用浏览器时读取默认目录，原生位置变化不再回写成导航命令。复用 Skwir 内部搜索会话，无新增结果副本。后台 Bun 专测 6 项、原有纯逻辑 76 项、Rust 原生适配库单测 3 项通过。模拟侧栏往返 100 次保留筛选结果，只发起一次根目录和一次目录读取。App 入口类型错误从 104 降为 103，修正了 Skwir 滚动事件缺少 zoomScale 的问题。尚未验证原生窗口、搜索键盘焦点及截图，第 3 项待验收。
<!-- SECTION:NOTES:END -->
