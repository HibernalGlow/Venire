# V29-R212F-HEL-DISCOVER — NSH 禁用 API 清零回执

- **轮次/分片**：`V29-R212F-HEL-DISCOVER`（discover 分片，22 文件）
- **时间**：`2026-12-30`
- **范围**：严格限定以下 22 个文件，未改动任何其它源码、禁止路径或 git 暂存区。
- **验证状态**：**静态扫描自检通过（0 命中，`scope_issues=0`）**；按要求未跑 `cargo`、未跑全仓测试、未采集 Flutter 与 NSH 真实截图及四联图对比（缺截图证据，**不标 VERIFIED**）。

## 1. 文件清单与改动前后禁用 API 计数

| 文件 | 改动前命中 | 改动后命中 | 处理说明 |
| --- | --- | --- | --- |
| `PtiloShaftRankCardsAdapter.tsx` | `Each`: 2, `If`: 20, `key_prop`: 1 | 0 | 全部 `<If>` 改为三元条件，`<Each of={previews()}>` 改为 `previews().map((art) => ...)`（无 `key=`，回调内 `art()`→`art`） |
| `PtiloShaftRankControls.tsx` | `If`: 2 | 0 | `<If when={highlighted}>` 改为 `{highlighted ? (...) : null}` |
| `ptilo_discover_view.tsx` | `key_prop`: 3, `ScrollView`: 3, `bare_token_str`: 1 | 0 | `ScrollView`→`Scroll`（自 `'nsh'` 导入），移除 3 处 `key=`，`"primaryContainer"`→`theme().colors.primaryContainer` |
| `ptilo_horizontal_feed_pager.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 4 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，4 处裸 token→`scheme().*` |
| `ptilo_local_ranking_board.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 11 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，11 处裸 token→`scheme().*`；补齐 `Tree__PresetRankBadgeOverlay_build` 的 `theme`/`scheme` |
| `ptilo_local_ranking_config_sheet.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 4 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，4 处裸 token→`scheme().*` |
| `ptilo_local_ranking_run_controls.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*`；补齐 `Tree_PtiloLocalRankingRunControls_build` 的 `theme`/`scheme` |
| `ptilo_ranking_and_search_views.tsx` | `Each`: 2, `key_prop`: 1, `bare_token_str`: 5 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()`，5 处裸 token→`scheme().*` |
| `ptilo_recommend_view.tsx` | `Each`: 6, `key_prop`: 3, `bare_token_str`: 7 | 0 | 移除 `Each` 导入，3 处 `<Each>`→`.map()`，7 处裸 token→`scheme().*`；补齐 `Tree__ExpressiveRankBadge_build` 的 `theme`/`scheme` |
| `ptilo_recommendation_batch_detail.tsx` | `Each`: 2, `key_prop`: 1, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*` |
| `ptilo_recommendation_history_cards.tsx` | `Each`: 6, `key_prop`: 3, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，3 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*`；补齐 `Tree__HistoryLocatorState_build`、`Tree__HistoryRetentionState_build` 的 `theme`/`scheme` |
| `ptilo_recommendation_history_page.tsx` | `Each`: 2, `key_prop`: 1, `bare_token_str`: 3 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()`，3 处裸 token→`scheme().*` |
| `ptilo_recommendation_paging.tsx` | `errorContainer`: 1, `onErrorContainer`: 1, `bare_token_str`: 3 | 0 | `containerColor="errorContainer"`→`scheme().error`，`scheme().onErrorContainer`→`scheme().onError`，补齐 `Tree_PtiloRecommendationSource_build` 的 `theme`/`scheme` |
| `ptilo_recommended_artists_store.tsx` | `Each`: 6, `key_prop`: 3, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，3 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*` |
| `ptilo_shaft_rank_cards.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 10 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，10 处裸 token→`scheme().*`；补齐 `Tree__MetricPill_build`、`Tree_PtiloShaftRankBadge_build` 的 `theme`/`scheme` |
| `ptilo_shaft_rank_view.tsx` | `Each`: 8, `key_prop`: 4, `bare_token_str`: 9 | 0 | 移除 `Each` 导入，4 处 `<Each>`→`.map()`，9 处裸 token→`scheme().*`；补齐 `Tree__PtiloShaftRankViewState__buildFilterRow` 的 `theme`/`scheme` |
| `ptilo_social_feed_layout.tsx` | `Each`: 4, `key_prop`: 2 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()` |
| `ptilo_social_post_card.tsx` | `Each`: 2, `key_prop`: 1, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*`；补齐 `Tree__SocialPostAuthor_build_buildTrailingPills` 的 `theme`/`scheme` |
| `ptilo_social_post_flare.tsx` | `Each`: 2, `key_prop`: 1, `bare_token_str`: 3 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()`，3 处裸 token→`scheme().*`；补齐 `Tree__FlareSocialPostCard_build` 的 `theme`/`scheme` |
| `ptilo_social_post_flare_actions.tsx` | `Each`: 2, `key_prop`: 1 | 0 | 移除 `Each` 导入，1 处 `<Each>`→`.map()` |
| `ptilo_social_post_media.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 3 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，3 处裸 token→`scheme().*`；补齐 `Tree__SocialMiniBadge_build`、`Tree__SocialPostMediaState_build` 的 `theme`/`scheme` |
| `ptilo_timeline_feed.tsx` | `Each`: 4, `key_prop`: 2, `bare_token_str`: 6 | 0 | 移除 `Each` 导入，2 处 `<Each>`→`.map()`，6 处裸 token→`scheme().*` |

> 说明：
> - 改动前全部 22 文件均无 `<Pressable>`、`onCleanup`、`numberOfLines=`、`<Image fit=...>`、`outline`、`accessibilityRole`、`id=` 命中。
> - 全部 35 处动态 `accessibilityLabel={...}` 经核查均返回 `string`（含三元/模板字符串/回退值），未出现 `undefined`。
> - 汇总对比：`Each` `72 → 0`、`If` `22 → 0`、`key=` `39 → 0`、`ScrollView` `3 → 0`、`errorContainer` `1 → 0`、`onErrorContainer` `1 → 0`、裸 token 字符串 `99 → 0`（总计 `237 → 0`，不含本即合法的 `accessibilityLabel` 字符串表达式 35 处）。

## 2. 静态自检结果

- 扫描命令：针对上述 22 文件运行 Python 正则静态扫描与导出函数作用域复检（`theme`/`scheme`）。
- 退出码：`0`
- 输出：`FINAL CHECK: banned_api_sum=0, scope_issues=0`
- `git diff --stat`（仅限 22 文件）：`22 files changed, 259 insertions(+), 339 deletions(-)`。
- 禁止路径检查：未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` 或提交。
- `zeron status`：退出码 `0`（`Engine: running (pid 695)`，IPC `not listening on 127.0.0.1:27654`）。

## 3. 剩余风险与后续步骤

1. **视觉与交互未做截图验收**：按本卡要求未跑 `cargo` 和全仓测试，未采集 Flutter 与 NSH 真实截图及 `compare_parity.py` 四联图，当前不可标为 `VERIFIED`。
2. **局部 `onPress` 与 `role="button"`**：部分既有文件在 `<View>` 上使用 `onPress` / `role="button"`（非本次 `<Pressable>` 清零目标），若后续全量 typecheck 要求统一改为 `onClick` + `cursor: 'pointer'`，建议在专项轮次统一收口。
3. **`PtiloShaftRankCardsAdapter.tsx` 内联 `.map()` 与 `nsh-m3` 语义色运行时**：`nsh-m3` 组件在传 hex 颜色值与 token 名称时的最终视觉对比度，需在后续截图四联图验收中一并确认。
