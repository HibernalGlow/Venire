# Handoff: group-search-ranking -> coordinator (`V28-IMPL-NSH5-6-TESTCLEAN-R41`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5` / `NSH-6` 测试去外网依赖核查与空/错/重置断言闭环
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（4 个测试与 Harness 文件零外网依赖、零硬编码 hex、零假数据兜底已核查；实测空/错/重置按钮回调断言已补齐；待宿主机复跑 `nsh test --offline`）

## 1. 写域与边界合规
- 仅修改/新增：
  - `nsh/workbench/search/SearchResultsPane.test.tsx`（补齐 `清空搜索`、`刷新重试`、`重试`、`返回看板` 真实按钮点击与回调计数递增断言）
  - 本 handoff 文件
- **未触碰**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行**：`git commit`。

## 2. 外网依赖与卫生核查（实测 `exit 0`）
| 文件 | 行数 | 外网 URL | 网络调用 (`fetch`/`dispatchRpc`) | 硬编码 hex | `numberOfLines` | `<svg>` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `nsh/workbench/search/SearchResultsPane.test.tsx` | 64→72 | **0** | **0** | **0** | **0** | **0** |
| `nsh/workbench/search/SearchResultsPaneTestHarness.tsx` | 187 | **0** | **0** | **0** | **0** | **0** |
| `nsh/workbench/LocalRankingShowcase.test.tsx` | 149 | **0** | **0** | **0** | **0** | **0** |
| `nsh/workbench/LocalRankingShowcase.tsx` | 279 | **0** | **0** | **0** | **0** | **0** |

## 3. 空/错/重置断言覆盖汇总
- **`SearchResultsPane.test.tsx`**：
  - 4 类空态（作品/画师/小说/本地预设）、错误态透传、超长标题截断渲染、错误态切回空态恢复；
  - 新增真实交互回调递增断言：`清空搜索` → `clear:1`、`刷新重试` → `refresh:1`、错误态 `重试` → `refresh:2`、`返回看板` → `back:1`。
- **`LocalRankingShowcase.test.tsx`**：
  - 已有完整空态（`暂无榜单数据` + `开始采集` 恢复）、错误态（`榜单加载失败` + `重试` 恢复）、`filterBadge`（`2 → 0 → 2`）与重置（`2 → 0`）、排序 3 步循环与周期 4 步循环断言。
