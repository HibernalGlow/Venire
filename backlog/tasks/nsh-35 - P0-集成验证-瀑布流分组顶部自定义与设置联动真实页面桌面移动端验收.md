---
id: NSH-35
title: '[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收'
status: To Do
assignee:
  - '@unassigned'
created_date: '2026-12-28T01:25:00Z'
labels:
  - p0
  - integration
  - verification
  - desktop-mobile
milestone: m-1
dependencies:
  - NSH-14
  - NSH-33
  - NSH-34
  - NSH-13
  - NSH-32
references:
  - nsh/workbench/App.tsx
  - nsh/workbench/src/freyaSharedStore.ts
  - nsh/workbench/src/ptiloBackend.ts
  - nsh/migration/tools/compare_parity.py
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png
priority: high
ordinal: 35000
workflow_history:
  - at: '2026-12-28T01:25:00Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户 P0 优先级第 ⑤ 项：在 P0 基础组件（① 多列瀑布流与卡片布局、② Connected Group、③ 顶部自定义区域、④ 设置组件与读写联动）落地后，于真实页面 `nsh/workbench/App.tsx` 组合跑通并做桌面/移动端集成验证，避免仅盘点或孤立展示。

`nsh/workbench/App.tsx` 为集成热点，只由单一 owner 串行合入，避免并行冲突；不改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx` 或生成器，不提交。独立 harness 产物按任务/轮次隔离，参考图不算验收。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在真实 `nsh/workbench/App.tsx` 组合接入多列瀑布流与卡片布局、Connected Group、顶部自定义区域与设置组件，确认共享 `~/.freya/` 单一真源读写（无第二套配置）
- [ ] #2 验证设置「保存 → 立即生效 → 重启恢复」闭环与顶部自定义变更后 `PtiloTopBar` 即时重渲染
- [ ] #3 离线执行 `nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos`，回报全部命令与退出码
- [ ] #4 采集真实 Flutter 与 NSH 桌面 `1920×1209`、移动 `585×1209` 同主题同状态截图，用 `nsh/migration/tools/compare_parity.py` 生成四联图，记录 MAE / Match(<=12) 与差异；目标 `Match(<=12px) >= 95%`，缺证据不得标为 `VERIFIED`，写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
