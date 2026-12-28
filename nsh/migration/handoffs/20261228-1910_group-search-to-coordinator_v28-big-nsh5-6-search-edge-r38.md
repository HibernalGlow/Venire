# Handoff: group-search-ranking -> coordinator (`V28-BIG-NSH5-6-SEARCH-EDGE-R38`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索工作台）、`NSH-6`（本地榜单）高并发/空结果/异常恢复单测与审计
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（竞态保护机制与零硬编码 hex 审计完成，新增纯函数边界单测 `searchEdge.test.ts`；待宿主机复跑 `nsh check` / `nsh test`）

## 1. 写域与边界合规
- 仅新增：
  - `nsh/workbench/search/searchEdge.test.ts`
  - 本 handoff 文件
- **未触碰**：热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。
- **未执行**：`git commit`。

## 2. 竞态保护与卫生核查结果
| 文件 | 行数 | 硬编码 hex | `numberOfLines` | 竞态保护 |
| --- | ---: | ---: | ---: | --- |
| `nsh/workbench/search/searchBackend.ts` | 633 | **0** | **0** | 无状态 RPC 适配层（由调用方持有序列号门控） |
| `nsh/workbench/search/SearchResultsPane.tsx` | 358 | **0** | **0** | 纯展示组件，完整空态/错误重试文案（`刷新重试`、`重试`、`返回看板`） |
| `nsh/workbench/PtiloSearchBoardView.tsx` | 850 | **26**（仅记录不改） | **0** | **双序列号保护**：`historySeq`（L163/168/173）+ `searchSeq`（L124/185/210/226/232/258/266/280/292 等共 16 处命中） |
| `local_ranking/PtiloLocalRankingMotion.ts` | 54 | **0** | **0** | 纯函数，边界钳制 `[0.2, 0.85]` |
| `local_ranking/PtiloLocalRankingRunControls.tsx` | 197 | **0** | **0** | `nsh-m3` 原生控件 |
| `local_ranking/PtiloLocalRankingToolbar.tsx` | 119 | **0** | **0** | `nsh-m3` 原生控件 |

## 3. 新增纯函数边界单测（`searchEdge.test.ts`）
1. **并发乱序丢弃**：慢旧请求（失败）晚于快新请求（成功）完成时，旧响应及错误不得覆盖新结果。
2. **错误透出与重试恢复**：新请求失败正确展示错误文案，后续重试成功清空错误并填入结果。
3. **空白历史词短路**：`recordHistoryTerm` 对空串与纯空白安全返回。
4. **空结果与不支持源并发核对**：`Promise.all` 并发调用空查询及 Booru 源（`Yande.re` / `Danbooru`），确认返回结构化空数组与 `unsupported: true`，零假数据兜底。
5. **进度钳制边界**：`evalRankingProgress` 对负值、0、中点、满额、溢出时间戳全部安全钳制。

## 4. 观察项
- `nsh/workbench/PtiloSearchBoardView.tsx` 仍存在 **26 处硬编码 hex**，后续可单独安排迁至 `VenireExpressiveThemeProvider` / `theme().colors.*`。
