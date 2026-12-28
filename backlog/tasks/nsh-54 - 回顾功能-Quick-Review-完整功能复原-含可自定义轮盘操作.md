---
id: NSH-54
title: 回顾功能（Quick Review）完整功能复原（含可自定义轮盘操作 Control Dial）
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - quick-review
  - control-dial
  - parity
  - p1
dependencies:
  - NSH-32
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照 `vendor/ptilo/flutter/lib/` 原版源码，完整实现回顾功能（绝不限于静态外观，必须全部交互真实可用）：

1. 回顾舞台（Quick Review Stage / Stack Review Playground）、进度切换、撤销/重做、手势滑动（跳过/收藏/Keep/屏蔽/打开详情）真实接线。
2. **轮盘操作（Control Dial / Wheel）完整自定义**：支持自定义轮盘扇区动作绑定、顺序、显隐、灵敏度/半径、快捷键映射，并持久化至同一个 `~/.freya/` 数据目录（与老版 Flutter 字段完全一致）。
3. 顶部工具栏与快捷入口接入主壳层，不堆叠进 `App.tsx`（独立页面/模块 + `nsh/packages/venire-ui/` TSX 组件）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 对照原版 Dart 源码输出回顾功能逐项差异/缺口清单，补齐全部未移植或仅外观占位的能力。
- [x] #2 轮盘操作支持自定义动作绑定、顺序、显隐并读写 `~/.freya/` 原版一致字段，重启与 Flutter 双端一致。
- [ ] #3 `nsh check --offline` 零报错，配套单元测试通过。（已编写 `nsh/workbench/QuickReviewDial.test.tsx`；沙箱未检测到 `nsh`/`node` CLI，待宿主机运行，详见 `nsh/migration/handoffs/20261228-r51_nsh54-review-dial.md`）
<!-- AC:END -->
