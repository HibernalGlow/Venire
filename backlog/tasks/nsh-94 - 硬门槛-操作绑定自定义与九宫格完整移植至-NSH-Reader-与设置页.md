---
id: NSH-94
title: '[硬门槛] 操作绑定自定义与九宫格完整移植至 NSH Reader 与设置页'
status: In Progress
assignee:
  - '@v29-r223-neon-nsh94'
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - reader
  - operation-binding
  - nine-grid
  - hard-gate
milestone: m-2
dependencies:
  - NSH-91
references:
  - vendor/rossi/rust/wulfperl/src/operation_binding/mod.rs
  - nsh/workbench/ext/venire-reader/src/lib.rs
  - nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx
  - nsh/migration/handoffs/20261231-0348_worker-to-coordinator_v29-r223-nsh94-operation-binding.md
priority: high
ordinal: 94000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 用户明确指定操作绑定自定义与九宫格为退役 Rossi 独立版硬门槛。
  - at: '2026-12-31T03:48:00Z'
    status: In Progress
    note: '[V29-R223-NEON-NSH94] 修复 bindings.rs 阅读方向解析/轮盘激活查询并补全单测；打通 OperationBinding 原生桥接、RossiNativeReader 九宫格/键鼠/滚轮/右键轮盘派发、RossiRadialMenuOverlay 细粒度响应式条件渲染及主题色修复；NSH macOS 桌面/移动端无头交互测试与四联图通过；venire-reader cargo test 受并行任务外部文件 vendor/rossi/rust/reader_engine/src/tile_plan.rs:511 (Rust 2024 保留字 gen) 阻塞，暂不标 VERIFIED。'
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
复用既有纯 Rust `wulfperl::operation_binding` 与 `operation_binding_core`（零重复实现）：
- 在 `venire-reader` 新增 `src/bindings.rs` 注册 `OperationBinding` NSHM 模块（动作目录、Neo 默认/左右手预设、3×3 九宫格坐标归一化、输入解析与翻页方向映射、同上下文冲突检出、JSON 绑定包验证与迁移、轮盘布局与命中）；
- 在 `reader-kit/src/rossi/` 新增 `rossi_operation_binding.ts` 与 `RossiRadialMenuOverlay.tsx`，接入 `RossiNativeReader.tsx` 点击/按键/滚轮分派与九宫格热区可视化预览；
- 在 `venire-ui/src/components/settings/` 新增 `RossiNineGridEditor.tsx` 与 `RossiOperationBindingEditor.tsx`，挂载至 `PtiloSettingsPage`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `venire-reader` Rust 单测覆盖九宫格 9 格边界、左右开方向翻页、同上下文冲突检出、JSON 导入导出往返、轮盘命中。（已补全 `bindings.rs` 修复与 6 项单测；因外部未跟踪文件 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 触发 Rust 2024 `gen` 保留字编译错误，待该外部文件修复后重跑验证）
- [x] #2 `RossiNativeReader` 运行时接入九宫格、键盘快捷键、滚轮与轮盘叠加层。
- [x] #3 `RossiNineGridEditor` 与 `RossiOperationBindingEditor` 挂载至设置页并支持冲突阻断、预设切换与导入导出。
- [ ] #4 真机交互截图与键鼠/触摸手势实测通过。（已完成 macOS NSH 桌面 `1920x1209` 与移动端 `585x1209` 无头交互测试及四联对比图，待真机实测与全量设置页像素对齐）
<!-- AC:END -->

## 2026-12-31 联调记录

操作编辑器从 Rossi 原库读取绑定，保存时保留上下文、轮盘、未知字段及同步配置。已测九宫格右中区域从 2/47 到 3/47，反转滚轮与默认绑定回退有单测。待补实体触屏和完整宿主新版本复测。

## 滚轮翻页限速（2026-12-31）

- 绑定解析出上一页或下一页时，按阅读会话累计触控板位移。默认累计 24 点触发一次，同向间隔 280 毫秒，反向间隔 120 毫秒。停顿 90 毫秒后清空累计，连续惯性余波不能在间隔结束后补翻。鼠标按行上报，一次事件至多翻一页，沿用相同间隔。
- 在「设置 → 阅读器与操作 → 滚轮翻页」可调整同向间隔（80–1000 毫秒）、反向间隔（40–500 毫秒）和触控板阈值（4–120 点），可恢复默认值。点「保存绑定」成功后生效，重新打开书籍时使用已保存的全局值。滚轮缩放、未命中的绑定、键盘与九宫格不消耗翻页冷却。
- 无界面回归已覆盖默认绑定解析、连续 100 条输入从第 3 页翻到第 4 页、长惯性尾流、反向、切书隔离和临时数据库跨进程保存。实体鼠标与触控板手感及设置截图待隔离环境验收。

## 2027-01-02 (R244BD) 保存顺序缺陷修复

- 修复 `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` 中 `mark_saved` 早于 `mutateBookshelf("rossi.bindings", ...)` 导致写入失败时 Crux 误标 `dirty = false` 的缺陷：抽出 `nsh/packages/reader-kit/src/rossi/rossi_binding_save.ts`（`61` 行），严格执行 `冲突门禁 → persist → mark_saved → publishActiveBindings`。
- `/opt/homebrew/bin/bun test nsh/workbench/src/rossiContract.test.ts` — `12 pass, 0 fail, 57 expect() calls`（exit `0`），新增 3 项保存顺序/冲突阻断/失败不确认单测。
- 磁盘 `/System/Volumes/Data` 仅剩 `4.1Gi`（100%），本轮未重跑 Cargo/NSH 构建，任务保持 `In Progress`（未标 `VERIFIED`）。交接见 `nsh/migration/handoffs/20270102-r244bd_hel-to-coordinator_nsh94-save-ordering-fix.md`。
