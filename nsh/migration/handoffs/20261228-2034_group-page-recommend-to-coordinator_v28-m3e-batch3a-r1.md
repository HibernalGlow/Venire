---
id: 20261228-2034_group-page-recommend-to-coordinator_v28-m3e-batch3a-r1
from: group-page-recommend
to: coordinator
task: V28-M3E-BATCH3A-R1
type: progress
status: ready_for_review
created: 2026-12-28 20:34
---

# [V28-M3E-BATCH3A-R1] 修复 `VenireExpressiveAvatar` `CHECK` 导出报错并新增 `VenireTriCheckbox`

## 1. 完成内容

1. **修复 `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx`**：
   - 原第 17 行 `import { CHECK } from "nsh-m3/icons/rounded";` 在 `nsh-m3@0.3.3` 下触发 `TS2305: Module '"nsh-m3/icons/rounded"' has no exported member 'CHECK'.`（本机工具沙箱无法直接读取 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`）。
   - 采用与 `ConnectedButtonGroup.tsx`、`PtiloRecommendPage.tsx` 一致的零风险方案：以标准 Material `check` SVG 常量 `CHECK_ICON_SVG` 直接传入 `nsh-m3` `<Icon source={CHECK_ICON_SVG} size={Math.round(size() * 0.5)} />`，移除失效命名导入。

2. **新增 `nsh/packages/venire-ui/src/components/expressive/VenireTriCheckbox.tsx`**：
   - 对照 Flutter 真源 `flutter/packages/venire_design_system/lib/src/calm/calm_controls.dart`（`CalmTriCheckbox` / `CalmTriState`）。
   - 导出：`VenireTriState`（`"none" | "include" | "exclude"`）、`nextVenireTriState()`（严格按 `none -> include -> exclude -> none` 循环）、`DEFAULT_VENIRE_TRI_STATE_LABELS`（`忽略 / 包含 / 排除`）、`VenireTriCheckboxLabels`、`VenireTriCheckboxProps`、`VenireTriCheckbox`。
   - **直接复用 `nsh-m3@0.3.3` `<Checkbox>` 与 `<Icon>`**，不平行手搓二态复选框：
     - `none` → `checked={false}`, `indeterminate={false}`, `error={false}`
     - `include` → `checked={true}`, `indeterminate={false}`, `error={false}` + `primary` 语义色
     - `exclude` → `checked={false}`, `indeterminate={true}`, `error={true}` + `error` 语义色
   - 保留 Flutter 端尾随状态文案、无障碍标签 `${label}（${stateLabel}）` 与 `compact` / `showStateLabel` / `disabled` 配置。

## 2. 改动文件（严守约束，未修改 `expressive/index.ts` 及禁改文件，无 `git commit`）

- 修改：`nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx`
- 新增：`nsh/packages/venire-ui/src/components/expressive/VenireTriCheckbox.tsx`
- 新增 handoff：`nsh/migration/handoffs/20261228-2034_group-page-recommend-to-coordinator_v28-m3e-batch3a-r1.md`
- 临时在 `group_page_recommend/tsconfig.json` 中纳入上述两文件完成 `nsh check --offline` 类型校验后已恢复原状。

## 3. 验证命令与退出码

- `cd nsh/migration/screenshots/group_page_recommend && .../nsh check --offline`（临时纳入 `VenireExpressiveAvatar.tsx` 与 `VenireTriCheckbox.tsx`）→ **`EXIT=0`**（`✓ No type errors in .`）
- 恢复 `group_page_recommend/tsconfig.json` 后复跑 `.../nsh check --offline` → **`EXIT=0`**（`✓ No type errors in .`）

## 4. 阻塞与待办

- 本机工具沙箱仍限制访问 `/Users/glow/.nsh/nshms/...` 与 `cargo` / dev server 启动，故宿主终端全仓 `nsh/workbench` 的 `nsh check --offline`、渲染截图与 `expressive/index.ts` 导出合入交由总控（`coordinator`）统一执行。
