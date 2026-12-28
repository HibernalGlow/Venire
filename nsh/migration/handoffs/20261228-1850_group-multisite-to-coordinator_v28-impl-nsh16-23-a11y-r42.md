# V28-IMPL-NSH16-23-A11Y-R42 — 四站点可点击控件 `accessibilityLabel` 补齐与 4/4 `nsh check`

- **Status**: `PARTIAL`（4/4 站点全部可点击控件已核查并补齐 `accessibilityLabel`，通过 `nsh check --offline` 零错门禁；整站运行时截图/MAE 验收待排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 核查结果与补齐明细

扫描 4 站点 9 个组件 `.tsx` 文件（排除 `*.test.tsx` 与 `App.tsx`）中全部 `Button` / `IconButton` / `Chip` / `Switch` / `NavigationRailItem` / `NavigationBarItem` / `ButtonGroupItem` / `Pressable` 及带 `onPress`/`onTap`/`onClick`/`onChange` 的元素：

- `group_kemono/`（`KemonoComponents.tsx`、`KemonoM3SiteHome.tsx`、`KemonoRealParity.tsx`）：**0 缺失**（人工复核 `KemonoComponents.tsx:418` `kemono-page-next` 已含 L424 `accessibilityLabel="前往下一页"`）。
- `group_coomer/`（`CoomerData.tsx`、`CoomerPostCard.tsx`、`CoomerRealParity.tsx`）：**0 缺失**。
- `group_wallhaven/`（`WallhavenM3SiteHome.tsx`、`WallhavenWallpaperCard.tsx`）：**0 缺失**。
- `group_pawchive/PawchiveM3SiteHome.tsx`（`833` 行，`br/pa/sq=0/0/0`）：发现并补齐 **5 处**：
  1. L314 `<NavigationRailItem label={nav.label}>` → `accessibilityLabel={nav.label}`
  2. L361 `<ButtonGroupItem testID={\`site-tab-${tab.id}\`} label={tab.label}>` → `accessibilityLabel={\`切换至${tab.label}\`}`
  3. L379 `<ButtonGroupItem testID="view-feed" label="动态">` → `accessibilityLabel="切换至动态视图"`
  4. L385 `<ButtonGroupItem testID="view-creators" label="创作者">` → `accessibilityLabel="切换至创作者视图"`
  5. L761 `<NavigationBarItem label={nav.label}>` → `accessibilityLabel={nav.label}`

## 2. 验证结果（`glow-air` / Zeron CLI MCP）

- 批量 `nsh check --offline`（`1595 ms`）：
  - `group_kemono`: `EXIT=0` (`✓ No type errors in .`)
  - `group_coomer`: `EXIT=0` (`✓ No type errors in .`)
  - `group_wallhaven`: `EXIT=0` (`✓ No type errors in .`)
  - `group_pawchive`: `EXIT=0` (`✓ No type errors in .`)
