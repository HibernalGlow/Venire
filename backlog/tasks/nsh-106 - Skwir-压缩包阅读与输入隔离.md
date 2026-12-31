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
- [ ] #4 从 Skwir 本地书、Rossi 漫画或 Ptilo 详情进入 Reader，在恢复进度和阅读期间双向拖动窗口越过 760 像素断点。阅读视口跟随窗口，原会话、页码和缩放保持，退出后工作区按最新尺寸布局。
<!-- AC:END -->

## Verification

2026-12-31 复核既有日志，授权的 40 页 ZIP 从阅读器入口可显示前两页，关闭后续读第二页并回翻。另有两页测试包及坏包重试记录。未核实浏览器真实双击事件、右键长按与拖拽隔离、关闭后的选择和顶栏交互。遵守后台测试限制，未在用户桌面启动图形宿主。

2026-12-31 尺寸回归。详情容器将尺寸绑定与 Reader 启动状态分开。Reader 打开期间工作区保留原布局，最后一个阅读层关闭时应用最新有效尺寸。后台 `tools/nsh/rossi_resize.test.ts` 调用实际 Reader 宿主组件并模拟存储和框架生命周期，覆盖恢复中取消、迟到响应、重复释放和跨断点往返。模拟原生会话在每个方向各打开一次，调整期间关闭零次，页索引保持 11。真实窗口拖动、缩放和 GPU 画面连续性仍需隔离图形环境验收。
