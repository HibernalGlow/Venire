# R148 `WulfperlSkwirTabView.tsx` 主题 Token 精确替换表

- **Task**: `V29-R148-HEL-WULF-THEME-DIFF`
- **Date**: `2026-12-29`
- **Status**: READ-ONLY DIFF PLAN（未改源码、未运行命令、未写 `done_queue.jsonl`）
- **Target**: `nsh/workbench/WulfperlSkwirTabView.tsx`（依赖 `nsh/packages/venire-ui/src/tokens/venire_theme.ts`，不碰 `theme.json` / `venire-ui/src/index.ts` / `vendor/` / `ledger/` / `App.tsx`）

## 1. 新增导入与 `palette` 声明（L26 后 / L122 后）

| 位置 | `old` | `new` |
|---|---|---|
| 导入（`VenireGlyph` 行后） | `import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";` | `import { VenireGlyph } from "../packages/venire-ui/src/components/icons/VenireGlyph";`<br>`import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";` |
| 调色板声明（L122 后） | `  const dark = () => props.isDark();` | `  const dark = () => props.isDark();`<br>`  const palette = () => (dark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light);` |

## 2. L123–L131 精确 `old/new` TSX 替换表

| 行号 | `old` | `new` | 备注 |
|---|---|---|---|
| L123 | `  const bg = () => (dark() ? "#0B0C0E" : "#F5F7FA");` | `  const bg = () => palette().canvas;` | `#11140E` / `#F9FAEF`，对齐 `calm_m3e` |
| L124 | `  const cardBg = () => (dark() ? "#15171B" : "#FFFFFF");` | `  const cardBg = () => palette().surfaceLow;` | `#1A1D16` / `#F3F5EA`（备选 `surfaceContainer`） |
| L125 | `  const panelBg = () => (dark() ? "#101215" : "#EEF1F6");` | `  const panelBg = () => palette().sidebarBg;` | `#1E211A` / `#EDEFE4` |
| L126 | `  const borderColor = () => (dark() ? "rgba(255,255,255,0.09)" : "rgba(24,26,31,0.10)");` | `  const borderColor = () => palette().outlineHairline;` | `rgba(196,200,186,0.12)` / `rgba(68,72,62,0.14)` |
| L127 | `  const surfaceHigh = () => (dark() ? "#1F2229" : "#E4E8F0");` | `  const surfaceHigh = () => palette().surfaceHigh;` | `#282B24` / `#E7E9DE` |
| L128 | `  const textPrimary = () => (dark() ? "#F2F4F8" : "#16181D");` | `  const textPrimary = () => palette().onSurface;` | `#E2E3D8` / `#191D16` |
| L129 | `  const textMuted = () => (dark() ? "#9097A3" : "#5D6472");` | `  const textMuted = () => palette().onSurfaceVariant;` | `#C4C8BA` / `#44483E`（暗色偏亮需目测） |
| L130 | `  const accent = () => (dark() ? "#3AD17A" : "#0B8A42");` | **方案 A**：`  const accent = () => palette().primary;`<br>**方案 B**：维持原值或抽 `WULF_BRAND_GREEN` | 方案 A 同步改 `skwirOpenContract.ts`；方案 B 保留 Skwir 品牌绿 |
| L131 | `  const accentSoft = () => (dark() ? "rgba(58,209,122,0.16)" : "rgba(11,138,66,0.12)");` | **方案 A**：`  const accentSoft = () => palette().primaryContainer;`<br>**方案 B**：维持原值 | 与 L130 强耦合，须同选 A 或 B |

## 3. 兼容与边界说明

- `WulfperlSkwirReaderPane.tsx` 通过 `colors: { cardBg, borderColor, surfaceHigh, textPrimary, textMuted, accent, accentSoft }` 消费，字段名不变，零改动兼容。
- 原生视图 `skwirOpenContract.ts` 的 `buildSkwirThemePalette(dark)` 仅接受 `#RRGGBB`；若拍板方案 A 须同步替换，若选方案 B 则无需改动。
- 宿主机 AGY 落地时一并评估 `entryBadge`（L342–L346）与错误横幅（L651/L864–L875），并执行类型检查、构建及明暗双主题目测验收。
