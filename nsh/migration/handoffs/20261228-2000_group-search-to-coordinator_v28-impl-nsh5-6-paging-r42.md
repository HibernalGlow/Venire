# V28-IMPL-NSH5-6-PAGING-R42 Handoff

- **Task**: `V28-IMPL-NSH5-6-PAGING-R42`（`NSH-5` / `NSH-6` 分页加载更多节流保护、末页结束提示、零硬编码 hex 与纯函数单测）
- **Date**: `2026-12-28`
- **Status**: `IMPL_COMPLETE`（静态卫生审计通过；`nsh check` / `nsh test` 待宿主机执行）
- **Strict Constraints**: 未执行 `git commit`；未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 改动清单

1. **新增** `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPagination.ts`（76 行，`hex=0`）
   - `DEFAULT_LOAD_MORE_THROTTLE_MS = 400`
   - `createLoadMoreThrottleGuard(cooldownMs)`：提供 `tryAcquire(nowMs)`、`reset()`、`remainingMs(nowMs)`，防止快速连点触发重复分页请求，并对负数冷却时间做 `Math.max(0, cooldownMs)` 钳制。
   - `resolvePaginationFooterMode(input)`：统一输出 `"hidden" | "load_more" | "loading_more" | "end"`（检索中/错误态/空列表时隐藏，末页且有数据时显示结束提示）。
   - `formatPaginationEndLabel(itemCount, unit)`：格式化末页提示（如 `已显示全部 24 项` / `已显示全部 120 件`），并对非正数/小数做安全处理。
2. **更新** `nsh/packages/venire-ui/src/components/local_ranking/index.ts`（5 行）
   - 导出 `./PtiloLocalRankingPagination`。
3. **更新** `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`（327 行，`hex=0`）
   - 新增严格可选属性 `hasMore`、`loadingMore`、`onLoadMore`、`loadMoreThrottleMs`（完全向后兼容既有调用方）。
   - 内部接入 `createLoadMoreThrottleGuard` 与 `resolvePaginationFooterMode`，复用 `nsh-m3` `Button`（`ptilo-local-ranking-load-more-btn`）与语义色末页提示（`ptilo-local-ranking-end-hint`：`已显示全部 N 件`）。
4. **更新** `nsh/workbench/search/SearchResultsPane.tsx`（412 行，`hex=0`）
   - 复用 `createLoadMoreThrottleGuard`、`resolvePaginationFooterMode`、`formatPaginationEndLabel`。
   - 新增可选 `loadMoreThrottleMs?: number`，在 `handleLoadMore` 中增加状态守卫 + 冷却节流保护。
   - 为加载更多按钮添加 `testID="search-results-load-more-btn"`；末页时渲染 `testID="search-results-end-hint"`，按当前 Tab 区分单位（画师 `位` / 小说 `篇` / 作品 `件`）。
5. **新增** `nsh/workbench/search/searchPaging.test.ts`（104 行，`hex=0`、`urls=0`、`net=0`）
   - 覆盖节流放行/拦截/冷却恢复、`reset()` 与负冷却钳制、`resolvePaginationFooterMode` 全分支、`formatPaginationEndLabel` 单位与边界钳制。

## 静态审计结果（`exit 0`）

| 文件 | 行数 | `hex` | `numberOfLines` | `<svg>` | `urls` | `net` |
| --- | --- | --- | --- | --- | --- | --- |
| `nsh/workbench/search/SearchResultsPane.tsx` | 412 | 0 | 0 | 0 | 0 | 0 |
| `nsh/workbench/search/searchPaging.test.ts` | 104 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/index.ts` | 5 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPagination.ts` | 76 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx` | 327 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx` | 123 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingGlyph.tsx` | 179 | 0 | 0 | 0 | 0 | 0 |
| `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion.ts` | 54 | 0 | 0 | 0 | 0 | 0 |

## 宿主机核验命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline
```
