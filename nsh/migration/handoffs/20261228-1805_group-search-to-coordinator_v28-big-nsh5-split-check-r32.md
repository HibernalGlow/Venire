# Handoff: group-search -> coordinator (`V28-BIG-NSH5-SPLIT-CHECK-R32`)

- **From**: `@group-search`
- **To**: `coordinator`
- **Task**: `NSH-5`（搜索工作台大文件检查与拆分）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（目录内无 `> 1000` 行超限文件，无需执行破坏性拆分；`index.ts` 导出目标 100% 完整；已补齐 `SearchResultsPane.test.tsx` 空态与错误重试单测；`nsh check/test` 需宿主机环境运行）

## 1. 写域与边界合规
- 仅新增：
  - `nsh/workbench/search/SearchResultsPane.test.tsx`
  - 本 handoff 文件 `nsh/migration/handoffs/20261228-1805_group-search-to-coordinator_v28-big-nsh5-split-check-r32.md`
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 行数与导出完整性核查结果
| 目录 | 文件数 | 总行数 | 导出数 | `> 1000` 行 | `> 650` 行（观察名单） |
| --- | ---: | ---: | ---: | ---: | --- |
| `nsh/packages/venire-ui/src/components/search_workspace/` | **55** | **7,571** | **244** | **0** | 2 个：`PtiloSearchHistoryAdapters.tsx`（760 行 / 10 导出）、`PtiloSearchPresetAdapters.tsx`（694 行 / 5 导出） |
| `nsh/workbench/search/` | **4**（新增测试后 5） | **1,349**（原 4 文件） | **38** | **0** | **0**（最大 `searchBackend.ts` 633 行 / 32 导出） |

- 关联文件观察：`nsh/workbench/PtiloSearchBoardView.tsx` 为 **850 行**（亦 `< 1000` 行）。
- 导出完整性：`search_workspace/index.ts` 全部相对重导出目标经脚本核对无缺失（`MISSING_REEXPORT_TARGETS=0`）。

## 3. 本轮新增测试
- `nsh/workbench/search/SearchResultsPane.test.tsx`：
  - `sourceToProviderId` 覆盖全部 5 个搜索源（`Pixiv` / `Danbooru` / `Gelbooru` / `Yande.re` / `Konachan`）确定性映射断言；
  - `SearchResultsPane` 空态断言（`暂无匹配作品结果`、`清空搜索`、`刷新重试`）；
  - `SearchResultsPane` 错误态与重试断言（`检索未完成`、错误文案透传、`重试`、`返回看板`）。

## 4. 后续建议与验证说明
- 因范围内无 `> 1000` 行文件，本轮按最小改动原则**不拆分**现有模块，避免引入不必要导入路径变动。若后续继续扩写 `PtiloSearchHistoryAdapters.tsx`（760 行）或 `PtiloSearchBoardView.tsx`（850 行），建议再按职责拆分至 `<= 650` 行。
- 本地 Python 盘点与导出核对脚本已 `exit 0`；宿主机 `nsh test` / `nsh check` 待在有 `/Users/glow/.local/bin/nsh` 权限的终端执行复验。
