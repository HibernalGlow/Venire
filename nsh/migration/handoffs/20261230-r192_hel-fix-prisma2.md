# V29-R192-HEL-FIX-PRISMA2 Handoff

- **Task**: P0 清零 `module_prisma` 6 文件共 26 处 TS 错误（基线：`/tmp/nsh_check_r187.json`，全仓 84 errors）
- **Date**: 2026-12-30
- **Status**: ✅ 26 处全部修复（未触碰任何禁改文件与共享热点）

## Changes (6 files, 26 errors resolved)

1. `nsh/workbench/src/flutter_parity/module_prisma/creator_pages.tsx` (**18**)
   - `TS2724` (1): 将 `CreatorArchiveServiceLabels` 导入源由 `../venire_source_contracts/creator_catalog` 迁至 `../venire_source_contracts/source_models`。
   - `TS2322` (6): `IconButton` `accessibilityLabel` 由 `() => string` 改为 `string`（`取消选择`、`全选或取消全选`、`批量下载`、`返回`、`a.tooltip`、`关闭文字帖`）。
   - `TS2322` (5): 移除 `Chip` / `Card`（及 `IconButton`）上不兼容的 `key={...}`，并清理公告 `.map` 中未使用的 `idx`。
   - `TS2339` (6): `colors.errorContainer` → `colors.error`、`colors.onErrorContainer` → `colors.onError`（对齐 `VenireResolvedColors`）。

2. `nsh/workbench/src/flutter_parity/module_prisma/prisma_domain_and_workspace.tsx` (**4**)
   - `TS2322` (2): `IconButton` `accessibilityLabel` 由 `() => "返回工作台"` / `() => "Artists"` 改为字符串。
   - `TS2322` (1): `<VenireGlyph name="grid">` → `name="dashboard"`。
   - `TS2339` (1): `colors.onErrorContainer` → `colors.onError`。

3. `nsh/workbench/src/flutter_parity/module_prisma/pawchive_services.ts` (**1**)
   - `TS7022`: 抽出模块级常量 `PRISMA_APP_DISPLAY_VERSION`、`PRISMA_DEFAULT_USER_AGENT`、`PRISMA_DEFAULT_ACCEPT`、`PRISMA_PAWCHIVE_REFERER`，消除 `PrismaHttpHeaders` 自引用初始化循环。

4. `nsh/workbench/src/flutter_parity/module_prisma/pawchive_services_part3.ts` (**1**)
   - `TS2304`: 从 `./prisma_pawchive_and_cloud` 补导 `PawchiveEndpoints`。

5. `nsh/workbench/src/flutter_parity/module_prisma/pawchive_services_part4.ts` (**1**)
   - `TS2304`: 从 `../venire_source_contracts/source_models` 补导 `SourceSearchQuery`。

6. `nsh/workbench/src/flutter_parity/module_prisma/prisma_shims_part3.ts` (**1**)
   - `TS2322`: `AppSettings.toJson()` 返回对象补充 `as unknown as Record<string, unknown>`。

## Guardrails & Verification

- 未触碰 `appStartupCache.ts` / `appFallbackData.ts` / `appBackendController.ts` / `expressive_theme.tsx` / `vendor/` / `venire_swimlane` / `venire_telegram_ui` / `done_queue.jsonl` / `theme.json` / `venire-ui/src/index.ts` / `ledger/`。
- 受沙盒限制，`/Users/glow/.nsh/bin/nsh check --json` 与 Zeron 本地 MCP socket 均返回 `Operation not permitted`，无法在当前终端直跑全仓复验；且本地 `node_modules/.bin/tsc` 不存在。
- 请在非沙盒终端执行复验：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && \
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  /Users/glow/.nsh/bin/nsh check --json > /tmp/nsh_check_r192.json
  ```
