---
id: NSH-68
title: 全局动效系统优化（复用 nsh-m3 0.3.3 Expressive Motion 曲线与弹簧）
status: To Do
assignee: []
created_date: '2026-12-28 19:36'
updated_date: '2026-12-28 19:36'
labels:
  - nsh
  - motion
  - m3e
  - nsh-m3
  - p1
dependencies:
  - NSH-36
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
参考 **`nsh-m3 0.3.3`** 已提供的 Material 3 Expressive Motion 原语、弹簧参数与缓动曲线，统一优化 Venire NSH 全局动效（严禁各页面各写一套零散魔法时长/曲线）：

1. 梳理 `nsh-m3 0.3.3` 现有 Motion token / helper / spring API，对齐 `nsh/packages/venire-ui/src/components/expressive/` 中的统一动效桥梁。
2. 统一覆盖关键交互：详情侧栏展开/收起与 4 形态切换、全局轮播切换、工作区气泡展开/选中、瀑布流卡片按压/入场、弹窗/抽屉/底栏指示器、返回手势过渡。
3. 严格支持 `reducedMotion` 无障碍降级（瞬间落位或柔和淡入），并保证动效仅驱动视觉瞬态、不跨 FFI。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 完成 `nsh-m3 0.3.3` Motion API 清单与 Venire 动效桥梁对齐（无重复手搓平行曲线库）。
- [x] #2 至少在详情侧栏切换、全局轮播、气泡展开与弹窗/抽屉四处接入统一 Motion token 并编写 `reducedMotion` 单测（待宿主补跑）。
- [ ] #3 `nsh check --offline` 零报错，动效 keyframe filmstrip / 单测留证（阻塞：当前沙箱未开放 `nsh` CLI / `~/.nsh`，Zeron IPC 未监听）。
<!-- AC:END -->
