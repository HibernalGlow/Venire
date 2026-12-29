---
id: NSH-69
title: nsh-m3 升级评估与落地（0.3.3 → 0.4.1）及组件映射增量同步
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - nsh
  - nsh-m3
  - design-system
  - m3e
  - p1
dependencies:
  - NSH-36
  - NSH-68
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
当前 `nsh/workbench/nsh.json` 锁定 `nsh-m3 0.3.3`，而上游 `H2Sxxa/nsh-m3` 已发布 `v0.4.1`（2026-12-28，面向 NSH 0.11.1），补充或演进了 `FabMenu`、`SideSheet`、`Carousel`、`SearchAppBar`、`RefreshIndicator`、35 种 Material Shape、动态配色与减少动效等能力。

本任务负责核实并落地 `nsh-m3 0.3.3 → 0.4.1` 升级：
1. 对照本仓 `nsh 0.11.1` 运行时，验证 `nsh-m3 0.4.1` 兼容性、新增组件清单及与 `0.3.3` 的 Breaking Changes。
2. 更新 `nsh/workbench/nsh.json` 与 `nsh.lock`，修复受影响的薄适配层，并回收已由 `0.4.1` 原生提供的手搓包装（如 `FabMenu`、`SideSheet`、`RefreshIndicator` 等）。
3. 同步更新 `backlog/decisions/nsh-m3-vanilla-design-system.md` 与 `nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`。
4. 明确 `nsh-ui` / `nsh-design` 仅作缺口按需补充（不混用默认视觉风格），排除依赖 NSH 0.10.0 的 `ely-nsh-ui`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 核实 `nsh-m3 0.4.1` 在 `nsh 0.11.1` 下的 `.d.ts` 与 Rust 源码变更，产出 `0.3.3 → 0.4.1` 差异与新增组件核对表
- [ ] #2 完成 `nsh/workbench/nsh.json` 与 `nsh.lock` 升级，全仓 `nsh check --offline` 零报错且既有测试通过
- [ ] #3 同步更新 `backlog/decisions/nsh-m3-vanilla-design-system.md` 与 AST 映射文档，标注已可直接替换的组件（`FabMenu` / `SideSheet` / `Carousel` / `SearchAppBar` / `RefreshIndicator` 等）
- [ ] #4 不破坏现有 Flutter 基线及 `App.tsx <= 600` 行红线
<!-- AC:END -->
