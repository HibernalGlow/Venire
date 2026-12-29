# V29-R72-HEL-SPLIT-LIBRARY-999 · `PtiloLibraryPage.tsx` 机械抽离交接

- **Task**: `V29-R72-HEL-SPLIT-LIBRARY-999`（`r72-hel-split-library`）
- **Based on**: `nsh/migration/handoffs/20261229-r68_hel-nsh40-linecount.md`（原 `PtiloLibraryPage.tsx` 达 `999` 行，距 `1000` 行红线仅 `1` 行）
- **Status**: `DONE`（代码拆分与 export 1:1 校验已完成；因沙箱拦截 `/Users/glow/.nsh/bin/`，未标 `VERIFIED`，待宿主复跑 `nsh test` / 类型检查）
- **Commit**: 未执行 `git commit`

## 1. 拆分结果与行数变化

| 文件路径 | 拆分前行数 | 拆分后行数 | 目标 / 红线 | 结论 |
| --- | ---: | ---: | --- | --- |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | 999 | **590** | `<= 680`（硬上限 `1000`） | **PASS**（减少 409 行） |
| `nsh/workbench/pages/ptilo_library_page_shared.tsx` | （新建） | **358** | `<= 1000` | **PASS** |
| `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` | 400 | 400 | 未改动 | PASS |
| `nsh/workbench/pages/ptilo_library_page_sections.tsx` | 726 | 726 | 未改动 | PASS |
| `nsh/workbench/App.tsx` | 437 | 437 | `<= 600` | **PASS** |

## 2. 抽离内容与兼容保障

1. **新建 `nsh/workbench/pages/ptilo_library_page_shared.tsx`（358 行）**：
   - 全部公开与共享契约类型/接口：`LibrarySharedStoreLike`、`LibraryArtworkItem`、`LibrarySectionId`、`LibraryLoadState`、`BookmarkRestrictMode`、`LibrarySortKey`、`HistoryTimeFilter`、`HistoryViewMode`、`SiteTagPanelMode`、`LibraryCurationGroup`、`LibraryCurationFolder`、`LibraryHistoryItem`、`LibraryTagEntry`、`LibraryMirrorStats`、`PtiloLibraryPageProps`。
   - 常量：`LIBRARY_RAIL_ITEMS`、`DEFAULT_LOCAL_KEPT_FIXTURE_IDS`。
   - 纯 helper：`collectLibraryTags`、`filterAndSortLibraryBookmarks`、`filterAndSortLibraryKeepWorks`、`filterLibraryFolders`、`filterLibraryHistory`、`filterLibrarySiteTags`、`nextLibrarySortKey`、`toggleIdInList`、`toggleAllIdsInList`、`mergeUniqueIds`、`removeMatchingLibraryTag`、`resolveLibraryActiveMeta`、`formatLibraryMirrorStatusText`、`hasLibraryThemeOverride`。
2. **`nsh/workbench/pages/PtiloLibraryPage.tsx`（590 行）**：
   - 完整保留 `export function PtiloLibraryPage` 与 `export default PtiloLibraryPage`。
   - 通过 `export type { ... } from "./ptilo_library_page_shared"` 完整重导出全部 15 个原有类型/接口。
   - 清理先前拆分后残留的未使用 import 与图标别名。
3. **红线遵守**：
   - 严禁改动的 `PtiloLibraryButtonsHarness.tsx` 与 `PtiloLibraryRealDataHarness.tsx` 未修改。
   - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `nsh/workbench/App.tsx`。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/pages/PtiloLibraryPage.tsx nsh/workbench/pages/ptilo_library_page_shared.tsx nsh/workbench/pages/ptilo_library_page_fixtures.tsx nsh/workbench/pages/ptilo_library_page_sections.tsx nsh/workbench/App.tsx` | `0` | `PtiloLibraryPage.tsx=590`、`ptilo_library_page_shared.tsx=358`、`App.tsx=437` |
| `python3` export 1:1 校验（对比 `git show HEAD:nsh/workbench/pages/PtiloLibraryPage.tsx`） | `0` | `head_exports=16`、`main_exports=16`、`missing_from_main=[]`、`extra_in_main=[]`、`missing_in_shared=[]`、`default=True` |
| `git status --short nsh/workbench/pages/PtiloLibraryPage.tsx nsh/workbench/pages/ptilo_library_page_shared.tsx nsh/workbench/PtiloLibrary*Harness.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/` | `0` | 仅修改 `PtiloLibraryPage.tsx`、新增 `ptilo_library_page_shared.tsx`；两个 Harness 保持未修改 |
| `ls -la /Users/glow/.nsh/bin/` | `0`（stderr 拦截） | `Operation not permitted`（沙箱拦截 `~/.nsh`）；`nsh/node_modules/.bin/` 与 `nsh/workbench/node_modules/.bin/` 不存在 |

## 4. 待宿主复跑项

请在宿主机终端（非沙箱拦截 `~/.nsh` 环境）复跑以下命令确认零类型/运行时回归：

- `nsh test nsh/workbench/PtiloLibraryButtons.test.tsx nsh/workbench/PtiloLibraryRealData.test.tsx`
- 对应的 TypeScript 类型检查（如 `tsc --noEmit`）
