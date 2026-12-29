# V29-R86-HEL-FIX-NSH66-TEST Handoff

- **日期**：2026-12-29
- **分组/通道**：Helium (`--neon-limited`)
- **任务**：修复宿主 `nsh test Nsh66MasonryStyleContract.test.ts` 构建失败：`nsh has no module 'node:fs'`
- **改动范围**：仅修改 `nsh/workbench/Nsh66MasonryStyleContract.test.ts`（零源码改动、零 `vendor/` 改动、零共享热点改动、未 `git commit`）

## 修复内容

1. **移除不兼容导入**：删除 `bun:test`、`node:fs`、`node:path` 及 `NSH_ROOT` / `readNsh` 文件读取辅助函数，改为 `import { expect, test } from "nsh/test"`（顶层 `test(...)` 风格，与 `Nsh48StorageContract.test.ts` / `Nsh68MotionTokensGuard.test.ts` / `Nsh71I18nSymmetry.test.ts` 一致）。
2. **改为直连生产纯 TS 导出**：
   - `FREYA_PTILO_DEFAULTS`（`freya_defaults`）：保留 23 键 canonical snapshot 与默认值断言。
   - `PtiloMasonryGrid.tsx`：移除测试内手抄副本，改为直接导入并调用 `PTILO_WATERFALL_*`、`PTILO_MASONRY_MIN_CARD_HEIGHT`、`normalizePtiloFeedLayoutMode`、`nextPtiloFeedLayoutMode`、`resolvePtiloGridSpacing`、`computePtiloAspectRatio`、`computePtiloAspectRatioOrNull`、`computeAdaptiveColumnCount`、`resolvePtiloWaterfallColumns`、`distributePtiloMasonryColumns`（匹配真实 options 对象参数与 `cell.geometry` 返回结构）。
   - `expressive_theme.tsx`：直接导入并验证 `VENIRE_PALETTE_PRESETS`、`resolveVenireThemeSeed`、`buildVenireM3ThemeOptions` 的 seed 回退与 AMOLED 深色覆盖（`#000000` / `#000000` / `#0A0C0E`）。
   - `venire_theme.ts`：保留 Expressive / Energy 深浅表面 hex 格式与 WCAG `>= 4.5` 对比度断言。
3. **编译期 Props 与 R82 缺口契约**：用 `import type` 对 `PtiloOverlayArtworkCardProps` 与 `PtiloArtworkBadgeRowProps` 校验 `cornerRadius`、`infoStyle`、`showTags`、`tagDisplayMode`、`showAiBadge`、`compactBookmarkCount`、`showMultiImageBadge`，并保留 R82 `showTitle` 未接入的显式锁定。
4. **移除项说明**：原基于 `node:fs` `readFileSync` 的 `.tsx` 源码文本正则扫描（`PtiloSettingsPage.tsx` -> `ptilo_settings_page_visuals.tsx`、`CardDensityCustomizerShowcase.tsx` 与旧硬编码 hex 扫描）因 `nsh test` 无 `node:fs` 运行时已移除。

## 验证结果

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **静态检查**：`grep -nE 'node:|bun:test|readFileSync' nsh/workbench/Nsh66MasonryStyleContract.test.ts` 仅命中 3 行说明性注释，**零**实际 `node:*` / `bun:test` / `readFileSync` 导入或调用。
- **宿主测试**：沙箱拦截 `/Users/glow/.nsh/bin/nsh`（`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`），**待宿主复跑**：
  ```bash
  nsh test workbench/Nsh66MasonryStyleContract.test.ts
  ```
- **Git 状态**：未执行 `git commit`。
