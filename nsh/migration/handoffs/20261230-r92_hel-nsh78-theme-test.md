# Handoff: R92-HEL-NSH78-THEME-TEST

- **Task ID**: `NSH-78`（承接 `nsh/migration/handoffs/20261229-r90_hel-nsh78-search-theme.md`）
- **Date**: `2026-12-30`
- **Executor**: `r92_hel` (Helium / `--neon-limited`)
- **Target Branch Policy**: 未执行 `git commit`；未修改任何源码文件、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未写入 `done_queue.jsonl`。

## Changes

- **新增 `nsh/workbench/Nsh78SearchThemeContract.test.ts`**（313 行，`<= 1000`）：
  - 纯 `nsh/test` 单测，**仅**使用 `import { expect, test } from "nsh/test"`，**严禁并确认零 `node:*` 导入**。
  - 镜像 `PtiloSearchBoardView.tsx` 中已清零硬编码 Hex 的 13 项语义化主题色槽位（`rootBg` / `sidePaneBg` / `pillBg` / `pillBorder` / `activePillBg` / `activePillText` / `searchCardBg` / `historyCardBg` / `textPrimary` / `textSecondary` / `textMuted` / `accentGreen` / `catTeal`），覆盖 7 条契约测试：
    1. `NSH-78 #1`: 13 处搜索页主题色槽位在 `ptiloSage` / `fuyunjian` / `energy` / `system` × `dark` / `light` 全矩阵下严格映射至合法 `#RRGGBB` M3 语义令牌。
    2. `NSH-78 #2`: 双种子色（`ptiloSage` `#5D7A44` vs 蓝青系 `fuyunjian` `#4F6D7A` / `system` `#2B8A9C` / `energy` `#3186FF`）在深浅模式下解析出不同种子与 `primary` 强调色。
    3. `NSH-78 #3`: 深/浅模式切换时正确翻转 `rootBg`、`textPrimary` 亮度并区分 `sidePaneBg`、`pillBg`、`activePillBg`、`searchCardBg`、`historyCardBg`、`catTeal`。
    4. `NSH-78 #4`: `energy` 预设强制中性灰度基底，零苔青绿（`SAGE_SEED_HEXES`）泄露。
    5. `NSH-78 #5`: `amoledBlack: true` 仅在深色模式下将 `rootBg` 覆写为 `#000000`、`sidePaneBg` 覆写为 `#0A0C0E`，浅色模式保持不变。
    6. `NSH-78 #6`: 搜索页成对前景/背景角色（含 `catTeal` on `historyCardBg`、`activePillText` on `activePillBg`、`onPrimaryContainer` on `searchCardBg`、`textPrimary` / `textSecondary` on 表面层）满足 WCAG AA（`>= 4.5:1`）对比度。
    7. `NSH-78 #7`: 种子回退优先级严格符合 `customSeedColor > preset > systemAccent > ptiloSage`（非法 Hex 自动回退 `#5D7A44`）。
- **新增本 handoff 文件**：`nsh/migration/handoffs/20261230-r92_hel-nsh78-theme-test.md`。

## Static Verification

- **`node:*` 导入检查**：
  - `grep -n 'node:' nsh/workbench/Nsh78SearchThemeContract.test.ts` → 仅第 10 行注释提及约束说明，**0 条 `node:*` 导入**。
- **搜索页硬编码 Hex 残留复核**：
  - `grep -nE '#[0-9a-fA-F]{3,8}' nsh/workbench/PtiloSearchBoardView.tsx` → `ZERO_HEX_MATCHES`（0 处残留）。
- **行数与红线检查**：
  - `nsh/workbench/App.tsx`: `437` 行（`<= 600`）。
  - `nsh/workbench/PtiloSearchBoardView.tsx`: `930` 行（`<= 1000`）。
  - `nsh/workbench/Nsh78SearchThemeContract.test.ts`: `313` 行（`<= 1000`）。
- **热点隔离**：未修改 `PtiloSearchBoardView.tsx`、`expressive_theme.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## Host Verification Pending (Sandbox Blocked)

- 沙箱内执行 `/Users/glow/.nsh/bin/nsh test Nsh78SearchThemeContract.test.ts` 被拦截：
  - `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（`NSH_TEST_EXIT=126`）。
- 请在宿主环境复跑：
  1. `cd nsh/workbench && nsh test Nsh78SearchThemeContract.test.ts`
  2. `cd nsh/workbench && nsh check --offline`（承接 R90 待验项）
