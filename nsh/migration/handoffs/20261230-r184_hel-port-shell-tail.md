# V29-R184-HEL-PORT-SHELL-TAIL 回执

## 产出文件
- `nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx`（550 行，<= 580 硬规）

## 真源与 1:1 导出符号
1. `flutter/packages/venire_shell_ui/lib/src/venire_window_target_registry.dart`
   - `VenireWindowRemovalResult` (`notFound` / `removed` / `lastWindow`)
   - `VenireWindowTargetRegistry<T>`（复用 `VenireWindowTarget`，值键化 `moduleId\0instanceId` 并保持 `===` 身份校验：`length`/`isEmpty`/`values`/`entries`/`targets`/`focusedTarget`/`get`/`getOrCreate`/`focus`/`clear`/`remove`）
2. `flutter/packages/venire_search/lib/src/venire_search_host.dart`
   - `ViewScope` / `ViewScopeValue` / `ViewScopeProps`
   - `VenireSearchHost` / `VenireSearchHostProps`（默认 `mobileBreakpoint = 600`）
3. `flutter/packages/venire_search/lib/src/scaffold/scaffold.dart`
   - `AppBarSearchState`（`onSearch`/`query`/`withQuery`）
   - `ScaffoldKeyword`（`key`/`label`/`onDeleted`）
   - `AppBarSearchStateBuilder`
   - `ScaffoldState`（`isSearch`/`sorting`/`loading`/`searchQuery`/`handleToSearch`/`setSearchText`/`handleClearInput`/`handleExitSearching`/`handleCancelDockedSearch`/`handleExitAppBarLayer`/`toggleSorting`/`handleSearchShortcut`/`updateSearchState`/`syncProps`/`dispose`）
   - `Scaffold` / `ScaffoldProps`（顶部搜索展开、底部停靠搜索、关键词条与说明、`MAX_BAR_BUTTONS=3` 折叠至溢出菜单、`MAX_GROUPED_ACTIONS=2` 分组、`titleMenuItems`、表单底部确认条）
4. `flutter/packages/venire_search/lib/src/scaffold/scaffold_actions.dart`
   - `BaseScaffold` / `BaseScaffoldProps`
   - `sortModeAction`
   - 配套契约：`IconButtonData`、`PopupMenuItem`

## 硬规与边界
- 未触碰 `venire_swimlane`、`venire_telegram_ui`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`done_queue.jsonl`。
- 禁词扫描（`numberOfLines` / `accessibilityRole` / `errorContainer` / `\boutline\b`）：CLEAN。
- 箭头属性扫描（`style` / `accessibilityLabel` / `accessibilityState`）：CLEAN。
- 全量 8 处 `role="button"` 均含准确中文 `accessibilityLabel`。

## 验证命令与退出码
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
- `wc -l` / `grep` 禁词与箭头属性 / Python `role="button"` 核验 → `exit_code=0`（550 行，CLEAN）
- `cd nsh/workbench && ./node_modules/.bin/tsc --noEmit` → `DIRECT_TSC_RC=127`（`./node_modules/.bin/tsc: No such file or directory`）
- `ls /Users/glow/.nsh/bin` → `exit_code=0`，stderr：`Operation not permitted`（沙盒未对该命令放行 `/Users/glow/.nsh/bin`）
- `git status --short nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx` → `?? nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx`
