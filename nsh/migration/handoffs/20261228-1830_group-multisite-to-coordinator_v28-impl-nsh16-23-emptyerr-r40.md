# V28-IMPL-NSH16-23-EMPTYERR-R40 — 四站点空态/错误态文案、重试 `accessibilityLabel` 与语义主题色统一

- **Status**: `PARTIAL`（4/4 站点错误态卡片、重试按钮文案/无障碍标签及语义色已统一并通过 `nsh check --offline`；整站实图/MAE 验收待排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 统一规范（复用 `nsh-m3@0.3.3`）

- 错误卡片：`variant="outlined"`、`containerColor="surfaceContainerLow"`、`borderColor: error`、`accessibilityLabel="加载失败：..."`。
- 错误主标题 / 标识：统一使用 `error` 语义色（已确认 `VenireResolvedColors` 无 `onErrorContainer` 属性）。
- 重试按钮：统一 `label="重试"`，按站点名补齐 `accessibilityLabel="重试加载 <Site> 归档/壁纸"`。

## 2. 本轮变更明细

| 站点 / 文件 | 行数 | `br/pa/sq` | 主要改动 | `nsh check --offline` |
| :--- | ---: | :--- | :--- | :--- |
| `group_kemono/KemonoComponents.tsx` | `542` | `0/0/0` | 错误卡片切至 `containerColor="surfaceContainerLow"` + `borderColor: props.palette().error`；`accessibilityLabel` 统一前缀 `"加载失败：..."` | `EXIT=0` |
| `group_coomer/CoomerRealParity.tsx` | `656` | `0/0/0` | 错误卡片由 `filled/surfaceContainerHigh` 统一为 `outlined/surfaceContainerLow` + `borderColor: colors().error` 并补齐 `accessibilityLabel`；主标题改用 `colors().error` / `"加载失败"`；重试按钮 `accessibilityLabel` → `"重试加载 Coomer 归档"` | `EXIT=0` |
| `group_wallhaven/WallhavenM3SiteHome.tsx` | `605` | `0/0/0` | 错误徽标 `!` 文本色由 `c().onSurface` 修复为 `c().error`（避开 `VenireResolvedColors` 缺失的 `onErrorContainer`） | `EXIT=0` |
| `group_pawchive/PawchiveM3SiteHome.tsx` | `828` | `0/0/0` | 移除错误卡片内联 `borderRadius: 18` 与 `backgroundColor`，改用 `shape="large"` + `containerColor="surfaceContainerLow"` + `borderColor: palette().error`；主标题统一 `"加载失败"`；重试按钮统一 `label="重试"`、`accessibilityLabel="重试加载 Pawchive 归档"` | `EXIT=0` |

## 3. 验证记录（`glow-air` / Zeron CLI MCP）

- 首轮批量 `nsh check --offline`（`1796 ms`）：`group_kemono` `EXIT=0`、`group_coomer` `EXIT=0`、`group_pawchive` `EXIT=0`、`group_wallhaven` `EXIT=1`（L382 `TS2339: Property 'onErrorContainer' does not exist on type 'VenireResolvedColors'`）。
- 修正 `WallhavenM3SiteHome.tsx` L382 为 `c().error` 后复检（`500 ms`）：`group_wallhaven` `EXIT=0`（`✓ No type errors in .`）。
- 最终：**4/4 站点全部 `EXIT=0`**。
