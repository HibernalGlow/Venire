# Handoff: V28-BIG-NSH35-PARITY-AUDIT-R29 (`group-integration` → `coordinator`)

- **Date**: 2026-12-28
- **Task**: `NSH-35` — `[P0][集成验证] 瀑布流 + Connected Group + 顶部自定义 + 设置联动真实页面桌面与移动端验收`（`ordinal: 35000`, status: `In Progress` / `PARTIAL`）
- **Branch / Head**: `venire`（未执行 `git commit`）
- **Write Scope Compliance**: 仅修改 `nsh/workbench/Nsh35IntegrationContracts.test.tsx` 与新增本 handoff 文件；严禁且未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. Cross-Module Audit Summary (`chrome_tokens.ts` / `settings_tokens.ts` / `detail_tokens.ts` / `PtiloMasonryGrid.tsx`)

### A. Surface / Primary / Outline Parity
- **`calm_m3e`（暗 `#11140E` / 亮 `#F9FAEF`）**：
  - `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts`（含 `ptilo_sage`）在 `surface`、`primary`、`onSurface`、`onSurfaceVariant`、`outlineVariant`、`surfaceContainer`、`surfaceContainerHigh`、`surfaceContainerHighest`、`error` 上完全一致。
  - **轻微维护债**：`chrome_tokens.ts` 的 `calm_m3e` 分支仍内联字面量（仅 `primary` 引用了 `VENIRE_EXPRESSIVE_SURFACES.dark.primary`）；`settings_tokens.ts` 与 `detail_tokens.ts` 在 `secondary`（暗 `#BFCBAD` vs `#C1CEB1`、亮 `#56624B` vs `#58624B`）与 `outline`（亮 `#74796D` vs `#74786D`）存在 1–2 通道细微偏差。
- **`energy`（暗 `#000000` / 亮 `#FFFFFF`）**：
  - R22 曾记录的 `detail_tokens.ts` 青灰漂移（`#0F1417` / `#F5FAFD`）**已修复**；当前三模块 `surface`、`onSurface`、`onSurfaceVariant`、`outline`、`outlineVariant`、`surfaceContainerHighest` 全部统一引用 `VENIRE_ENERGY_SURFACES`。
  - **仍存在的有意/待裁定差异**：
    - `primary`：`chrome_tokens.ts` 与 `settings_tokens.ts` 使用中性墨色（暗 `#F2F3F5` / 亮 `#181A1F`），而 `detail_tokens.ts`（`VENIRE_DETAIL_SCHEME_DARK/LIGHT`）仍保留青蓝强调色（暗 `#89CEEB` / 亮 `#006781`）。
    - `error`：暗色下三模块不一致——`chrome_tokens.ts` 为 `#FF5E57`，`settings_tokens.ts` 为 `#FF443B`，`detail_tokens.ts` 为 `#FFB4AB`。亮色下 `settings_tokens.ts` 为 `#FF443B`，其余两模块为 `#BA1A1A`。
- **自定义种子色（`expressive_theme.tsx`）**：
  - `resolveVenireThemeSeed` 严格按 `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)` 解析，并自动将小写 `#rrggbb` 归一化为大写；非法 hex 安全回退。
  - `buildVenireM3ThemeOptions` 在 `energy` 预设下保留中性灰度 `surface`/`primary` 覆盖。

### B. Corner Radii Contract (`detail_tokens.ts` `resolveDetailBentoStyle`)
| Variant | Top-Left | Top-Right | Bottom-Left | Bottom-Right |
| :--- | ---: | ---: | ---: | ---: |
| `standard` | 20 | 20 | 20 | 20 |
| `hero` | 28 | 28 | 16 | 28 |
| `tags` | 26 | 14 | 14 | 26 |
| `stats` | 14 | 26 | 26 | 14 |
| `comments` | 24 | 24 | 8 | 24 |
| `gallery` | 26 | 26 | 26 | 26 |
| `extension` | 12 | 24 | 24 | 12 |

### C. Spacing & Breakpoint Contract (`discover/PtiloMasonryGrid.tsx`)
- 常数：`PTILO_WATERFALL_MIN_WIDTH` `[140, 320]`（默认 `210`）；`PTILO_WATERFALL_SPACING` `[4, 24]`（默认 `12`）；`PTILO_MASONRY_MIN_CARD_HEIGHT = 144`。
- `computeAdaptiveColumnCount` 断点：`<520 → 2`、`<840 → 3`、`<1180 → 4`、`<1520 → 5`、`>=1520 → 6`（`densityOffset` 夹取 `[1, 7]`；`stream` 模式恒 `1`）。
- **关键验收提示**：桌面 `1920` 物理宽度下若为**扣除侧栏后的内容区宽度**（通常落在 `1180..1519`）为 **5 列**，若传完整 `1920` 视口则为 **6 列**；移动端 `390..519` 为 **2 列**（传 `585` 则为 **3 列**）。

### D. Truncation Contract
- `nsh/packages/venire-ui/src/components/discover/` 内 `numberOfLines` 命中 **`0`**。
- 跨模块统一采用 `textOverflow: "ellipsis"`（`PtiloOverlayArtworkCard.tsx`、`PtiloTrendingTagCard.tsx`、`PtiloShaftRankControls.tsx`、`PtiloShaftRankCardsAdapter.tsx`、`PtiloImageDetailPage.tsx`、`DetailLaneBPrimitives.tsx` 等）。

## 2. Expanded Contract Test (`nsh/workbench/Nsh35IntegrationContracts.test.tsx`)

新增/扩充断言：
1. `calm_m3e` 暗/亮全量语义 token 对齐（含 `surfaceContainer*`、`outlineVariant`、`onSurfaceVariant`、`error`）。
2. `energy` 暗/亮中性表面/墨色/轮廓对齐（含 `onSurfaceVariant`、`outline`、`ptiloSettingsPaneBackground` / `ptiloSettingsCardBackground`）。
3. `calm_m3e` / `energy` / 自定义种子色（`#7B5EA7`）暗亮双态矩阵与 `resolveVenireThemeSeed` 优先级回归。
4. `resolveDetailBentoStyle` 7 个变体的精确圆角表断言。
5. `PtiloMasonryGrid` 移动端 `2` 列（`390`/`519`）→ 平板/窄屏 `3`/`4` 列 → 桌面端 `5` 列（`1180`/`1440`/`1519`）→ 超宽 `6` 列（`1520`/`1920`）断点、间距夹取 `[4, 24]` 与 `stream` / `densityOffset` 断言。

## 3. Recommended Coordinator Follow-Ups
1. 裁定并统一 `energy` 模式下三模块的 `error` 色值（推荐统一取 `VENIRE_ENERGY_HUE_PAIRS.red.core` 或 M3 语义 `error`）及 `detail_tokens.ts` 的 `primary` 是否保留青蓝强调或切换中性墨色。
2. 统一 `settings_tokens.ts` 与 `detail_tokens.ts` 在 `calm_m3e` 下的 `secondary`/`outline` 细微通道差异，并让 `chrome_tokens.ts` 的 `calm_m3e` 分支直接复用 `VENIRE_EXPRESSIVE_SURFACES`。
3. 宿主机空闲后在 `nsh/workbench/` 离线复跑 `nsh test --offline --target macos --headless Nsh35IntegrationContracts.test.tsx`（本轮因并行会话持续占用 `nsh` macOS dev host 编译锁，未强行阻塞执行）。
