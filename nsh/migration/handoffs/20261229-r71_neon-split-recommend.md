# V29-R71-NEON-SPLIT-RECOMMEND-1815 · `PtiloRecommendPage.tsx` 四模块安全拆分交接

- **Task**: `V29-R71-NEON-SPLIT-RECOMMEND-1815`（`r71-neon-split-recommend`）
- **Card**: `NSH-40`（`[细节打磨] 跨页小细节缺陷巡检与修复（图标/圆角/截断/间距/状态一致性）`）
- **Based on**: `nsh/migration/handoffs/20261229-r68_hel-nsh40-linecount.md`
- **Status**: `DONE_PENDING_HOST_TEST`（已完成 `PtiloRecommendPage.tsx` 1815 行 → 4 个高内聚模块拆分，主入口收敛至 **520 行** `<= 580` 行、全量 8 项原有公共导出与 NSH 0.11 细粒度信号响应式行为 100% 保留、`group_page_recommend` 下 `nsh check --offline` 针对拆出的 3 个 UI/入口模块零新增 TS 报错；因沙箱环境下 `nsh/workbench` 调用 `cargo metadata` 报 `No such file or directory (os error 2)` 未取得 `RecommendShowcase.test.tsx` 实时单测输出，**未标为 `VERIFIED`**）
- **Scope**: 仅改动 `nsh/workbench/pages/PtiloRecommendPage.tsx`、新增 3 个同目录拆分子模块及本 handoff。未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 拆分结果总览（1815 行 → 4 个高内聚模块，全部 `<= 1000` 行，主入口 `<= 580` 行）

| 文件路径 | 行数 | 职责边界 |
| --- | ---: | --- |
| `nsh/workbench/pages/ptilo_recommend_page_shared.tsx` | **204** | 公共类型与常量：`RecommendMediaLens`、`resolveRecommendFeedState` / `RecommendFeedStatus`（重导出）、`RECOMMEND_REFRESH_THROTTLE_MS`、`RECOMMEND_RETRY_COOLDOWN_MS`、`PtiloRecommendBatchInfo`、`PtiloRecommendPageProps`、`SagePalette`、`mapThemeColorsToPalette`、`M3_ICONS`、`formatCompactCount`、`DEFAULT_FALLBACK_COVERS`、`resolveTagSeedColor`、`INFO_STYLE_LABELS`、`ASPECT_MODE_LABELS`、`LENS_LABELS` |
| `nsh/workbench/pages/ptilo_recommend_page_cards.tsx` | **500** | 卡片与徽章组件：`ExpressiveRankBadge`（M3E `cookie7Sided`/`flower`/`softBurst` + `Badge`）、`HistoryBatchCard`（推荐批次预览卡）、`RecommendArtworkCard`（支持 `overlay`/`below`/`classic`/`minimal` 信息密度模式、多页探出预览条、标签/画师跳转与收藏心形按钮） |
| `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` | **822** | 页面结构子区块：`RecommendRankingStrip`（今日排行榜横向轮播）、`RecommendHeaderBar`（桌面/移动顶栏、推荐/标签 Connected `ButtonGroup` 与操作按钮组）、`RecommendInlinePanels`（错误重试横幅、密度与画幅切换浮层、更多菜单、筛选状态条、推荐批次历史抽屉）、`RecommendTrendingTagsTab`（热门标签空态与 Bento 网格）、`RecommendEmptyOrLoadingFeed`（瀑布流骨架屏与空态恢复引导卡）、`RecommendPagingFooter`（加载更多与批次历史底栏） |
| `nsh/workbench/pages/PtiloRecommendPage.tsx` | **520** | 主入口 `PtiloRecommendPageInner` / `PtiloRecommendPage`：主题与 `FreyaSharedStore` 配置接入、状态信号与 `fetchFeed`/`fetchTrendingTags`/`setBookmark` 节流冷却逻辑、瀑布流 `PtiloMasonryGrid` 装配，以及全部原有外部 `export` 重导出 |

## 2. 导出与行为兼容性核对

`nsh/workbench/pages/PtiloRecommendPage.tsx` 完整保留原有全部导出符号（零增删、签名不变）：
- `RecommendMediaLens`（type）
- `resolveRecommendFeedState`（function）与 `RecommendFeedStatus`（type）
- `RECOMMEND_REFRESH_THROTTLE_MS`（const = `800`）
- `RECOMMEND_RETRY_COOLDOWN_MS`（const = `1500`）
- `PtiloRecommendBatchInfo`（interface）
- `PtiloRecommendPageProps`（interface）
- `PtiloRecommendPage`（function，保留原 `VenireExpressiveThemeProvider` 包装体与 `appearanceOverride` / `amoledBlack` 契约，满足 `RecommendShowcase.test.tsx` 的 `PtiloRecommendPage.toString()` 断言）

所有 `testID`（`ptilo-recommend-page`、`recommend-tab-group`、`recommend-action-group`、`recommend-error-banner`、`recommend-density-popover`、`recommend-history-drawer`、`recommend-tags-empty`、`recommend-trending-tags-grid`、`recommend-ranking-strip`、`recommend-waterfall-skeleton`、`recommend-empty-state`、`recommend-masonry-grid`、`recommend-paging-footer`）与全部 `accessibilityLabel` 原样保留，无视觉、布局或交互行为变更。

## 3. 验证命令、退出码与结果

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| Python 静态与契约校验（4 文件行数、括号平衡、导出列表、`numberOfLines`/`<svg`/静默 catch 检查） | `Venire` | `0` | `shared=204`, `cards=500`, `sections=822`, `PtiloRecommendPage=520`（`<= 580` PASS）；4 文件均 `brace_diff=0`, `paren_diff=0`, `nol=False`, `svg=False`, `silent_catch=False`；`Missing exports: []` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `nsh/migration/screenshots/group_page_recommend` | `1` | `PtiloRecommendPage.tsx`、`ptilo_recommend_page_cards.tsx`、`ptilo_recommend_page_sections.tsx` **全部 0 条 TS 报错**；`ptilo_recommend_page_shared.tsx` 仅报该旧快照子工程 `.nsh/types` 缺少 `nsh-m3/icons/rounded` 5 个既有图标常量（`AUTO_AWESOME`/`BOOKMARK`/`FAVORITE`/`REFRESH`/`SEARCH`，原单文件即如此） |
| `PATH="/Users/glow/.cargo/bin:/Users/glow/.nsh/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/nsh-target .../build/nsh/nsh-latest/bin/nsh check --offline` | `nsh/workbench` | `1` | 沙箱拦截原生 `cargo`：`error run cargo metadata: No such file or directory (os error 2)` |
| `PATH="/Users/glow/.cargo/bin:/Users/glow/.nsh/bin:$PATH" CARGO_TARGET_DIR=/Volumes/BOX/nsh-target .../build/nsh/nsh-latest/bin/nsh test RecommendShowcase.test.tsx --offline` | `nsh/workbench` | `1` | 沙箱拦截原生 `cargo`：`error run cargo metadata: No such file or directory (os error 2)` |
| `git status --short` 热点边界核查 | `Venire` | `0` | 仅变动 `PtiloRecommendPage.tsx` 及新增 3 个 `ptilo_recommend_page_*.tsx`；`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 无变更；未执行 `git commit` |

## 4. 待宿主复跑项

请在宿主终端（无沙箱拦截 `~/.cargo` / `~/.nsh`）执行以下校验后，再决定是否推进至 `VERIFIED`：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test RecommendShowcase.test.tsx --offline
```
