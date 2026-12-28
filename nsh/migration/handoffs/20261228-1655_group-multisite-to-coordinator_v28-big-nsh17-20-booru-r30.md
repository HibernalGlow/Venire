# Handoff: V28-BIG-NSH17-20-BOORU-R30 (`group-multisite` → `coordinator`)

- **Date**: 2026-12-28
- **Tasks**: `NSH-17` (`coomer`) / `NSH-18`–`NSH-20` (`gelbooru` / `yandere` / `konachan`)
- **Branch / Head**: `venire`（未执行 `git commit`）
- **Write Scope Compliance**: 仅修改 `nsh/migration/screenshots/group_yandere/YandereRealParity.tsx`、`nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx`，并新增本 R30 handoff 文件；严禁且未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 1. 4-Site Consistency Audit & Post-Fix Matrix

| 站点目录 | `nsh-m3@0.3.3` | `tsconfig.json` | 空态 | 错误态+重试 | 分页 (`nsh-m3`) | 评级角标 | `accessibilityLabel` | 硬编码 hex (代码) | `rgba(` | `numberOfLines` | 内联 `<svg>` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: |
| `group_coomer` | YES (`nsh.json` + `nsh.lock`) | NO | YES | YES | YES (`PAGE_SIZE=4`, 6 items) | N/A（`creator_archive` 原型无 Booru 分级） | 23 | 0 | 0 | 0 | 0 |
| `group_gelbooru` | YES (`nsh.json` + `nsh.lock`) | YES | YES | YES | YES | YES | 54 | 1（单真源 `accentColor: "#0E7490"`） | 0 | 0 | 0 |
| `group_yandere` | YES (`nsh.json` + `nsh.lock`) | YES | YES | YES | **YES（R30 补齐 `PAGE_SIZE=3`, 4 items）** | YES | **45**（原 43） | 1（单真源 `accentColor: "#B83254"`） | 0 | 0 | 0 |
| `group_konachan` | YES (`nsh.json` + `nsh.lock`) | YES | YES | YES | **YES（R30 补齐 `PAGE_SIZE=3`, 4 items）** | **YES（R30 补齐渲染）** | **45**（原 30） | 1（单真源 `accentColor: "#8B4F9E"`） | 0 | 0 | 0 |

### 关键核查说明
- 3 个 Booru 站点（`gelbooru` / `yandere` / `konachan`）各自仅保留 **1** 处来自 Dart 真源的站点品牌种子色（`accentColor`），零业务硬编码 hex、零 `rgba(`、零 `numberOfLines`、零内联 `<svg>`。
- `coomer` 为 `creator_archive` 原型，按来源（`OnlyFans` / `Fansly` / `CandFans`）与媒体类型（`图集` / `视频` / `附件`）筛选，不适用 Booru `S/Q/E` 评级角标。

## 2. Minimal Safe Alignment Fixes Applied (R30)

1. **`nsh/migration/screenshots/group_yandere/YandereRealParity.tsx`**：
   - 新增 `currentPage` signal 与 `PAGE_SIZE = 3`，对 `filteredItems()` 做分页切片并联动排名徽标编号（`#(safePage-1)*PAGE_SIZE + idx + 1`）。
   - `resetFilters()` 重置 `currentPage` 回 `1`。
   - 使用 `nsh-m3` `Button`（`variant="tonal"`, `size="extraSmall"`）补齐 `yandere-pagination` 分页栏（`yandere-page-prev` / `yandere-page-indicator` / `yandere-page-next` + `accessibilityLabel`）。
2. **`nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx`**：
   - 新增 `currentPage` signal 与 `PAGE_SIZE = 3`，切片渲染并联动排名徽标编号。
   - **补齐评级角标渲染**：在封面右上角渲染 `nsh-m3` `Badge`（`konachan-rating-badge-${item.id}`，复用既有 `item.ratingBadge` 数据，补齐 `accessibilityLabel`）。
   - 使用 `nsh-m3` `Button` 补齐 `konachan-pagination` 分页栏（`konachan-page-prev` / `konachan-page-indicator` / `konachan-page-next` + `accessibilityLabel`）。

## 3. Verification Status & Remaining Steps
- **静态审计 & 结构校验**：四站点 `numberOfLines = 0`、`<svg> = 0`、`rgba( = 0`；`YandereRealParity.tsx` 与 `KonachanRealParity.tsx` 括号/圆括号/方括号全部配平（Python exit `0`）。
- **离线构建说明**：本轮重连后沙箱 `client:run_command` 的 `PATH` 不含 `nsh`（exit `127`），且当前无活跃 `zeron:run_command` 工具句柄；需在宿主机 `glow-air` 对 `group_yandere` 与 `group_konachan` 执行 `nsh build --offline` 与 `nsh test --offline --target macos --headless`。
- **可选后续**：为 `group_coomer` 补齐 `tsconfig.json` 以对齐其余三站点执行 `nsh check --offline`。
