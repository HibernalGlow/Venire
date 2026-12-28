---
id: NSH-35
title: '[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收'
status: In Progress
assignee:
  - '@group-integration'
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
  - at: '2026-12-28T00:08:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户 P0 优先级第 ⑤ 项：在 P0 基础组件（① 多列瀑布流与卡片布局、② Connected Group、③ 顶部自定义区域、④ 设置组件与读写联动）落地后，于真实页面 `nsh/workbench/App.tsx` 组合跑通并做桌面/移动端集成验证，避免仅盘点或孤立展示。

`nsh/workbench/App.tsx` 为集成热点，只由单一 owner 串行合入，避免并行冲突；不改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx` 或生成器，不提交。独立 harness 产物按任务/轮次隔离，参考图不算验收。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-28 00:08（R22｜`[V28-CORE-NSH35-INTEG-R22]`）：
  - 完成五大集成模块（`discover/`+`cards/`、`chrome/ConnectedButtonGroup.tsx`、`chrome/PtiloTopBar.tsx`、`settings/`、`detail/`+`detail_real/`）导出签名与动态主题契约盘点（未改动 `App.tsx`）。
  - **关键一致/差异发现**：
    - `calm_m3e` 模式下 `chrome`、`settings`、`detail` 的 `surface`（暗 `#11140E` / 亮 `#F9FAEF`）、`primary`、`onSurface` 完全一致。
    - `energy` 模式下发现跨模块色值漂移：`chrome` 与 `settings` 为纯中性 `#000000` / `#FFFFFF`，而 `detail_tokens.ts` `getDetailScheme(isDark, "energy", "default")` 返回青灰 `#0F1417` / `#F5FAFD`。
    - 主题 props 传入差异：`cards/` 仅收 `colors`/`isDark`（无 `themeMode`）；`settings/PtiloSettingsDynamicStagesPart2/Part3` 仅收 `colors`；`chrome/` 与 `detail_real/` 统一支持 `isDark`/`themeMode`/`palette`。
    - `ConnectedButtonGroup.tsx` 正则扫描命中 1 处 `svg` 为既有守卫检查代码（非内联资产）。
  - 新增无冲突只读契约测试：`nsh/workbench/Nsh35IntegrationContracts.test.tsx`。
  - 新增只追加 handoff：`nsh/migration/handoffs/20261228-0008_group-integration-to-coordinator_nsh35-integ-r22.md`。
  - 保持 `In Progress` / `PARTIAL`（AC #1–#4 待 `App.tsx` 集成与宿主机截图对比）。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在真实 `nsh/workbench/App.tsx` 组合接入多列瀑布流与卡片布局、Connected Group、顶部自定义区域与设置组件，确认共享 `~/.freya/` 单一真源读写（无第二套配置）
- [ ] #2 验证设置「保存 → 立即生效 → 重启恢复」闭环与顶部自定义变更后 `PtiloTopBar` 即时重渲染
- [ ] #3 离线执行 `nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos`，回报全部命令与退出码
- [ ] #4 采集真实 Flutter 与 NSH 桌面 `1920×1209`、移动 `585×1209` 同主题同状态截图，用 `nsh/migration/tools/compare_parity.py` 生成四联图，记录 MAE / Match(<=12) 与差异；目标 `Match(<=12px) >= 95%`，缺证据不得标为 `VERIFIED`，写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
