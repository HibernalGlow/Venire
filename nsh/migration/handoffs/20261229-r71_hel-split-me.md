# V29-R71-HEL-SPLIT-ME-1030 · `PtiloMePage.tsx` 机械拆分交接

- **Task**: `V29-R71-HEL-SPLIT-ME-1030`（`r71-hel-split-me`）
- **Based on**: `nsh/migration/handoffs/20261229-r68_hel-nsh40-linecount.md`
- **Status**: `DONE`（待宿主复跑 `~/.nsh/bin/nsh test` 后方可标为 `VERIFIED`；未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`，未执行 `git commit`）
- **Environment Check**: `/Users/glow/.local/zeron-cli/zeron status` exit code `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）

## 1. 拆分结果与行数对照

沿用同目录 `ptilo_me_page_board.tsx` / `ptilo_me_page_parts.tsx` 命名与职责规范，将 `PtiloMePage.tsx`（原 1,030 行）中的公共类型与独立 UI 区块机械抽离，保留全部原有 `export`：

| 文件路径 | 变更 | 行数 | 说明 |
| --- | --- | ---: | --- |
| `nsh/workbench/pages/PtiloMePage.tsx` | 修改 | **424** | 目标 `<= 580` 行 **PASS**；保留状态、Store 绑定、Board 调度、`PtiloMePage` 及全部 5 个类型 `export type { ... }` 重导出 |
| `nsh/workbench/pages/ptilo_me_page_types.ts` | 新增 | **134** | `PtiloMeNavTabId`、`PtiloMeSharedStoreLike`、`PtiloMeAccountSummaryLike`、`PtiloMeArtworkLike`、`PtiloMePageProps` |
| `nsh/workbench/pages/ptilo_me_page_sections.tsx` | 新增 | **693** | `MePageTitleRow`、`MeHeroSection`、`MeDirectEntriesSection`、`MeDownloadStatusAndAuthBanners`、`MeWorkbenchBoardHeader` |
| `nsh/workbench/pages/ptilo_me_page_board.tsx` | 未改 | **495** | 既有 `import type { PtiloMePageProps } from "./PtiloMePage"` 通过重导出保持兼容 |
| `nsh/workbench/pages/ptilo_me_page_parts.tsx` | 未改 | **389** | 既有 `import type { PtiloMeAccountSummaryLike, PtiloMeArtworkLike } from "./PtiloMePage"` 通过重导出保持兼容 |

## 2. 导出兼容性校验

已保留全部原有 `export`：
- `PtiloMeNavTabId`（re-exported from `./ptilo_me_page_types`）
- `PtiloMeSharedStoreLike`（re-exported from `./ptilo_me_page_types`）
- `PtiloMeAccountSummaryLike`（re-exported from `./ptilo_me_page_types`）
- `PtiloMeArtworkLike`（re-exported from `./ptilo_me_page_types`）
- `PtiloMePageProps`（re-exported from `./ptilo_me_page_types`）
- `PtiloMePage`（function export）

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/pages/PtiloMePage.tsx nsh/workbench/pages/ptilo_me_page_types.ts nsh/workbench/pages/ptilo_me_page_sections.tsx nsh/workbench/pages/ptilo_me_page_board.tsx nsh/workbench/pages/ptilo_me_page_parts.tsx` | `0` | `PtiloMePage.tsx = 424`（`<= 580` PASS），其余拆分文件均 `< 1000` 行 |
| `wc -l nsh/workbench/App.tsx` | `0` | `436` 行（`<= 600` PASS） |
| `python3` 导出完整性脚本 | `0` | `EXPORTS_OK: PtiloMeNavTabId, PtiloMeSharedStoreLike, PtiloMeAccountSummaryLike, PtiloMeArtworkLike, PtiloMePageProps, PtiloMePage` |
| `ls -la nsh/workbench/node_modules/.bin/tsc` / `npx --yes tsc ...` | `0` | 沙箱 `/bin/sh` 无 `npx` 且无本地 `node_modules/.bin/tsc` |
| `/Users/glow/.nsh/bin/nsh test MeShowcase.test.tsx PtiloMeDownloadQueue.test.tsx MeStripParityShowcase.test.tsx` | `126` | **沙箱拦截**：`Operation not permitted`（`/Users/glow/.nsh/bin` 未在当前聊天连接边界内）— **待宿主复跑** |

## 4. 待宿主复跑清单

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test MeShowcase.test.tsx PtiloMeDownloadQueue.test.tsx MeStripParityShowcase.test.tsx
```

未执行 `git commit`，未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
