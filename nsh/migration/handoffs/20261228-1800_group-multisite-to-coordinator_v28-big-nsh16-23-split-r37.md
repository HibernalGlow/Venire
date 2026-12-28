# V28-BIG-NSH16-23-SPLIT-R37 — 多站点 `coomer` / `wallhaven` 大文件安全拆分（`<=650` 行）

- **Status**: `PARTIAL`（拆分目标已 100% 达标并通过 `nsh check --offline`；整站实图/MAE 验收仍待后续排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 扫描结论

在 `nsh/` 下匹配 `kemono` / `coomer` / `wallhaven` / `pawchive` 的全部 `.ts`/`.tsx` 文件中，无 `>=950` 行文件；仅以下 2 个文件 `>=900` 行（R36 已预警），本轮全部完成按职责拆分：

- `nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`：`907` → `649` 行（拆为 3 个 `<=650` 行模块）
- `nsh/migration/screenshots/group_wallhaven/WallhavenM3SiteHome.tsx`：`901` → `605` 行（拆为 3 个 `<=650` 行模块）
- 其余最高：`PawchiveM3SiteHome.tsx`（827 行）、`KemonoM3SiteHome.tsx`（678 行），未达预警线，本轮不动。

## 2. 拆分明细（100% 导出兼容）

### A. `group_coomer`（NSH-17）
| 文件 | 行数 | 括号平衡 `br/pa/sq` | 职责 / 导出 |
| :--- | ---: | :--- | :--- |
| `CoomerData.tsx`（新增） | `228` | `0/0/0` | 类型定义、导航/筛选常量、示例数据与 `CoomerGlyph` |
| `CoomerPostCard.tsx`（新增） | `84` | `0/0/0` | `CoomerPostCardProps`、`CoomerPostCard` |
| `CoomerRealParity.tsx`（瘦身） | `649` | `0/0/0` | 壳层与筛选状态逻辑，保留 `export default CoomerRealParity;` |

### B. `group_wallhaven`（NSH-16）
| 文件 | 行数 | 括号平衡 `br/pa/sq` | 职责 / 导出 |
| :--- | ---: | :--- | :--- |
| `WallhavenM3Data.ts`（新增） | `146` | `0/0/0` | `WALLHAVEN_M3_PRESET`、`WALLHAVEN_COLOR_FILTERS`、`WallhavenColorKey`、`WallhavenColorOption`、`WallhavenWallpaperItem`、`SAMPLE_WALLPAPERS`、`resolveSwatchColor` |
| `WallhavenWallpaperCard.tsx`（新增） | `181` | `0/0/0` | `WallhavenWallpaperCardProps`、`WallhavenWallpaperCard` |
| `WallhavenM3SiteHome.tsx`（瘦身） | `605` | `0/0/0` | `export { WALLHAVEN_COLOR_FILTERS, WALLHAVEN_M3_PRESET, type WallhavenColorKey, type WallhavenWallpaperItem } from "./WallhavenM3Data";` + `export function WallhavenM3SiteHome()` |

## 3. 验证结果（`glow-air` / Zeron CLI MCP）

- 首轮 `nsh check --offline`（`681 ms`）：暴露拆出后遗漏的 6 个符号导入（`CoomerData.tsx` 缺 `BOOKMARK`/`SEARCH`；`CoomerRealParity.tsx` 缺 `INBOX`/`type HomeTabId`；`WallhavenM3SiteHome.tsx` 缺 `Badge`/`Shape`），已一次性补齐。
- 复检 `nsh check --offline`（`696 ms`）：
  - `group_coomer`: `EXIT=0` (`✓ No type errors in .`)
  - `group_wallhaven`: `EXIT=0` (`✓ No type errors in .`)
