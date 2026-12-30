# R160 HEL-UI-DISC-SHELF Handoff

- **日期**: 2026-12-30
- **任务**: `V29-R160-HEL-UI-DISC-SHELF`
- **改动文件**: `nsh/packages/venire-ui/src/components/discover/ptilo_discover_shelf_list.tsx`

## 变更摘要
1. **硬编码 rgba/色值迁移到动态语义 token**
   - `Tree__DiscoverArtworkHeroTile_build`: 将底栏硬编码 `backgroundColor: "rgba(0,0,0,0.56)"` 替换为独立绝对定位遮罩层 `backgroundColor: theme().colors.scrim`（`opacity: theme().isDark ? 0.62 : 0.56`），保证文字保持 100% 不透明度。
   - 修复暗色模式可读性隐患：遮罩层上文字由单一 `inverseOnSurface`（暗色下为深色 `#2E312A`）改为 `theme().isDark ? theme().colors.onSurface : theme().colors.inverseOnSurface`，副标题增加 `opacity: 0.9` 建立层级。
   - `Tree__DiscoverLatestPulseStrip_build`: 左侧「最新投稿」入口容器补齐 `backgroundColor: theme().colors.tertiaryContainer`，与内部 `onTertiaryContainer` 形成成对动态明暗语义对比。
2. **无障碍标签与间距层次优化**
   - `Tree__DiscoverArtworkHeroTile_build`: `accessibilityLabel` 汇总名次、标题与画师副标题；文字区增加 `rowGap: 2`。
   - `Tree__DiscoverShelfPlaceholderCard_build`: 增加 `accessibilityLabel`（标题 + 空态文案），内边距/行距微调为 `padding: 16`、`rowGap: 12`、标题 `lineHeight: 20`。
   - `Tree__DiscoverHottestHeroBento_build`: `columnGap` 微调为 `10`，「热榜」更多按钮无障碍标签补充数量说明。
   - `Tree__DiscoverLatestPulseStrip_build`: 宽度微调至 `88`，增加 `paddingHorizontal: 10` / `paddingVertical: 10` / `borderRadius: 18`，无障碍标签补充当前件数。
   - `Tree__DiscoverMonthlyCuratedBento_build`: 标题行补充 `columnGap: 10`、`paddingBottom: 2` 与 `lineHeight: 20`；更多/重试按钮按 loading 与空态动态生成无障碍标签。

## 约束与验证状态
- 保持原有全部 `props` / `export` 契约不变，无新增导入。
- 未调用 `run_command` / `grep_search` / `list_dir`；未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 构建/测试/提交交由宿主机 AGY 兜底执行。
