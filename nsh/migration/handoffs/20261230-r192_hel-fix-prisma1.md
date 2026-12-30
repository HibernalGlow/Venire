# V29-R192-HEL-FIX-PRISMA1 回执

- **任务**: 清零 `nsh/workbench/src/flutter_parity/module_prisma/creator_pages_part2.tsx` 在 `/tmp/nsh_check_r187.json` 中的 22 处 TS 错误
- **目标文件**: `nsh/workbench/src/flutter_parity/module_prisma/creator_pages_part2.tsx`（466 行，未超 1000 行）
- **状态**: **已核验全部 22 处原报错已在工作区修复（本轮无新增改动）**；受沙盒权限限制未能直接执行 `nsh check` 复跑

## r187 22 处报错逐项核对（对照当前盘面与 `nsh-m3.d.ts`）

1. `TS2305` (L6) `Module '"nsh"' has no exported member 'Input'` → 已移除；L6 仅导入 `{ Image, Scroll, Text, View, cleanup, signal, type JSX, type ViewStyle }`，L7 从 `nsh-m3` 导入 `TextField`
2. `TS2322` (L90/98/101/165/173/178/378/387/410/413，共 10 处) `IconButton accessibilityLabel` 传 `() => string` → 全部已改为 `string`（符合 `nsh-m3.d.ts` `IconButtonProps.accessibilityLabel: string`）
3. `TS2322` (L193/204/212/223/403，共 5 处) `key` 属性不存在于 `ChipProps`/`ViewProps`/`CardProps` → 全部已移除
4. `TS2339` (L385/386/388，共 3 处) `errorContainer` / `onErrorContainer` 不存在于 `VenireResolvedColors` → 已改为 `colors.error` / `colors.onError`
5. `TS7006` (L437/439，共 2 处) `onChange={(v) => ...}` 参数隐式 `any` → 已改用 `nsh-m3` `TextField` 并写为 `onChange={(e) => userText.set(e.value)}` / `cookieText.set(e.value)`（cookie 栏使用 `masked`）
6. `TS2345` (L455，1 处) `Switch onChange` 传对象给 `boolean` → 已改为 `onChange={(e) => pushLocal.set(e.checked)}`（符合 `nsh-m3.d.ts` `SwitchProps.onChange`）

## 导出保留核查

- `buildCreatorWorkReaderRequest`、`CreatorWorkImageGalleryPageProps`、`CreatorWorkImageGalleryPage`、`CreatorWorkDetailPageProps`、`CreatorWorkDetailPage`
- `PawchiveAppSettings`、`PawchiveSyncResult`、`PawchiveAccountsStoreLike`、`PawchiveSyncServiceLike`、`PawchiveAccountsSheetProps`、`PawchiveAccountsSheetOptions`、`registerPawchiveAccountsSheetPresenter`、`showPawchiveAccountsSheet`、`PawchiveAccountsSheet`

## 约束与验证说明

- 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`
- 实时验证：本沙盒直接执行 `/Users/glow/.nsh/bin/nsh check --json` 返回 `EXIT_CODE=126`（`Operation not permitted`），且 `nsh/workbench/node_modules/.bin/tsc` 不存在；需在宿主机终端或允许执行 `nsh` 的 Zeron 会话中复跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh check --json` 确认 `creator_pages_part2.tsx` 为 0 报错。
