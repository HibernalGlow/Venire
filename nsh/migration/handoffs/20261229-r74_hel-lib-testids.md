# V29-R74-HEL-LIB-TESTIDS · `PtiloLibraryPage` 5 个 `testID` 核验交接

- **Task**: `V29-R74-HEL-LIB-TESTIDS`（`r74-hel-lib-testids`）
- **Based on**: `nsh/migration/handoffs/20261229-r72_hel-split-library.md`（`PtiloLibraryPage.tsx` 已拆至 590 行）、`nsh/migration/handoffs/20261229-r66_hel-fix-lib-ts.md`
- **Status**: `DONE`（全部 5 个 `testID` 已在拆出的 `ptilo_library_page_sections.tsx` 中完整存在且被 `PtiloLibraryPage.tsx` 正常挂载，**无需补改源码**；因沙箱拦截 `/Users/glow/.nsh/bin/`，未标 `VERIFIED`，待宿主复跑 `nsh test` / 类型检查）
- **Commit**: 未执行 `git commit`

## 1. 核验结论（5 个目标 `testID` 均已存在）

`20261229-r66_hel-fix-lib-ts.md` 此前仅对 `PtiloLibraryPage.tsx` 单文件做了静态 grep，因此误判为“未检出”。实际经跨文件核查，这 5 个 `testID` 均已存在于 `nsh/workbench/pages/ptilo_library_page_sections.tsx`（由 `PtiloLibraryPage.tsx` 通过 `createLibraryExtractedSections(...)` 装配并在第 536–549 行渲染）：

| 目标 `testID` | 实际所在文件与行号 | 挂载/渲染条件 | `PtiloLibraryRealData.test.tsx` 对应断言 |
| --- | --- | --- | --- |
| `lib-state-loading` | `nsh/workbench/pages/ptilo_library_page_sections.tsx:286` | `testID={isLoading ? "lib-state-loading" : "lib-state-error"}`，`loadState === "loading"` | 第 47 行 |
| `lib-state-error` | `nsh/workbench/pages/ptilo_library_page_sections.tsx:286` | `testID={isLoading ? "lib-state-loading" : "lib-state-error"}`，`loadState === "error"` | 第 48、59 行 |
| `lib-state-retry-btn` | `nsh/workbench/pages/ptilo_library_page_sections.tsx:317` | `loadState === "error"` 且提供 `props.onRetry` 或 `props.onRefresh` | 第 60、71 行 |
| `lib-curation-empty-card` | `nsh/workbench/pages/ptilo_library_page_sections.tsx:382` | `activeSection === "curation"` 且 `folders.length === 0` | 第 14、34、86 行 |
| `lib-history-empty-card` | `nsh/workbench/pages/ptilo_library_page_sections.tsx:528` | `activeSection === "history"` 且 `items.length === 0` | 第 20、37、89 行 |

因此本次**未修改** `PtiloLibraryPage.tsx` 或 `ptilo_library_page_sections.tsx`，也未触碰任何红线文件。

## 2. 行数与红线合规性

| 文件路径 | 行数 | 上限 / 约束 | 结论 |
| --- | ---: | --- | --- |
| `nsh/workbench/pages/PtiloLibraryPage.tsx` | **590** | `<= 650` | **PASS**（未改动） |
| `nsh/workbench/pages/ptilo_library_page_sections.tsx` | **726** | `<= 1000` | **PASS**（未改动） |
| `nsh/workbench/pages/ptilo_library_page_shared.tsx` | **358** | `<= 1000` | **PASS**（未改动） |
| `nsh/workbench/pages/ptilo_library_page_fixtures.tsx` | **400** | `<= 1000` | **PASS**（未改动） |
| `nsh/workbench/App.tsx` | **437** | `<= 600` | **PASS**（未改动） |

- 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/pages/PtiloLibraryPage.tsx nsh/workbench/pages/ptilo_library_page_sections.tsx nsh/workbench/pages/ptilo_library_page_shared.tsx nsh/workbench/pages/ptilo_library_page_fixtures.tsx nsh/workbench/App.tsx` | `0` | `PtiloLibraryPage.tsx=590`、`ptilo_library_page_sections.tsx=726`、`ptilo_library_page_shared.tsx=358`、`ptilo_library_page_fixtures.tsx=400`、`App.tsx=437` |
| `grep -nE "lib-curation-empty-card|lib-history-empty-card|lib-state-loading|lib-state-error|lib-state-retry-btn" nsh/workbench/pages/*.tsx nsh/workbench/PtiloLibrary*.test.tsx` | `0` | 5 个 `testID` 全部命中 `ptilo_library_page_sections.tsx`（第 286、317、382、528 行），与 `PtiloLibraryRealData.test.tsx` 断言 1:1 匹配 |
| `ls -la /Users/glow/.nsh/bin/ 2>&1; /Users/glow/.nsh/bin/nsh --version 2>&1` | `126` | `Operation not permitted`（沙箱拦截 `~/.nsh/bin`） |
| `git status --short nsh/workbench/pages/PtiloLibraryPage.tsx ...` | `0` | 仅保留 r72 既有工作区状态（`M PtiloLibraryPage.tsx`、`?? ptilo_library_page_shared.tsx`）；本次未引入新源码改动（`vendor/ptilo`、`vendor/rossi` 为既有子模块状态，未触碰） |

## 4. 待宿主复跑项

请在宿主机终端（非沙箱拦截 `~/.nsh` 环境）复跑：

- `nsh test nsh/workbench/PtiloLibraryButtons.test.tsx nsh/workbench/PtiloLibraryRealData.test.tsx`
- `nsh check --offline`（或对应的 `tsc --noEmit`）
