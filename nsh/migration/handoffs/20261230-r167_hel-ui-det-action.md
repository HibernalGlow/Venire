# V29-R167-HEL-UI-DET-ACTION

- **任务**: 优化 `ptilo_action_controls.tsx` 的动态明暗语义色、`accessibilityLabel` / `accessibilityState`（含 `selected` / `disabled`）与中文提示，消除硬编码 Hex（文件原已无字面量 Hex），保持 props/export 契约不变。
- **修改文件**: `nsh/packages/venire-ui/src/components/detail/ptilo_action_controls.tsx`
- **日期**: 2026-12-30（本地 2026-12-29）

## 改动摘要

1. **中文无障碍标签映射**: 新增内部 `ACTION_ICON_LABELS`（完整覆盖 `DetailGlyphName` 20 个枚举值）及 `formatActionA11yLabel(base, selected, disabled)`，统一拼接 `已选中` / `已禁用` 中文状态提示。
2. **动态明暗语义色**:
   - `Tree_ptiloConnectedTabScope`：按 `s().isDark` 调整背景与 `outlineVariant` 边框透明度（`0.78/0.86`、`0.30/0.22`），新增 `accessibilityLabel="操作分段组"`。
   - `Tree_PtiloStandaloneActionPill_build`：补齐外层 `View` 的 `accessibilityState={{ selected, disabled }}`；禁用态图标改用 `detailHexAlpha(s().onSurface, isDark ? 0.38 : 0.42)`，未选中 tonal 态改用 `s().onSecondaryContainer`。
   - `Tree_PtiloStandaloneIconSquare_build`：替换原先英文 `iconName` 兜底为中文 `ACTION_ICON_LABELS`，补齐 `accessibilityState={{ selected, disabled }}` 与禁用/tonal/选中图标语义色。
   - `Tree_PtiloDiscoverSegments_build`：空状态补齐 `accessibilityLabel="暂无分段"` 与明暗自适应描边；分段项维持 `ButtonGroup` 直属结构并补充中文选中态提示及 `label || "分段"` 兜底。
   - `Tree_PtiloMobileRankMiniCard_build`：卡片 `role="button"` 补齐 `accessibilityState={{ selected: false, disabled: !props.onPress }}` 与含作者信息的中文 `accessibilityLabel`；按 `s().isDark` 微调边框、排名徽标与底部遮罩对比度。
3. **响应式 `DetailGlyph` 类型对齐**: 所有 `<DetailGlyph color={...} />` 改为传递 `() => string` 响应式 getter，严格对齐 `DetailGlyph.tsx` 签名。

## 契约与约束核对

- Props/Export 接口与函数名 100% 保留，未新增任何导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- 编译/测试/构建/提交交由宿主机 AGY 兜底执行。
