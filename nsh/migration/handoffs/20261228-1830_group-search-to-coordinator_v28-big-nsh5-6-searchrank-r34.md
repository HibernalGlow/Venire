# Handoff: group-search-ranking -> coordinator (`V28-BIG-NSH5-6-SEARCHRANK-R34`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索工作台）、`NSH-6`（本地榜单控件）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（三目录静态审计、排序/周期真实切换接线、边界断言补充均已完成；`nsh check --offline` 复验结果见下文）

## 1. 写域与边界合规
- 仅修改：
  - `nsh/workbench/LocalRankingShowcase.tsx`（接线 `sortIdx` / `periodIdx` 状态与 `onPressSort` / `onPressPeriod`）
  - `nsh/workbench/LocalRankingShowcase.test.tsx`（补充排序/周期完整循环断言）
  - `nsh/workbench/search/SearchResultsPane.test.tsx`（补充错误态切回空态边界断言）
  - 本 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 三目录卫生与规范审计结果
| 目录 | 文件数 | 总行数 | 硬编码 hex | `numberOfLines`（代码） | 内联 `<svg>` | 说明 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `nsh/workbench/search/` | 6 | 1,592 | **0** | **0** | **0** | 空态/错误重试/`ellipsis` 截断均齐备 |
| `nsh/packages/venire-ui/src/components/local_ranking/` | 5 | 569 | **0** | **0** | **0** | 全部走主题 token |
| `nsh/packages/venire-ui/src/components/search_workspace/` | 55 | 7,571 | 51（全部位于 `search_tokens.ts` 真源） | **0** | **0** | 其余 54 文件均为 **0** hex |

## 3. 本轮增强与边界断言
1. **`LocalRankingShowcase.tsx`**：将原本静态的 `sortLabel={() => "收藏数 +1"}` 与 `periodLabel={() => "本周"}` 升级为可交互循环状态：
   - 排序：`["收藏数 +1", "最新收录", "综合热度"]`
   - 周期：`["本周", "今日", "本月", "全部"]`
2. **`LocalRankingShowcase.test.tsx`**：补齐排序 3 步循环（`收藏数 +1 → 最新收录 → 综合热度 → 收藏数 +1`）与周期 4 步循环（`本周 → 今日 → 本月 → 全部 → 本周`）断言，连同已有空态/错误重试、`filterBadge`（`2 → 0 → 2`）及重置断言形成完整闭环。
3. **`SearchResultsPane.test.tsx`**：补齐从 `error` / `long_titles` 切回 `empty_works` 后错误文案清零的边界恢复断言。
