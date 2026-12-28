# [V28-M3E-BARREL-R2] 更新局部 barrel `expressive/index.ts`（导出 Batch 3/4 全部 9 个新组件）

- **发件组**：`group-page-recommend`
- **收件方**：`coordinator`
- **任务**：检查 `nsh/packages/venire-ui/src/components/expressive/` 下全部组件（实际为 19 个 `.tsx` + 1 个 `index.ts` 共 20 个文件），在零同名导出冲突前提下将 Batch 3/4 全部 9 个新组件写入局部 barrel `nsh/packages/venire-ui/src/components/expressive/index.ts`
- **时间**：`2026-12-28 21:52`

## 导出冲突审计

使用脚本扫描 `expressive/` 下全部 19 个 `.tsx` 文件的具名 `export`（`type` / `interface` / `const` / `let` / `var` / `function` / `class` / `enum`）：

- **同名导出冲突**：**NONE（0 处冲突）**。
- **原有 10 个导出**（保持不变）：
  `expressive_theme`, `expressive_motion`, `expressive_shapes`, `VenireShapedWidgets`, `VenireExpressiveAvatar`, `VenireSettingsToggleList`, `VenireFloatingDock`, `VenireSuperellipse`, `VenireSurfaceTint`, `VenireCoverTintedBentoCard`。
- **新增 9 个 Batch 3/4 导出**：
  1. `VenireTriCheckbox`（6 exports）
  2. `VenireSwipeToggleCapsule`（7 exports）
  3. `VenireMetaphorSegmentedSlider`（12 exports）
  4. `VenireTactileDockCluster`（5 exports）
  5. `VenireControlDial`（20 exports）
  6. `VenireNonModalSideDrawer`（4 exports）
  7. `VenireActionGlowLayer`（21 exports）
  8. `VenireAutoMotion`（24 exports）
  9. `VenireEnergyDecorators`（18 exports）

## 验证命令与退出码

临时将 `nsh/packages/venire-ui/src/components/expressive/index.ts` 加入 `group_page_recommend/tsconfig.json` 后运行 `nsh check --offline`（完成后已立即还原 `tsconfig.json`）：

- **退出码**：`exit_code=1`（`RAW_NSH_CHECK_EXIT=1`）
- **barrel 自身**：零冲突、零语法/导出错误。
- **附带发现的 2 个兄弟文件既有 TS 错误（因写域限制未修改）**：
  1. `VenireEnergyDecorators.tsx(564,13)`: `error TS2353` — `ViewStyle` 不支持 `inset`（建议改为 `top: 0, right: 0, bottom: 0, left: 0`）。
  2. `VenireTactileDockCluster.tsx(10,20)`: `error TS2305` — `"nsh"` 无 `Pressable` 导出（建议改为 `<View role="button" onPress={...}>`）。
  3. `VenireTactileDockCluster.tsx(97,11)`: `error TS2322` — `IconButton` `variant` 不接受 `"standard"`（建议改为 `"text"`）。
- （其余报错为沙箱不可读 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` 导致的 `nsh-m3/icons/rounded` `TS2305`。）

## 边界说明

- **仅修改**：`nsh/packages/venire-ui/src/components/expressive/index.ts`（及本只追加 handoff）。
- **未修改**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，以及上述发现既有报错的 2 个组件文件。
- **未提交**：未执行 `git commit`。
