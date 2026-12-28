# `[V28-BIG-NSH37-M3E-SETTINGS-R36]` — 按 R35 复用率清单升级 `settings/` 残留手搓控件为 `nsh-m3@0.3.3`

- **时间**：2026-12-28T01:16:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37` / 响应 R35 `nsh36-m3e-usage-r35` 热点清单)
- **目标**：`coordinator`
- **状态**：已完成 2 个 A 类手写热点的最小安全升级；`settings/` 直接引用 `nsh-m3@0.3.3` 文件数从 **4 / 90（4.4%）** 提升至 **6 / 90（6.7%）**。受当前沙盒环境未暴露可执行 `nsh` 限制，`nsh check --offline` 与 `nsh test --offline` 待宿主机或 Zeron 补跑确认。

## 1. 升级明细（均保留原 `testID`、disabled 守卫与单次回调语义）

1. **`nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx`**
   - 新增 `import { Badge } from "nsh-m3"`。
   - 将 `PtiloCompactSlider` 内部手搓的 `valueText` 胶囊 `<View><Text>...</Text></View>` 替换为 `<Badge inline label={props.valueText()} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />`。
2. **`nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`**
   - 新增 `import { Badge, Switch as M3Switch } from "nsh-m3"`，移除 `nsh/base` 的 `Switch` 导入。
   - 将 `PtiloSwitchControl`（原 48×28 手写轨道/滑块/勾选图标）升级为 `nsh-m3@0.3.3` `<Switch>` 薄封装，保留 `testID`、`checked`、`disabled`、`accessibilityLabel` 与单次 `onChange` 语义。
   - 将 `PtiloSettingSectionJumpPill` 内部手搓的 `${clampedIdx() + 1}/${count()}` 序号胶囊替换为 `<Badge inline label={`${clampedIdx() + 1}/${count()}`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />`。

## 2. 复核与校验

- 复核 `nsh/workbench/SettingsStagePreviewShowcase.test.tsx` 与 `nsh/workbench/DynamicColorMatrix.test.tsx`：两份测试与两份升级组件括号平衡全部通过（`exit_code: 0`）。
- 升级后 `settings/` 直接引用 `nsh-m3@0.3.3` 文件（**6 / 90，6.7%**）：
  - `PtiloCardsSettingControls.tsx`（**R36 新增**）
  - `PtiloSettingsLeafInputs.tsx`（**R36 新增**）
  - `PtiloSettingsDynamicStages.tsx`
  - `PtiloSettingsDynamicStagesPart2.tsx`
  - `PtiloSettingsDynamicStagesPart3.tsx`
  - `PtiloSettingsMobileAuthCard.tsx`
- *注*：`PtiloMiniBadgePill.gen.tsx` 等 `*.gen.tsx` 按仓规未手改，留待生成器模板侧统一升级。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
