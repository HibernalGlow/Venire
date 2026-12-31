---
id: NSH-106
title: Skwir 双击压缩包阅读、Reader 输入隔离和侧栏入口
status: In Progress
assignee: ['@coordinator']
created_date: '2026-12-31 17:06'
labels: [reader, skwir, gpui]
priority: high
dependencies: []
ordinal: 106000
---

## Description

GPUI 下本地书复用 Wulfperl 来源与 ReaderCore 分页。打开 Reader 时暂停底层文件视图的命中与交互，保留返回上下文。移除详情侧栏居中展开按钮，普通工作区在顶栏恢复详情。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 双击 ZIP/CBZ 可显示首帧、翻页、退出与续读，坏包允许重试和退出，换书不接收旧页。
- [ ] #2 Reader 期间右键、长按、拖动不触发 Skwir 菜单或文件拖出，退出恢复原浏览器。
- [ ] #3 Reader 无侧栏展开悬浮按钮，普通工作区可从顶栏重新展开。
<!-- AC:END -->

## Verification

2026-12-31 复核既有日志，授权的 40 页 ZIP 从阅读器入口可显示前两页，关闭后续读第二页并回翻。另有两页测试包及坏包重试记录。未核实浏览器真实双击事件、右键长按与拖拽隔离、关闭后的选择和顶栏交互。遵守后台测试限制，未在用户桌面启动图形宿主。
