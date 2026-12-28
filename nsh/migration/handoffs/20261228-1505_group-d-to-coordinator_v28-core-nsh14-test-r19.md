# V28-CORE-NSH14-TEST-R19 Handoff — NSH-14 RecommendShowcase.test.tsx

- **Task**: `NSH-14` (`V28-CORE-NSH14-TEST-R19`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`

## 改动文件

1. `nsh/workbench/RecommendShowcase.test.tsx`（新建）
   - `PtiloRecommendPage dynamic theme palette passes through presets and AMOLED`：断言 `ptiloSage` / `energy` / `system + customSeedColor("#4D829E")` / `amoledBlack` 经 `buildVenireM3ThemeOptions` + `M3.theme` + `resolveVenireThemeColors` 生成动态语义色，且 `amoledBlack` 深色 `surface === "#000000"`、`surfaceContainerLowest === "#000000"`。
   - `PtiloRecommendPage empty state guards nextCursor to null (no fake load-more)`：断言源码不含无条件 `signal<string | null>("ptilo:local-history:30")`，空/未传 `initialWorks` 时游标解析为 `null`。
   - `PtiloRecommendPage mobile compact paddingBottom clears VenireFloatingDock (>= 104)`：断言 `< 760` 紧凑模式底部留白 `>= 104`，桌面端为 `28`。
2. `backlog/tasks/nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`
   - 追加 R19 回归测试与全仓 `nsh check --offline` 零错误记录，维持 `In Progress` / `PARTIAL`。

## 核验与命令退出码

- `grep` 复核 `nsh/workbench/pages/PtiloRecommendPage.tsx` 硬编码绿色 → **`exit 0`**：仅第 214 行保留数据驱动标签家族色 `TAG_SEED_COLORS.green: "#6A9C51"`，UI chrome 硬编码橄榄绿零残留。
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`durationMs: 12638`，`No type errors in .`，`Built 4 Rust crates (1.2s)`；R18 中的 `.describe.lock` 已释放）。
  - 提示：`nsh-m3 0.3.3 ships no API record: nsh.json's requirement on it is not checked against what the app uses`（预期提示）。

## 阻塞

- 未执行宿主 `nsh test --offline --target macos --headless` 实跑（仅完成全仓 `nsh check --offline` 类型检查零错误）。
- AC #3（壳层 `VenireFloatingDock` 实机 4-Tab 联动）与 AC #4（`tab-recommend.png` 桌面/移动 4-Panel `>=95%`）仍待完成，维持 `PARTIAL`。
