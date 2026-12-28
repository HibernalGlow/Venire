# `[V28-FIX-DYNMATRIX-TS-R33]` — 修复 `DynamicColorMatrix.test.tsx` 9 处 TS2554 与硬编码 hex 复核

- **时间**：2026-12-28T01:01:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：9 处 TS2554 已清零并通过静态单参 `expect()` + 括号平衡校验；`settings/` 与 `detail/` 硬编码 hex 审计完成。受当前沙盒环境缺少可执行 `nsh` 限制，`nsh check --offline` / `nsh test --offline DynamicColorMatrix.test.tsx` 待宿主机或 Zeron 复跑确认。

## 1. 修复明细（`nsh/workbench/DynamicColorMatrix.test.tsx`）

将原第 `79, 121, 125, 129, 176, 316, 320, 324, 330` 行共 **9 处** `expect(a, msg)` 双参数调用全部改为 NSH 合法的单参数 `expect(a)`；同时将因去掉报错文案后不再读取的 `label` 形参与解构变量重命名为 `_label`，避免引入 TS6133 unused 告警。

经 `python3` 全文件 AST-level 括号深度扫描，确认剩余双参数 `expect()` 为 **0 处**。

## 2. `settings/` 与 `detail/` 硬编码 hex 复核（排除 `*_tokens.ts` 与 `*.gen.tsx`）

- **`nsh/packages/venire-ui/src/components/detail/`**：**0 行** 非注释硬编码 hex（完全清零）。
- **`nsh/packages/venire-ui/src/components/settings/`**：**9 行** 非注释命中，**无任何硬编码苔青绿或主题色泄漏**：
  - `PtiloCardsSettingControls.tsx`（8 行）：L460/470/479/495 为图片遮罩叠加透明度 `withAlpha("#000000" / "#FFFFFF", ...)`；L639–642 为滑块透明轨道占位 `"#00000000"`。
  - `PtiloSettingsDynamicStages.tsx`（1 行）：L218 为描述文案字符串 `"深色模式下将画布背景压低至 #000000"`，非样式色值。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
