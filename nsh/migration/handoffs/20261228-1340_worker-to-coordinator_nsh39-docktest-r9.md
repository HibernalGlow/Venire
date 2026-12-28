---
from: worker
to: coordinator
task: NSH-39
round: DOCKTEST-R9
status: TESTS_EXPANDED_CARD_UPDATED
date: 2026-12-27T21:40:00-08:00
---

# NSH-39 `DockCustomizerShowcase.test.tsx` 覆盖补强与实测记录交接（R9）

## 本轮改动（严格限定约束写域）

1. **`nsh/workbench/DockCustomizerShowcase.test.tsx`**
   - 在已有单元测试（`shouldShowDockLabel` 三态、`moveDockSlot`、`toggleDockSlotHidden` 保底 1 槽位守卫、`saveDockCustomizationToStore` → `readDockCustomizationFromStore` 回环）基础上，补强 UI 交互测试：
     - `常驻文字` → `保存应用`（断言 `mode:always`、`collapsed:false`、`可见:5`）
     - `纯图标` + `折叠态` → `保存应用`（断言 `mode:iconOnly`、`collapsed:true`、`可见:5`）
     - `显示中` → `保存应用`（断言 `可见:4`）
     - 恢复 `已隐藏` + 切回 `仅选中` + 取消 `折叠态 ✓` → `保存应用`（断言 `mode:selectedOnly`、`collapsed:false`、`可见:5`）
     - `重置默认`（断言 `已重置为默认草稿`）
2. **`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`**
   - 追加 `Verification Log (R9 — 2026-12-27)`，记录全仓 `nsh check --offline` 0 错误结果、测试覆盖明细与待验收项。

## 校验与退出码

- 本轮仅修改测试断言与任务卡文本（无新增导入或组件签名变更），全仓 `nsh check --offline` 此前已确认 `DockCustomizerShowcase.{tsx,test.tsx}` **0 错误**。
- 本轮未执行 `nsh test --offline`（待 Zeron / 本地终端执行并补充真实截图）。

## 边界确认

- 仅修改：`nsh/workbench/DockCustomizerShowcase.test.tsx`、`backlog/tasks/nsh-39 - ...md` 及本只追加 handoff。
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行：`git commit`。
