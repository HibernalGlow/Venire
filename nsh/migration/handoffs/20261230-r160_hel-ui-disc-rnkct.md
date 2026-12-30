# V29-R160-HEL-UI-DISC-RNKCT 回执

- **任务**：`PtiloShaftRankControls.tsx` 动态明暗语义 token 迁移、榜单筛选选中对比度与无障碍标签优化
- **修改文件**：`nsh/packages/venire-ui/src/components/discover/PtiloShaftRankControls.tsx`
- **回执文件**：`nsh/migration/handoffs/20261230-r160_hel-ui-disc-rnkct.md`

## 主要改动
1. **消除硬编码 rgba**：移除 `PtiloShaftChannelTab` 选中态 `borderColor` 的硬编码 `"rgba(0, 0, 0, 0)"`，改用 `shaftHexAlpha(props.scheme().primary, 0.55)` 动态语义描边。
2. **选中态与对比度增强**：
   - `PtiloShaftChannelTab` 选中态切换为 `primaryContainer` / `onPrimaryContainer`、图标同步为 `onPrimaryContainer`，字重由 `"600"` 提升至 `"700"`。
   - `PtiloShaftBentoHeader` 「全部 N 榜 →」按钮补充 `primary` 24% 描边并提升背景表面不透明度至 `0.9`。
   - `PtiloShaftBentoChannelChip` 副标题非高亮态改用 `onSurfaceVariant`，高亮态提升至 `onPrimaryContainer` 86% 透明度；补充语义描边并把「画师」角标背景透明度微调至 `0.2`。
   - `PtiloShaftErrorState` 重试按钮补充 `secondary` 35% 语义描边。
3. **无障碍标签补齐**：
   - `PtiloShaftRankMetricPill`：补 `accessibilityLabel={props.label()}`。
   - `PtiloShaftChannelTab`：补完整标签与选中状态（`${channel.label}，已选中/未选中`）。
   - `PtiloShaftChannelBar`：补 `accessibilityLabel="Shaft 榜单分类筛选"`。
   - `PtiloShaftBentoHeader` / `PtiloShaftBentoChannelChip` / `PtiloShaftEmptyState` / `PtiloShaftErrorState` / 重试按钮：均补全语义化中文 `accessibilityLabel`。

## 契约与约束自查
- 保持全部 props 接口与 exports 不变；未新增任何导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`；测试、构建与提交交由宿主机 AGY 兜底。
