---
id: NSH-8
title: '[Group C] PtiloTopBar + VenireEnergyHeaderHorizon + OverlapBadge'
status: Done
assignee:
  - '@group-c'
created_date: '2026-12-27T13:14:57Z'
labels:
  - group-c
  - verified
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/chrome/
  - nsh/workbench/TopBarShowcase.tsx
priority: medium
ordinal: 8000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（REAL_ENERGY_VERIFIED）。已通过真实导入 venire_design_system 基线验证与 TopBarShowcase.test.tsx。
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
已于 ptilo_batch1_ledger.md 记录为 REAL_ENERGY_VERIFIED（1440x440 PingFang SC，TopBarShowcase.test.tsx 1/1 通过）。
<!-- SECTION:FINAL_SUMMARY:END -->

## Progress Notes

- 2026-12-28 23:51（R19｜`[V28-CORE-NSH8-TOPBAR-R19]`）：
  - **组件审计（3 文件全量核对 + `grep_search`）**：
    - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`：已完整复用 `nsh-m3@0.3.3` 的 `Badge`（`PtiloBubbleSlotPill` 使用 `containerColor="secondaryContainer"` / `contentColor="onSecondaryContainer"`）、`Button`、`ButtonGroup`（`variant="connected"` 连续 `shaped` 分段）、`Chip`、`Divider`、`Icon`、`IconButton`、`Menu`、`MenuItem` 及 `nsh-m3/icons/rounded` 图标；正则扫描 `<svg|numberOfLines|#5D7A44|#ACD28B|#6B8E42|#[0-9a-f]{3,8}` 命中 **0**，全部色值源自 `resolveChromePalette`。
    - `nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`：Canvas 光晕地平线装饰器，正则扫描命中 **0**，色值源自 `VENIRE_ENERGY_SPECTRUM`。
    - `nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx`：Canvas 4 层几何 `1+1=3` 徽章（非通用 M3 计数 Badge，按领域特例保留），正则扫描 `<svg|numberOfLines` 及硬编码绿色命中 **0**；人工通读确认 2 处刻意光学默认值（L36 `foregroundColor ?? "#FFFFFF"` 与玻璃高光边 `rgba(255,255,255,0.42/0.04)`），色系源自 `VENIRE_ENERGY_FAMILIES`。
  - **Showcase 断言加固**：`nsh/workbench/TopBarShowcase.test.tsx` 补充全屏工作区分段断言（`Ptilo`、`BooruFlow`、`Unified`）及按 `r`/`d` 切换与复位后的状态断言（`榜单`/`BooruFlow`/`发现`/`Ptilo`）。
  - **环境状态**：`zeron status`（exit `0`）显示 `Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`。沙盒复跑 `nsh test --offline` 受 `cargo metadata` 缺失阻塞（详见 R19 handoff）。
  - 已新增只追加 handoff：`nsh/migration/handoffs/20261228-2352_group-c-to-coordinator_nsh8-topbar-r19.md`。

