# Handoff: 【V28-BIG-NSH36-EXPORT-PACK-R37】`expressive/` + `cards/` 最终质量门禁

- **Date**: 2026-12-28 01:22 -08:00
- **Task**: `NSH-36`（`components/expressive/` 与 `components/cards/` 公开导出、无障碍标签、`reducedMotion`、动态语义色与行数终审门禁）
- **Branch / Commit**: 只读审计，未改动任何业务源码或热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

## 1. 总览对比表（`exit_code: 0`）

| 指标 | `components/expressive/` | `components/cards/` | 结论 |
| --- | ---: | ---: | --- |
| 文件总数（含 `index.ts`） | 22（21 实现 + `index.ts`） | 6（5 实现 + `index.ts`） | 全部有本地 barrel |
| 最大文件行数 | **933**（`VenireEnergyDecorators.tsx`） | **564**（`PtiloOverlayArtworkCard.tsx`） | **全部 `<= 1000` 通过** |
| 公开导出符号数 | **271** | **21** | — |
| 目录内导出冲突 | **0** | **0** | 通过 |
| 与根 `venire-ui/src/index.ts` 冲突 | **0** | **2**（`PtiloOverlayArtworkCard`, `PtiloTrendingTagCard`） | `expressive/` 可直接合入；`cards/` 需先去重 |
| `expressive` vs `cards` 交叉冲突 | **1**（`VenireSpringSpec`） | 同左 | **禁止同时盲加两行 `export *`** |
| `accessibilityLabel` 命中数 | **37** | **7**（`PtiloArtworkBadgeRow.tsx` 为 0） | `cards/` 建议后续补齐 badge 无障碍 |
| `reducedMotion` / `useVenireMotion` | **34** | **0** | `cards/` 待补齐 `reducedMotion` 接入 |
| 动态语义色引用（`useTheme`/`ColorRole`/`M3.theme`/`resolveVenireThemeColors`） | **31** | **0** | `cards/` 待补齐动态主题钩子 |
| `#6B8E42` / `numberOfLines` / `<svg` | **0 / 0 / 0** | **0 / 0 / 0** | **全部清零** |

## 2. 导出冲突精确定位（合并前必看）

1. **`VenireSpringSpec` 交叉冲突（TS2308 风险）**
   - `components/expressive/expressive_motion.tsx:120` → `export interface VenireSpringSpec {`
   - `components/cards/PtiloCardMotion.ts:7` → `export interface VenireSpringSpec {`
   - **合并建议**：若协调者需要同时在 `venire-ui/src/index.ts` 导出两个目录，应保留 `expressive/expressive_motion.tsx` 的 `VenireSpringSpec` 为唯一权威定义（或将 `cards/PtiloCardMotion.ts` 侧改为类型导入/重命名为 `PtiloCardSpringSpec`）。
2. **`cards/` 与根 `venire-ui/src/index.ts` 已有 `export *` 重叠**
   - 冲突符号：`PtiloOverlayArtworkCard`、`PtiloTrendingTagCard`
   - **合并建议**：`expressive/` 当前零冲突，可直接执行 `export * from "./components/expressive";`；`cards/` 暂不建议直接整包 `export * from "./components/cards";`。

## 3. `components/cards/` 逐文件明细

| 文件 | 行数 | `a11y` | `rm` | `sem` | `#6B8E42` | `nol` | `<svg` | `hex` | 导出数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `PtiloArtworkBadgeRow.tsx` | 176 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| `PtiloBookmarkHeartButton.tsx` | 110 | 3 | 0 | 0 | 0 | 0 | 0 | 2 | 2 |
| `PtiloCardMotion.ts` | 168 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 |
| `PtiloOverlayArtworkCard.tsx` | 564 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 6 |
| `PtiloTrendingTagCard.tsx` | 178 | 1 | 0 | 0 | 0 | 0 | 0 | 8 | 3 |
| `index.ts` | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## 4. 门禁结论
- **`components/expressive/`**：**READY**（行数 `<= 933`、271 导出零内部/根冲突、37 `a11y`、34 `reducedMotion`、31 语义色引用、0 `#6B8E42` / `numberOfLines` / `<svg`）。
- **`components/cards/`**：**CONDITIONAL**（行数 `<= 564`、0 `#6B8E42` / `numberOfLines` / `<svg`，但需协调者先解决 `VenireSpringSpec` 与 `PtiloOverlayArtworkCard` / `PtiloTrendingTagCard` 导出冲突，并建议后续波次补齐 `reducedMotion` 与动态语义色引用）。
