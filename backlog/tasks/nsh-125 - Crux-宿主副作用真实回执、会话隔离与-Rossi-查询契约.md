---
id: NSH-125
title: Crux 宿主副作用真实回执、会话隔离与 Rossi 查询契约
status: In Progress
assignee: []
created_date: '2027-01-02T04:09:36Z'
labels: []
dependencies: []
ordinal: 124000
workflow_history:
  - at: '2027-01-02T04:09:36Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
延续 NSH-124，避免无条件成功和重复 I/O，收窄运行时锁。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Rossi 同步及备份由单一执行路径完成，真实结果回填 Crux，失败可观察
- [ ] #2 三类会话共用注册表，释放后忽略晚到事件，序列化与 I/O 不占全局锁
- [ ] #3 Rossi 查询契约由 Rust 生成并接入 TS，兼容订阅有回归测试
- [ ] #4 更新架构规则及无界面验证记录
<!-- AC:END -->
